const portSelect = document.getElementById('portSelect');
const baudSelect = document.getElementById('baudSelect');
const refreshBtn = document.getElementById('refreshBtn');
const loadJsonBtn = document.getElementById('loadJsonBtn');
const saveJsonBtn = document.getElementById('saveJsonBtn');
const sendBtn = document.getElementById('sendBtn');
const progressBar = document.getElementById('progressBar');
const statusDiv = document.getElementById('status');
const pidGrid = document.getElementById('pidGrid');

// Список всех PID из Service 01, отсортированный по возрастанию pid
const PID_CONFIG = [
  {
    pid: 0x03,
    key: 'pid = 0x03',
    name: 'Fuel system status',
    bits: 16,
    min: 0,
    max: 65535,
    defaultValue: 512,
    formulaHint: 'Битовая маска (A: Sys1, B: Sys2)',
    formatPhysical: (raw) => `A:0x${((raw >> 8) & 0xFF).toString(16).toUpperCase().padStart(2, '0')} B:0x${(raw & 0xFF).toString(16).toUpperCase().padStart(2, '0')}`
  },
  {
    pid: 0x04,
    key: 'pid = 0x04',
    name: 'Calculated engine load',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 64,
    formulaHint: 'A / 2.55 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x05,
    key: 'pid = 0x05',
    name: 'Engine Coolant Temperature',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 130,
    formulaHint: 'A - 40 °C',
    formatPhysical: (raw) => `${raw - 40} °C`
  },
  {
    pid: 0x0A,
    key: 'pid = 0x0A',
    name: 'Fuel pressure',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 120,
    formulaHint: '3 · A кПа',
    formatPhysical: (raw) => `${raw * 3} кПа`
  },
  {
    pid: 0x0C,
    key: 'pid = 0x0C',
    name: 'Engine Speed RPM',
    bits: 16,
    min: 0,
    max: 65535,
    defaultValue: 3400,
    formulaHint: '(256·A + B) / 4 об/мин',
    formatPhysical: (raw) => `${(raw / 4).toFixed(2)} об/мин`
  },
  {
    pid: 0x0D,
    key: 'pid = 0x0D',
    name: 'Vehicle speed',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 60,
    formulaHint: 'A км/ч',
    formatPhysical: (raw) => `${raw} км/ч`
  },
  {
    pid: 0x0E,
    key: 'pid = 0x0E',
    name: 'Timing advance',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 148,
    formulaHint: 'A / 2 - 64 °',
    formatPhysical: (raw) => `${(raw / 2 - 64).toFixed(1)} °`
  },
  {
    pid: 0x0F,
    key: 'pid = 0x0F',
    name: 'Intake air temperature',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 65,
    formulaHint: 'A - 40 °C',
    formatPhysical: (raw) => `${raw - 40} °C`
  },
  {
    pid: 0x10,
    key: 'pid = 0x10',
    name: 'Mass air flow sensor (MAF)',
    bits: 16,
    min: 0,
    max: 65535,
    defaultValue: 450,
    formulaHint: '(256·A + B) / 100 г/с',
    formatPhysical: (raw) => `${(raw / 100).toFixed(2)} г/с`
  },
  {
    pid: 0x11,
    key: 'pid = 0x11',
    name: 'Throttle position',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 38,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x1E,
    key: 'pid = 0x1E',
    name: 'Auxiliary input status',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 0,
    formulaHint: 'Бит 0: PTO status (0/1)',
    formatPhysical: (raw) => `PTO: ${raw & 0x01 ? 'ON' : 'OFF'}`
  },
  {
    pid: 0x1F,
    key: 'pid = 0x1F',
    name: 'Run time since engine start',
    bits: 8,
    min: 0,
    max: 255,
    defaultValue: 120,
    formulaHint: 'A сек (8 бит)',
    formatPhysical: (raw) => `${raw} сек`
  }
].sort((a, b) => a.pid - b.pid);

function setStatus(text, isError = false) {
  statusDiv.textContent = text;
  statusDiv.className = isError ? 'error-text' : '';
}

function getPidHex(pid) {
  return '0x' + pid.toString(16).toUpperCase().padStart(2, '0');
}

// Обновление бейджа с физической величиной и HEX-значением
function updatePhysicalPreview(item) {
  const inputEl = document.getElementById(`input_${item.pid}`);
  const physEl = document.getElementById(`phys_${item.pid}`);
  const rawStr = inputEl.value.trim();
  const num = Number(rawStr);

  if (rawStr === '' || !Number.isInteger(num) || num < item.min || num > item.max) {
    physEl.textContent = `Вне диапазона (${item.min}..${item.max})`;
    physEl.classList.add('error');
    return;
  }

  physEl.classList.remove('error');
  const hexPad = item.bits === 16 ? 4 : 2;
  const hexStr = '0x' + num.toString(16).toUpperCase().padStart(hexPad, '0');
  physEl.textContent = `= ${item.formatPhysical(num)} (${hexStr})`;
}

