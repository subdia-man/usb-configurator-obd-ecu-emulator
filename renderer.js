const portSelect = document.getElementById('portSelect');
const baudSelect = document.getElementById('baudSelect');
const refreshBtn = document.getElementById('refreshBtn');
const connectBtn = document.getElementById('connectBtn');
const connIndicator = document.getElementById('connIndicator');
const connIndicatorText = document.getElementById('connIndicatorText');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const makeSelect = document.getElementById('makeSelect');
const modelSelect = document.getElementById('modelSelect');
const vehicleHexPreview = document.getElementById('vehicleHexPreview');
const addPidSelect = document.getElementById('addPidSelect');
const addPidBtn = document.getElementById('addPidBtn');
const resetPidsBtn = document.getElementById('resetPidsBtn');
const loadJsonBtn = document.getElementById('loadJsonBtn');
const saveJsonBtn = document.getElementById('saveJsonBtn');
const previewBinBtn = document.getElementById('previewBinBtn');
const saveBinBtn = document.getElementById('saveBinBtn');
const fetchEcuBtn = document.getElementById('fetchEcuBtn');
const sendBtn = document.getElementById('sendBtn');
const progressFill = document.getElementById('progressFill');
const pidCounter = document.getElementById('pidCounter');
const statusDiv = document.getElementById('status');
const pidGrid = document.getElementById('pidGrid');
const hexModal = document.getElementById('hexModal');
const hexModalTitle = document.getElementById('hexModalTitle');
const hexModalBody = document.getElementById('hexModalBody');
const closeHexModalBtn = document.getElementById('closeHexModalBtn');
const copyHexBtn = document.getElementById('copyHexBtn');
const okHexModalBtn = document.getElementById('okHexModalBtn');
const ecuCatalogModal = document.getElementById('ecuCatalogModal');
const ecuCatalogTitle = document.getElementById('ecuCatalogTitle');
const ecuCatalogBody = document.getElementById('ecuCatalogBody');
const closeCatalogModalBtn = document.getElementById('closeCatalogModalBtn');
const cancelCatalogModalBtn = document.getElementById('cancelCatalogModalBtn');
const logDrawer = document.getElementById('logDrawer');
const toggleLogBtn = document.getElementById('toggleLogBtn');
const logCountBadge = document.getElementById('logCountBadge');
const autoScrollLog = document.getElementById('autoScrollLog');
const clearLogBtn = document.getElementById('clearLogBtn');
const logConsole = document.getElementById('logConsole');
const saveLogBtn = document.getElementById('saveLogBtn');

// Service 03 (DTC) элементы
const dtcPresetSelect = document.getElementById('presetDtcSelect');
const addPresetDtcBtn = document.getElementById('addPresetDtcBtn');
const dtcCustomInput = document.getElementById('customDtcInput');
const addCustomDtcBtn = document.getElementById('addCustomDtcBtn');
const clearDtcBtn = document.getElementById('clearDtcsBtn');
const dtcCounter = document.getElementById('dtcCounter');
const dtcList = document.getElementById('dtcList');

// Service 07 (Pending DTC) и Service 0A (Permanent DTC)
const pendingDtcs = [];
const permanentDtcs = [];

const presetPendingDtcSelect = document.getElementById('presetPendingDtcSelect');
const addPresetPendingDtcBtn = document.getElementById('addPresetPendingDtcBtn');
const customPendingDtcInput = document.getElementById('customPendingDtcInput');
const addCustomPendingDtcBtn = document.getElementById('addCustomPendingDtcBtn');
const clearPendingDtcsBtn = document.getElementById('clearPendingDtcsBtn');
const pendingDtcCounter = document.getElementById('pendingDtcCounter');
const pendingDtcList = document.getElementById('pendingDtcList');

const presetPermDtcSelect = document.getElementById('presetPermDtcSelect');
const addPresetPermDtcBtn = document.getElementById('addPresetPermDtcBtn');
const customPermDtcInput = document.getElementById('customPermDtcInput');
const addCustomPermDtcBtn = document.getElementById('addCustomPermDtcBtn');
const clearPermDtcsBtn = document.getElementById('clearPermDtcsBtn');
const permDtcCounter = document.getElementById('permDtcCounter');
const permDtcList = document.getElementById('permDtcList');

// Service 02 (Freeze Frame) элементы
const ffCounter = document.getElementById('ffCounter');
const captureFfBtn = document.getElementById('captureFfBtn');
const clearFfBtn = document.getElementById('clearFfBtn');
const autoFfCheckbox = document.getElementById('autoFfCheckbox');
const ffSummaryList = document.getElementById('ffSummaryList');

let freezeFrameState = null; // null либо { dtc: 'P0300' | null, pids: Map<pidNum, rawIntVal> }

// Service 09 (Vehicle Information)
const ALL_S09_PIDS = window.SERVICE_09_PIDS || [];
const s09Grid = document.getElementById('s09Grid');
const s09Counter = document.getElementById('s09Counter');
const s09State = new Map();
ALL_S09_PIDS.forEach((item) => {
  s09State.set(item.pid, {
    enabled: item.defaultVisible,
    value: item.defaultValue.trimEnd()
  });
});

// Service 05 (O2 Sensor Monitoring)
const ALL_S05_SENSORS = window.SERVICE_05_SENSORS || [];
const ALL_S05_TIDS = window.SERVICE_05_TIDS || [];
const s05Counter = document.getElementById('s05Counter');
const s05EnableCheckbox = document.getElementById('s05EnableCheckbox');
const s05SensorSelect = document.getElementById('s05SensorSelect');
const resetS05Btn = document.getElementById('resetS05Btn');
const s05Grid = document.getElementById('s05Grid');

// Map<sensorId, Map<tid, rawVal>>
const s05Values = new Map();

// Service 06 (On-Board Monitoring Test Results)
const ALL_S06_UAS = window.SERVICE_06_UAS || {};
const ALL_S06_PRESETS = window.SERVICE_06_PRESETS || [];
const s06Counter = document.getElementById('s06Counter');
const s06EnableCheckbox = document.getElementById('s06EnableCheckbox');
const addS06PresetSelect = document.getElementById('addS06PresetSelect');
const addS06PresetBtn = document.getElementById('addS06PresetBtn');
const resetS06Btn = document.getElementById('resetS06Btn');
const s06Grid = document.getElementById('s06Grid');
const MAX_S06_TESTS = 24;

const connModeSelect = document.getElementById('connModeSelect');
const usbConnFields = document.getElementById('usbConnFields');
const wifiConnFields = document.getElementById('wifiConnFields');
const wifiHostInput = document.getElementById('wifiHostInput');
const wifiPortInput = document.getElementById('wifiPortInput');

if (connModeSelect) {
  connModeSelect.addEventListener('change', () => {
    const isWifi = connModeSelect.value === 'wifi';
    if (usbConnFields) usbConnFields.style.display = isWifi ? 'none' : 'flex';
    if (wifiConnFields) wifiConnFields.style.display = isWifi ? 'flex' : 'none';
  });
}

let activeS06Tests = [];

function initDefaultService06() {
  activeS06Tests = ALL_S06_PRESETS.slice(0, 5).map((p) => ({
    mid: p.mid,
    tid: p.tid,
    uasid: p.uasid,
    val: p.defaultVal,
    min: p.defaultMin,
    max: p.defaultMax,
    name: p.name
  }));
}

initDefaultService06();

function initDefaultService05(onlySensorId = null) {
  ALL_S05_SENSORS.forEach((sensor) => {
    if (onlySensorId !== null && sensor.id !== onlySensorId) return;
    const tidMap = new Map();
    ALL_S05_TIDS.forEach((item) => {
      const defRaw = sensor.id === 0x01 ? item.defaultB1S1 : item.defaultB1S2;
      tidMap.set(item.tid, defRaw);
    });
    s05Values.set(sensor.id, tidMap);
  });
}

initDefaultService05();

const MAX_SAVED_LOG_LINES = 5000;
const logHistory = [];
let activeUidHex = null;

const ALL_PIDS = window.SERVICE_01_PIDS;
const VEHICLES = window.VEHICLE_CATALOG;

const activeValues = new Map();
const activeDynamic = new Map();
const activeDtcs = []; // Массив строк вида 'P0300', 'U0100'
const MAX_DTCS = 16;
let isConnected = false;

function getDefaultDynamic(item, baseVal) {
  const minBound = Number.isFinite(Number(item.min)) ? Number(item.min) : 0;
  const maxBound = Number.isFinite(Number(item.max)) ? Number(item.max) : 255;
  const parsed = Number(baseVal);
  const num = Number.isFinite(parsed)
    ? parsed
    : (Number.isFinite(Number(item.defaultValue)) ? Number(item.defaultValue) : minBound);

  const step = Math.max(1, Math.round((maxBound - minBound) * 0.1));
  return {
    mode: 0,
    min: num,
    max: Math.min(maxBound, num + step),
    periodMs: 3000
  };
}

// Справочник типовых кодов неисправностей OBD-II
const COMMON_DTCS = [
  { code: 'P0100', desc: 'Массовый расход воздуха (MAF) — неисправность цепи' },
  { code: 'P0115', desc: 'Датчик температуры ОЖ (ECT) — неисправность цепи' },
  { code: 'P0120', desc: 'Датчик положения дроссельной заслонки (TPS) — сбой' },
  { code: 'P0130', desc: 'Датчик кислорода (Bank 1, Sensor 1) — неисправность' },
  { code: 'P0171', desc: 'Слишком бедная топливовоздушная смесь (Bank 1)' },
  { code: 'P0172', desc: 'Слишком богатая топливовоздушная смесь (Bank 1)' },
  { code: 'P0300', desc: 'Случайные / множественные пропуски зажигания' },
  { code: 'P0301', desc: 'Пропуски зажигания в цилиндре 1' },
  { code: 'P0302', desc: 'Пропуски зажигания в цилиндре 2' },
  { code: 'P0335', desc: 'Датчик положения коленвала (CKP) — нет сигнала' },
  { code: 'P0340', desc: 'Датчик положения распредвала (CMP) — неисправность' },
  { code: 'P0420', desc: 'Низкая эффективность катализатора (Bank 1)' },
  { code: 'P0500', desc: 'Датчик скорости автомобиля (VSS) — неисправность' },
  { code: 'P0562', desc: 'Низкое напряжение бортовой сети' },
  { code: 'C0035', desc: 'Датчик скорости переднего левого колеса (ABS)' },
  { code: 'B0100', desc: 'Неисправность фронтальной подушки безопасности' },
  { code: 'U0100', desc: 'Потеря связи с модулем управления двигателем (ECM)' },
  { code: 'U0121', desc: 'Потеря связи с блоком управления ABS' }
];

function computeDynamicValue(cfg, elapsedMs) {
  const min = Number(cfg.min);
  const max = Number(cfg.max);
  const period = Math.max(100, Number(cfg.periodMs) || 3000);
  const phase = (elapsedMs % period) / period; // 0.0 .. 1.0

  if (cfg.mode === 1) {
    // Sweep ⇄ (треугольник: 0 -> 1 -> 0)
    const tri = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    return Math.round(min + (max - min) * tri);
  }
  if (cfg.mode === 2) {
    // Ramp ↗ (пила: 0 -> 1, резкий сброс)
    return Math.round(min + (max - min) * phase);
  }
  if (cfg.mode === 3) {
    // Wave ~ (плавная синусоида)
    const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    return Math.round(min + (max - min) * wave);
  }
  return min;
}

