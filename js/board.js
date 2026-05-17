// board.js – definicja planszy (pola i układ)

// Łącznie 65 pól: 0 = START, 64 = META
// Plansza to wężyk 7 rzędów × 10 kolumn (ostatni rząd ma tylko 5 pól)
//
// Układ wizualny (od dołu do góry, każdy rząd z lewej do prawej):
//   Rząd 0 (dół) : pola  0 →  9  (L→P)
//   Rząd 1       : pola 19 → 10  (P→L, tj. wyświetlamy 19,18,...,10)
//   Rząd 2       : pola 20 → 29  (L→P)
//   Rząd 3       : pola 39 → 30  (P→L)
//   Rząd 4       : pola 40 → 49  (L→P)
//   Rząd 5       : pola 59 → 50  (P→L)
//   Rząd 6 (góra): pola 60 → 64  (L→P, pozostałe 5 komórek puste)

const BOARD_ROWS = [
  // rząd 0 – wyświetlany na dole (indeks CSS 6)
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  // rząd 1
  [19, 18, 17, 16, 15, 14, 13, 12, 11, 10],
  // rząd 2
  [20, 21, 22, 23, 24, 25, 26, 27, 28, 29],
  // rząd 3
  [39, 38, 37, 36, 35, 34, 33, 32, 31, 30],
  // rząd 4
  [40, 41, 42, 43, 44, 45, 46, 47, 48, 49],
  // rząd 5
  [59, 58, 57, 56, 55, 54, 53, 52, 51, 50],
  // rząd 6 – wyświetlany na górze (indeks CSS 0), reszta = -1 (puste)
  [60, 61, 62, 63, 64, -1, -1, -1, -1, -1]
];

// Definicje pól specjalnych { typ, opcjonalny cel (dla skrótów/orłów) }
const SPECIAL_FIELDS_DEF = {
  3:  { type: 'spring' },
  7:  { type: 'river' },
  11: { type: 'forest' },
  15: { type: 'shortcut', target: 25 },
  18: { type: 'eagle',    target: 10 },
  22: { type: 'swamp' },
  27: { type: 'fog' },
  31: { type: 'spring' },
  34: { type: 'river' },
  38: { type: 'forest' },
  41: { type: 'shortcut', target: 52 },
  44: { type: 'eagle',    target: 36 },
  48: { type: 'swamp' },
  51: { type: 'fog' },
  54: { type: 'river' },
  57: { type: 'forest' },
  60: { type: 'spring' },
  62: { type: 'eagle',    target: 55 }
};

// Budowanie tablicy pól
function buildBoard() {
  const fields = [];
  for (let i = 0; i <= 64; i++) {
    const spec = SPECIAL_FIELDS_DEF[i];
    fields.push({
      id:     i,
      type:   i === 0  ? 'start'
            : i === 64 ? 'meta'
            : spec     ? spec.type
            :            'normal',
      target: spec ? (spec.target !== undefined ? spec.target : null) : null
    });
  }
  return fields;
}

const BOARD = buildBoard();

// Zwraca pozycję {displayRow, col} (displayRow: 0=góra … 6=dół, col: 0…9)
// zwraca null dla pól poza planszą lub pustych komórek (-1)
function fieldGridPos(fieldId) {
  if (fieldId < 0 || fieldId > 64) return null;
  for (let r = 0; r < BOARD_ROWS.length; r++) {
    const c = BOARD_ROWS[r].indexOf(fieldId);
    if (c !== -1) return { displayRow: 6 - r, col: c };
  }
  return null;
}

// Zwraca listę pól specjalnych danego typu
function fieldsOfType(type) {
  return BOARD.filter(f => f.type === type);
}