// Генерация карточек в DOM при старте приложения
function renderPidCards() {
  pidGrid.innerHTML = '';

  PID_CONFIG.forEach((item) => {
    const pidHex = getPidHex(item.pid);
    const card = document.createElement('div');
    card.className = 'pid-card';

    card.innerHTML = `
      <label for="input_${item.pid}">
        ${item.name} (pid = ${pidHex})
        <span class="hint">${item.bits} бит (${item.min} .. ${item.max}) • ${item.formulaHint}</span>
      </label>
      <div class="input-group">
        <input type="number" id="input_${item.pid}" min="${item.min}" max="${item.max}" step="1" value="${item.defaultValue}">
        <span id="phys_${item.pid}" class="phys-badge"></span>
      </div>
    `;

    pidGrid.appendChild(card);

    const inputEl = document.getElementById(`input_${item.pid}`);
    inputEl.addEventListener('input', () => updatePhysicalPreview(item));
    updatePhysicalPreview(item);
  });
}

// Валидация и сбор объекта в формате { "pid = 0x03": val, ... }
function validateAndCollectSettings() {
  const settings = {};

  for (const item of PID_CONFIG) {
    const inputEl = document.getElementById(`input_${item.pid}`);
    inputEl.classList.remove('invalid');

    const rawValue = inputEl.value.trim();
    const numValue = Number(rawValue);

    if (
      rawValue === '' ||
      !Number.isInteger(numValue) ||
      numValue < item.min ||
      numValue > item.max
    ) {
      inputEl.classList.add('invalid');
      throw new Error(
        `Ошибка в поле "${item.name} (${getPidHex(item.pid)})": введите целое число от ${item.min} до ${item.max}`
      );
    }

    settings[item.key] = numValue;
  }

  return settings;
}

// Заполнение полей при загрузке JSON
function applySettings(settings) {
  for (const item of PID_CONFIG) {
    const inputEl = document.getElementById(`input_${item.pid}`);
    inputEl.classList.remove('invalid');

    if (settings[item.key] !== undefined) {
      inputEl.value = settings[item.key];
      updatePhysicalPreview(item);
    }
  }
}

function setButtonsDisabled(state) {
  loadJsonBtn.disabled = state;
  saveJsonBtn.disabled = state;
  sendBtn.disabled = state;
}

async function loadPorts() {
  try {
    const ports = await window.api.getPorts();
    portSelect.innerHTML = '';
    ports.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.path;
      opt.textContent = p.friendlyName;
      portSelect.appendChild(opt);
    });
  } catch (err) {
    setStatus(`Ошибка поиска портов: ${err.message}`, true);
  }
}

window.api.onProgress((percent) => {
  progressBar.value = percent;
  setStatus(`Передача бинарных данных: ${percent}%`);
});

// Кнопка 1: Загрузить из JSON
loadJsonBtn.addEventListener('click', async () => {
  setButtonsDisabled(true);
  setStatus('Выбор файла конфигурации...');

  try {
    const result = await window.api.loadJson();
    if (result.success) {
      applySettings(result.settings);
      validateAndCollectSettings();
      setStatus(`Настройки загружены из: ${result.filePath}`);
    } else if (result.canceled) {
      setStatus('Загрузка отменена');
    } else {
      setStatus(result.error, true);
    }
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    setButtonsDisabled(false);
  }
});

// Кнопка 2: Сохранить в JSON
saveJsonBtn.addEventListener('click', async () => {
  try {
    const settings = validateAndCollectSettings();

    setButtonsDisabled(true);
    setStatus('Выбор файла для сохранения...');

    const result = await window.api.saveJson(settings);

    if (result.success) {
      setStatus(`JSON успешно сохранен: ${result.filePath}`);
    } else if (result.canceled) {
      setStatus('Сохранение отменено');
    } else {
      setStatus(`Ошибка сохранения: ${result.error}`, true);
    }
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    setButtonsDisabled(false);
  }
});

// Кнопка 3: Сериализовать в BIN и отправить по USB
sendBtn.addEventListener('click', async () => {
  if (!portSelect.value) {
    setStatus('Ошибка: выберите COM-порт!', true);
    return;
  }

  try {
    const settings = validateAndCollectSettings();

    setButtonsDisabled(true);
    progressBar.value = 0;
    setStatus('Сериализация и отправка по USB...');

    const result = await window.api.sendBinary({
      portPath: portSelect.value,
      baudRate: baudSelect.value,
      settings
    });

    if (result.success) {
      setStatus('Бинарный пакет успешно передан в устройство!');
    } else {
      setStatus(`Ошибка передачи: ${result.error}`, true);
    }
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    setButtonsDisabled(false);
  }
});

refreshBtn.addEventListener('click', loadPorts);
renderPidCards();
loadPorts();
