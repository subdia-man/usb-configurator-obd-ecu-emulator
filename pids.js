// Единый справочник стандартных PID набора OBD-II Service 01 (SAE J1979)
// bytes: 1 (8 бит), 2 (16 бит) или 4 (32 бита)
// defaultVisible: true — отображается на экране по умолчанию при запуске

const SERVICE_01_PIDS = [
  {
    pid: 0x03,
    name: 'Fuel system status',
    bytes: 2,
    defaultValue: 512,
    defaultVisible: true,
    formulaHint: 'Битовая маска (A: Sys1, B: Sys2)',
    formatPhysical: (raw) => `A:0x${((raw >>> 8) & 0xFF).toString(16).toUpperCase().padStart(2, '0')} B:0x${(raw & 0xFF).toString(16).toUpperCase().padStart(2, '0')}`
  },
  {
    pid: 0x04,
    name: 'Calculated engine load',
    bytes: 1,
    defaultValue: 64,
    defaultVisible: true,
    formulaHint: 'A / 2.55 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x05,
    name: 'Engine Coolant Temperature',
    bytes: 1,
    defaultValue: 130,
    defaultVisible: true,
    formulaHint: 'A - 40 °C',
    formatPhysical: (raw) => `${raw - 40} °C`
  },
  {
    pid: 0x06,
    name: 'Short term fuel trim — Bank 1',
    bytes: 1,
    defaultValue: 128,
    defaultVisible: false,
    formulaHint: '(A - 128) * 100 / 128 %',
    formatPhysical: (raw) => `${(((raw - 128) * 100) / 128).toFixed(1)} %`
  },
  {
    pid: 0x07,
    name: 'Long term fuel trim — Bank 1',
    bytes: 1,
    defaultValue: 128,
    defaultVisible: false,
    formulaHint: '(A - 128) * 100 / 128 %',
    formatPhysical: (raw) => `${(((raw - 128) * 100) / 128).toFixed(1)} %`
  },
  {
    pid: 0x08,
    name: 'Short term fuel trim — Bank 2',
    bytes: 1,
    defaultValue: 128,
    defaultVisible: false,
    formulaHint: '(A - 128) * 100 / 128 %',
    formatPhysical: (raw) => `${(((raw - 128) * 100) / 128).toFixed(1)} %`
  },
  {
    pid: 0x09,
    name: 'Long term fuel trim — Bank 2',
    bytes: 1,
    defaultValue: 128,
    defaultVisible: false,
    formulaHint: '(A - 128) * 100 / 128 %',
    formatPhysical: (raw) => `${(((raw - 128) * 100) / 128).toFixed(1)} %`
  },
  {
    pid: 0x0A,
    name: 'Fuel pressure',
    bytes: 1,
    defaultValue: 120,
    defaultVisible: true,
    formulaHint: '3 · A кПа',
    formatPhysical: (raw) => `${raw * 3} кПа`
  },
  {
    pid: 0x0B,
    name: 'Intake manifold absolute pressure (MAP)',
    bytes: 1,
    defaultValue: 35,
    defaultVisible: false,
    formulaHint: 'A кПа',
    formatPhysical: (raw) => `${raw} кПа`
  },
  {
    pid: 0x0C,
    name: 'Engine Speed RPM',
    bytes: 2,
    defaultValue: 3400,
    defaultVisible: true,
    formulaHint: '(256·A + B) / 4 об/мин',
    formatPhysical: (raw) => `${(raw / 4).toFixed(2)} об/мин`
  },
  {
    pid: 0x0D,
    name: 'Vehicle speed',
    bytes: 1,
    defaultValue: 60,
    defaultVisible: true,
    formulaHint: 'A км/ч',
    formatPhysical: (raw) => `${raw} км/ч`
  },
  {
    pid: 0x0E,
    name: 'Timing advance',
    bytes: 1,
    defaultValue: 148,
    defaultVisible: true,
    formulaHint: 'A / 2 - 64 °',
    formatPhysical: (raw) => `${(raw / 2 - 64).toFixed(1)} °`
  },
  {
    pid: 0x0F,
    name: 'Intake air temperature',
    bytes: 1,
    defaultValue: 65,
    defaultVisible: true,
    formulaHint: 'A - 40 °C',
    formatPhysical: (raw) => `${raw - 40} °C`
  },
  {
    pid: 0x10,
    name: 'Mass air flow sensor (MAF)',
    bytes: 2,
    defaultValue: 450,
    defaultVisible: true,
    formulaHint: '(256·A + B) / 100 г/с',
    formatPhysical: (raw) => `${(raw / 100).toFixed(2)} г/с`
  },
  {
    pid: 0x11,
    name: 'Throttle position',
    bytes: 1,
    defaultValue: 38,
    defaultVisible: true,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x12,
    name: 'Commanded secondary air status',
    bytes: 1,
    defaultValue: 1,
    defaultVisible: false,
    formulaHint: 'Битовая маска A',
    formatPhysical: (raw) => `0x${raw.toString(16).toUpperCase().padStart(2, '0')}`
  },
  {
    pid: 0x13,
    name: 'Oxygen sensors present (in 2 banks)',
    bytes: 1,
    defaultValue: 3,
    defaultVisible: false,
    formulaHint: 'A[0..3]: Bank1, A[4..7]: Bank2',
    formatPhysical: (raw) => `0b${raw.toString(2).padStart(8, '0')}`
  },
  {
    pid: 0x14,
    name: 'Oxygen Sensor 1 (Voltage & Trim)',
    bytes: 2,
    defaultValue: 23168,
    defaultVisible: false,
    formulaHint: 'A/200 В, (B-128)*100/128 %',
    formatPhysical: (raw) => `${(((raw >>> 8) & 0xFF) / 200).toFixed(2)} В`
  },
  {
    pid: 0x15,
    name: 'Oxygen Sensor 2 (Voltage & Trim)',
    bytes: 2,
    defaultValue: 23168,
    defaultVisible: false,
    formulaHint: 'A/200 В, (B-128)*100/128 %',
    formatPhysical: (raw) => `${(((raw >>> 8) & 0xFF) / 200).toFixed(2)} В`
  },
  {
    pid: 0x1C,
    name: 'OBD standards this vehicle conforms to',
    bytes: 1,
    defaultValue: 6,
    defaultVisible: false,
    formulaHint: 'Код стандарта (6 = EOBD)',
    formatPhysical: (raw) => `Код ${raw}`
  },
  {
    pid: 0x1E,
    name: 'Auxiliary input status',
    bytes: 1,
    defaultValue: 0,
    defaultVisible: true,
    formulaHint: 'Бит 0: PTO status (0/1)',
    formatPhysical: (raw) => `PTO: ${raw & 0x01 ? 'ON' : 'OFF'}`
  },
  {
    pid: 0x1F,
    name: 'Run time since engine start',
    bytes: 1,
    defaultValue: 120,
    defaultVisible: true,
    formulaHint: 'A сек (8 бит)',
    formatPhysical: (raw) => `${raw} сек`
  },
  {
    pid: 0x21,
    name: 'Distance traveled with MIL on',
    bytes: 2,
    defaultValue: 0,
    defaultVisible: false,
    formulaHint: '256·A + B км',
    formatPhysical: (raw) => `${raw} км`
  },
  {
    pid: 0x22,
    name: 'Fuel Rail Pressure (rel. to manifold)',
    bytes: 2,
    defaultValue: 3000,
    defaultVisible: false,
    formulaHint: '0.079 · (256·A + B) кПа',
    formatPhysical: (raw) => `${(raw * 0.079).toFixed(1)} кПа`
  },
  {
    pid: 0x23,
    name: 'Fuel Rail Gauge Pressure (diesel/GDI)',
    bytes: 2,
    defaultValue: 3000,
    defaultVisible: false,
    formulaHint: '10 · (256·A + B) кПа',
    formatPhysical: (raw) => `${raw * 10} кПа`
  },
  {
    pid: 0x2C,
    name: 'Commanded EGR',
    bytes: 1,
    defaultValue: 0,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x2D,
    name: 'EGR Error',
    bytes: 1,
    defaultValue: 128,
    defaultVisible: false,
    formulaHint: '(A - 128) * 100 / 128 %',
    formatPhysical: (raw) => `${(((raw - 128) * 100) / 128).toFixed(1)} %`
  },
  {
    pid: 0x2E,
    name: 'Commanded evaporative purge',
    bytes: 1,
    defaultValue: 0,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x2F,
    name: 'Fuel Tank Level Input',
    bytes: 1,
    defaultValue: 150,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x30,
    name: 'Warm-ups since codes cleared',
    bytes: 1,
    defaultValue: 10,
    defaultVisible: false,
    formulaHint: 'A раз',
    formatPhysical: (raw) => `${raw} раз`
  },
  {
    pid: 0x31,
    name: 'Distance traveled since codes cleared',
    bytes: 2,
    defaultValue: 500,
    defaultVisible: false,
    formulaHint: '256·A + B км',
    formatPhysical: (raw) => `${raw} км`
  },
  {
    pid: 0x33,
    name: 'Absolute Barometric Pressure',
    bytes: 1,
    defaultValue: 101,
    defaultVisible: false,
    formulaHint: 'A кПа',
    formatPhysical: (raw) => `${raw} кПа`
  },
  {
    pid: 0x3C,
    name: 'Catalyst Temperature: Bank 1, Sensor 1',
    bytes: 2,
    defaultValue: 4500,
    defaultVisible: false,
    formulaHint: '(256·A + B)/10 - 40 °C',
    formatPhysical: (raw) => `${(raw / 10 - 40).toFixed(1)} °C`
  },
  {
    pid: 0x42,
    name: 'Control module voltage',
    bytes: 2,
    defaultValue: 14100,
    defaultVisible: false,
    formulaHint: '(256·A + B) / 1000 В',
    formatPhysical: (raw) => `${(raw / 1000).toFixed(2)} В`
  },
  {
    pid: 0x43,
    name: 'Absolute load value',
    bytes: 2,
    defaultValue: 64,
    defaultVisible: false,
    formulaHint: '(256·A + B) * 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x44,
    name: 'Commanded Air-Fuel Equivalence Ratio',
    bytes: 2,
    defaultValue: 32768,
    defaultVisible: false,
    formulaHint: '(256·A + B) / 32768 λ',
    formatPhysical: (raw) => `${(raw / 32768).toFixed(3)} λ`
  },
  {
    pid: 0x45,
    name: 'Relative throttle position',
    bytes: 1,
    defaultValue: 15,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x46,
    name: 'Ambient air temperature',
    bytes: 1,
    defaultValue: 62,
    defaultVisible: false,
    formulaHint: 'A - 40 °C',
    formatPhysical: (raw) => `${raw - 40} °C`
  },
  {
    pid: 0x47,
    name: 'Absolute throttle position B',
    bytes: 1,
    defaultValue: 38,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x49,
    name: 'Accelerator pedal position D',
    bytes: 1,
    defaultValue: 20,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x4A,
    name: 'Accelerator pedal position E',
    bytes: 1,
    defaultValue: 20,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x4C,
    name: 'Commanded throttle actuator',
    bytes: 1,
    defaultValue: 25,
    defaultVisible: false,
    formulaHint: 'A · 100 / 255 %',
    formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
  },
  {
    pid: 0x4D,
    name: 'Time run with MIL on',
    bytes: 2,
    defaultValue: 0,
    defaultVisible: false,
formulaHint: '256·A + B мин',
formatPhysical: (raw) => `${raw} мин`
},
{
pid: 0x4E,
name: 'Time since trouble codes cleared',
bytes: 2,
defaultValue: 120,
defaultVisible: false,
formulaHint: '256·A + B мин',
formatPhysical: (raw) => `${raw} мин`
},
{
pid: 0x51,
name: 'Fuel Type',
bytes: 1,
defaultValue: 1,
defaultVisible: false,
formulaHint: '1 = Бензин, 4 = Дизель',
formatPhysical: (raw) => (raw === 1 ? 'Gasoline' : raw === 4 ? 'Diesel' : `Type ${raw}`)
},
{
pid: 0x52,
name: 'Ethanol fuel %',
bytes: 1,
defaultValue: 0,
defaultVisible: false,
formulaHint: 'A · 100 / 255 %',
formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
},
{
pid: 0x59,
name: 'Fuel rail absolute pressure',
bytes: 2,
defaultValue: 300,
defaultVisible: false,
formulaHint: '10 · (256·A + B) кПа',
formatPhysical: (raw) => `${raw * 10} кПа`
},
{
pid: 0x5A,
name: 'Relative accelerator pedal position',
bytes: 1,
defaultValue: 0,
defaultVisible: false,
formulaHint: 'A · 100 / 255 %',
formatPhysical: (raw) => `${((raw * 100) / 255).toFixed(1)} %`
},
{
pid: 0x5C,
name: 'Engine oil temperature',
bytes: 1,
defaultValue: 135,
defaultVisible: false,
formulaHint: 'A - 40 °C',
formatPhysical: (raw) => `${raw - 40} °C`
},
{
pid: 0x5D,
name: 'Fuel injection timing',
bytes: 2,
defaultValue: 26880,
defaultVisible: false,
formulaHint: '(256·A + B)/128 - 210 °',
formatPhysical: (raw) => `${(raw / 128 - 210).toFixed(2)} °`
},
{
pid: 0x5E,
name: 'Engine fuel rate',
bytes: 2,
defaultValue: 20,
defaultVisible: false,
formulaHint: '(256·A + B) / 20 л/ч',
formatPhysical: (raw) => `${(raw / 20).toFixed(2)} л/ч`
},
{
pid: 0x61,
name: 'Driver demand engine — percent torque',
bytes: 1,
defaultValue: 125,
defaultVisible: false,
formulaHint: 'A - 125 %',
formatPhysical: (raw) => `${raw - 125} %`
},
{
pid: 0x62,
name: 'Actual engine — percent torque',
bytes: 1,
defaultValue: 125,
defaultVisible: false,
formulaHint: 'A - 125 %',
formatPhysical: (raw) => `${raw - 125} %`
},
{
pid: 0x63,
name: 'Engine reference torque',
bytes: 2,
defaultValue: 250,
defaultVisible: false,
formulaHint: '256·A + B Н·м',
formatPhysical: (raw) => `${raw} Н·м`
},
{
pid: 0xA6,
name: 'Odometer',
bytes: 4,
defaultValue: 1500000,
defaultVisible: false,
formulaHint: '(A·2²⁴ + B·2¹⁶ + C·2⁸ + D) / 10 км',
formatPhysical: (raw) => `${(raw / 10).toFixed(1)} км`
}
]
// Вспомогательная таблица для чисто битовых/кодовых PID, где удобнее вводить сырое целое число
const BITMASK_PIDS = new Set([0x03, 0x12, 0x13, 0x1C, 0x1E, 0x51]);

