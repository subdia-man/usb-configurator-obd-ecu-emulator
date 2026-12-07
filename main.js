const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { SerialPort } = require('serialport');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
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

// Основной процесс: сохранение файлов и пакетная отправка
ipcMain.handle('save-and-send', async (event, { portPath, baudRate, settings }) => {
  try {
    // 1. Сохраняем JSON настроек
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Сохранить файл конфигурации',
      defaultPath: 'config.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });

    if (canceled || !filePath) {
      return { success: false, error: 'Сохранение отменено пользователем' };
    }

    await fs.writeFile(filePath, JSON.stringify(settings, null, 2), 'utf-8');

    // 2. Формируем бинарный буфер под МК (пример упаковки ваших полей)
    const binBuffer = buildBinaryPayload(settings);
    
    // Сохраняем копию .bin рядом с .json
    const binPath = filePath.replace(/\.json$/i, '.bin');
    await fs.writeFile(binPath, binBuffer);

    // 3. Отправляем по USB пакетами с подтверждением (ACK)
    await sendInChunksWithAck(portPath, Number(baudRate), binBuffer, (percent) => {
      mainWindow.webContents.send('transfer-progress', percent);
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Функция упаковки настроек в бинарный формат
function buildBinaryPayload(settings) {
  // Допустим, у вас много параметров, упакуем их в буфер на 256 байт (для примера)
  const buf = Buffer.alloc(256, 0x00);
  buf.writeUInt32LE(0xDEADBEEF, 0);              // Магическое число / заголовок (4 байта)
  buf.writeUInt16LE(Number(settings.param1), 4); // Параметр 1 (uint16_t)
  buf.writeFloatLE(Number(settings.param2), 6);  // Параметр 2 (float)
  buf.writeUInt8(settings.mode ? 1 : 0, 10);     // Флаг режима (uint8_t)
  // ... здесь добавляете остальные поля по нужным смещениям ...
  return buf;
}

// Пакетная отправка с ожиданием ответа 0x06 (ACK) от микроконтроллера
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

          // Собираем кадр: [0xAA, Номер_пакета, Длина, ...Данные..., CRC]
          const frame = Buffer.alloc(chunkData.length + 4);
          frame[0] = 0xAA;
          frame[1] = i & 0xFF;
          frame[2] = chunkData.length;
          chunkData.copy(frame, 3);

          // Считаем XOR контрольную сумму
          let crc = 0;
          for (let j = 0; j < frame.length - 1; j++) crc ^= frame[j];
          frame[frame.length - 1] = crc;

          // Отправляем пакет и ждем ACK от МК
          await sendFrameAndWaitAck(port, frame, ACK_BYTE, 1000);

          // Обновляем прогресс-бар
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

// Ожидание байта ACK с таймаутом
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