// Живой предпросмотр бегущих значений на карточках каждые 100 мс
setInterval(() => {
  if (activeDynamic.size === 0) return;
  const now = performance.now();

  activeDynamic.forEach((cfg, pid) => {
    if (!cfg || cfg.mode === 0) return;
    const item = ALL_PIDS.find((p) => p.pid === pid);
    const physEl = document.getElementById(`phys_${pid}`);
    if (!item || !physEl) return;

    const min = Number(cfg.min);
    const max = Number(cfg.max);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < item.min || max > item.max) {
      return;
    }

    const curRaw = computeDynamicValue(cfg, now);
    const hexPad = item.bytes * 2;
    const hexStr = '0x' + (curRaw >>> 0).toString(16).toUpperCase().padStart(hexPad, '0');
    physEl.classList.remove('error');
    physEl.textContent = `▶ ${item.formatPhysical(curRaw)}  [${hexStr}]`;
  });
}, 100);

// Переключение светлой и тёмной темы
themeToggleBtn.addEventListener('click', () => {
  const htmlEl = document.documentElement;
  const isDark = htmlEl.getAttribute('data-theme') === 'dark';
  if (isDark) {
    htmlEl.setAttribute('data-theme', 'light');
    themeToggleBtn.textContent = '🌙 Тёмная';
  } else {
    htmlEl.setAttribute('data-theme', 'dark');
    themeToggleBtn.textContent = '☀️ Светлая';
  }
});

// --- Блок выбора автомобиля (Марка + Модель) ---
function initVehicleSelectors() {
  makeSelect.innerHTML = '';
  VEHICLES.forEach((v) => {
    const opt = document.createElement('option');
    const hexCode = '0x' + v.code.toString(16).toUpperCase().padStart(2, '0');
    opt.value = v.code;
    opt.textContent = `${hexCode} — ${v.make}`;
    if (v.code === 0x02) opt.selected = true;
    makeSelect.appendChild(opt);
  });

  populateModelsForMake(Number(makeSelect.value));
}

function populateModelsForMake(makeCode, preferredModel = null) {
  const vehicle = VEHICLES.find((v) => v.code === makeCode) || VEHICLES[0];
  modelSelect.innerHTML = '';

  vehicle.models.forEach((modelName) => {
    const opt = document.createElement('option');
    opt.value = modelName;
    opt.textContent = modelName;
    if (preferredModel && modelName === preferredModel) {
      opt.selected = true;
    }
    modelSelect.appendChild(opt);
  });

  updateVehicleHexPreview();
}

function updateVehicleHexPreview() {
  const makeCode = Number(makeSelect.value);
  const modelName = modelSelect.value;
  const paddedAscii = encodeModelAscii8(modelName);

  const codeHex = makeCode.toString(16).toUpperCase().padStart(2, '0');
  const asciiBytesHex = Array.from(paddedAscii)
    .map((ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');

  vehicleHexPreview.textContent = `${codeHex} | ${asciiBytesHex}  ("${paddedAscii}")`;
}

makeSelect.addEventListener('change', () => {
  activeUidHex = null;
  populateModelsForMake(Number(makeSelect.value));
});

modelSelect.addEventListener('change', () => {
  activeUidHex = null;
  updateVehicleHexPreview();
});

// --- Инициализация PID ---
function initDefaultPids() {
  activeValues.clear();
  activeDynamic.clear();
  ALL_PIDS.filter((item) => item.defaultVisible).forEach((item) => {
    activeValues.set(item.pid, item.defaultValue);
  });
}

initDefaultPids();

function setStatus(text, type = 'normal') {
  statusDiv.textContent = text;
  statusDiv.className = type === 'error' ? 'error-text' : type === 'success' ? 'success-text' : '';
}

function setProgress(percent) {
  progressFill.style.width = `${percent}%`;
}

function updateConnectionUI(connected) {
  isConnected = connected;
  const isWifi = connModeSelect && connModeSelect.value === 'wifi';

  if (connected) {
    connectBtn.textContent = 'Отключиться';
    connectBtn.classList.add('connected');
    connIndicator.classList.add('online');
    connIndicatorText.textContent = isWifi
      ? `WIFI • ${wifiHostInput.value.trim()}:${wifiPortInput.value.trim()}`
      : `ACTIVE • ${portSelect.value}`;
    if (connModeSelect) connModeSelect.disabled = true;
    portSelect.disabled = true;
    baudSelect.disabled = true;
    refreshBtn.disabled = true;
    if (wifiHostInput) wifiHostInput.disabled = true;
    if (wifiPortInput) wifiPortInput.disabled = true;
    fetchEcuBtn.disabled = false;
    sendBtn.disabled = false;
  } else {
    connectBtn.textContent = 'Подключиться';
    connectBtn.classList.remove('connected');
    connIndicator.classList.remove('online');
    connIndicatorText.textContent = 'LINK OFFLINE';
    if (connModeSelect) connModeSelect.disabled = false;
    portSelect.disabled = false;
    baudSelect.disabled = false;
    refreshBtn.disabled = false;
    if (wifiHostInput) wifiHostInput.disabled = false;
    if (wifiPortInput) wifiPortInput.disabled = false;
    fetchEcuBtn.disabled = true;
    sendBtn.disabled = true;
  }
}

window.api.onDisconnected((reason) => {
  updateConnectionUI(false);
  setStatus(reason || 'Соединение разорвано', 'error');
});

connectBtn.addEventListener('click', async () => {
    if (!isConnected) {
    const isWifi = connModeSelect && connModeSelect.value === 'wifi';

    if (!isWifi && !portSelect.value) {
      setStatus('Ошибка: выберите COM-порт!', 'error');
      return;
    }
    if (isWifi && !wifiHostInput.value.trim()) {
      setStatus('Ошибка: укажите IP-адрес RF-Bridge!', 'error');
      return;
    }

    connectBtn.disabled = true;
    setStatus(
      isWifi
        ? `Подключение по Wi-Fi к ${wifiHostInput.value.trim()}:${wifiPortInput.value.trim()} (0xAA, 0x00, 0x06)...`
        : 'Проверка связи с микроконтроллером (0xAA, 0x00, 0x06)...'
    );

    try {
      const payload = isWifi
        ? { mode: 'wifi', wifiHost: wifiHostInput.value.trim(), wifiPort: Number(wifiPortInput.value) || 8888 }
        : { mode: 'usb', portPath: portSelect.value, baudRate: baudSelect.value };

      const result = await window.api.connectDevice(payload);

      if (result.success) {
        updateConnectionUI(true);
        const targetLabel = isWifi
          ? `${wifiHostInput.value.trim()}:${wifiPortInput.value.trim()} (Wi-Fi)`
          : portSelect.value;
        setStatus(`Связь установлена с ${targetLabel} (ответ 0xAA, 0x00, 0x06)`, 'success');
      } else {
        updateConnectionUI(false);
        setStatus(result.error, 'error');
      }
    } catch (err) {
      updateConnectionUI(false);
      setStatus(`Ошибка подключения: ${err.message}`, 'error');
    } finally {
      connectBtn.disabled = false;
    }
  } else {
    connectBtn.disabled = true;
    setStatus('Запрос на разрыв соединения (0xAA, 0xFF, 0x06)...');

    try {
      const result = await window.api.disconnectDevice();

      if (result.success) {
        updateConnectionUI(false);
        setProgress(0);
        setStatus('Соединение успешно разорвано (подтверждение 0xAA, 0x00, 0x06)');
      } else {
        setStatus(result.error, 'error');
      }
    } catch (err) {
      setStatus(`Ошибка отключения: ${err.message}`, 'error');
    } finally {
      connectBtn.disabled = false;
    }
  }
});

function updateAddPidDropdown() {
  addPidSelect.innerHTML = '';
  const available = ALL_PIDS.filter((item) => !activeValues.has(item.pid));

  if (available.length === 0) {
    const opt = document.createElement('option');
    opt.textContent = 'Все доступные PID добавлены';
    addPidSelect.appendChild(opt);
    addPidSelect.disabled = true;
    addPidBtn.disabled = true;
    return;
  }

  addPidSelect.disabled = false;
  addPidBtn.disabled = false;

  available.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.pid;
    opt.textContent = `${item.hex} — ${item.name}`;
    addPidSelect.appendChild(opt);
  });
}

function formatRawBadge(item, rawNum) {
  const hexPad = item.bytes * 2;
  const hexStr = '0x' + (rawNum >>> 0).toString(16).toUpperCase().padStart(hexPad, '0');
  return `Raw: ${rawNum}  [${hexStr}]`;
}

function updatePhysicalPreview(item) {
  const inputEl = document.getElementById(`input_${item.pid}`);
  const physEl = document.getElementById(`phys_${item.pid}`);
  if (!inputEl || !physEl) return;

  const rawStr = inputEl.value.trim();
  const physNum = Number(rawStr);

  if (rawStr === '' || !Number.isFinite(physNum) || physNum < item.physMin || physNum > item.physMax) {
    physEl.textContent = `Вне диапазона (${item.physMin}..${item.physMax} ${item.unit})`;
    physEl.classList.add('error');
    return;
  }

  physEl.classList.remove('error');
  const rawVal = item.physToRaw(physNum);
  activeValues.set(item.pid, rawVal);
  physEl.textContent = formatRawBadge(item, rawVal);
}

function updateRangePreview(item) {
  const minEl = document.getElementById(`dyn_min_${item.pid}`);
  const maxEl = document.getElementById(`dyn_max_${item.pid}`);
  const badgeEl = document.getElementById(`dyn_phys_${item.pid}`);
  if (!minEl || !maxEl || !badgeEl) return;

  const minNum = Number(minEl.value.trim());
  const maxNum = Number(maxEl.value.trim());

  if (
    minEl.value.trim() === '' || maxEl.value.trim() === '' ||
    !Number.isInteger(minNum) || !Number.isInteger(maxNum) ||
    minNum < item.min || minNum > item.max ||
    maxNum < item.min || maxNum > item.max
  ) {
    badgeEl.textContent = `Вне диапазона (${item.min}..${item.max})`;
    badgeEl.classList.add('error');
    return;
  }

  if (minNum > maxNum) {
    badgeEl.textContent = 'Min > Max';
    badgeEl.classList.add('error');
    return;
  }

  badgeEl.classList.remove('error');
  badgeEl.textContent = `${item.formatPhysical(minNum)} → ${item.formatPhysical(maxNum)}`;
}