function extractNumericFromFormatted(str) {
  const m = String(str).match(/[-+]?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

const PROCESSED_PIDS = SERVICE_01_PIDS.map((item) => {
  const hex = '0x' + item.pid.toString(16).toUpperCase().padStart(2, '0');
  const max = item.bytes === 1 ? 255 : item.bytes === 2 ? 65535 : 4294967295;
  const isBitmask = BITMASK_PIDS.has(item.pid);

  const sampleStr = item.formatPhysical(item.defaultValue);
  const unitMatch = sampleStr.replace(/[-+]?\d+(?:\.\d+)?/, '').trim();
  const unit = isBitmask ? 'raw' : (unitMatch || '');

  const decMatch = sampleStr.match(/\.(\d+)/);
  const decimals = isBitmask ? 0 : (decMatch ? decMatch[1].length : 0);
  const physStep = decimals === 0 ? 1 : Number((1 / Math.pow(10, decimals)).toFixed(decimals));

  const p0 = isBitmask ? 0 : extractNumericFromFormatted(item.formatPhysical(0));
  const pMax = isBitmask ? max : extractNumericFromFormatted(item.formatPhysical(max));
  const slope = (pMax - p0) / max;

  const rawToPhys = (raw) => {
    if (isBitmask || !Number.isFinite(slope)) return Number(raw);
    const val = p0 + Number(raw) * slope;
    return Number(val.toFixed(decimals));
  };

  const physToRaw = (phys) => {
    if (isBitmask || !Number.isFinite(slope) || slope === 0) {
      return Math.min(max, Math.max(0, Math.round(Number(phys))));
    }
    const raw = Math.round((Number(phys) - p0) / slope);
    return Math.min(max, Math.max(0, raw));
  };

  const physMin = isBitmask ? 0 : Number(Math.min(p0, pMax).toFixed(decimals));
  const physMax = isBitmask ? max : Number(Math.max(p0, pMax).toFixed(decimals));

  return {
    ...item,
    hex,
    key: `pid = ${hex}`,
    bits: item.bytes * 8,
    min: 0,
    max,
    unit,
    decimals,
    physStep,
    physMin,
    physMax,
    rawToPhys,
    physToRaw
  };
}).sort((a, b) => a.pid - b.pid);

const SERVICE_09_PIDS = [
  {
    pid: 0x02,
    hex: '0x02',
    key: 'pid = 0x02',
    name: 'Vehicle Identification Number (VIN)',
    bytes: 17,
    type: 'ascii',
    defaultValue: '1FA6P8CF5H5100001',
    defaultVisible: true,
    hint: '17 символов ASCII (добивка пробелами 0x20)'
  },
  {
    pid: 0x04,
    hex: '0x04',
    key: 'pid = 0x04',
    name: 'Calibration ID (CALID)',
    bytes: 16,
    type: 'ascii',
    defaultValue: 'FR3A-14C204-AB',
    defaultVisible: true,
    hint: '16 символов ASCII (добивка пробелами 0x20)'
  },
  {
    pid: 0x06,
    hex: '0x06',
    key: 'pid = 0x06',
    name: 'Calibration Verification Number (CVN)',
    bytes: 4,
    type: 'hex',
    defaultValue: '8A4F19C2',
    defaultVisible: true,
    hint: '4 байта HEX (8 символов 0–9, A–F)'
  },
  {
    pid: 0x0A,
    hex: '0x0A',
    key: 'pid = 0x0A',
    name: 'ECU Name',
    bytes: 20,
    type: 'ascii',
    defaultValue: 'ECM-EngineControl',
    defaultVisible: true,
    hint: '20 символов ASCII (добивка пробелами 0x20)'
  }
];

const SERVICE_05_SENSORS = [
  { id: 0x01, hex: '0x01', name: 'Bank 1 — Sensor 1 (до катализатора)' },
  { id: 0x02, hex: '0x02', name: 'Bank 1 — Sensor 2 (после катализатора)' }
];

const RAW_SERVICE_05_TIDS = [
  {
    tid: 0x01,
    name: 'Rich to lean sensor threshold voltage',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 90,  // 0.450 В
    defaultB1S2: 90,  // 0.450 В
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x02,
    name: 'Lean to rich sensor threshold voltage',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 90,  // 0.450 В
    defaultB1S2: 90,  // 0.450 В
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x03,
    name: 'Low sensor voltage for switch time calc',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 60,  // 0.300 В
    defaultB1S2: 60,  // 0.300 В
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x04,
    name: 'High sensor voltage for switch time calc',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 120, // 0.600 В
    defaultB1S2: 120, // 0.600 В
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x05,
    name: 'Rich to lean sensor switch time',
    unit: 'мс',
    step: 4,
    decimals: 0,
    physMin: 0,
    physMax: 1020,
    defaultB1S1: 18,  // 72 мс (исправный быстрый зонд)
    defaultB1S2: 45,  // 180 мс (после катализатора медленнее)
    formulaHint: '4 · A мс',
    rawToPhys: (raw) => raw * 4,
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 4))),
    formatPhysical: (raw) => `${raw * 4} мс`
  },
  {
    tid: 0x06,
    name: 'Lean to rich sensor switch time',
    unit: 'мс',
    step: 4,
    decimals: 0,
    physMin: 0,
    physMax: 1020,
    defaultB1S1: 16,  // 64 мс
    defaultB1S2: 40,  // 160 мс
    formulaHint: '4 · A мс',
    rawToPhys: (raw) => raw * 4,
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 4))),
    formatPhysical: (raw) => `${raw * 4} мс`
  },
  {
    tid: 0x07,
    name: 'Minimum sensor voltage for test cycle',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 20,  // 0.100 В
    defaultB1S2: 110, // 0.550 В (исправный катализатор держит богатую смесь)
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x08,
    name: 'Maximum sensor voltage for test cycle',
    unit: 'В',
    step: 0.005,
    decimals: 3,
    physMin: 0,
    physMax: 1.275,
    defaultB1S1: 170, // 0.850 В
    defaultB1S2: 150, // 0.750 В
    formulaHint: '0.005 · A В',
    rawToPhys: (raw) => Number((raw * 0.005).toFixed(3)),
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 0.005))),
    formatPhysical: (raw) => `${(raw * 0.005).toFixed(3)} В`
  },
  {
    tid: 0x09,
    name: 'Time between sensor transitions',
    unit: 'мс',
    step: 4,
    decimals: 0,
    physMin: 0,
    physMax: 1020,
    defaultB1S1: 110, // 440 мс
    defaultB1S2: 200, // 800 мс
    formulaHint: '4 · A мс',
    rawToPhys: (raw) => raw * 4,
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 4))),
    formatPhysical: (raw) => `${raw * 4} мс`
  },
  {
    tid: 0x0A,
    name: 'Sensor period',
    unit: 'мс',
    step: 10,
    decimals: 0,
    physMin: 0,
    physMax: 2550,
    defaultB1S1: 95,  // 950 мс (~1 Гц колебания до катализатора)
    defaultB1S2: 220, // 2200 мс (плавная кривая после катализатора)
    formulaHint: '10 · A мс',
    rawToPhys: (raw) => raw * 10,
    physToRaw: (phys) => Math.min(255, Math.max(0, Math.round(Number(phys) / 10))),
    formatPhysical: (raw) => `${raw * 10} мс`
  }
];

