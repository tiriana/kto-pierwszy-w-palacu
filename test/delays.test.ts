import test from 'node:test';
import assert from 'node:assert';

import { delaysForSpeed, initialSpeed } from '../src/ui/delays.ts';

test('prędkości 1×, 4×, 8× i 16× skalują opóźnienia', () => {
  assert.deepEqual(delaysForSpeed(1), { roll: 800, move: 500, turn: 400 });
  assert.deepEqual(delaysForSpeed(4), { roll: 200, move: 125, turn: 100 });
  assert.deepEqual(delaysForSpeed(8), { roll: 100, move: 62.5, turn: 50 });
  assert.deepEqual(delaysForSpeed(16), { roll: 50, move: 31.25, turn: 25 });
  assert.deepEqual(delaysForSpeed(0), { roll: 0, move: 0, turn: 0 });
});

test('initialSpeed czyta delay=0 i speed z adresu', () => {
  assert.equal(initialSpeed('?delay=0'), 0);
  assert.equal(initialSpeed('?speed=16'), 16);
  assert.equal(initialSpeed(''), 1);
});
