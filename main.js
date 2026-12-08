const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { SerialPort } = require('serialport');
const { SERVICE_01_PIDS } = require('./pids');

let mainWindow;
let activePort = null; // Текущее активное соединение с МК

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 920,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

// При закрытии приложения корректно закрываем порт
app.on('before-quit', () => {
  if (activePort && activePort.isOpen) {
    activePort.close();
  }
});

// Получение списка COM-портов
ipcMain.handle('get-ports', async () => {
  const ports = await SerialPort.list();
  return ports.map(p => ({ path: p.path, friendlyName: p.friendlyName || p.path }));
});

// Вспомогательная функция: отправка пакета и ожидание 3-байтового ответа формата [0xAA, status, 0x06]
function sendCommandAndWaitResponse(port, txPacket, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    let rxBuffer = Buffer.alloc(0);

    const cleanup = () => {
      clearTimeout(timer);
      port.removeListener('data', onData);
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Таймаут ожидания ответа от микроконтроллера'));
    }, timeoutMs);

    const onData = (chunk) => {
      rxBuffer = Buffer.concat([rxBuffer, chunk]);

      // Ищем стартовый байт 0xAA и проверяем наличие полного 3-байтового пакета
      while (rxBuffer.length >= 3) {
        const startIdx = rxBuffer.indexOf(0xAA);
        if (startIdx === -1) {
          rxBuffer = Buffer.alloc(0);
          return;
        }
        if (startIdx > 0) {
          rxBuffer = rxBuffer.subarray(startIdx);
        }
        if (rxBuffer.length < 3) return;

        // Проверяем структуру: [0xAA, statusByte, 0x06]
        if (rxBuffer[2] === 0x06) {
          const packet = Buffer.from(rxBuffer.subarray(0, 3));
          cleanup();
          resolve(packet);
          return;
        } else {
          // Если 3-й байт не 0x06, сдвигаемся на 1 байт и ищем следующий 0xAA
          rxBuffer = rxBuffer.subarray(1);
        }
      }
    };

    port.on('data', onData);
    port.write(txPacket, (err) => {
      if (err) {
        cleanup();
        reject(new Error(`Ошибка записи в порт: ${err.message}`));
      }
    });
  });
}

// 1. Подключение: отправка [0xAA, 0x00, 0x06], ожидание [0xAA, 0x00, 0x06]
ipcMain.handle('connect-device', async (_event, { portPath, baudRate }) => {
  if (activePort && activePort.isOpen) {
    return { success: true };
  }

  const port = new SerialPort({
    path: portPath,
    baudRate: Number(baudRate),
    autoOpen: false
  });

  try {
    await new Promise((resolve, reject) => {
      port.open((err) => (err ? reject(new Error(`Не удалось открыть порт: ${err.message}`)) : resolve()));
    });

    // Отслеживаем физическое отдергивание кабеля USB
    port.on('close', () => {
      if (activePort === port) {
        activePort = null;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('device-disconnected', 'Соединение с COM-портом потеряно');
        }
      }
    });

    const pingPacket = Buffer.from([0xAA, 0x00, 0x06]);
    const response = await sendCommandAndWaitResponse(port, pingPacket, 1500);

    if (response[1] === 0x00) {
      activePort = port;
      return { success: true };
    } else if (response[1] === 0xFF) {
      port.close();
      return { success: false, error: 'Микроконтроллер отклонил подключение (0xAA, 0xFF, 0x06)' };
    } else {
      port.close();
      return { success: false, error: `Неизвестный код статуса от МК: 0x${response[1].toString(16).toUpperCase()}` };
    }
  } catch (err) {
    if (port.isOpen) port.close();
    activePort = null;
    return { success: false, error: err.message };
  }
});

// 2. Отключение: отправка [0xAA, 0xFF, 0x06], ожидание [0xAA, 0x00, 0x06] (OK) или [0xAA, 0xFF, 0x06] (Fail)
ipcMain.handle('disconnect-device', async () => {
  if (!activePort || !activePort.isOpen) {
    activePort = null;
    return { success: true };
  }

  try {
    const disconnectPacket = Buffer.from([0xAA, 0xFF, 0x06]);
    const response = await sendCommandAndWaitResponse(activePort, disconnectPacket, 1500);

    if (response[1] === 0x00) {
      const portToClose = activePort;
      activePort = null;
      await new Promise((resolve) => portToClose.close(() => resolve()));
      return { success: true };
    } else if (response[1] === 0xFF) {
      // МК ответил Fail — порт НЕ закрываем, остаемся на связи
      return {
        success: false,
        busy: true,
        error: 'Микроконтроллер не может разорвать соединение в данный момент (получен статус Fail: 0xAA, 0xFF, 0x06)'
      };
    } else {
      return {
        success: false,
        error: `Неожиданный ответ при отключении: 0x${response[1].toString(16).toUpperCase()}`
      };
    }
  } catch (err) {
    return { success: false, error: `Ошибка при разрыве связи: ${err.message}` };
  }
});

