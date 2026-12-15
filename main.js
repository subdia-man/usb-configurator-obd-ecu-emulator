const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { SerialPort } = require('serialport');
const {
  SERVICE_01_PIDS,
  SERVICE_09_PIDS,
  SERVICE_05_SENSORS,
  SERVICE_05_TIDS,
  SERVICE_06_UAS,
  SERVICE_06_PRESETS
} = require('./pids');
const { VEHICLE_CATALOG, encodeModelAscii8 } = require('./vehicles');
const net = require('net');

let mainWindow;
let activePort = null; // Текущее активное соединение с МК

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 920,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.loadFile('index.html');
}

function describePacket(direction, buffer) {
  const len = buffer.length;
  if (len < 3 || buffer[0] !== 0xAA) return '';

  if (len === 3 && buffer[2] === 0x06) {
    if (buffer[1] === 0x00) {
      if (direction === 'RX') return 'OK / конец списка';
      return activePort && activePort.isOpen ? 'ACK' : 'ping';
    }
    if (buffer[1] === 0xFF) {
      return direction === 'TX' ? 'отключение' : 'FAIL / занят';
    }
    if (buffer[1] === 0xBB) return 'каталог: старт';
    if (buffer[1] === 0xB1) return 'каталог: след. слот';
  }

  if (len === 5 && buffer[1] === 0xB2 && buffer[4] === 0x06) {
    const slot = buffer.readUInt16BE(2);
    return `слот #${slot}`;
  }

  // --- Удаление слота # ---
  if (len === 5 && buffer[1] === 0xB3 && buffer[4] === 0x06) {
    const slot = buffer.readUInt16BE(2);
    return `удалить слот #${slot}`;
  }

  if (len === 8 && buffer[1] === 0xCC) {
    const fileSize = buffer.readUInt16BE(2);
    const totalPackets = buffer.readUInt16BE(5);
    return `файл: ${fileSize}Б, ${totalPackets} пак.`;
  }

  if (direction === 'RX' && len === 17) {
    const makeCode = buffer.readUInt8(1);
    const makeObj = VEHICLE_CATALOG.find((v) => v.code === makeCode);
    const makeLabel = makeObj
      ? makeObj.make.split(' ')[0]
      : `0x${makeCode.toString(16).toUpperCase().padStart(2, '0')}`;
    const model = buffer.subarray(2, 10).toString('ascii').trim() || '?';
    const uid = buffer.readUInt32BE(10).toString(16).toUpperCase().padStart(8, '0');
    return `слот: ${makeLabel} ${model} (0x${uid})`;
  }

  if (len === 64 && buffer[63] === 0x00) {
    const idx = buffer.readUInt16BE(1);
    return `пакет #${idx}`;
  }

  return '';
}

// Отправка лога TX/RX пакетов в окно терминала
function logSerialTraffic(direction, buffer, note = '') {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const now = new Date();
  const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
  const hex = Array.from(buffer)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');

  const resolvedNote = note || describePacket(direction, buffer);

  mainWindow.webContents.send('serial-log', {
    time: timeStr,
    direction, // 'TX' или 'RX'
    length: buffer.length,
    hex,
    note:resolvedNote
  });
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
  return ports.map((p) => {
    // Проверяем, является ли устройство нашим STM32 (VID 0483) или содержит наше имя в описании
    const rawInfo = `${p.friendlyName || ''} ${p.manufacturer || ''} ${p.pnpId || ''}`.toLowerCase();
    const isStm32Ecu =
      (p.vendorId && p.vendorId.toLowerCase() === '0483') ||
      rawInfo.includes('ecu emulator') ||
      rawInfo.includes('stm');

    return {
      path: p.path,
      friendlyName: p.friendlyName || p.path,
      manufacturer: p.manufacturer || '',
      isEcuEmulator: isStm32Ecu
    };
  });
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
    logSerialTraffic('TX', txPacket);
    port.write(txPacket, (err) => {
      if (err) {
        cleanup();
        reject(new Error(`Ошибка записи в порт: ${err.message}`));
      }
    });
  });
}

// Обёртка над TCP-сокетом, совместимая по интерфейсу с SerialPort для протокола 0xAA..0x06
function createWifiTransport(host, portNum, timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    socket.setNoDelay(true);

    let connected = false;
    const wrapper = {
      isOpen: false,
      write(data, cb) {
        if (!wrapper.isOpen) {
          if (cb) cb(new Error('Wi-Fi сокет закрыт'));
          return;
        }
        socket.write(data, cb);
      },
      close(cb) {
        wrapper.isOpen = false;
        socket.destroy();
        if (cb) cb();
      },
      on(event, handler) {
        socket.on(event, handler);
      },
      removeListener(event, handler) {
        socket.removeListener(event, handler);
      }
    };

    const timer = setTimeout(() => {
      if (!connected) {
        socket.destroy();
        reject(new Error(`Таймаут подключения по Wi-Fi к ${host}:${portNum}`));
      }
    }, timeoutMs);

    socket.connect(portNum, host, () => {
      connected = true;
      wrapper.isOpen = true;
      clearTimeout(timer);
      resolve(wrapper);
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      wrapper.isOpen = false;
      if (!connected) {
        reject(new Error(`Ошибка Wi-Fi (${host}:${portNum}): ${err.message}`));
      }
    });
  });
}

