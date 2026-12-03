// config.ts – konfiguracja gry z plików JSON
import boardData from '../../data/board.json' with { type: 'json' };
import animalsData from '../../data/animals.json' with { type: 'json' };
import fieldTypes from '../../data/field-types.json' with { type: 'json' };
const board = boardData;
const animals = animalsData.animals;
const fieldTypeMap = Object.fromEntries(Object.entries(fieldTypes).filter(([key]) => key !== '$schema'));
function buildFields(data) {
    const fields = { 0: { id: 0, type: 'normal', target: null } };
    for (const row of data.rows) {
        for (const id of row) {
            if (id === -1 || fields[id])
                continue;
            fields[id] = { id, type: 'normal', target: null };
        }
    }
    for (const [id, def] of Object.entries(data.fields)) {
        fields[Number(id)] = { id: Number(id), type: def.type, target: def.target ?? null };
    }
    fields[data.start].type = 'start';
    fields[data.meta].type = 'meta';
    return fields;
}
export const CONFIG = {
    start: board.start,
    meta: board.meta,
    rows: board.rows,
    river: board.river ?? [],
    fieldTypes: fieldTypeMap,
    fields: buildFields(board),
    animals
};
export function getAnimal(id) {
    return CONFIG.animals.find(a => a.id === id) ?? null;
}
