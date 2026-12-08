// Справочник марок (1 байт кода) и моделей (ASCII, 8 байт с дополнением пробелами 0x20)
const VEHICLE_CATALOG = [
  {
    code: 0x01,
    make: 'VAG (VW / Skoda / Audi)',
    models: ['Polo', 'Rapid', 'Octavia', 'Tiguan', 'Passat', 'Jetta', 'Kodiaq', 'Golf', 'A4', 'Q5']
  },
  {
    code: 0x02,
    make: 'Ford',
    models: ['Focus', 'Mondeo', 'Kuga', 'Fiesta', 'Fusion', 'Explorer', 'Transit', 'EcoSport']
  },
  {
    code: 0x03,
    make: 'Lada (VAZ)',
    models: ['Vesta', 'Granta', 'Largus', 'Niva', 'Priora', 'Kalina', 'XRAY', '2114']
  },
  {
    code: 0x04,
    make: 'Hyundai / Kia',
    models: ['Solaris', 'Rio', 'Creta', 'Sportage', 'Tucson', 'Ceed', 'Optima', 'K5', 'SantaFe', 'Elantra']
  },
  {
    code: 0x05,
    make: 'Toyota / Lexus',
    models: ['Camry', 'Corolla', 'RAV4', 'LandCrui', 'Prado', 'Avensis', 'Hilux', 'RX350', 'NX200']
  },
  {
    code: 0x06,
    make: 'Renault / Nissan / Mitsu',
    models: ['Logan', 'Duster', 'Sandero', 'Kaptur', 'Arkana', 'Qashqai', 'X-Trail', 'Almera', 'Outlandr', 'Lancer']
  },
  {
    code: 0x07,
    make: 'GM (Chevrolet / Opel)',
    models: ['Cruze', 'Aveo', 'Lacetti', 'Niva', 'Cobalt', 'Astra', 'Mokka', 'Insignia', 'Zafira']
  },
  {
    code: 0x08,
    make: 'Mazda',
    models: ['Mazda3', 'Mazda6', 'CX-5', 'CX-7', 'CX-9', 'CX-30']
  },
  {
    code: 0x09,
    make: 'Chery / Omoda / Exeed',
    models: ['Tiggo4', 'Tiggo7', 'Tiggo8', 'Arrizo8', 'C5', 'TXL', 'VX', 'LX']
  },
  {
    code: 0x0A,
    make: 'Geely',
    models: ['Coolray', 'Monjaro', 'Atlas', 'Tugella', 'Emgrand', 'Okavango']
  },
  {
    code: 0x0B,
    make: 'Haval / Great Wall',
    models: ['Jolion', 'F7', 'F7x', 'Dargo', 'H6', 'H9', 'M6', 'Poer']
  },
  {
    code: 0x0C,
    make: 'Changan',
    models: ['CS35Plus', 'CS55Plus', 'CS75Plus', 'UNI-K', 'UNI-V', 'UNI-T', 'Alsvin', 'EadoPlus', 'Hunter']
  },
  {
    code: 0xFF,
    make: 'Generic OBD-II',
    models: ['Generic']
  }
];

// Преобразование строки модели в 8 байт ASCII (обрезка >8 символов, дополнение пробелами 0x20 <8 символов)
function encodeModelAscii8(modelStr) {
  const cleanAscii = String(modelStr || '')
    .replace(/[^\x20-\x7E]/g, ' ') // Оставляем только печатные ASCII-символы
    .slice(0, 8)
    .padEnd(8, ' ');
  return cleanAscii;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VEHICLE_CATALOG, encodeModelAscii8 };
} else {
  window.VEHICLE_CATALOG = VEHICLE_CATALOG;
  window.encodeModelAscii8 = encodeModelAscii8;
}