// 1. Подключение: отправка [0xAA, 0x00, 0x06], ожидание [0xAA, 0x00, 0x06]
// 1. Подключение (USB COM-порт или Wi-Fi TCP): отправка [0xAA, 0x00, 0x06], ожидание [0xAA, 0x00, 0x06]
ipcMain.handle('connect-device', async (_event, params) => {
  if (activePort && activePort.isOpen) {
    return { success: true };
  }

  const mode = params.mode || 'usb';
  let transport = null;

  try {
    if (mode === 'wifi') {
      const host = String(params.wifiHost || '').trim();
      const tcpPort = Number(params.wifiPort) || 8888;
      if (!host) {
        return { success: false, error: 'Укажите IP-адрес RF-Bridge (например, 192.168.1.50)' };
      }
      transport = await createWifiTransport(host, tcpPort, 2500);
    } else {
      const port = new SerialPort({
        path: params.portPath,
        baudRate: Number(params.baudRate),
        autoOpen: false
      });
      await new Promise((resolve, reject) => {
        port.open((err) => (err ? reject(new Error(`Не удалось открыть порт: ${err.message}`)) : resolve()));
      });
      transport = port;
    }

    // Глобальный перехват всех входящих байт от МК для монитора шины
    transport.on('data', (rawChunk) => {
      logSerialTraffic('RX', rawChunk);
    });

    // Отслеживаем обрыв USB-кабеля или Wi-Fi соединения
    transport.on('close', () => {
      if (activePort === transport) {
        activePort = null;
        if (mainWindow && !mainWindow.isDestroyed()) {
          const msg = mode === 'wifi' ? 'Wi-Fi соединение с эмулятором разорвано' : 'Соединение с COM-портом потеряно';
          mainWindow.webContents.send('device-disconnected', msg);
        }
      }
    });

    const pingPacket = Buffer.from([0xAA, 0x00, 0x06]);
    const response = await sendCommandAndWaitResponse(transport, pingPacket, 2000);

    if (response[1] === 0x00) {
      activePort = transport;
      return { success: true };
    } else if (response[1] === 0xFF) {
      transport.close();
      return { success: false, error: 'Микроконтроллер отклонил подключение (0xAA, 0xFF, 0x06)' };
    } else {
      transport.close();
      return { success: false, error: `Неизвестный код статуса от МК: 0x${response[1].toString(16).toUpperCase()}` };
    }
  } catch (err) {
    if (transport && transport.isOpen) transport.close();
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

// Сохранение собранного бинарника в .bin файл на диск
ipcMain.handle('save-bin', async (_event, settings) => {
  try {
    const binBuffer = buildBinaryPayload(settings);
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const defaultModel = (settings.vehicle?.model || 'ecu').trim().toLowerCase();

    const { filePath, canceled } = await dialog.showSaveDialog(win, {
      title: 'Сохранить бинарный файл конфигурации (.bin)',
      defaultPath: `${defaultModel}_s01.bin`,
      filters: [{ name: 'Binary Files', extensions: ['bin'] }]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    await fs.writeFile(filePath, binBuffer);
    return { success: true, filePath, byteLength: binBuffer.length };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('save-log', async (_event, payload) => {
  try {
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const text = typeof payload === 'string' ? payload : payload.text;
    const rawUid = typeof payload === 'object' && payload?.uidHex ? String(payload.uidHex) : '';
    const safeUid = rawUid.replace(/[^0-9a-fA-FxX]/g, '');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const defaultPath = safeUid ? `ecu_log_${safeUid}.txt` : `ecu_log_${stamp}.txt`;

    const { filePath, canceled } = await dialog.showSaveDialog(win, {
      title: 'Сохранить лог TX/RX',
      defaultPath,
      filters: [{ name: 'Text Files', extensions: ['txt'] }]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    await fs.writeFile(filePath, text, 'utf-8');
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Предпросмотр бинарного буфера для HEX-инспектора в UI
ipcMain.handle('preview-bin', async (_event, settings) => {
  try {
    const binBuffer = buildBinaryPayload(settings);
    return {
      success: true,
      bytes: Array.from(binBuffer),
      totalLength: binBuffer.length
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 5. Бинарная сериализация и отправка по протоколу с 8-байтовым заголовком и 64-байтовыми пакетами
ipcMain.handle('send-binary', async (_event, settings) => {
  if (!activePort || !activePort.isOpen) {
    return { success: false, error: 'Сначала нажмите «Подключиться» для установки связи с МК' };
  }

  try {
    const binBuffer = buildBinaryPayload(settings);

    await sendFileByProtocol(activePort, binBuffer, (percent) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('transfer-progress', percent);
      }
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

function encodeService09Value(item, rawVal) {
  const buf = Buffer.alloc(item.bytes, item.type === 'ascii' ? 0x20 : 0x00);
  if (item.type === 'hex') {
    const cleanHex = String(rawVal || '')
      .replace(/[^0-9a-fA-F]/g, '')
      .padStart(item.bytes * 2, '0')
      .slice(0, item.bytes * 2);
    Buffer.from(cleanHex, 'hex').copy(buf, 0, 0, item.bytes);
  } else {
    const cleanAscii = String(rawVal ?? '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .slice(0, item.bytes)
      .padEnd(item.bytes, ' ');
    buf.write(cleanAscii, 0, item.bytes, 'ascii');
  }
  return buf;
}

// Сериализация конфигурации в бинарный буфер для микроконтроллера:
// [0]      : Код марки (1 байт)
// [1..8]   : Модель автомобиля в ASCII (8 байт, дополнена пробелами 0x20)
// [9]      : Номер сервиса (1 байт, 0x01), Старший бит (|0x80) - динамический режим
// [10]     : Количество PID в файле (1 байт)
// [11...]  : Записи PID: [PID (2 байта BE), Длина (1 байт), Значение (N байт BE)]
// Режимы динамической генерации значений PID:
// 0 = Static (константа)
// 1 = Sweep  (треугольник: Min -> Max -> Min)
// 2 = Ramp   (пила: Min -> Max, сброс в Min)
// 3 = Wave   (синусоида между Min и Max)
function buildBinaryPayload(settings) {
  const pidSource = settings.pids ? settings.pids : settings;
  const dynSource = settings.dynamic || {};
  const activeItems = SERVICE_01_PIDS.filter((item) => pidSource[item.key] !== undefined);

  if (activeItems.length > 255) {
    throw new Error('Количество PID в одном сервисе не может превышать 255');
  }

  // Проверяем, есть ли хотя бы один активный динамический PID
  const hasAnyDynamic = activeItems.some((item) => {
    const d = dynSource[item.key];
    return d && Number(d.mode) > 0;
  });

  const serviceByte = hasAnyDynamic ? 0x81 : 0x01;
  const chunks = [];

  // 1. Заголовок файла (11 байт)
  const header = Buffer.alloc(11);
  const makeCode = settings.vehicle ? Number(settings.vehicle.makeCode) : 0xFF;
  const modelAscii = encodeModelAscii8(settings.vehicle ? settings.vehicle.model : 'Generic');

  header.writeUInt8(makeCode & 0xFF, 0);        // Байт 0: Код марки
  header.write(modelAscii, 1, 8, 'ascii');      // Байты 1..8: Модель (8 байт ASCII с пробелами)
  header.writeUInt8(serviceByte, 9);            // Байт 9: 0x01 (V1 Static) или 0x81 (V2 Dynamic)
  header.writeUInt8(activeItems.length, 10);    // Байт 10: Число PID (1 байт)
  chunks.push(header);

  // 2. Записи активных PID
  for (const item of activeItems) {
    const rawVal = pidSource[item.key];
    const dataLen = item.bytes;

    if (!hasAnyDynamic) {
      // Формат V1 (Static): [PID(2Б), Len(1Б), Value(Len Б)]
      const entry = Buffer.alloc(3 + dataLen);
      entry.writeUInt16BE(item.pid & 0xFFFF, 0);
      entry.writeUInt8(dataLen & 0xFF, 2);

      if (Buffer.isBuffer(rawVal)) {
        rawVal.copy(entry, 3, 0, dataLen);
      } else {
        entry.writeUIntBE(Number(rawVal) >>> 0, 3, dataLen);
      }
      chunks.push(entry);
    } else {
      // Формат V2 (Dynamic): [PID(2Б), Len(1Б), Mode(1Б), Min(Len Б), Max(Len Б), PeriodMs(2Б)]
      const dyn = dynSource[item.key] || {};
      const mode = Number(dyn.mode) || 0;
      const minVal = mode === 0 ? (Number(rawVal) >>> 0) : (Number(dyn.min ?? rawVal) >>> 0);
      const maxVal = mode === 0 ? minVal : (Number(dyn.max ?? rawVal) >>> 0);
      const periodMs = mode === 0 ? 0 : Math.min(65535, Math.max(100, Number(dyn.periodMs) || 3000));

      const entry = Buffer.alloc(6 + dataLen * 2);
      entry.writeUInt16BE(item.pid & 0xFFFF, 0);
      entry.writeUInt8(dataLen & 0xFF, 2);
      entry.writeUInt8(mode & 0xFF, 3);
      entry.writeUIntBE(minVal, 4, dataLen);
      entry.writeUIntBE(maxVal, 4 + dataLen, dataLen);
      entry.writeUInt16BE(periodMs & 0xFFFF, 4 + dataLen * 2);
      chunks.push(entry);
    }
  }

  // 3. Опциональный хвостовой блок Service 03 (коды ошибок DTC): [0x03, Count, DTC1_BE(2Б), ...]
  const dtcList = Array.isArray(settings.dtcs) ? settings.dtcs : [];
  if (dtcList.length > 0) {
    if (dtcList.length > 16) {
      throw new Error('Максимальное количество ошибок DTC в одном профиле — 16');
    }
    const dtcBuf = Buffer.alloc(2 + dtcList.length * 2);
    dtcBuf.writeUInt8(0x03, 0);
    dtcBuf.writeUInt8(dtcList.length, 1);
    dtcList.forEach((codeStr, idx) => {
      const word = encodeDtcToUint16(codeStr);
      dtcBuf.writeUInt16BE(word, 2 + idx * 2);
    });
    chunks.push(dtcBuf);
  }
    // 4. Опциональный хвостовой блок Service 09 (Vehicle Information)
  const s09Source = settings.service09 || {};
  const s09Entries = [];
  for (const item of SERVICE_09_PIDS) {
    if (s09Source[item.key] !== undefined) {
      const valBuf = encodeService09Value(item, s09Source[item.key]);
      const entry = Buffer.alloc(3 + item.bytes);
      entry.writeUInt16BE(item.pid & 0xFFFF, 0);
      entry.writeUInt8(item.bytes, 2);
      valBuf.copy(entry, 3);
      s09Entries.push(entry);
    }
  }
  if (s09Entries.length > 0) {
    chunks.push(Buffer.from([0x09, s09Entries.length]), ...s09Entries);
  }

  // 5. Опциональный хвостовой блок Service 02 (Freeze Frame)
  const ffData = settings.freezeFrame;
  if (ffData && ffData.pids && Object.keys(ffData.pids).length > 0) {
    const ffEntries = [];
    const triggerDtcWord = ffData.dtc ? encodeDtcToUint16(ffData.dtc) : 0x0000;
    const dtcPidEntry = Buffer.alloc(5);
    dtcPidEntry.writeUInt16BE(0x0002, 0);
    dtcPidEntry.writeUInt8(2, 2);
    dtcPidEntry.writeUInt16BE(triggerDtcWord, 3);
    ffEntries.push(dtcPidEntry);

    for (const item of SERVICE_01_PIDS) {
      if (item.pid === 0x00 || item.pid === 0x02) continue;
      if (ffData.pids[item.key] !== undefined) {
        const val = Number(ffData.pids[item.key]) >>> 0;
        const entry = Buffer.alloc(3 + item.bytes);
        entry.writeUInt16BE(item.pid & 0xFFFF, 0);
        entry.writeUInt8(item.bytes & 0xFF, 2);
        entry.writeUIntBE(val, 3, item.bytes);
        ffEntries.push(entry);
      }
    }
    if (ffEntries.length > 0) {
      chunks.push(Buffer.from([0x02, ffEntries.length]), ...ffEntries);
    }
  }

    // 6. Опциональный хвостовой блок Service 05 (O2 Sensor Monitoring: Bank 1 Sensor 1 & Sensor 2)
  const s05Source = settings.service05 || {};
  const s05Entries = [];

  for (const sensor of SERVICE_05_SENSORS) {
    const sensorObj = s05Source[sensor.hex];
    if (!sensorObj) continue;

    for (const item of SERVICE_05_TIDS) {
      if (sensorObj[item.key] !== undefined) {
        const rawVal = Number(sensorObj[item.key]) & 0xFF;
        s05Entries.push(Buffer.from([sensor.id & 0xFF, item.tid & 0xFF, rawVal]));
      }
    }
  }

  if (s05Entries.length > 0) {
    chunks.push(Buffer.from([0x05, s05Entries.length]), ...s05Entries);
  }

  // 7. Опциональный хвостовой блок Service 07 (Pending DTC): [0x07, Count, DTC1_BE(2Б), ...]
  const pendingDtcList = Array.isArray(settings.pendingDtcs) ? settings.pendingDtcs : [];
  if (pendingDtcList.length > 0) {
    if (pendingDtcList.length > 16) {
      throw new Error('Максимальное количество Pending DTC в одном профиле — 16');
    }
    const pDtcBuf = Buffer.alloc(2 + pendingDtcList.length * 2);
    pDtcBuf.writeUInt8(0x07, 0);
    pDtcBuf.writeUInt8(pendingDtcList.length, 1);
    pendingDtcList.forEach((codeStr, idx) => {
      pDtcBuf.writeUInt16BE(encodeDtcToUint16(codeStr), 2 + idx * 2);
    });
    chunks.push(pDtcBuf);
  }

  // 8. Опциональный хвостовой блок Service 0A (Permanent DTC): [0x0A, Count, DTC1_BE(2Б), ...]
  const permDtcList = Array.isArray(settings.permanentDtcs) ? settings.permanentDtcs : [];
  if (permDtcList.length > 0) {
    if (permDtcList.length > 16) {
      throw new Error('Максимальное количество Permanent DTC в одном профиле — 16');
    }
    const permBuf = Buffer.alloc(2 + permDtcList.length * 2);
    permBuf.writeUInt8(0x0A, 0);
    permBuf.writeUInt8(permDtcList.length, 1);
    permDtcList.forEach((codeStr, idx) => {
      permBuf.writeUInt16BE(encodeDtcToUint16(codeStr), 2 + idx * 2);
    });
    chunks.push(permBuf);
  }

  // 9. Опциональный хвостовой блок Service 06 (On-Board Monitoring Test Results)
  const s06List = Array.isArray(settings.service06) ? settings.service06 : [];
  if (s06List.length > 0) {
    if (s06List.length > 24) {
      throw new Error('Максимальное количество тестов Service 06 в одном профиле — 24');
    }
    const s06Buf = Buffer.alloc(2 + s06List.length * 9);
    s06Buf.writeUInt8(0x06, 0);
    s06Buf.writeUInt8(s06List.length, 1);

    s06List.forEach((t, idx) => {
      const base = 2 + idx * 9;
      s06Buf.writeUInt8(Number(t.mid) & 0xFF, base);
      s06Buf.writeUInt8(Number(t.tid) & 0xFF, base + 1);
      s06Buf.writeUInt8(Number(t.uasid) & 0xFF, base + 2);
      s06Buf.writeUInt16BE(Number(t.val) & 0xFFFF, base + 3);
      s06Buf.writeUInt16BE(Number(t.min) & 0xFFFF, base + 5);
      s06Buf.writeUInt16BE(Number(t.max) & 0xFFFF, base + 7);
    });
    chunks.push(s06Buf);
  }

  return Buffer.concat(chunks);
}

// Передача файла по протоколу:
// 1. Стартовый пакет (8 байт): [0xAA, 0xCC, FileSize_Hi, FileSize_Lo, 0x40, TotalPackets_Hi, TotalPackets_Lo, 0x00]
// 2. Ожидание ответа [0xAA, 0x00, 0x06]
// 3. Цикл передачи пакетов (по 64 байта): [0xAA, PacketIdx_Hi, PacketIdx_Lo, ...60 байт данных..., 0x00]
// 4. Ожидание ответа [0xAA, 0x00, 0x06] после каждого пакета
async function sendFileByProtocol(port, fileBuffer, onProgress) {
  const FRAME_SIZE = 64;     // 0x40 — полный размер кадра данных
  const PAYLOAD_SIZE = 60;   // Полезных байт файла в одном пакете (64 - 1 старт - 2 номер - 1 резерв)
  const fileSize = fileBuffer.length;

  if (fileSize > 0xFFFF) {
    throw new Error(`Размер файла (${fileSize} байт) превышает максимум 65535 байт (uint16)`);
  }

  // Минимум 1 пакет, даже если буфер пустой
  const totalPackets = Math.max(1, Math.ceil(fileSize / PAYLOAD_SIZE));

  // 1. Формируем 8-байтовый стартовый пакет
  const startPacket = Buffer.alloc(8, 0x00);
  startPacket.writeUInt8(0xAA, 0);               // Байт 0: 0xAA
  startPacket.writeUInt8(0xCC, 1);               // Байт 1: 0xCC (старт передачи)
  startPacket.writeUInt16BE(fileSize, 2);        // Байты 2..3: объём файла (uint16 BE)
  startPacket.writeUInt8(FRAME_SIZE, 4);         // Байт 4: размер пакета 0x40 (64 байта)
  startPacket.writeUInt16BE(totalPackets, 5);    // Байты 5..6: количество пакетов (uint16 BE)
  startPacket.writeUInt8(0x00, 7);               // Байт 7: резерв 0x00

  // Отправляем заголовок и ждём [0xAA, 0x00, 0x06]
  const startAck = await sendCommandAndWaitResponse(port, startPacket, 1500);
  if (startAck[1] === 0xFF) {
    throw new Error('Микроконтроллер отклонил старт передачи файла (получен статус Fail: 0xAA, 0xFF, 0x06)');
  }
  if (startAck[1] !== 0x00) {
    throw new Error(`Неизвестный ответ МК на старт передачи: 0x${startAck[1].toString(16).toUpperCase()}`);
  }

  // 2. Передаём пакеты данных от 0 до totalPackets - 1
  for (let packetIndex = 0; packetIndex < totalPackets; packetIndex++) {
    const dataFrame = Buffer.alloc(FRAME_SIZE, 0x00); // Автоматически заполняет хвост и байт 63 нулями 0x00
    dataFrame.writeUInt8(0xAA, 0);                    // Байт 0: 0xAA
    dataFrame.writeUInt16BE(packetIndex, 1);          // Байты 1..2: номер пакета (uint16 BE)

    // Копируем до 60 байт данных файла со смещением 3
    const startOffset = packetIndex * PAYLOAD_SIZE;
    const chunk = fileBuffer.subarray(startOffset, startOffset + PAYLOAD_SIZE);
    chunk.copy(dataFrame, 3);
    // Байт 63 уже равен 0x00 (резервный байт)

    // Отправляем пакет и ждём [0xAA, 0x00, 0x06]
    const packetAck = await sendCommandAndWaitResponse(port, dataFrame, 1500);
    if (packetAck[1] === 0xFF) {
      throw new Error(`МК сообщил об ошибке при приёме пакета #${packetIndex} (0xAA, 0xFF, 0x06)`);
    }
    if (packetAck[1] !== 0x00) {
      throw new Error(`Неизвестный ответ МК на пакет #${packetIndex}: 0x${packetAck[1].toString(16).toUpperCase()}`);
    }

    // Обновляем прогресс-бар
    const percent = Math.round(((packetIndex + 1) / totalPackets) * 100);
    onProgress(percent);
  }
}

// Вспомогательная функция чтения точного количества байт, начиная со стартового байта 0xAA
function sendAndReceiveExact(port, txPacket, expectedLength, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    let rxBuffer = Buffer.alloc(0);

    const cleanup = () => {
      clearTimeout(timer);
      port.removeListener('data', onData);
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Таймаут ожидания ответа (${expectedLength} байт) от МК`));
    }, timeoutMs);

    const onData = (chunk) => {
      rxBuffer = Buffer.concat([rxBuffer, chunk]);

      const startIdx = rxBuffer.indexOf(0xAA);
      if (startIdx === -1) {
        rxBuffer = Buffer.alloc(0);
        return;
      }
      if (startIdx > 0) {
        rxBuffer = rxBuffer.subarray(startIdx);
      }

      if (rxBuffer.length >= expectedLength) {
        const packet = Buffer.from(rxBuffer.subarray(0, expectedLength));
        cleanup();
        resolve(packet);
      }
    };

    port.on('data', onData);
    if (txPacket) {
      logSerialTraffic('TX', txPacket);
      port.write(txPacket, (err) => {
        if (err) {
          cleanup();
          reject(new Error(`Ошибка записи в порт: ${err.message}`));
        }
      });
    }
  });
}

// Специальный приёмник для ответа на запрос 0xAA, 0xB1, 0x06:
// Возвращает либо 3 байта [0xAA, 0x00, 0x06] (конец списка), либо 17 байт [0xAA, ...16 байт слота...]
function requestNextCatalogEntry(port, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    let rxBuffer = Buffer.alloc(0);

    const cleanup = () => {
      clearTimeout(timer);
      port.removeListener('data', onData);
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Таймаут ожидания записи каталога от МК'));
    }, timeoutMs);

    const onData = (chunk) => {
      rxBuffer = Buffer.concat([rxBuffer, chunk]);

      const startIdx = rxBuffer.indexOf(0xAA);
      if (startIdx === -1) {
        rxBuffer = Buffer.alloc(0);
        return;
      }
      if (startIdx > 0) {
        rxBuffer = rxBuffer.subarray(startIdx);
      }

      // Проверяем: не пришёл ли 3-байтовый ответ конца списка [0xAA, 0x00, 0x06] или ошибка [0xAA, 0xFF, 0x06]
      if (rxBuffer.length >= 3 && (rxBuffer[1] === 0x00 || rxBuffer[1] === 0xFF) && rxBuffer[2] === 0x06) {
        // Если байт ровно 3 (с небольшой проверкой, что это не часть 17-байтового пакета)
        if (rxBuffer.length === 3) {
          const ack = Buffer.from(rxBuffer.subarray(0, 3));
          cleanup();
          resolve(ack);
          return;
        }
      }

      // Если накопилось 17 байт — это полная запись [0xAA, 1Б марка, 8Б модель, 7Б резерв]
      if (rxBuffer.length >= 17) {
        const entryPacket = Buffer.from(rxBuffer.subarray(0, 17));
        cleanup();
        resolve(entryPacket);
      }
    };

    port.on('data', onData);
    const reqPacket = Buffer.from([0xAA, 0xB1, 0x06]);
    logSerialTraffic('TX', reqPacket);
    port.write(reqPacket, (err) => {
      if (err) {
        cleanup();
        reject(new Error(`Ошибка отправки запроса каталога: ${err.message}`));
      }
    });
  });
}

// Шаг 1 и 2: Вход в режим чтения (0xAA, 0xBB, 0x06) и вычитывание списка слотов из Flash
ipcMain.handle('fetch-ecu-catalog', async () => {
  if (!activePort || !activePort.isOpen) {
    return { success: false, error: 'Сначала нажмите «Подключиться» для установки связи с МК' };
  }

  try {
    // 1. Отправляем команду старта чтения из МК: 0xAA, 0xBB, 0x06
    const initCmd = Buffer.from([0xAA, 0xBB, 0x06]);
    const initAck = await sendCommandAndWaitResponse(activePort, initCmd, 1500);

    if (initAck[1] === 0xFF) {
      return { success: false, error: 'МК отклонил запрос на чтение конфигураций (0xAA, 0xFF, 0x06)' };
    }
    if (initAck[1] !== 0x00) {
      return { success: false, error: `Неизвестный ответ МК: 0x${initAck[1].toString(16).toUpperCase()}` };
    }

    // 2. В цикле запрашиваем записи через 0xAA, 0xB1, 0x06 до получения конца списка (0xAA, 0x00, 0x06)
    const slots = [];
    const MAX_SLOTS = 512; // Защита от бесконечного цикла

    for (let slotIndex = 0; slotIndex < MAX_SLOTS; slotIndex++) {
      const resp = await requestNextCatalogEntry(activePort, 1500);

      // Конец списка: [0xAA, 0x00, 0x06]
      if (resp.length === 3 && resp[1] === 0x00 && resp[2] === 0x06) {
        break;
      }
      if (resp.length === 3 && resp[1] === 0xFF && resp[2] === 0x06) {
        return { success: false, error: `Ошибка чтения Flash на слоте #${slotIndex}` };
      }

      // Парсим 16-байтовый дескриптор (смещение 1..16 в 17-байтовом пакете):
      // [1]      : makeCode (1 байт)
      // [2..9]   : model ASCII (8 байт)
      // [10..13] : uid (4 байта Big-Endian)
      // [14..16] : reserved (3 байта)
      const makeCode = resp.readUInt8(1);
      const modelRaw = resp.subarray(2, 10).toString('ascii').trim();
      const uid = resp.readUInt32BE(10);
      const reservedBytes = Array.from(resp.subarray(14, 17));

      slots.push({
        slotIndex,
        makeCode,
        model: modelRaw || 'Unknown',
        uidHex: '0x' + uid.toString(16).toUpperCase().padStart(8, '0'),
        reservedHex: reservedBytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
      });
    }

    return { success: true, slots };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Шаг 3: Скачивание выбранного слота по команде [0xAA, 0xB2, Slot_Hi, Slot_Lo, 0x06]
ipcMain.handle('download-ecu-slot', async (_event, slotIndex) => {
  if (!activePort || !activePort.isOpen) {
    return { success: false, error: 'Связь с микроконтроллером не установлена' };
  }

  try {
    // 1. Отправляем команду выбора слота: 0xAA, 0xB2, Slot_Hi, Slot_Lo, 0x06
    const selectCmd = Buffer.alloc(5);
    selectCmd.writeUInt8(0xAA, 0);
    selectCmd.writeUInt8(0xB2, 1);
    selectCmd.writeUInt16BE(Number(slotIndex) & 0xFFFF, 2);
    selectCmd.writeUInt8(0x06, 4);

    // 2. Ждём от МК 8-байтовый заголовок файла: [0xAA, 0xCC, FileSize_Hi, FileSize_Lo, 0x40, TotalPackets_Hi, TotalPackets_Lo, 0x00]
    const fileHeader = await sendAndReceiveExact(activePort, selectCmd, 8, 2000);

    if (fileHeader[1] === 0xFF) {
      throw new Error(`МК сообщил об ошибке при открытии слота #${slotIndex}`);
    }
    if (fileHeader[1] !== 0xCC) {
      throw new Error(`Ожидался заголовок файла 0xCC, но получено 0x${fileHeader[1].toString(16).toUpperCase()}`);
    }

    const fileSize = fileHeader.readUInt16BE(2);
    const frameSize = fileHeader.readUInt8(4); // Ожидаем 0x40 (64 байта)
    const totalPackets = fileHeader.readUInt16BE(5);
    const payloadSize = frameSize - 4; // 60 байт полезных данных на пакет

    if (frameSize < 5 || totalPackets === 0) {
      throw new Error(`Некорректные параметры файла от МК: size=${fileSize}, frame=${frameSize}, packets=${totalPackets}`);
    }

    // 3. Подтверждаем приём 8-байтового заголовка: шлём [0xAA, 0x00, 0x06]
    const okAck = Buffer.from([0xAA, 0x00, 0x06]);
    const receivedChunks = [];

    for (let expectedIdx = 0; expectedIdx < totalPackets; expectedIdx++) {
      // Отправляем ACK (на первой итерации — подтверждение заголовка, далее — подтверждение предыдущего пакета)
      const frame = await sendAndReceiveExact(activePort, okAck, frameSize, 2000);
      if (frame[0] !== 0xAA) {
        throw new Error(`Неверный стартовый байт кадра: 0x${frame[0].toString(16).toUpperCase()}`);
      }

      const rxIdx = frame.readUInt16BE(1);
      if (rxIdx !== expectedIdx) {
        throw new Error(`Нарушена нумерация пакетов: ожидался #${expectedIdx}, пришёл #${rxIdx}`);
      }

      // Извлекаем 60 байт полезных данных (байты 3 .. 3 + payloadSize)
      receivedChunks.push(frame.subarray(3, 3 + payloadSize));

      const percent = Math.round(((expectedIdx + 1) / totalPackets) * 100);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('transfer-progress', percent);
      }
    }

    // Отправляем финальный ACK за последний принятый пакет, чтобы МК завершил транзакцию
    await new Promise((resolve, reject) => {
      logSerialTraffic('TX', okAck, 'Final ACK');
      activePort.write(okAck, (err) => (err ? reject(err) : resolve()));
    });

    // Склеиваем пакеты и обрезаем ровно по fileSize
    const fullBinary = Buffer.concat(receivedChunks).subarray(0, fileSize);

    // 4. Парсим бинарный файл в структуру { vehicle, pids } для UI
    const parsedSettings = parseBinaryPayload(fullBinary);

    return {
      success: true,
      settings: parsedSettings,
      byteLength: fullBinary.length
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Шаг 4: Удаление выбранного слота по команде [0xAA, 0xB3, Slot_Hi, Slot_Lo, 0x06]
ipcMain.handle('delete-ecu-slot', async (_event, slotIndex) => {
  if (!activePort || !activePort.isOpen) {
    return { success: false, error: 'Связь с микроконтроллером не установлена' };
  }

  try {
    const deleteCmd = Buffer.alloc(5);
    deleteCmd.writeUInt8(0xAA, 0);
    deleteCmd.writeUInt8(0xB3, 1);
    deleteCmd.writeUInt16BE(Number(slotIndex) & 0xFFFF, 2);
    deleteCmd.writeUInt8(0x06, 4);

    // Таймаут 2000 мс с запасом на стирание сектора W25Q128 (~45-400 мс)
    const response = await sendCommandAndWaitResponse(activePort, deleteCmd, 2000);

    if (response[1] === 0x00) {
      return { success: true };
    } else if (response[1] === 0xFF) {
      return {
        success: false,
        error: `Микроконтроллер отклонил удаление слота #${slotIndex} (0xAA, 0xFF, 0x06)`
      };
    } else {
      return {
        success: false,
        error: `Неожиданный ответ МК при удалении: 0x${response[1].toString(16).toUpperCase()}`
      };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
});

function parseBinaryPayload(buf) {
  if (buf.length < 11) {
    throw new Error(`Файл слишком короткий (${buf.length} байт), невозможно прочитать заголовок`);
  }

  const makeCode = buf.readUInt8(0);
  const model = buf.subarray(1, 9).toString('ascii').trim();
  const serviceId = buf.readUInt8(9);
  const pidCount = buf.readUInt8(10);

  if (serviceId !== 0x01 && serviceId !== 0x81) {
    throw new Error(`Неподдерживаемый номер сервиса в файле: 0x${serviceId.toString(16).toUpperCase()}`);
  }

  const isDynamicV2 = serviceId === 0x81;
  const pids = {};
  const dynamic = {};
  let offset = 11;

  for (let i = 0; i < pidCount; i++) {
    if (offset + 3 > buf.length) {
      throw new Error(`Неожиданный конец файла на PID #${i + 1} из ${pidCount}`);
    }

    const pidNum = buf.readUInt16BE(offset);
    const dataLen = buf.readUInt8(offset + 2);
    offset += 3;

    if (dataLen < 1 || dataLen > 6) {
      throw new Error(`Некорректная длина (${dataLen} Б) для PID 0x${pidNum.toString(16).toUpperCase()}`);
    }

    const pidHex = '0x' + pidNum.toString(16).toUpperCase().padStart(2, '0');
    const key = `pid = ${pidHex}`;

    if (!isDynamicV2) {
      if (offset + dataLen > buf.length) {
        throw new Error(`Недостаточно данных для PID ${pidHex}`);
      }
      const val = buf.readUIntBE(offset, dataLen);
      offset += dataLen;
      pids[key] = val;
    } else {
      const recordTailLen = 1 + dataLen * 2 + 2; // Mode(1) + Min(dataLen) + Max(dataLen) + PeriodMs(2)
      if (offset + recordTailLen > buf.length) {
        throw new Error(`Недостаточно данных для динамического PID ${pidHex}`);
      }
      const mode = buf.readUInt8(offset);
      const minVal = buf.readUIntBE(offset + 1, dataLen);
      const maxVal = buf.readUIntBE(offset + 1 + dataLen, dataLen);
      const periodMs = buf.readUInt16BE(offset + 1 + dataLen * 2);
      offset += recordTailLen;

      pids[key] = minVal;
      if (mode > 0) {
        dynamic[key] = { mode, min: minVal, max: maxVal, periodMs };
      }
    }
  }

  // Проверяем наличие хвостового блока Service 03 (коды ошибок DTC)
  const dtcs = [];
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x03) {
    const dtcCount = buf.readUInt8(offset + 1);
    offset += 2;
    for (let d = 0; d < dtcCount; d++) {
      if (offset + 2 > buf.length) break;
      const word = buf.readUInt16BE(offset);
      offset += 2;
      dtcs.push(decodeUint16ToDtc(word));
    }
  }

  // Проверяем наличие хвостового блока Service 09 (Vehicle Information)
  const service09 = {};
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x09) {
    const s09Count = buf.readUInt8(offset + 1);
    offset += 2;
    for (let i = 0; i < s09Count; i++) {
      if (offset + 3 > buf.length) break;
      const pidNum = buf.readUInt16BE(offset);
      const dataLen = buf.readUInt8(offset + 2);
      offset += 3;
      if (offset + dataLen > buf.length) break;

      const spec = SERVICE_09_PIDS.find((p) => p.pid === pidNum);
      const pidHex = '0x' + pidNum.toString(16).toUpperCase().padStart(2, '0');
      const slice = buf.subarray(offset, offset + dataLen);

      if (spec && spec.type === 'hex') {
        service09[`pid = ${pidHex}`] = slice.toString('hex').toUpperCase();
      } else {
        service09[`pid = ${pidHex}`] = slice.toString('ascii').replace(/\s+$/, '');
      }
      offset += dataLen;
    }
  }

  // Проверяем наличие хвостового блока Service 02 (Freeze Frame)
  let freezeFrame = null;
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x02) {
    const ffCount = buf.readUInt8(offset + 1);
    offset += 2;
    const ffPids = {};
    let ffDtc = null;

    for (let i = 0; i < ffCount; i++) {
      if (offset + 3 > buf.length) break;
      const pidNum = buf.readUInt16BE(offset);
      const dataLen = buf.readUInt8(offset + 2);
      offset += 3;
      if (offset + dataLen > buf.length) break;

      if (pidNum === 0x02 && dataLen === 2) {
        const word = buf.readUInt16BE(offset);
        if (word !== 0) ffDtc = decodeUint16ToDtc(word);
      } else {
        const pidHex = '0x' + pidNum.toString(16).toUpperCase().padStart(2, '0');
        ffPids[`pid = ${pidHex}`] = buf.readUIntBE(offset, dataLen);
      }
      offset += dataLen;
    }

    if (Object.keys(ffPids).length > 0 || ffDtc !== null) {
      freezeFrame = { dtc: ffDtc, pids: ffPids };
    }
  }

  // Проверяем наличие хвостового блока Service 05 (O2 Sensor Monitoring)
  const service05 = {};
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x05) {
    const s05Count = buf.readUInt8(offset + 1);
    offset += 2;

    for (let i = 0; i < s05Count; i++) {
      if (offset + 3 > buf.length) break;
      const sensorId = buf.readUInt8(offset);
      const tidNum = buf.readUInt8(offset + 1);
      const rawVal = buf.readUInt8(offset + 2);
      offset += 3;

      const sensorHex = '0x' + sensorId.toString(16).toUpperCase().padStart(2, '0');
      const tidHex = '0x' + tidNum.toString(16).toUpperCase().padStart(2, '0');
      if (!service05[sensorHex]) service05[sensorHex] = {};
      service05[sensorHex][`tid = ${tidHex}`] = rawVal;
    }
  }

  // Проверяем наличие хвостового блока Service 07 (Pending DTC)
  const pendingDtcs = [];
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x07) {
    const pCount = buf.readUInt8(offset + 1);
    offset += 2;
    for (let d = 0; d < pCount; d++) {
      if (offset + 2 > buf.length) break;
      const word = buf.readUInt16BE(offset);
      offset += 2;
      pendingDtcs.push(decodeUint16ToDtc(word));
    }
  }

  // Проверяем наличие хвостового блока Service 0A (Permanent DTC)
  const permanentDtcs = [];
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x0A) {
    const permCount = buf.readUInt8(offset + 1);
    offset += 2;
    for (let d = 0; d < permCount; d++) {
      if (offset + 2 > buf.length) break;
      const word = buf.readUInt16BE(offset);
      offset += 2;
      permanentDtcs.push(decodeUint16ToDtc(word));
    }
  }

  // Проверяем наличие хвостового блока Service 06 (On-Board Monitoring Test Results)
  const service06 = [];
  if (offset + 2 <= buf.length && buf.readUInt8(offset) === 0x06) {
    const s06Count = buf.readUInt8(offset + 1);
    offset += 2;

    for (let i = 0; i < s06Count; i++) {
      if (offset + 9 > buf.length) break;
      const mid   = buf.readUInt8(offset);
      const tid   = buf.readUInt8(offset + 1);
      const uasid = buf.readUInt8(offset + 2);
      const val   = buf.readUInt16BE(offset + 3);
      const min   = buf.readUInt16BE(offset + 5);
      const max   = buf.readUInt16BE(offset + 7);
      offset += 9;

      const preset = SERVICE_06_PRESETS.find((p) => p.mid === mid && p.tid === tid);
      service06.push({
        mid,
        tid,
        uasid,
        val,
        min,
        max,
        name: preset ? preset.name : `Monitor 0x${mid.toString(16).toUpperCase().padStart(2, '0')} / TID 0x${tid.toString(16).toUpperCase().padStart(2, '0')}`
      });
    }
  }

  return {
    vehicle: { makeCode, model },
    pids,
    dynamic,
    dtcs,
    service09,
    freezeFrame,
    service05,
    pendingDtcs,
    permanentDtcs,
    service06
  };

}

// Кодирование строки DTC ("P0300", "C0121", "B1000", "U0100") в uint16 (SAE J2012)
function encodeDtcToUint16(codeStr) {
  const clean = String(codeStr || '').trim().toUpperCase();
  const match = clean.match(/^([PCBU])([0-3])([0-9A-F]{3})$/);
  if (!match) {
    throw new Error(`Некорректный формат кода DTC: "${codeStr}" (ожидается [P/C/B/U][0-3][0-9A-F]{3}, например P0300)`);
  }
  const prefixMap = { P: 0, C: 1, B: 2, U: 3 };
  const sysBits = prefixMap[match[1]] << 14;
  const firstDigit = parseInt(match[2], 10) << 12;
  const restHex = parseInt(match[3], 16);
  return (sysBits | firstDigit | restHex) >>> 0;
}

// Декодирование uint16 обратно в строку вида "P0300"
function decodeUint16ToDtc(word) {
  const letters = ['P', 'C', 'B', 'U'];
  const letter = letters[(word >>> 14) & 0x03];
  const d1 = (word >>> 12) & 0x03;
  const rest = (word & 0x0FFF).toString(16).toUpperCase().padStart(3, '0');
  return `${letter}${d1}${rest}`;
}