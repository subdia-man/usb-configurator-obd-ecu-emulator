const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { SerialPort } = require('serialport');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 840,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

// Получение списка COM-портов
ipcMain.handle('get-ports', async () => {
  const ports = await SerialPort.list();
  return ports.map(p => ({ path: p.path, friendlyName: p.friendlyName || p.path }));
});

// 1. Сохранение JSON-конфигурации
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

// 2. Загрузка JSON-конфигурации с диска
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

// 3. Бинарная сериализация и отправка по USB
ipcMain.handle('send-binary', async (_event, { portPath, baudRate, settings }) => {
  try {
    const binBuffer = buildBinaryPayload(settings);

    await sendInChunksWithAck(portPath, Number(baudRate), binBuffer, (percent) => {
      mainWindow.webContents.send('transfer-progress', percent);
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Таблица разрядности PID (в байтах: 1 или 2) в порядке возрастания
const PID_SCHEMA = [
  { pid: 0x03, key: 'pid = 0x03', bytes: 2 },
  { pid: 0x04, key: 'pid = 0x04', bytes: 1 },
  { pid: 0x05, key: 'pid = 0x05', bytes: 1 },
  { pid: 0x0A, key: 'pid = 0x0A', bytes: 1 },
  { pid: 0x0C, key: 'pid = 0x0C', bytes: 2 },
  { pid: 0x0D, key: 'pid = 0x0D', bytes: 1 },
  { pid: 0x0E, key: 'pid = 0x0E', bytes: 1 },
  { pid: 0x0F, key: 'pid = 0x0F', bytes: 1 },
  { pid: 0x10, key: 'pid = 0x10', bytes: 2 },
  { pid: 0x11, key: 'pid = 0x11', bytes: 1 },
  { pid: 0x1E, key: 'pid = 0x1E', bytes: 1 },
  { pid: 0x1F, key: 'pid = 0x1F', bytes: 1 }
];

// Сериализация всех настроек OBD-II Service 01 в бинарный буфер для МК
function buildBinaryPayload(settings) {
  const chunks = [];

  // Заголовок пакета: 0xDEADBEEF (4 байта) + количество PID (1 байт)
  const header = Buffer.alloc(5);
  header.writeUInt32LE(0xDEADBEEF, 0);
  header.writeUInt8(PID_SCHEMA.length, 4);
  chunks.push(header);

  // Каждый PID упаковывается как: [PID (1 байт), Длина_данных (1 байт), Значение (1 или 2 байта Big-Endian)]
  for (const item of PID_SCHEMA) {
    const val = Number(settings[item.key]) || 0;
    const entry = Buffer.alloc(2 + item.bytes);
    entry.writeUInt8(item.pid, 0);
    entry.writeUInt8(item.bytes, 1);

    if (item.bytes === 2) {
      entry.writeUInt16BE(val & 0xFFFF, 2);
    } else {
      entry.writeUInt8(val & 0xFF, 2);
    }

    chunks.push(entry);
  }

  return Buffer.concat(chunks);
}

// Пакетная отправка с ожиданием байта подтверждения 0x06 (ACK)
function sendInChunksWithAck(portPath, baudRate, fullBuffer, onProgress) {
  return new Promise((resolve, reject) => {
    const CHUNK_SIZE = 64;
    const ACK_BYTE = 0x06;
    const totalChunks = Math.ceil(fullBuffer.length / CHUNK_SIZE);

    const port = new SerialPort({ path: portPath, baudRate, autoOpen: false });

    port.open(async (err) => {
      if (err) return reject(new Error(`Не удалось открыть порт: ${err.message}`));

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

        port.close();
        resolve();
      } catch (transferErr) {
        if (port.isOpen) port.close();
        reject(transferErr);
      }
    });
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