function renderPidCards() {
  pidGrid.innerHTML = '';
  const activeItems = ALL_PIDS.filter((item) => activeValues.has(item.pid));
  pidCounter.textContent = `Активно PID: ${activeItems.length} / ${ALL_PIDS.length}`;

  activeItems.forEach((item) => {
    const rawVal = Number(activeValues.get(item.pid) ?? item.defaultValue);
    const dyn = activeDynamic.get(item.pid) || {
      mode: 0,
      min: rawVal,
      max: Math.min(item.max, rawVal + Math.max(1, Math.round((item.max - item.min) * 0.1))),
      periodMs: 3000
    };
    const isDyn = Number(dyn.mode) > 0;
    const physVal = item.rawToPhys(rawVal);
    const physMinVal = item.rawToPhys(dyn.min);
    const physMaxVal = item.rawToPhys(dyn.max);
    const periodSec = ((Number(dyn.periodMs) || 3000) / 1000).toFixed(1);

    const card = document.createElement('div');
    card.className = 'pid-card';

    card.innerHTML = `
      <div class="card-header">
        <div class="card-title-wrap">
          <div class="card-badges">
            <span class="pid-hex-tag">${item.hex}</span>
            <span class="pid-bits-tag">${item.bits}B</span>
            <span class="pid-name">${item.name}</span>
          </div>
          <span class="hint">Диапазон: ${item.physMin}..${item.physMax} ${item.unit} • ${item.formulaHint}</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <select id="mode_${item.pid}" class="mode-select" title="Режим генерации сигнала на ЭБУ">
            <option value="0" ${Number(dyn.mode) === 0 ? 'selected' : ''}>Static</option>
            <option value="1" ${Number(dyn.mode) === 1 ? 'selected' : ''}>Sweep ⇄</option>
            <option value="2" ${Number(dyn.mode) === 2 ? 'selected' : ''}>Ramp ↗</option>
            <option value="3" ${Number(dyn.mode) === 3 ? 'selected' : ''}>Wave ~</option>
          </select>
          <button type="button" class="remove-btn" data-pid="${item.pid}" title="Убрать PID">×</button>
        </div>
      </div>

      <div id="static_box_${item.pid}" class="input-group" style="${isDyn ? 'display:none;' : ''}">
        <input type="number" id="input_${item.pid}" min="${item.physMin}" max="${item.physMax}" step="${item.physStep}" value="${physVal}">
      </div>

      <div id="dyn_box_${item.pid}" class="dyn-controls" style="${isDyn ? '' : 'display:none;'}">
        <div class="dyn-row" style="display:flex; align-items:center; gap:6px;">
          <input type="number" id="dyn_min_${item.pid}" min="${item.physMin}" max="${item.physMax}" step="${item.physStep}" value="${physMinVal}" title="Min (${item.unit})" style="flex:1; min-width:0;">
          <span style="opacity:0.6;">→</span>
          <input type="number" id="dyn_max_${item.pid}" min="${item.physMin}" max="${item.physMax}" step="${item.physStep}" value="${physMaxVal}" title="Max (${item.unit})" style="flex:1; min-width:0;">
          <input type="number" id="dyn_per_${item.pid}" min="0.1" max="65.5" step="0.1" value="${periodSec}" title="Период, сек" style="width:68px;">
          <span style="font-size:11.5px; opacity:0.7;">с</span>
        </div>
      </div>

      <span id="phys_${item.pid}" class="phys-badge" style="margin-top:6px; display:inline-block;"></span>
    `;

    pidGrid.appendChild(card);

    const modeEl = document.getElementById(`mode_${item.pid}`);
    const staticBox = document.getElementById(`static_box_${item.pid}`);
    const dynBox = document.getElementById(`dyn_box_${item.pid}`);
    const inputEl = document.getElementById(`input_${item.pid}`);
    const minEl = document.getElementById(`dyn_min_${item.pid}`);
    const maxEl = document.getElementById(`dyn_max_${item.pid}`);
    const perEl = document.getElementById(`dyn_per_${item.pid}`);
    const physEl = document.getElementById(`phys_${item.pid}`);

    const syncDynCfg = () => {
      const pMin = Number(minEl.value);
      const pMax = Number(maxEl.value);
      const perSec = parseFloat(String(perEl.value).replace(',', '.'));
      const periodMs = Number.isFinite(perSec) ? Math.round(perSec * 1000) : 3000;

      if (!Number.isFinite(pMin) || !Number.isFinite(pMax) || pMin < item.physMin || pMax > item.physMax) {
        physEl.textContent = `Вне диапазона (${item.physMin}..${item.physMax} ${item.unit})`;
        physEl.classList.add('error');
        return;
      }

      const rMin = item.physToRaw(pMin);
      const rMax = item.physToRaw(pMax);
      activeValues.set(item.pid, rMin);
      activeDynamic.set(item.pid, {
        mode: Number(modeEl.value),
        min: rMin,
        max: rMax,
        periodMs
      });
    };

    modeEl.addEventListener('change', () => {
      const newMode = Number(modeEl.value);
      if (newMode === 0) {
        staticBox.style.display = '';
        dynBox.style.display = 'none';
        activeDynamic.delete(item.pid);
        inputEl.value = minEl.value;
        updatePhysicalPreview(item);
      } else {
        staticBox.style.display = 'none';
        dynBox.style.display = '';
        minEl.value = inputEl.value;
        const curPhys = Number(inputEl.value);
        if (Number(maxEl.value) <= curPhys) {
          maxEl.value = Math.min(item.physMax, Number((curPhys + (item.physMax - item.physMin) * 0.1).toFixed(item.decimals)));
        }
        syncDynCfg();
      }
    });

    inputEl.addEventListener('input', () => updatePhysicalPreview(item));
    minEl.addEventListener('input', syncDynCfg);
    maxEl.addEventListener('input', syncDynCfg);
    perEl.addEventListener('input', syncDynCfg);

    card.querySelector('.remove-btn').addEventListener('click', () => {
      if (activeValues.size <= 1) {
        setStatus('Нельзя удалить последний оставшийся PID!', 'error');
        return;
      }
      activeValues.delete(item.pid);
      activeDynamic.delete(item.pid);
      renderPidCards();
      updateAddPidDropdown();
      setStatus(`Параметр ${item.hex} (${item.name}) убран из списка`);
    });

    if (isDyn) {
      syncDynCfg();
    } else {
      updatePhysicalPreview(item);
    }
  });

  updateAddPidDropdown();
}

// --- Блок Service 03 (Коды неисправностей DTC) ---
function initDtcPresets() {
  dtcPresetSelect.innerHTML = '';
  COMMON_DTCS.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.code;
    opt.textContent = `${item.code} — ${item.desc}`;
    dtcPresetSelect.appendChild(opt);
  });
}

function normalizeDtcCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

function isValidDtcCode(code) {
  return /^[PCBU][0-3][0-9A-F]{3}$/.test(code);
}

function addDtcCode(rawCode) {
  const code = normalizeDtcCode(rawCode);
  if (!isValidDtcCode(code)) {
    setStatus(`Некорректный формат DTC "${rawCode}". Пример: P0300, C0035, B0100, U0100`, 'error');
    return;
  }
  if (activeDtcs.includes(code)) {
    setStatus(`Ошибка ${code} уже есть в списке активных DTC`, 'error');
    return;
  }
  if (activeDtcs.length >= MAX_DTCS) {
    setStatus(`Достигнут лимит ошибок DTC (${MAX_DTCS} шт.)`, 'error');
    return;
  }
  activeDtcs.push(code);
  renderDtcChips();
    if (activeDtcs.length === 1 && autoFfCheckbox && autoFfCheckbox.checked && !freezeFrameState) {
    captureFreezeFrameSnapshot(true);
  } else {
    if (freezeFrameState && !freezeFrameState.dtc && activeDtcs.length > 0) {
      freezeFrameState.dtc = activeDtcs[0];
      renderFreezeFrameSummary();
    }
    setStatus(`Добавлен код ошибки ${code}`);
  }
  setStatus(`Добавлен код ошибки ${code}`);
}

function captureFreezeFrameSnapshot(isAuto = false) {
  const snapshotMap = new Map();

  ALL_PIDS.forEach((item) => {
    if (item.pid === 0x00 || item.pid === 0x02) return;
    if (!activeValues.has(item.pid)) return;

    const dyn = activeDynamic.get(item.pid);
    const rawCandidate = (dyn && Number(dyn.mode) > 0) ? dyn.min : activeValues.get(item.pid);
    const numVal = Number(rawCandidate);

    if (Number.isInteger(numVal) && numVal >= item.min && numVal <= item.max) {
      snapshotMap.set(item.pid, numVal);
    }
  });

  if (snapshotMap.size === 0) {
    if (!isAuto) setStatus('Нет валидных активных PID в Service 01 для снятия снимка', 'error');
    return;
  }

  freezeFrameState = {
    dtc: activeDtcs.length > 0 ? activeDtcs[0] : null,
    pids: snapshotMap
  };

  renderFreezeFrameSummary();
  if (isAuto) {
    setStatus(`Добавлен код ${activeDtcs[0]} и автоматически снят стоп-кадр (${snapshotMap.size} PID)`);
  } else {
    setStatus(`Стоп-кадр (Service 02) зафиксирован: ${snapshotMap.size} PID`, 'success');
  }
}

function clearFreezeFrameSnapshot() {
  freezeFrameState = null;
  renderFreezeFrameSummary();
}

function renderFreezeFrameSummary() {
  if (!ffSummaryList || !ffCounter) return;
  ffSummaryList.innerHTML = '';

  if (!freezeFrameState || freezeFrameState.pids.size === 0) {
    ffCounter.textContent = 'Стоп-кадр: пуст';
    ffSummaryList.innerHTML = '<div class="hint">Стоп-кадр не записан (Service 02 вернёт NO DATA). Нажмите «Снять снимок» или добавьте код ошибки DTC.</div>';
    return;
  }

  const totalCount = freezeFrameState.pids.size + (freezeFrameState.dtc ? 1 : 0);
  ffCounter.textContent = `Стоп-кадр: ${totalCount} PID${freezeFrameState.dtc ? ` (${freezeFrameState.dtc})` : ''}`;

  // Плашка причины сбоя (PID 0x02)
  const dtcChip = document.createElement('div');
  dtcChip.className = 'dtc-chip';
  dtcChip.style.borderColor = '#0284c7';
  dtcChip.style.color = '#38bdf8';
  dtcChip.innerHTML = `<span>PID 0x02 DTC: <b>${freezeFrameState.dtc || '0000 (Нет)'}</b></span>`;
  ffSummaryList.appendChild(dtcChip);

  // Плашки зафиксированных параметров
  freezeFrameState.pids.forEach((rawVal, pidNum) => {
    const item = ALL_PIDS.find((p) => p.pid === pidNum);
    if (!item) return;

    const chip = document.createElement('div');
    chip.className = 'dtc-chip';
    chip.style.borderColor = 'var(--border-color, #2a3241)';
    chip.style.color = 'inherit';
    chip.innerHTML = `<span style="opacity:0.75;">${item.hex}</span> <span>${item.formatPhysical(rawVal)}</span>`;
    ffSummaryList.appendChild(chip);
  });
}

if (captureFfBtn) {
  captureFfBtn.addEventListener('click', () => captureFreezeFrameSnapshot(false));
}

if (clearFfBtn) {
  clearFfBtn.addEventListener('click', () => {
    clearFreezeFrameSnapshot();
    setStatus('Стоп-кадр (Service 02) очищен');
  });
}

addPresetDtcBtn.addEventListener('click', () => {
  addDtcCode(dtcPresetSelect.value);
});

addCustomDtcBtn.addEventListener('click', () => {
  addDtcCode(dtcCustomInput.value);
  dtcCustomInput.value = '';
});

dtcCustomInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addDtcCode(dtcCustomInput.value);
    dtcCustomInput.value = '';
  }
});

clearDtcBtn.addEventListener('click', () => {
  activeDtcs.length = 0;
  renderDtcChips();
  clearFreezeFrameSnapshot();
  setStatus('Список кодов неисправностей DTC очищен');
});

// --- Блок Service 09 (Vehicle Information) ---
function updateS09Counter() {
  if (!s09Counter) return;
  let activeCount = 0;
  s09State.forEach((st) => {
    if (st.enabled) activeCount++;
  });
  s09Counter.textContent = `Активно PID: ${activeCount} / ${ALL_S09_PIDS.length}`;
}

function updateS09LenBadge(item) {
  const inputEl = document.getElementById(`s09_input_${item.pid}`);
  const badgeEl = document.getElementById(`s09_badge_${item.pid}`);
  if (!inputEl || !badgeEl) return;

  const val = inputEl.value;
  if (item.type === 'hex') {
    const cleanLen = val.replace(/\s+/g, '').length;
    badgeEl.textContent = `${cleanLen}/${item.bytes * 2} HEX`;
  } else {
    badgeEl.textContent = `${val.length}/${item.bytes} Б`;
  }
}

