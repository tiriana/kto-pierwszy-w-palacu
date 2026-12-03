// config.js – konfiguracja gry z plików JSON

import boardData from '../data/board.json' with { type: 'json' };
import animalsData from '../data/animals.json' with { type: 'json' };
import fieldTypes from '../data/field-types.json' with { type: 'json' };

function buildFields(board) {
  const fields = { 0: { id: 0, type: 'normal', target: null } };

  for (const row of board.rows) {
    for (const id of row) {
      if (id === -1 || fields[id]) continue;
      fields[id] = { id, type: 'normal', target: null };
    }
  }

  for (const [id, def] of Object.entries(board.fields)) {
    fields[id] = { id: Number(id), type: def.type, target: def.target ?? null };
  }

  fields[board.start].type = 'start';
  fields[board.meta].type = 'meta';
  return fields;
}

export const CONFIG = {
  start: boardData.start,
  meta: boardData.meta,
  rows: boardData.rows,
  fieldTypes,
  fields: buildFields(boardData),
  animals: animalsData.animals
};

export function getAnimal(id) {
  return CONFIG.animals.find(a => a.id === id) || null;
}
