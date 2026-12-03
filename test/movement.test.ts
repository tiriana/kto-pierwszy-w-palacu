import test from 'node:test';
import assert from 'node:assert';

import { CONFIG } from '../src/game/config.ts';
import { firstPassField, stopOnCrossedField } from '../src/game/movement.ts';
import type { PlayerLike } from '../src/game/types.ts';

function playerOn(animalId: string, position: number): PlayerLike {
  const animal = CONFIG.animals.find(a => a.id === animalId);
  assert.ok(animal);
  return {
    id: 0, name: 'Gracz', emoji: '', color: '', position, animal,
    isBot: false, resigned: false, skippingTurn: false,
    fogActive: false, usedAbilities: new Set(), resetTurnFlags() {}
  };
}

test('rzeka zatrzymuje ruch, chyba że postać ją ignoruje', () => {
  assert.equal(stopOnCrossedField(playerOn('donkey', 24), 24, 28), 25);
  assert.equal(stopOnCrossedField(playerOn('swan', 24), 24, 28), null);
  assert.equal(stopOnCrossedField(playerOn('donkey', 23), 23, 24), null);
});

test('kot dostaje szansę na skrót także wtedy, gdy przez niego przechodzi', () => {
  assert.equal(firstPassField(playerOn('cat', 14), 14, 18), 15);
  assert.equal(firstPassField(playerOn('donkey', 14), 14, 18), null);
  assert.equal(firstPassField(playerOn('cat', 15), 15, 18), null);
  assert.equal(firstPassField(playerOn('cat', 14), 14, 15), null);
});