// 3. Сохранение JSON-конфигурации
ipcMain.handle('save-json', async (_event, settings) => {
  try {
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const { filePath, canceled } = await dialog.showSaveDialog(win, {
      title: 'Сохранить конфигурацию в JSON',
      defaultPath: 'ecu_config.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    await fs.writeFile(filePath, JSON.stringify(settings, null, 2), 'utf-8');
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 4. Загрузка JSON-конфигурации с диска
ipcMain.handle('load-json', async () => {
  try {
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const { filePaths, canceled } = await dialog.showOpenDialog(win, {
      title: 'Открыть файл конфигурации JSON',
      properties: ['openFile'],
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });

    if (canceled || !filePaths || filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const content = await fs.readFile(filePaths[0], 'utf-8');
    const settings = JSON.parse(content);
    return { success: true, filePath: filePaths[0], settings };
  } catch (err) {
    return { success: false, error: `Ошибка чтения файла: ${err.message}` };
  }
});

// 5. Бинарная сериализация и отправка по уже открытому USB-соединению
ipcMain.handle('send-binary', async (_event, settings) => {
  if (!activePort || !activePort.isOpen) {
    return { success: false, error: 'Сначала нажмите «Подключиться» для установки связи с МК' };
  }

  try {
    const binBuffer = buildBinaryPayload(settings);

    await sendInChunksWithAck(activePort, binBuffer, (percent) => {
      mainWindow.webContents.send('transfer-progress', percent);
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Динамическая сериализация активных PID
function buildBinaryPayload(settings) {
  const activeItems = SERVICE_01_PIDS.filter((item) => settings[item.key] !== undefined);
  const chunks = [];

  const header = Buffer.alloc(5);
  header.writeUInt32LE(0xDEADBEEF, 0);
  header.writeUInt8(activeItems.length, 4);
  chunks.push(header);

  for (const item of activeItems) {
    const val = Number(settings[item.key]) >>> 0;
    const entry = Buffer.alloc(2 + item.bytes);
    entry.writeUInt8(item.pid, 0);
    entry.writeUInt8(item.bytes, 1);

    if (item.bytes === 4) {
      entry.writeUInt32BE(val, 2);
    } else if (item.bytes === 2) {
      entry.writeUInt16BE(val & 0xFFFF, 2);
    } else {
      entry.writeUInt8(val & 0xFF, 2);
    }

    chunks.push(entry);
  }

  return Buffer.concat(chunks);
}

// Пакетная отправка по активному порту
function sendInChunksWithAck(port, fullBuffer, onProgress) {
  return new Promise(async (resolve, reject) => {
    const CHUNK_SIZE = 64;
    const ACK_BYTE = 0x06;
    const totalChunks = Math.ceil(fullBuffer.length / CHUNK_SIZE);

    try {
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const chunkData = fullBuffer.subarray(start, start + CHUNK_SIZE);

        const frame = Buffer.alloc(chunkData.length + 4);
        frame[0] = 0xAA;
        frame[1] = i & 0xFF;
        frame[2] = chunkData.length;
        chunkData.copy(frame, 3);

        let crc = 0;
        for (let j = 0; j < frame.length - 1; j++) crc ^= frame[j];
        frame[frame.length - 1] = crc;

        await sendFrameAndWaitAck(port, frame, ACK_BYTE, 1000);

        const percent = Math.round(((i + 1) / totalChunks) * 100);
        onProgress(percent);
      }
      resolve();
    } catch (transferErr) {
      reject(transferErr);
    }
  });
}

function sendFrameAndWaitAck(port, frame, ackByte, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      port.removeListener('data', onData);
      reject(new Error('Таймаут ожидания ответа (ACK) от устройства'));
    }, timeoutMs);

    const onData = (data) => {
      if (data.includes(ackByte)) {
        clearTimeout(timer);
        port.removeListener('data', onData);
        resolve();
      }
    };

    port.on('data', onData);
    port.write(frame, (err) => {
      if (err) {
        clearTimeout(timer);
        port.removeListener('data', onData);
        reject(err);
      }
    });
  });
}
