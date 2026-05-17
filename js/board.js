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
  5:   { type: 'fog' },
  7:   { type: 'river' },
  10:  { type: 'spring' },
  11:  { type: 'forest' },
  13:  { type: 'swamp' },
  15:  { type: 'shortcut', target: 21 },
  18:  { type: 'spring' },
  19:  { type: 'eagle', target: 14 },
  20:  { type: 'eagle', target: 14 },
  22:  { type: 'forest' },
  25:  { type: 'river' },
  28:  { type: 'fog' },
  31:  { type: 'swamp' },
  32:  { type: 'shortcut', target: 37 },
  36:  { type: 'fog' },
  38:  { type: 'eagle', target: 33 },
  40:  { type: 'river' },
  41:  { type: 'swamp' },
  42:  { type: 'forest' },
  45:  { type: 'spring' },
  46:  { type: 'shortcut', target: 62 },
  49:  { type: 'river' },
  52:  { type: 'shortcut', target: 57 },
  54:  { type: 'forest' },
  56:  { type: 'eagle', target: 51 },
  60:  { type: 'spring' },
  61:  { type: 'swamp' },
  63:  { type: 'fog' },
  65:  { type: 'fog' },
  69:  { type: 'shortcut', target: 74 },
  70:  { type: 'spring' },
  72:  { type: 'eagle', target: 68 },
  73:  { type: 'eagle', target: 68 },
  76:  { type: 'swamp' },
  77:  { type: 'shortcut', target: 80 },
  78:  { type: 'spring' },
  79:  { type: 'forest' },
  83:  { type: 'river' },
  84:  { type: 'swamp' },
  87:  { type: 'shortcut', target: 91 },
  89:  { type: 'spring' },
  92:  { type: 'eagle', target: 86 },
  93:  { type: 'fog' },
  95:  { type: 'forest' },
  96:  { type: 'forest' },
  98:  { type: 'river' },
  99:  { type: 'spring' },
  100: { type: 'swamp' },
  101: { type: 'fog' },
  105: { type: 'shortcut', target: 110 },
  108: { type: 'swamp' },
  109: { type: 'eagle', target: 104 },
  113: { type: 'river' },
  116: { type: 'fog' },
  118: { type: 'forest' }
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