function renderS09Cards() {
  if (!s09Grid) return;
  s09Grid.innerHTML = '';

  ALL_S09_PIDS.forEach((item) => {
    const st = s09State.get(item.pid);
    const card = document.createElement('div');
    card.className = `pid-card${st.enabled ? '' : ' disabled-card'}`;

    card.innerHTML = `
      <div class="card-header">
        <div class="card-title-wrap">
          <div class="card-badges">
            <span class="pid-hex-tag">${item.hex}</span>
            <span class="pid-bits-tag">${item.bytes} BYTES • ${item.type.toUpperCase()}</span>
            <span class="pid-name">${item.name}</span>
          </div>
          <span class="hint">${item.hint}</span>
        </div>
        <div class="s09-card-controls">
          <label class="s09-toggle" title="Включить PID в пакет">
            <input type="checkbox" id="s09_chk_${item.pid}" ${st.enabled ? 'checked' : ''}>
            Активен
          </label>
        </div>
      </div>
      <div class="input-group">
        <input type="text"
               id="s09_input_${item.pid}"
               class="s09-input"
               maxlength="${item.type === 'hex' ? item.bytes * 2 : item.bytes}"
               value="${st.value}"
               ${st.enabled ? '' : 'disabled'}>
        <span id="s09_badge_${item.pid}" class="s09-len-badge"></span>
      </div>
    `;

    s09Grid.appendChild(card);

    const chkEl = document.getElementById(`s09_chk_${item.pid}`);
    const inputEl = document.getElementById(`s09_input_${item.pid}`);

    chkEl.addEventListener('change', () => {
      st.enabled = chkEl.checked;
      inputEl.disabled = !st.enabled;
      card.classList.toggle('disabled-card', !st.enabled);
      updateS09Counter();
    });

    inputEl.addEventListener('input', () => {
      st.value = inputEl.value;
      inputEl.classList.remove('invalid');
      updateS09LenBadge(item);
    });

    updateS09LenBadge(item);
  });

  updateS09Counter();
}

addPidBtn.addEventListener('click', () => {
  const pidNum = Number(addPidSelect.value);
  const item = ALL_PIDS.find((p) => p.pid === pidNum);
  if (!item) return;

  activeValues.set(item.pid, item.defaultValue);
  activeDynamic.set(item.pid, getDefaultDynamic(item, item.defaultValue));
  renderPidCards();
  setStatus(`Добавлен параметр ${item.hex} — ${item.name}`);
});

resetPidsBtn.addEventListener('click', () => {
  initDefaultPids();
  renderPidCards();
  setStatus('Восстановлен базовый набор параметров Service 01 (12 PID)');
});

function captureFreezeFrameSnapshot(isAuto = false) {
  const snapshotMap = new Map();

  ALL_PIDS.forEach((item) => {
    if (item.pid === 0x00 || item.pid === 0x02) return;
    if (!activeValues.has(item.pid)) return;

    const dyn = activeDynamic.get(item.pid);
    const rawVal = (dyn && dyn.mode > 0) ? Number(dyn.min) : Number(activeValues.get(item.pid));
    if (Number.isInteger(rawVal) && rawVal >= item.min && rawVal <= item.max) {
      snapshotMap.set(item.pid, rawVal);
    }
  });

  if (snapshotMap.size === 0) {
    if (!isAuto) setStatus('Нет валидных активных PID в Service 01 для снятия снимка', 'error');
    return;
  }

  freezeFrameState = {
    dtc: activeDtcs.length > 0 ? activeDtcs[0] : null,
    pids: snapshotMap
  };

    renderFreezeFrameSummary();
  setStatus(
    isAuto
      ? `Добавлен код ${activeDtcs[0]} и автоматически снят стоп-кадр (${snapshotMap.size} PID)`
      : `Стоп-кадр (Service 02) зафиксирован: ${snapshotMap.size} PID`,
    'success'
  );
}

function clearFreezeFrameSnapshot() {
  freezeFrameState = null;
  renderFreezeFrameSummary();
}

function renderFreezeFrameSummary() {
  if (!ffSummaryList || !ffCounter) return;
  ffSummaryList.innerHTML = '';

  if (!freezeFrameState || freezeFrameState.pids.size === 0) {
    ffCounter.textContent = 'Стоп-кадр: пуст';
    ffSummaryList.innerHTML = '<span class="hint" style="font-size: 12px;">Стоп-кадр не записан (Service 02 вернёт NO DATA). Нажмите «Снять снимок» или добавьте код ошибки DTC.</span>';
    return;
  }

  const totalCount = freezeFrameState.pids.size + (freezeFrameState.dtc ? 1 : 0);
  ffCounter.textContent = `Стоп-кадр: ${totalCount} PID${freezeFrameState.dtc ? ` (${freezeFrameState.dtc})` : ''}`;

  const dtcChip = document.createElement('div');
  dtcChip.className = 'ff-chip ff-dtc-trigger';
  dtcChip.innerHTML = `<span>PID 0x02 DTC: <b>${freezeFrameState.dtc || '0000 (Нет)'}</b></span>`;
  ffSummaryList.appendChild(dtcChip);

  freezeFrameState.pids.forEach((rawVal, pidNum) => {
    const item = ALL_PIDS.find((p) => p.pid === pidNum);
    if (!item) return;

    const chip = document.createElement('div');
    chip.className = 'ff-chip';
    chip.innerHTML = `<span style="opacity:0.75;">${item.hex}</span> <span>${item.formatPhysical(rawVal)}</span>`;
    ffSummaryList.appendChild(chip);
  });
}

if (captureFfBtn) captureFfBtn.addEventListener('click', () => captureFreezeFrameSnapshot(false));
if (clearFfBtn) {
  clearFfBtn.addEventListener('click', () => {
    clearFreezeFrameSnapshot();
    setStatus('Стоп-кадр (Service 02) очищен');
  });

}
function updateS09Counter() {
  if (!s09Counter) return;
  let activeCount = 0;
  s09State.forEach((st) => { if (st.enabled) activeCount++; });
  s09Counter.textContent = `Активно PID: ${activeCount} / ${ALL_S09_PIDS.length}`;
}

function updateS09LenBadge(item) {
  const inputEl = document.getElementById(`s09_input_${item.pid}`);
  const badgeEl = document.getElementById(`s09_badge_${item.pid}`);
  if (!inputEl || !badgeEl) return;
  const val = inputEl.value;
  badgeEl.textContent = item.type === 'hex'
    ? `${val.replace(/\s+/g, '').length}/${item.bytes * 2} HEX`
    : `${val.length}/${item.bytes} Б`;
}

function renderS09Cards() {
  if (!s09Grid) return;
  s09Grid.innerHTML = '';

  ALL_S09_PIDS.forEach((item) => {
    const st = s09State.get(item.pid);
    const card = document.createElement('div');
    card.className = `pid-card${st.enabled ? '' : ' disabled-card'}`;

    card.innerHTML = `
      <div class="card-header">
        <div class="card-title-wrap">
          <div class="card-badges">
            <span class="pid-hex-tag">${item.hex}</span>
            <span class="pid-bits-tag">${item.bytes} BYTES • ${item.type.toUpperCase()}</span>
            <span class="pid-name">${item.name}</span>
          </div>
          <span class="hint">${item.hint}</span>
        </div>
        <div class="s09-card-controls">
          <label class="s09-toggle" title="Включить PID в пакет">
            <input type="checkbox" id="s09_chk_${item.pid}" ${st.enabled ? 'checked' : ''}>
            Активен
          </label>
        </div>
      </div>
      <div class="input-group">
        <input type="text"
               id="s09_input_${item.pid}"
               maxlength="${item.type === 'hex' ? item.bytes * 2 : item.bytes}"
               class="s09-input"
               value="${st.value}"
               ${st.enabled ? '' : 'disabled'}>
        <span id="s09_badge_${item.pid}" class="s09-len-badge"></span>
      </div>
    `;

    s09Grid.appendChild(card);

    const chkEl = document.getElementById(`s09_chk_${item.pid}`);
    const inputEl = document.getElementById(`s09_input_${item.pid}`);

    chkEl.addEventListener('change', () => {
      st.enabled = chkEl.checked;
      inputEl.disabled = !st.enabled;
      card.classList.toggle('disabled-card', !st.enabled);
      updateS09Counter();
    });

      st.value = inputEl.value;
    inputEl.addEventListener('input', () => {
      inputEl.classList.remove('invalid');
      updateS09LenBadge(item);
    });

    updateS09LenBadge(item);
  });

  updateS09Counter();
}

function updateS05Counter() {
  if (!s05Counter) return;
  const enabled = !s05EnableCheckbox || s05EnableCheckbox.checked;
  if (!enabled) {
    s05Counter.textContent = 'Service 05: выключен';
    return;
  }
  const b1s1Cnt = s05Values.get(0x01)?.size || 0;
  const b1s2Cnt = s05Values.get(0x02)?.size || 0;
  s05Counter.textContent = `B1S1: ${b1s1Cnt} TID • B1S2: ${b1s2Cnt} TID`;
}

function initS05Selector() {
  if (!s05SensorSelect) return;
  s05SensorSelect.innerHTML = '';
  ALL_S05_SENSORS.forEach((sensor) => {
    const opt = document.createElement('option');
    opt.value = sensor.id;
    opt.textContent = `${sensor.hex} — ${sensor.name}`;
    s05SensorSelect.appendChild(opt);
  });
}

function renderS05Cards() {
  if (!s05Grid || !s05SensorSelect) return;
  const sensorId = Number(s05SensorSelect.value) || 0x01;
  const tidMap = s05Values.get(sensorId) || new Map();
  const isEnabled = !s05EnableCheckbox || s05EnableCheckbox.checked;

  s05Grid.innerHTML = '';

  ALL_S05_TIDS.forEach((item) => {
    const rawVal = tidMap.has(item.tid) ? tidMap.get(item.tid) : (sensorId === 0x01 ? item.defaultB1S1 : item.defaultB1S2);
    const physVal = item.rawToPhys(rawVal);

    const card = document.createElement('div');
    card.className = `pid-card${isEnabled ? '' : ' disabled-card'}`;

    card.innerHTML = `
      <div class="card-header">
        <div class="card-title-wrap">
          <div class="card-badges">
            <span class="pid-hex-tag">${item.hex}</span>
            <span class="pid-bits-tag">O2 ${sensorId === 0x01 ? 'B1S1' : 'B1S2'}</span>
            <span class="pid-name">${item.name}</span>
          </div>
          <span class="hint">Диапазон: ${item.physMin}..${item.physMax} ${item.unit} • ${item.formulaHint}</span>
        </div>
      </div>
      <div class="input-group">
        <input type="number"
               id="s05_input_${item.tid}"
               min="${item.physMin}"
               max="${item.physMax}"
               step="${item.step}"
               value="${physVal}"
               ${isEnabled ? '' : 'disabled'}>
      </div>
      <span id="s05_badge_${item.tid}" class="phys-badge" style="margin-top:6px; display:inline-block;"></span>
    `;

    s05Grid.appendChild(card);

    const inputEl = document.getElementById(`s05_input_${item.tid}`);
    const badgeEl = document.getElementById(`s05_badge_${item.tid}`);

    const updateBadge = () => {
      const str = inputEl.value.trim().replace(',', '.');
      const num = Number(str);
      if (str === '' || !Number.isFinite(num) || num < item.physMin || num > item.physMax) {
        badgeEl.textContent = `Вне диапазона (${item.physMin}..${item.physMax} ${item.unit})`;
        badgeEl.classList.add('error');
        return;
      }
      badgeEl.classList.remove('error');
      const r = item.physToRaw(num);
      tidMap.set(item.tid, r);
      const hexStr = '0x' + r.toString(16).toUpperCase().padStart(2, '0');
      badgeEl.textContent = `Raw: ${r}  [${hexStr}]`;
    };

    inputEl.addEventListener('input', updateBadge);
    updateBadge();
  });

  updateS05Counter();
}

