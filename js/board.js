// board.js – definicja planszy (pola i układ)

// Łącznie 123 pola: 1 = START, 123 = META
const START_FIELD = 1;
const META_FIELD  = 123;

const EMPTY = -1;

// Układ wizualny od dołu (indeks 0) do góry:
// 7 rzędów + 6 zakrętów (łączników), każdy "pas" ma szerokość 17 pól
const BOARD_ROWS = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
  [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 17],
  [34, 33, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18],
  [35, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
  [36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52],
  [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 53],
  [70, 69, 68, 67, 66, 65, 64, 63, 62, 61, 60, 59, 58, 57, 56, 55, 54],
  [71, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
  [72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88],
  [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 89],
  [106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95, 94, 93, 92, 91, 90],
  [107, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
  [108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123]
];

// Definicje pól specjalnych { typ, opcjonalny cel (dla skrótów/orłów) }
const SPECIAL_FIELDS_DEF = {
  6:   { type: 'fog' },
  10:  { type: 'spring' },
  11:  { type: 'forest' },
  13:  { type: 'swamp' },
  14:  { type: 'eagle', target: 9 },
  15:  { type: 'eagle', target: 9 },
  16:  { type: 'shortcut', target: 21 },
  20:  { type: 'forest' },
  22:  { type: 'eagle', target: 14 },
  23:  { type: 'fog' },
  25:  { type: 'spring' },
  27:  { type: 'shortcut', target: 31 },
  30:  { type: 'fog' },
  32:  { type: 'eagle', target: 22 },
  33:  { type: 'eagle', target: 22 },
  37:  { type: 'spring' },
  38:  { type: 'shortcut', target: 42 },
  39:  { type: 'fog' },
  41:  { type: 'swamp' },
  42:  { type: 'forest' },
  46:  { type: 'swamp' },
  50:  { type: 'shortcut', target: 55 },
  51:  { type: 'fog' },
  52:  { type: 'forest' },
  55:  { type: 'eagle', target: 46 },
  56:  { type: 'eagle', target: 46 },
  58:  { type: 'shortcut', target: 63 },
  60:  { type: 'fog' },
  61:  { type: 'fog' },
  63:  { type: 'swamp' },
  64:  { type: 'spring' },
  68:  { type: 'eagle', target: 58 },
  70:  { type: 'forest' },
  73:  { type: 'fog' },
  75:  { type: 'shortcut', target: 80 },
  76:  { type: 'forest' },
  78:  { type: 'spring' },
  79:  { type: 'shortcut', target: 84 },
  82:  { type: 'eagle', target: 72 },
  85:  { type: 'swamp' },
  87:  { type: 'forest' },
  88:  { type: 'eagle', target: 78 },
  91:  { type: 'shortcut', target: 96 },
  93:  { type: 'eagle', target: 83 },
  94:  { type: 'fog' },
  96:  { type: 'swamp' },
  98:  { type: 'forest' },
  100: { type: 'spring' },
  101: { type: 'shortcut', target: 105 },
  103: { type: 'eagle', target: 93 },
  104: { type: 'eagle', target: 93 },
  109: { type: 'fog' },
  111: { type: 'forest' },
  113: { type: 'spring' },
  116: { type: 'eagle', target: 107 },
  117: { type: 'eagle', target: 107 },
  122: { type: 'swamp' }
};

function buildBoard() {
  const fields = Array(META_FIELD + 1).fill(null);
  fields[0] = { id: 0, type: 'normal', target: null };
  for (let i = START_FIELD; i <= META_FIELD; i++) {
    const spec = SPECIAL_FIELDS_DEF[i];
    fields[i] = {
      id: i,
      type: i === START_FIELD ? 'start'
          : i === META_FIELD  ? 'meta'
          : spec              ? spec.type
          :                     'normal',
      target: spec && spec.target !== undefined ? spec.target : null
    };
  }
  return fields;
}

const BOARD = buildBoard();

// Zwraca pozycję {displayRow, col} (displayRow: 0=góra)
function fieldGridPos(fieldId) {
  if (fieldId < START_FIELD || fieldId > META_FIELD) return null;
  for (let r = 0; r < BOARD_ROWS.length; r++) {
    const c = BOARD_ROWS[r].indexOf(fieldId);
    if (c !== -1) return { displayRow: BOARD_ROWS.length - 1 - r, col: c };
  }
  return null;
}

function fieldsOfType(type) {
  return BOARD.filter(f => f && f.type === type);
}
