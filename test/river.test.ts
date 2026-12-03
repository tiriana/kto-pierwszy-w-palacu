import test from 'node:test';
import assert from 'node:assert';

import { CONFIG } from '../src/game/config.ts';
import type { RiverTile } from '../src/game/types.ts';

// Pozycja pola na siatce 17 kolumn: START i META zajmują po dwie.
function gridPosition(fieldId: number): { row: number; col: number } | null {
  const display = [...CONFIG.rows].reverse();
  for (const [row, ids] of display.entries()) {
    let col = 0;
    for (const id of ids) {
      if (id === fieldId) return { row, col };
      col += CONFIG.fieldTypes[CONFIG.fields[id]?.type ?? 'normal']?.double ? 2 : 1;
    }
  }
  return null;
}

function key(tile: { row: number; col: number }): string {
  return `${tile.row}:${tile.col}`;
}

test('każde pole rzeki ma kafelek rzeki', () => {
  const tiles = new Set(CONFIG.river.map(key));
  const riverFields = Object.values(CONFIG.fields).filter(f => f.type === 'river');

  assert.ok(riverFields.length > 0);
  for (const field of riverFields) {
    const pos = gridPosition(field.id);
    assert.ok(pos, `pole ${field.id} nie leży na siatce`);
    assert.ok(tiles.has(key(pos)), `brak kafelka rzeki na polu ${field.id}`);
  }
});

test('kafelki rzeki leżą tylko na rzece lub na pustych polach', () => {
  for (const tile of CONFIG.river) {
    const fieldId = rowFieldAt(tile);
    if (fieldId === null) continue;
    assert.equal(CONFIG.fields[fieldId]?.type, 'river', `kafelek na polu ${fieldId}, które nie jest rzeką`);
  }
});

test('rzeka tworzy ciągłą wstęgę', () => {
  const tiles = new Set(CONFIG.river.map(key));
  const height = CONFIG.rows.length;

  for (const tile of CONFIG.river) {
    const neighbours = neighboursOf(tile, tiles, height);
    assert.ok(neighbours.length > 0, `kafelek ${key(tile)} nie łączy się z żadnym innym`);
  }
});

function rowFieldAt(tile: RiverTile): number | null {
  const display = [...CONFIG.rows].reverse();
  const ids = display[tile.row];
  if (!ids) return null;

  let col = 0;
  for (const id of ids) {
    const span = CONFIG.fieldTypes[CONFIG.fields[id]?.type ?? 'normal']?.double ? 2 : 1;
    if (col <= tile.col && tile.col < col + span) return id === -1 ? null : id;
    col += span;
  }
  return null;
}

function neighboursOf(tile: RiverTile, tiles: Set<string>, height: number): string[] {
  const candidates = [
    { row: tile.row - 1, col: tile.col },
    { row: tile.row + 1, col: tile.col },
    { row: tile.row, col: tile.col - 1 },
    { row: tile.row, col: tile.col + 1 }
  ];
  return candidates
    .filter(c => c.row >= 0 && c.row < height && c.col >= 0 && c.col < 17)
    .filter(c => tiles.has(key(c)))
    .map(key);
}