if (s05SensorSelect) s05SensorSelect.addEventListener('change', renderS05Cards);
if (s05EnableCheckbox) s05EnableCheckbox.addEventListener('change', renderS05Cards);
if (resetS05Btn) {
  resetS05Btn.addEventListener('click', () => {
    const sensorId = Number(s05SensorSelect?.value) || 0x01;
    initDefaultService05(sensorId);
    renderS05Cards();
    setStatus(`Значения Service 05 для датчика 0x0${sensorId} сброшены по умолчанию`);
  });
}

function formatS06Physical(uasid, rawVal) {
  const spec = ALL_S06_UAS[uasid];
  if (!spec) return `${rawVal} raw`;
  const phys = (Number(rawVal) * spec.scale).toFixed(spec.decimals);
  return `${phys} ${spec.unit}`;
}

function initS06PresetDropdown() {
  if (!addS06PresetSelect) return;
  addS06PresetSelect.innerHTML = '';
  ALL_S06_PRESETS.forEach((p, idx) => {
    const midHex = '0x' + p.mid.toString(16).toUpperCase().padStart(2, '0');
    const tidHex = '0x' + p.tid.toString(16).toUpperCase().padStart(2, '0');
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = `MID ${midHex} / TID ${tidHex} — ${p.name}`;
    addS06PresetSelect.appendChild(opt);
  });
}

function updateS06Counter() {
  if (!s06Counter) return;
  const enabled = !s06EnableCheckbox || s06EnableCheckbox.checked;
  s06Counter.textContent = enabled
    ? `Активно тестов: ${activeS06Tests.length} / ${MAX_S06_TESTS}`
    : 'Service 06: выключен';
}

function renderS06Cards() {
  if (!s06Grid) return;
  const isEnabled = !s06EnableCheckbox || s06EnableCheckbox.checked;
  s06Grid.innerHTML = '';

  activeS06Tests.forEach((t, idx) => {
    const midHex = '0x' + t.mid.toString(16).toUpperCase().padStart(2, '0');
    const tidHex = '0x' + t.tid.toString(16).toUpperCase().padStart(2, '0');
    const uasHex = '0x' + t.uasid.toString(16).toUpperCase().padStart(2, '0');

    const card = document.createElement('div');
    card.className = `pid-card${isEnabled ? '' : ' disabled-card'}`;

    card.innerHTML = `
      <div class="card-header">
        <div class="card-title-wrap">
          <div class="card-badges">
            <span class="pid-hex-tag">MID ${midHex}</span>
            <span class="pid-bits-tag">TID ${tidHex} • UAS ${uasHex}</span>
            <span class="pid-name">${t.name}</span>
          </div>
          <span class="hint">Поля (uint16 raw 0..65535): Value / MinLimit / MaxLimit</span>
        </div>
        <button type="button" class="remove-btn" title="Удалить тест">×</button>
      </div>

      <div class="dyn-row" style="display:flex; align-items:center; gap:6px; margin-top:4px;">
        <input type="number" id="s06_val_${idx}" min="0" max="65535" step="1" value="${t.val}" title="Test Value (raw)" ${isEnabled ? '' : 'disabled'} style="flex:1; min-width:0;">
        <span style="opacity:0.55; font-size:11px;">[</span>
        <input type="number" id="s06_min_${idx}" min="0" max="65535" step="1" value="${t.min}" title="Min Limit (raw)" ${isEnabled ? '' : 'disabled'} style="flex:1; min-width:0;">
        <span style="opacity:0.55;">..</span>
        <input type="number" id="s06_max_${idx}" min="0" max="65535" step="1" value="${t.max}" title="Max Limit (raw)" ${isEnabled ? '' : 'disabled'} style="flex:1; min-width:0;">
        <span style="opacity:0.55; font-size:11px;">]</span>
      </div>

      <span id="s06_badge_${idx}" class="phys-badge" style="margin-top:6px; display:inline-block;"></span>
    `;

    s06Grid.appendChild(card);

    const valEl = document.getElementById(`s06_val_${idx}`);
    const minEl = document.getElementById(`s06_min_${idx}`);
    const maxEl = document.getElementById(`s06_max_${idx}`);
    const badgeEl = document.getElementById(`s06_badge_${idx}`);

    const syncTest = () => {
      const v = Number(valEl.value);
      const mn = Number(minEl.value);
      const mx = Number(maxEl.value);

      if (!Number.isInteger(v) || v < 0 || v > 65535 ||
          !Number.isInteger(mn) || mn < 0 || mn > 65535 ||
          !Number.isInteger(mx) || mx < 0 || mx > 65535) {
        badgeEl.textContent = 'Ошибка: допустимо 0..65535';
        badgeEl.classList.add('error');
        return;
      }

      t.val = v;
      t.min = mn;
      t.max = mx;

      const isPass = (v >= mn && v <= mx);
      badgeEl.classList.toggle('error', !isPass);
      badgeEl.textContent = `${isPass ? '✅ PASS' : '❌ FAIL'}: ${formatS06Physical(t.uasid, v)}  (${formatS06Physical(t.uasid, mn)} .. ${formatS06Physical(t.uasid, mx)})`;
    };

    valEl.addEventListener('input', syncTest);
    minEl.addEventListener('input', syncTest);
    maxEl.addEventListener('input', syncTest);

    card.querySelector('.remove-btn').addEventListener('click', () => {
      activeS06Tests.splice(idx, 1);
      renderS06Cards();
    });

    syncTest();
  });

  updateS06Counter();
}

if (s06EnableCheckbox) s06EnableCheckbox.addEventListener('change', renderS06Cards);
if (addS06PresetBtn) {
  addS06PresetBtn.addEventListener('click', () => {
    if (activeS06Tests.length >= MAX_S06_TESTS) {
      setStatus(`Достигнут лимит тестов Service 06 (${MAX_S06_TESTS} шт.)`, 'error');
      return;
    }
    const p = ALL_S06_PRESETS[Number(addS06PresetSelect.value) || 0];
    if (!p) return;
    if (activeS06Tests.some((t) => t.mid === p.mid && t.tid === p.tid)) {
      setStatus(`Тест MID 0x${p.mid.toString(16).toUpperCase()} / TID 0x${p.tid.toString(16).toUpperCase()} уже добавлен`, 'error');
      return;
    }
    activeS06Tests.push({
      mid: p.mid,
      tid: p.tid,
      uasid: p.uasid,
      val: p.defaultVal,
      min: p.defaultMin,
      max: p.defaultMax,
      name: p.name
    });
    renderS06Cards();
    setStatus(`Добавлен тест Service 06: ${p.name}`);
  });
}
if (resetS06Btn) {
  resetS06Btn.addEventListener('click', () => {
    initDefaultService06();
    renderS06Cards();
    setStatus('Список тестов Service 06 восстановлен по умолчанию');
  });
}

// Сбор полной конфигурации: автомобиль + значения PID (пересчёт из физических единиц в сырые SAE J1979)
function validateAndCollectSettings() {
  const pids = {};
  const dynamic = {};
  const activeItems = ALL_PIDS.filter((item) => activeValues.has(item.pid));

  for (const item of activeItems) {
    const dynCfg = activeDynamic.get(item.pid);

    if (dynCfg && dynCfg.mode > 0) {
      const minEl = document.getElementById(`dyn_min_${item.pid}`);
      const maxEl = document.getElementById(`dyn_max_${item.pid}`);
      const perEl = document.getElementById(`dyn_per_${item.pid}`);

      const minStr = minEl.value.trim().replace(',', '.');
      const maxStr = maxEl.value.trim().replace(',', '.');
      const physMinVal = Number(minStr);
      const physMaxVal = Number(maxStr);
      const periodMs = Math.round((parseFloat(String(perEl.value).replace(',', '.')) || 0) * 1000);

      if (
        minStr === '' || !Number.isFinite(physMinVal) || physMinVal < item.physMin || physMinVal > item.physMax ||
        maxStr === '' || !Number.isFinite(physMaxVal) || physMaxVal < item.physMin || physMaxVal > item.physMax
      ) {
        throw new Error(
          `Ошибка диапазона Min/Max в "${item.name} (${item.hex})" (допустимо ${item.physMin}..${item.physMax} ${item.unit})`
        );
      }
      if (periodMs < 100 || periodMs > 65535) {
        throw new Error(`Период в "${item.name} (${item.hex})" должен быть от 0.1 до 65.5 сек`);
      }

      const rawMin = item.physToRaw(physMinVal);
      const rawMax = item.physToRaw(physMaxVal);

      pids[item.key] = rawMin;
      dynamic[item.key] = {
        mode: dynCfg.mode,
        min: rawMin,
        max: rawMax,
        periodMs
      };
    } else {
      const inputEl = document.getElementById(`input_${item.pid}`);
      inputEl.classList.remove('invalid');

      const rawStr = inputEl.value.trim().replace(',', '.');
      const physNum = Number(rawStr);

      if (rawStr === '' || !Number.isFinite(physNum) || physNum < item.physMin || physNum > item.physMax) {
        inputEl.classList.add('invalid');
        throw new Error(
          `Ошибка в поле "${item.name} (${item.hex})": введите значение от ${item.physMin} до ${item.physMax} ${item.unit}`
        );
      }

      pids[item.key] = item.physToRaw(physNum);
    }
  }

  // Сбор и валидация Service 09 (Vehicle Information)
  const service09 = {};
  for (const item of ALL_S09_PIDS) {
    const st = s09State.get(item.pid);
    const inputEl = document.getElementById(`s09_input_${item.pid}`);
    if (inputEl) inputEl.classList.remove('invalid');
    if (!st || !st.enabled) continue;

    const val = inputEl ? inputEl.value : st.value;
    if (item.type === 'hex') {
      const compact = val.replace(/\s+/g, '');
      if (!/^[0-9a-fA-F]+$/.test(compact) || compact.length !== item.bytes * 2) {
        if (inputEl) inputEl.classList.add('invalid');
        throw new Error(`Service 09 (${item.hex} ${item.name}): введите ровно ${item.bytes * 2} HEX-символов (0–9, A–F)`);
      }
      service09[item.key] = compact.toUpperCase();
    } else {
      if (!/^[\x20-\x7E]*$/.test(val) || val.length > item.bytes) {
        if (inputEl) inputEl.classList.add('invalid');
        throw new Error(`Service 09 (${item.hex} ${item.name}): допускаются только печатные ASCII-символы (до ${item.bytes} байт)`);
      }
      service09[item.key] = val;
    }
  }

  // Сбор Service 02 (Freeze Frame)
  let freezeFrame = null;
  if (freezeFrameState && freezeFrameState.pids.size > 0) {
    const ffPidsObj = {};
    freezeFrameState.pids.forEach((val, pidNum) => {
      const item = ALL_PIDS.find((p) => p.pid === pidNum);
      if (item) ffPidsObj[item.key] = val;
    });
    freezeFrame = {
      dtc: freezeFrameState.dtc || (activeDtcs[0] || null),
      pids: ffPidsObj
    };
  }

  const service05 = {};
  if (!s05EnableCheckbox || s05EnableCheckbox.checked) {
    ALL_S05_SENSORS.forEach((sensor) => {
      const tidMap = s05Values.get(sensor.id);
      if (!tidMap || tidMap.size === 0) return;

      const sensorObj = {};
      ALL_S05_TIDS.forEach((item) => {
        if (tidMap.has(item.tid)) {
          sensorObj[item.key] = tidMap.get(item.tid);
        }
      });
      if (Object.keys(sensorObj).length > 0) {
        service05[sensor.hex] = sensorObj;
      }
    });
  }

  const service06 = (!s06EnableCheckbox || s06EnableCheckbox.checked)
  ? activeS06Tests.map((t) => ({
      mid: t.mid,
      tid: t.tid,
      uasid: t.uasid,
      val: Number(t.val) & 0xFFFF,
      min: Number(t.min) & 0xFFFF,
      max: Number(t.max) & 0xFFFF,
      name: t.name
    }))
  : [];

  const makeCode = Number(makeSelect.value);
  const vehicleObj = VEHICLES.find((v) => v.code === makeCode);

  return {
    vehicle: {
      makeCode,
      makeName: vehicleObj ? vehicleObj.make : 'Unknown',
      model: modelSelect.value
    },
    pids,
    dynamic,
    dtcs: [...activeDtcs],
    service09,
    freezeFrame,
    service05,
    pendingDtcs: [...pendingDtcs],
    permanentDtcs: [...permanentDtcs],
    service06
  };
}

