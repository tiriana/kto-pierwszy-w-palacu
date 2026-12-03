// config.ts – konfiguracja gry z plików JSON

import boardData from '../../data/board.json' with { type: 'json' };
import animalsData from '../../data/animals.json' with { type: 'json' };
import houseRules from '../../data/house-rules.json' with { type: 'json' };
import fieldTypes from '../../data/field-types.json' with { type: 'json' };
import type { AnimalConfig, BoardData, Field, FieldTypeConfig, GameConfig } from './types.ts';

const board = boardData as BoardData;
const printAnimals = (animalsData as { animals: AnimalConfig[] }).animals;
const houseOverrides = (houseRules as { animals: Record<string, Partial<AnimalConfig>> }).animals;
const houseAnimals = printAnimals.map(animal =>
  houseOverrides[animal.id] ? { ...animal, ...houseOverrides[animal.id] } : animal
);

export type Ruleset = 'print' | 'house';
const fieldTypeMap = Object.fromEntries(
  Object.entries(fieldTypes as Record<string, unknown>).filter(([key]) => key !== '$schema')
) as Record<string, FieldTypeConfig>;

function buildFields(data: BoardData): Record<number, Field> {
  const fields: Record<number, Field> = { 0: { id: 0, type: 'normal', target: null } };

  for (const row of data.rows) {
    for (const id of row) {
      if (id === -1 || fields[id]) continue;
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

export const CONFIG: GameConfig = {
  start: board.start,
  meta: board.meta,
  rows: board.rows,
  river: board.river ?? [],
  fieldTypes: fieldTypeMap,
  fields: buildFields(board),
  animals: printAnimals
};

export function setRuleset(rules: Ruleset): void {
  CONFIG.animals = rules === 'house' ? houseAnimals : printAnimals;
}

export function getAnimal(id: string): AnimalConfig | null {
  return CONFIG.animals.find(a => a.id === id) ?? null;
}