const SERVICE_05_TIDS = RAW_SERVICE_05_TIDS.map((item) => {
  const hex = '0x' + item.tid.toString(16).toUpperCase().padStart(2, '0');
  return {
    ...item,
    hex,
    key: `tid = ${hex}`
  };
});

const SERVICE_06_UAS = {
  0x01: { unit: 'cnt',  scale: 1,     decimals: 0, label: '0x01 — Счётчик (1 / бит)' },
  0x0A: { unit: 'мВ',   scale: 0.122, decimals: 1, label: '0x0A — Напряжение (0.122 мВ / бит)' },
  0x0B: { unit: 'В',    scale: 0.001, decimals: 3, label: '0x0B — Напряжение (0.001 В / бит)' },
  0x10: { unit: 'мс',   scale: 1,     decimals: 0, label: '0x10 — Время (1 мс / бит)' },
  0x11: { unit: 'мс',   scale: 100,   decimals: 0, label: '0x11 — Время (100 мс / бит)' },
  0x20: { unit: '%',    scale: 0.001526, decimals: 2, label: '0x20 — Отношение / % (0.001526 % / бит)' }
};

const SERVICE_06_PRESETS = [
  {
    id: 'o2_b1s1_v',
    mid: 0x01,
    tid: 0x01,
    uasid: 0x0B,
    name: 'O2 Sensor B1S1 — Порог переключения',
    defaultVal: 450,  // 0.450 В
    defaultMin: 350,  // 0.350 В
    defaultMax: 550   // 0.550 В
  },
  {
    id: 'o2_b1s1_t',
    mid: 0x01,
    tid: 0x05,
    uasid: 0x10,
    name: 'O2 Sensor B1S1 — Время отклика Rich→Lean',
    defaultVal: 72,   // 72 мс
    defaultMin: 0,    // 0 мс
    defaultMax: 150   // 150 мс
  },
  {
    id: 'o2_b1s2_v',
    mid: 0x02,
    tid: 0x01,
    uasid: 0x0B,
    name: 'O2 Sensor B1S2 — Опорное напряжение',
    defaultVal: 680,  // 0.680 В
    defaultMin: 500,  // 0.500 В
    defaultMax: 850   // 0.850 В
  },
  {
    id: 'cat_b1',
    mid: 0x21,
    tid: 0x81,
    uasid: 0x20,
    name: 'Catalyst Monitor Bank 1 — Индекс старения',
    defaultVal: 18000, // ~27.5 %
    defaultMin: 0,
    defaultMax: 45000  // ~68.7 %
  },
  {
    id: 'misfire_cyl1',
    mid: 0xA2,
    tid: 0x0B,
    uasid: 0x01,
    name: 'Misfire Cylinder 1 — Счётчик пропусков EWMA',
    defaultVal: 0,
    defaultMin: 0,
    defaultMax: 15
  },
  {
    id: 'misfire_cyl2',
    mid: 0xA3,
    tid: 0x0B,
    uasid: 0x01,
    name: 'Misfire Cylinder 2 — Счётчик пропусков EWMA',
    defaultVal: 0,
    defaultMin: 0,
    defaultMax: 15
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SERVICE_01_PIDS: PROCESSED_PIDS,
    SERVICE_09_PIDS,
    SERVICE_05_SENSORS,
    SERVICE_05_TIDS,
    SERVICE_06_UAS,
    SERVICE_06_PRESETS
  };
} else {
  window.SERVICE_01_PIDS = PROCESSED_PIDS;
  window.SERVICE_09_PIDS = SERVICE_09_PIDS;
  window.SERVICE_05_SENSORS = SERVICE_05_SENSORS;
  window.SERVICE_05_TIDS = SERVICE_05_TIDS;
  window.SERVICE_06_UAS = SERVICE_06_UAS;
  window.SERVICE_06_PRESETS = SERVICE_06_PRESETS;
}