// Загрузка конфигурации из JSON или ЭБУ
function applySettings(loadedData) {
  if (loadedData.vehicle && loadedData.vehicle.makeCode !== undefined) {
    const code = Number(loadedData.vehicle.makeCode);
    const exists = VEHICLES.some((v) => v.code === code);
    if (exists) {
      makeSelect.value = code;
      populateModelsForMake(code, loadedData.vehicle.model);
    }
  }

    const pidSource = loadedData.pids ? loadedData.pids : loadedData;
  const dynSource = loadedData.dynamic || {};
  const newMap = new Map();
  const newDynMap = new Map();

  // Нормализуем ключи (поддерживает "pid = 0x0C" и "0x0C")
  const parsedByNum = new Map();
  for (const [rawKey, val] of Object.entries(pidSource)) {
    const match = String(rawKey).match(/0x([0-9a-fA-F]+)/);
    if (match) parsedByNum.set(parseInt(match[1], 16), val);
  }

  const parsedDynByNum = new Map();
  for (const [rawKey, dynObj] of Object.entries(dynSource)) {
    const match = String(rawKey).match(/0x([0-9a-fA-F]+)/);
    if (match && dynObj && Number(dynObj.mode) > 0) {
      parsedDynByNum.set(parseInt(match[1], 16), dynObj);
    }
  }

  for (const item of ALL_PIDS) {
    let val = undefined;
    if (pidSource[item.key] !== undefined) val = pidSource[item.key];
    else if (parsedByNum.has(item.pid)) val = parsedByNum.get(item.pid);

    if (val !== undefined) {
      newMap.set(item.pid, val);

      const d = dynSource[item.key] || parsedDynByNum.get(item.pid);
      if (d && Number(d.mode) > 0) {
        newDynMap.set(item.pid, {
          mode: Number(d.mode),
          min: Number(d.min ?? val),
          max: Number(d.max ?? val),
          periodMs: Number(d.periodMs ?? 3000)
        });
      }
    }
  }

  if (newMap.size === 0) {
    throw new Error('В выбранном файле не найдено ни одного известного PID из Service 01');
  }

  activeValues.clear();
  activeDynamic.clear();
  newMap.forEach((val, pid) => activeValues.set(pid, val));
  newDynMap.forEach((cfg, pid) => activeDynamic.set(pid, cfg));
  renderPidCards();

  // Восстановление списка ошибок DTC (Service 03)
  activeDtcs.length = 0;
  if (Array.isArray(loadedData.dtcs)) {
    loadedData.dtcs.slice(0, MAX_DTCS).forEach((rawCode) => {
      const code = normalizeDtcCode(rawCode);
      if (isValidDtcCode(code) && !activeDtcs.includes(code)) {
        activeDtcs.push(code);
      }
    });
  }
  renderDtcChips();

  // Восстановление Service 09 (Vehicle Information)
  const s09Source = loadedData.service09 || {};
  ALL_S09_PIDS.forEach((item) => {
    if (s09Source[item.key] !== undefined) {
      s09State.set(item.pid, {
        enabled: true,
        value: String(s09Source[item.key]).trimEnd()
      });
    } else if (loadedData.service09 !== undefined) {
      const prev = s09State.get(item.pid);
      s09State.set(item.pid, {
        enabled: false,
        value: prev ? prev.value : item.defaultValue.trimEnd()
      });
    }
  });
  renderS09Cards();
  // Восстановление Service 02 (Freeze Frame)
  if (loadedData.freezeFrame && loadedData.freezeFrame.pids) {
    const restoredMap = new Map();
    for (const item of ALL_PIDS) {
      if (loadedData.freezeFrame.pids[item.key] !== undefined) {
        restoredMap.set(item.pid, Number(loadedData.freezeFrame.pids[item.key]));
      }
    }
    freezeFrameState = restoredMap.size > 0
      ? { dtc: loadedData.freezeFrame.dtc || null, pids: restoredMap }
      : null;
  } else {
    freezeFrameState = null;
  }
  // Восстановление Service 05 (Oxygen sensors)
  if (loadedData.service05 && Object.keys(loadedData.service05).length > 0) {
  if (s05EnableCheckbox) s05EnableCheckbox.checked = true;
  ALL_S05_SENSORS.forEach((sensor) => {
    const src = loadedData.service05[sensor.hex];
    if (!src) return;
    const tidMap = s05Values.get(sensor.id) || new Map();
    ALL_S05_TIDS.forEach((item) => {
      if (src[item.key] !== undefined) {
        tidMap.set(item.tid, Number(src[item.key]) & 0xFF);
      }
    });
    s05Values.set(sensor.id, tidMap);
  });
  } else if (loadedData.service05 !== undefined) {
    if (s05EnableCheckbox) s05EnableCheckbox.checked = false;
  }

  // Восстановление Service 07 (Pending DTCs)
  pendingDtcs.length = 0;
  if (Array.isArray(loadedData.pendingDtcs)) {
    loadedData.pendingDtcs.slice(0, MAX_DTCS).forEach((c) => pendingDtcs.push(String(c).toUpperCase()));
  }
  renderPendingDtcChips();
  if (pendingDtcs.length > 0 && document.getElementById('service07Accordion')) {
    document.getElementById('service07Accordion').open = true;
  }
  // Восстановление Service 0A (Permanent DTCs)
  permanentDtcs.length = 0;
  if (Array.isArray(loadedData.permanentDtcs)) {
    loadedData.permanentDtcs.slice(0, MAX_DTCS).forEach((c) => permanentDtcs.push(String(c).toUpperCase()));
  }
  renderPermDtcChips();
  if (permanentDtcs.length > 0 && document.getElementById('service0AAccordion')) {
    document.getElementById('service0AAccordion').open = true;
  }

  if (Array.isArray(loadedData.service06)) {
  if (s06EnableCheckbox) s06EnableCheckbox.checked = loadedData.service06.length > 0;
  activeS06Tests = loadedData.service06.slice(0, MAX_S06_TESTS).map((t) => ({
    mid: Number(t.mid) & 0xFF,
    tid: Number(t.tid) & 0xFF,
    uasid: Number(t.uasid) & 0xFF,
    val: Number(t.val) & 0xFFFF,
    min: Number(t.min) & 0xFFFF,
    max: Number(t.max) & 0xFFFF,
    name: t.name || `MID 0x${Number(t.mid).toString(16).toUpperCase().padStart(2, '0')} / TID 0x${Number(t.tid).toString(16).toUpperCase().padStart(2, '0')}`
    }));
  }

  renderS05Cards();
  renderS06Cards();
  renderPidCards();
  renderFreezeFrameSummary();
}

function setTransferButtonsDisabled(state) {
  loadJsonBtn.disabled = state;
  saveJsonBtn.disabled = state;
  if (previewBinBtn) previewBinBtn.disabled = state;
  if (saveBinBtn) saveBinBtn.disabled = state;
  fetchEcuBtn.disabled = state || !isConnected;
  sendBtn.disabled = state || !isConnected;
  connectBtn.disabled = state;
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
    setStatus(`Ошибка поиска портов: ${err.message}`, 'error');
  }
}

window.api.onProgress((percent) => {
  setProgress(percent);
  setStatus(`Передача бинарных данных: ${percent}%`);
});

loadJsonBtn.addEventListener('click', async () => {
  setTransferButtonsDisabled(true);
  setStatus('Выбор файла конфигурации...');

  try {
    const result = await window.api.loadJson();
    if (result.success) {
      applySettings(result.settings);
      activeUidHex = null;
      validateAndCollectSettings();
      setStatus(`Настройки загружены из: ${result.filePath}`, 'success');
    } else if (result.canceled) {
      setStatus('Загрузка отменена');
    } else {
      setStatus(result.error, 'error');
    }
  } catch (err) {
    setStatus(err.message, 'error');
  } finally {
    setTransferButtonsDisabled(false);
  }
});

saveJsonBtn.addEventListener('click', async () => {
  try {
    const settings = validateAndCollectSettings();

    setTransferButtonsDisabled(true);
    setStatus('Выбор файла для сохранения...');

    const result = await window.api.saveJson(settings);

    if (result.success) {
      setStatus(`JSON успешно сохранен: ${result.filePath}`, 'success');
    } else if (result.canceled) {
      setStatus('Сохранение отменено');
    } else {
      setStatus(`Ошибка сохранения: ${result.error}`, 'error');
    }
  } catch (err) {
    setStatus(err.message, 'error');
  } finally {
    setTransferButtonsDisabled(false);
  }
});

if (saveBinBtn) {
  saveBinBtn.addEventListener('click', async () => {
    try {
      const settings = validateAndCollectSettings();

      setTransferButtonsDisabled(true);
      setStatus('Сборка бинарного файла...');

      const result = await window.api.saveBin(settings);

      if (result.success) {
        setStatus(`BIN успешно сохранен (${result.byteLength} байт): ${result.filePath}`, 'success');
      } else if (result.canceled) {
        setStatus('Сохранение BIN отменено');
      } else {
        setStatus(`Ошибка сохранения BIN: ${result.error}`, 'error');
      }
    } catch (err) {
      setStatus(err.message, 'error');
    } finally {
      setTransferButtonsDisabled(false);
    }
  });
}

function toHexLine(bytesArr) {
  return bytesArr.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

let lastRawHexDump = '';

if (previewBinBtn) {
  previewBinBtn.addEventListener('click', async () => {
    try {
      const settings = validateAndCollectSettings();
      const result = await window.api.previewBin(settings);

      if (!result.success) {
        setStatus(`Ошибка предпросмотра: ${result.error}`, 'error');
        return;
      }

      const bytes = result.bytes;
      lastRawHexDump = toHexLine(bytes);
      hexModalTitle.textContent = `HEX-структура файла (всего ${result.totalLength} байт)`;

      const headerBytes = bytes.slice(0, 11);
      const serviceByte = headerBytes[9];
      const pidCount = headerBytes[10];
      const isDynamicV2 = serviceByte === 0x81;

      const sections = []; // { service: number, lines: string[] }

      // Service 01 (Live Data)
      const s01Lines = [`<b>Service 01 — Live Data (${pidCount} PID, ${isDynamicV2 ? 'V2 Dynamic' : 'V1 Static'}):</b>`];
      let offset = 11;
      for (let i = 0; i < pidCount && offset < bytes.length; i++) {
        const pidVal = (bytes[offset] << 8) | bytes[offset + 1];
        const len = bytes[offset + 2];
        const recLen = isDynamicV2 ? (6 + len * 2) : (3 + len);
        const record = bytes.slice(offset, offset + recLen);
        const pidHex = '0x' + pidVal.toString(16).toUpperCase().padStart(4, '0');
        s01Lines.push(`PID ${pidHex} (${isDynamicV2 ? 'DYN' : `${len}Б`}):  ${toHexLine(record)}`);
        offset += recLen;
      }
      sections.push({ service: 0x01, lines: s01Lines });

      // Разбор всех хвостовых блоков в любом порядке следования в файле
      while (offset + 2 <= bytes.length) {
        const tag = bytes[offset];
        const count = bytes[offset + 1];
        // Service 02 — Freeze Frame
        if (tag === 0x02) {
          const lines = [`<b>Service 02 — Freeze Frame (${count} PID):</b>  ${toHexLine(bytes.slice(offset, offset + 2))}`];
          offset += 2;
          for (let i = 0; i < count && offset + 3 <= bytes.length; i++) {
            const pidVal = (bytes[offset] << 8) | bytes[offset + 1];
            const len = bytes[offset + 2];
            const rec = bytes.slice(offset, offset + 3 + len);
            const pidHex = '0x' + pidVal.toString(16).toUpperCase().padStart(4, '0');
            lines.push(`FF PID ${pidHex} (${len}Б):  ${toHexLine(rec)}`);
            offset += 3 + len;
          }
          sections.push({ service: 0x02, lines });
        } 
        // Service 03 — Confirmed DTC
        else if (tag === 0x03) {
          const dtcBlock = bytes.slice(offset, offset + 2 + count * 2);
          sections.push({
            service: 0x03,
            lines: [`<b>Service 03 — Confirmed DTC (${count} шт.):</b>  ${toHexLine(dtcBlock)}`]
          });
          offset += 2 + count * 2;
        } 
        // Service 05 — O2 Sensors
        else if (tag === 0x05) {
          const lines = [`<b>Service 05 — O2 Sensors (${count} записей):</b>  ${toHexLine(bytes.slice(offset, offset + 2))}`];
          offset += 2;
          for (let i = 0; i < count && offset + 3 <= bytes.length; i++) {
            const sensorHex = '0x' + bytes[offset].toString(16).toUpperCase().padStart(2, '0');
            const tidHex = '0x' + bytes[offset + 1].toString(16).toUpperCase().padStart(2, '0');
            const rec = bytes.slice(offset, offset + 3);
            lines.push(`O2 ${sensorHex} TID ${tidHex}:  ${toHexLine(rec)}`);
            offset += 3;
          }
          sections.push({ service: 0x05, lines });
        } 
        // Service 07 — Pending DTC
        else if (tag === 0x07) {
          const pBlock = bytes.slice(offset, offset + 2 + count * 2);
          sections.push({
            service: 0x07,
            lines: [`<b>Service 07 — Pending DTC (${count} шт.):</b>  ${toHexLine(pBlock)}`]
          });
          offset += 2 + count * 2;
        } 
        // Service 09 — Vehicle Info
        else if (tag === 0x09) {
          const lines = [`<b>Service 09 — Vehicle Info (${count} PID):</b>  ${toHexLine(bytes.slice(offset, offset + 2))}`];
          offset += 2;
          for (let i = 0; i < count && offset + 3 <= bytes.length; i++) {
            const pidVal = (bytes[offset] << 8) | bytes[offset + 1];
            const len = bytes[offset + 2];
            const rec = bytes.slice(offset, offset + 3 + len);
            const pidHex = '0x' + pidVal.toString(16).toUpperCase().padStart(4, '0');
            lines.push(`PID ${pidHex} (${len}Б):  ${toHexLine(rec)}`);
            offset += 3 + len;
          }
          sections.push({ service: 0x09, lines });
        } 
        // Service 0A — Permanent DTC
        else if (tag === 0x0A) {
          const permBlock = bytes.slice(offset, offset + 2 + count * 2);
          sections.push({
            service: 0x0A,
            lines: [`<b>Service 0A — Permanent DTC (${count} шт.):</b>  ${toHexLine(permBlock)}`]
          });
          offset += 2 + count * 2;
        } 
        // Service 06 — On-Board Monitoring
        else if (tag === 0x06) {
          const lines = [`<b>Service 06 — On-Board Monitoring (${count} тестов):</b>  ${toHexLine(bytes.slice(offset, offset + 2))}`];
          offset += 2;
          for (let i = 0; i < count && offset + 9 <= bytes.length; i++) {
            const midHex = '0x' + bytes[offset].toString(16).toUpperCase().padStart(2, '0');
            const tidHex = '0x' + bytes[offset + 1].toString(16).toUpperCase().padStart(2, '0');
            const rec = bytes.slice(offset, offset + 9);
            lines.push(`MID ${midHex} TID ${tidHex}:  ${toHexLine(rec)}`);
            offset += 9;
          }
          sections.push({ service: 0x06, lines });
        } else {
          break;
        }
        
      }

      // Сортируем секции строго по возрастанию номера сервиса (0x01 -> 0x02 -> 0x03 -> 0x05 -> 0x07 -> 0x09 -> 0x0A)
      sections.sort((a, b) => a.service - b.service);
      const parsedLines = sections.map((sec) => sec.lines.join('<br>'));

      hexModalBody.innerHTML = `
        <div class="hex-section-title">1. Заголовок файла (11 байт: Марка[1] + Модель[8] + Сервис[1] + Кол-во PID[1])</div>
        <div class="hex-block">${toHexLine(headerBytes)}</div>

        <div class="hex-section-title">2. Записи параметров</div>
        <div class="hex-block">${parsedLines.join('<br><br>')}</div>

        <div class="hex-section-title">3. Полный сплошной дамп</div>
        <div class="hex-block">${lastRawHexDump}</div>
      `;

      hexModal.classList.add('open');
    } catch (err) {
      setStatus(err.message, 'error');
    }
  });
}

if (copyHexBtn) {
  copyHexBtn.addEventListener('click', async () => {
    if (!lastRawHexDump) return;
    await navigator.clipboard.writeText(lastRawHexDump);
    copyHexBtn.textContent = '✅ Скопировано!';
    setTimeout(() => {
      copyHexBtn.textContent = '📋 Скопировать все байты';
    }, 1500);
  });
}

if (closeHexModalBtn) closeHexModalBtn.addEventListener('click', () => hexModal.classList.remove('open'));
if (okHexModalBtn) okHexModalBtn.addEventListener('click', () => hexModal.classList.remove('open'));
if (hexModal) {
  hexModal.addEventListener('click', (e) => {
    if (e.target === hexModal) hexModal.classList.remove('open');
  });
}

sendBtn.addEventListener('click', async () => {
  if (!isConnected) {
    setStatus('Ошибка: сначала установите связь с МК!', 'error');
    return;
  }

  try {
    const settings = validateAndCollectSettings();

    setTransferButtonsDisabled(true);
    setProgress(0);
    setStatus('Сериализация и отправка по USB...');

    const result = await window.api.sendBinary(settings);

    if (result.success) {
      setStatus('Бинарный пакет успешно передан в устройство!', 'success');
    } else {
      setStatus(`Ошибка передачи: ${result.error}`, 'error');
    }
  } catch (err) {
    setStatus(err.message, 'error');
  } finally {
    setTransferButtonsDisabled(false);
  }
});

fetchEcuBtn.addEventListener('click', async () => {
  if (!isConnected) {
    setStatus('Ошибка: сначала установите связь с МК!', 'error');
    return;
  }

  setTransferButtonsDisabled(true);
  setStatus('Запрос списка конфигураций из Flash ЭБУ (0xAA, 0xBB, 0x06)...');

  try {
    const result = await window.api.fetchEcuCatalog();

    if (!result.success) {
      setStatus(`Ошибка чтения каталога: ${result.error}`, 'error');
      return;
    }

    if (!result.slots || result.slots.length === 0) {
      setStatus('Во Flash-памяти ЭБУ не найдено сохранённых конфигураций', 'error');
      return;
    }

    renderEcuCatalogModal(result.slots);
    setStatus(`Найдено конфигураций во Flash: ${result.slots.length}. Выберите нужную в окне.`);
  } catch (err) {
    setStatus(`Ошибка выгрузки: ${err.message}`, 'error');
  } finally {
    setTransferButtonsDisabled(false);
  }
});

function renderEcuCatalogModal(slots) {
  ecuCatalogTitle.textContent = `Конфигурации во Flash-памяти ЭБУ (${slots.length} шт.)`;
  const listDiv = document.createElement('div');
  listDiv.className = 'slot-list';

  slots.forEach((slot) => {
  const makeObj = VEHICLES.find((v) => v.code === slot.makeCode);
  const makeCodeHex = '0x' + slot.makeCode.toString(16).toUpperCase().padStart(2, '0');
  const makeTitle = makeObj ? makeObj.make : `Unknown Make (${makeCodeHex})`;
  const displaySlotNum = slot.slotIndex + 1;

  const itemEl = document.createElement('div');
  itemEl.className = 'slot-item';
  itemEl.innerHTML = `
    <div class="slot-main">
      <span class="slot-idx">SLOT #${displaySlotNum}</span>
      <div>
        <div class="slot-title">${makeTitle} — ${slot.model}</div>
        <div class="hint">Код марки: ${makeCodeHex} • Модель ASCII: "${slot.model}"</div>
      </div>
    </div>
    <div style="text-align: right;">
      <div class="slot-meta" style="font-weight: 700;">UID: ${slot.uidHex}</div>
      <div class="hint" style="font-family: monospace;">RSV: [${slot.reservedHex}]</div>
    </div>
  `;

  itemEl.addEventListener('click', () => {
    ecuCatalogModal.classList.remove('open');
    downloadSelectedSlot(slot);
  });

  listDiv.appendChild(itemEl);
});

  ecuCatalogBody.innerHTML = '';
  ecuCatalogBody.appendChild(listDiv);
  ecuCatalogModal.classList.add('open');
}

async function downloadSelectedSlot(slot) {
  setTransferButtonsDisabled(true);
  setProgress(0);
  setStatus(`Скачивание SLOT #${slot.slotIndex + 1} (${slot.model}) из Flash ЭБУ...`);

  try {
    const result = await window.api.downloadEcuSlot(slot.slotIndex);

    if (result.success) {
      applySettings(result.settings);
      activeUidHex = slot.uidHex || null;
      validateAndCollectSettings();
      setStatus(
        `Конфигурация "${slot.model}" (${result.byteLength} байт) успешно выгружена из ЭБУ!`,
        'success'
      );
    } else {
      setStatus(`Ошибка скачивания файла: ${result.error}`, 'error');
    }
  } catch (err) {
    setStatus(`Ошибка разбора файла из ЭБУ: ${err.message}`, 'error');
  } finally {
    setTransferButtonsDisabled(false);
  }
}

closeCatalogModalBtn.addEventListener('click', () => ecuCatalogModal.classList.remove('open'));
cancelCatalogModalBtn.addEventListener('click', () => ecuCatalogModal.classList.remove('open'));
ecuCatalogModal.addEventListener('click', (e) => {
  if (e.target === ecuCatalogModal) ecuCatalogModal.classList.remove('open');
});

let totalLoggedPackets = 0;

toggleLogBtn.addEventListener('click', () => {
  const isExpanded = logDrawer.classList.toggle('expanded');
  if (!isExpanded) {
    logDrawer.style.height = ''; // Сбрасываем ручную высоту при сворачивании
  }
  toggleLogBtn.textContent = isExpanded
    ? '📟 Монитор TX/RX (Свернуть)'
    : '📟 Монитор TX/RX (Развернуть)';
  if (isExpanded && autoScrollLog.checked) {
    logConsole.scrollTop = logConsole.scrollHeight;
  }
});

// --- Растягивание монитора TX/RX по вертикали мышью за верхнюю границу ---
const logResizer = document.getElementById('logResizer');

if (logResizer && logDrawer) {
  let isResizingLog = false;
  let startY = 0;
  let startHeight = 0;

  logResizer.addEventListener('mousedown', (e) => {
    // Если монитор был свёрнут, автоматически разворачиваем его при начале перетаскивания
    if (!logDrawer.classList.contains('expanded')) {
      logDrawer.classList.add('expanded');
      toggleLogBtn.textContent = '📟 Монитор TX/RX (Свернуть)';
    }

    isResizingLog = true;
    startY = e.clientY;
    startHeight = logDrawer.getBoundingClientRect().height;
    logResizer.classList.add('dragging');
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isResizingLog) return;

    // Движение мыши вверх (e.clientY уменьшается) увеличивает высоту монитора
    const deltaY = startY - e.clientY;
    const minHeight = 110;
    const maxHeight = Math.max(220, window.innerHeight - 260);
    const newHeight = Math.min(maxHeight, Math.max(minHeight, startHeight + deltaY));

    logDrawer.style.height = `${newHeight}px`;
  });

  window.addEventListener('mouseup', () => {
    if (!isResizingLog) return;
    isResizingLog = false;
    logResizer.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  });
}

clearLogBtn.addEventListener('click', () => {
  logConsole.innerHTML = '';
  logHistory.length = 0;
  activeUidHex = null;
  totalLoggedPackets = 0;
  logCountBadge.textContent = 'Пакетов: 0';
});

saveLogBtn.addEventListener('click', async () => {
  if (logHistory.length === 0) {
    setStatus('Лог пуст — сохранять нечего');
    return;
  }

  const makeCode = Number(makeSelect.value);
  const makeCodeHex = '0x' + makeCode.toString(16).toUpperCase().padStart(2, '0');
  const vehicleObj = VEHICLES.find((v) => v.code === makeCode);
  const makeLabel = vehicleObj ? vehicleObj.make : 'Unknown';
  const modelLabel = modelSelect.value || '—';

  const headerLines = [
    `Порт: ${portSelect.value || 'не выбран'} (${isConnected ? 'подключён' : 'отключён'})`,
    `Скорость: ${baudSelect.value} бод`,
    `Авто: ${makeLabel} (${makeCodeHex}) — ${modelLabel}`,
    ...(activeUidHex ? [`UID: ${activeUidHex}`] : []),
    `Записей: ${logHistory.length}`,
    '---'
  ];

  const text = [...headerLines, ...logHistory].join('\r\n') + '\r\n';

  saveLogBtn.disabled = true;
  try {
    const result = await window.api.saveLog({ text, uidHex: activeUidHex });
    if (result.success) {
      setStatus(`Лог сохранён (${logHistory.length} строк): ${result.filePath}`, 'success');
    } else if (result.canceled) {
      setStatus('Сохранение лога отменено');
    } else {
      setStatus(`Ошибка сохранения лога: ${result.error}`, 'error');
    }
  } catch (err) {
    setStatus(`Ошибка сохранения лога: ${err.message}`, 'error');
  } finally {
    saveLogBtn.disabled = false;
  }
});

function renderDtcChips() {
  if (!dtcList || !dtcCounter) return;
  dtcCounter.textContent = `Ошибок DTC: ${activeDtcs.length} / ${MAX_DTCS}`;
  dtcList.innerHTML = '';

  if (activeDtcs.length === 0) {
    dtcList.innerHTML = `<span class="hint" style="font-size: 12px;">Нет активных кодов неисправностей (Service 03 вернёт 0 ошибок)</span>`;
    return;
  }

  activeDtcs.forEach((code, idx) => {
    const found = COMMON_DTCS.find((d) => d.code === code);
    const chip = document.createElement('div');
    chip.title = found ? found.desc : 'Пользовательский код DTC';
    chip.style.cssText = 'display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 6px; border: 1px solid #ef4444; background: rgba(239, 68, 68, 0.12); font-family: monospace; font-weight: 700; font-size: 13px;';
    chip.innerHTML = `
      <span style="color: #ef4444;">${code}</span>
      ${found ? `<span style="font-family: sans-serif; font-weight: 400; font-size: 11px; opacity: 0.85; max-width: 190px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${found.desc}</span>` : ''}
      <button type="button" style="border: none; background: transparent; color: #ef4444; font-weight: 700; cursor: pointer; padding: 0 2px; font-size: 14px;">×</button>
    `;
    chip.querySelector('button').addEventListener('click', () => {
      activeDtcs.splice(idx, 1);
      renderDtcChips();
      if (activeDtcs.length === 0) {
        clearFreezeFrameSnapshot();
      } else if (freezeFrameState) {
        freezeFrameState.dtc = activeDtcs[0];
        renderFreezeFrameSummary();
      }
    });
    dtcList.appendChild(chip);
  });
}

function fillDtcSelectElement(selectEl) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  COMMON_DTCS.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.code;
    opt.textContent = `${item.code} — ${item.desc}`;
    selectEl.appendChild(opt);
  });
}

function renderExtraDtcChips(listArr, listEl, counterEl, labelPrefix, accentHex, bgRgba) {
  if (!listEl || !counterEl) return;
  counterEl.textContent = `${labelPrefix}: ${listArr.length} / ${MAX_DTCS}`;
  listEl.innerHTML = '';

  if (listArr.length === 0) {
    listEl.innerHTML = `<span class="hint" style="font-size: 12px;">Нет кодов в ${labelPrefix}</span>`;
    return;
  }

  listArr.forEach((code, idx) => {
    const found = COMMON_DTCS.find((d) => d.code === code);
    const chip = document.createElement('div');
    chip.title = found ? found.desc : 'Пользовательский код DTC';
    chip.style.cssText = `display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 6px; border: 1px solid ${accentHex}; background: ${bgRgba}; font-family: monospace; font-weight: 700; font-size: 13px;`;
    chip.innerHTML = `
      <span style="color: ${accentHex};">${code}</span>
      ${found ? `<span style="font-family: sans-serif; font-weight: 400; font-size: 11px; opacity: 0.85; max-width: 190px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${found.desc}</span>` : ''}
      <button type="button" style="border: none; background: transparent; color: ${accentHex}; font-weight: 700; cursor: pointer; padding: 0 2px; font-size: 14px;">×</button>
    `;
    chip.querySelector('button').addEventListener('click', () => {
      listArr.splice(idx, 1);
      renderExtraDtcChips(listArr, listEl, counterEl, labelPrefix, accentHex, bgRgba);
    });
    listEl.appendChild(chip);
  });
}

function renderPendingDtcChips() {
  renderExtraDtcChips(pendingDtcs, pendingDtcList, pendingDtcCounter, 'Pending DTC', '#f59e0b', 'rgba(245, 158, 11, 0.12)');
}

function renderPermDtcChips() {
  renderExtraDtcChips(permanentDtcs, permDtcList, permDtcCounter, 'Permanent DTC', '#c084fc', 'rgba(192, 132, 252, 0.12)');
}

function addExtraDtcCode(rawCode, listArr, renderFn, serviceLabel) {
  const code = normalizeDtcCode(rawCode);
  if (!isValidDtcCode(code)) {
    setStatus(`Некорректный формат DTC "${rawCode}". Пример: P0300, C0035, B0100, U0100`, 'error');
    return;
  }
  if (listArr.includes(code)) {
    setStatus(`Ошибка ${code} уже есть в списке ${serviceLabel}`, 'error');
    return;
  }
  if (listArr.length >= MAX_DTCS) {
    setStatus(`Достигнут лимит ошибок в ${serviceLabel} (${MAX_DTCS} шт.)`, 'error');
    return;
  }
  listArr.push(code);
  renderFn();
  setStatus(`Добавлен код ${code} в ${serviceLabel}`);
}

// Обработчики кнопок Service 07 (Pending DTC)
if (addPresetPendingDtcBtn) addPresetPendingDtcBtn.addEventListener('click', () => addExtraDtcCode(presetPendingDtcSelect.value, pendingDtcs, renderPendingDtcChips, 'Service 07'));
if (addCustomPendingDtcBtn) {
  addCustomPendingDtcBtn.addEventListener('click', () => {
    addExtraDtcCode(customPendingDtcInput.value, pendingDtcs, renderPendingDtcChips, 'Service 07');
    customPendingDtcInput.value = '';
  });
}
if (customPendingDtcInput) {
  customPendingDtcInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addExtraDtcCode(customPendingDtcInput.value, pendingDtcs, renderPendingDtcChips, 'Service 07');
      customPendingDtcInput.value = '';
    }
  });
}
if (clearPendingDtcsBtn) {
  clearPendingDtcsBtn.addEventListener('click', () => {
    pendingDtcs.length = 0;
    renderPendingDtcChips();
    setStatus('Список Pending DTC (Service 07) очищен');
  });
}

// Обработчики кнопок Service 0A (Permanent DTC)
if (addPresetPermDtcBtn) addPresetPermDtcBtn.addEventListener('click', () => addExtraDtcCode(presetPermDtcSelect.value, permanentDtcs, renderPermDtcChips, 'Service 0A'));
if (addCustomPermDtcBtn) {
  addCustomPermDtcBtn.addEventListener('click', () => {
    addExtraDtcCode(customPermDtcInput.value, permanentDtcs, renderPermDtcChips, 'Service 0A');
    customPermDtcInput.value = '';
  });
}
if (customPermDtcInput) {
  customPermDtcInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addExtraDtcCode(customPermDtcInput.value, permanentDtcs, renderPermDtcChips, 'Service 0A');
      customPermDtcInput.value = '';
    }
  });
}
if (clearPermDtcsBtn) {
  clearPermDtcsBtn.addEventListener('click', () => {
    permanentDtcs.length = 0;
    renderPermDtcChips();
    setStatus('Список Permanent DTC (Service 0A) очищен');
  });
}

window.api.onSerialLog((entry) => {
  totalLoggedPackets++;
  logCountBadge.textContent = `Пакетов: ${totalLoggedPackets}`;

  const plainArrow = entry.direction === 'TX' ? 'TX ->' : 'RX <-';
  const plainNote = entry.note ? ` // ${entry.note}` : '';
  logHistory.push(`[${entry.time}] ${plainArrow} (${entry.length}Б) ${entry.hex}${plainNote}`);
  if (logHistory.length > MAX_SAVED_LOG_LINES) {
    logHistory.shift();
  }

  const line = document.createElement('div');
  line.className = 'log-line';

  const dirClass = entry.direction === 'TX' ? 'log-dir-tx' : 'log-dir-rx';
  const arrow = entry.direction === 'TX' ? 'TX →' : 'RX ←';
  const noteHtml = entry.note ? `<span class="log-note">// ${entry.note}</span>` : '';

  line.innerHTML = `
    <span class="log-time">[${entry.time}]</span>
    <span class="${dirClass}">${arrow}</span>
    <span class="log-len">(${entry.length}Б)</span>
    <span class="log-hex">${entry.hex}</span>
    ${noteHtml}
  `;

  logConsole.appendChild(line);

  if (logConsole.children.length > 300) {
    logConsole.removeChild(logConsole.firstChild);
  }

  if (autoScrollLog && autoScrollLog.checked) {
    logConsole.scrollTop = logConsole.scrollHeight;
  }
});

// Инициализация интерфейса при запуске приложения
refreshBtn.addEventListener('click', loadPorts);
initVehicleSelectors();
initS05Selector();
initDtcPresets();
renderPidCards();
renderDtcChips();
renderS09Cards();
renderFreezeFrameSummary();
renderS05Cards();
fillDtcSelectElement(presetPendingDtcSelect);
fillDtcSelectElement(presetPermDtcSelect);
renderPendingDtcChips();
renderPermDtcChips();
initS06PresetDropdown();
renderS06Cards();
loadPorts();
