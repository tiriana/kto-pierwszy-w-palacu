import test from 'node:test';
import assert from 'node:assert';

import { bestAnswer, escapeIndex, pickAnswer } from '../src/game/bot.ts';
import { CONFIG } from '../src/game/config.ts';
import type { PlayerLike } from '../src/game/types.ts';

function playerOn(animalId: string, position: number): PlayerLike {
  const animal = CONFIG.animals.find(a => a.id === animalId);
  assert.ok(animal);
  return {
    id: 0, name: 'Bot', emoji: '', color: '', position, animal,
    isBot: true, resigned: false, skippingTurn: false,
    fogActive: false, usedAbilities: new Set(), resetTurnFlags() {}
  };
}

test('bot wybiera opcję z największą liczbą pól', () => {
  assert.equal(bestAnswer(['Tak, 2 pól', 'Nie, 3 pól']), 1);
  assert.equal(bestAnswer(['Tak, leć 9 pól!', 'Nie, idź 4 pól']), 0);
  assert.equal(bestAnswer(['1 pole', '2 pola', '3 pola']), 2);
});

test('bez liczb bot bierze pierwszą opcję bez przeczenia', () => {
  assert.equal(bestAnswer(['Rzuć!', 'Nie, przyjmij efekt']), 0);
  assert.equal(bestAnswer(['Doganiaj!', 'Nie']), 0);
  assert.equal(bestAnswer(['Nie, czekaj', 'Tak, idź']), 1);
});

test('losowy bot pyta generator o indeks', () => {
  const options = ['a', 'b', 'c'];
  assert.equal(pickAnswer(options, 'random', n => n - 1), 2);
  assert.equal(pickAnswer(options, 'smart', () => {
    throw new Error('smart nie losuje');
  }), 0);
});

test('bot wybiera skrót, nawet gdy opcja jest krótsza', () => {
  assert.equal(bestAnswer(['1 pole', '2 pola'], playerOn('donkey', 14)), 0);
});

test('bot wybiera źródło dla dodatkowego ruchu', () => {
  assert.equal(bestAnswer(['1 pole', '2 pola'], playerOn('donkey', 9)), 0);
});

test('bot omija bagno, chyba że postać je lubi', () => {
  assert.equal(bestAnswer(['1 pole', '2 pola'], playerOn('donkey', 12)), 1);
  assert.equal(bestAnswer(['1 pole', '2 pola'], playerOn('frog', 12)), 0);
});


test('bot zostaje na polu orła zamiast uciekać', () => {
  assert.equal(bestAnswer(['Zostań na polu', 'Uciekaj']), 0);
});

test('łabędź wybiera marsz, gdy trafia na lepszy skrót niż lot', () => {
  assert.equal(bestAnswer(['Tak, leć 9 pól!', 'Nie, idź 3 pól'], playerOn('swan', 43)), 1);
});

test('lis rzuca na ucieczkę tylko z pól o złym efekcie', () => {
  assert.equal(escapeIndex(playerOn('fox', 13)), 0);
  assert.equal(escapeIndex(playerOn('fox', 19)), 0);
  assert.equal(escapeIndex(playerOn('fox', 15)), 1);
  assert.equal(escapeIndex(playerOn('fox', 10)), 1);
  assert.equal(escapeIndex(playerOn('fox', 12)), null);
});

test('imiona z cyframi nie są traktowane jak liczba pól', () => {
  assert.equal(bestAnswer(['Gracz 2', 'Gracz 5', 'Nie']), 0);
});

test('żaba woli przepłynąć rzekę niż się na niej zatrzymać', () => {
  assert.equal(bestAnswer(['1 pole', '5 pól'], playerOn('frog', 24)), 1);
  assert.equal(bestAnswer(['1 pole', '5 pól'], playerOn('donkey', 24)), 0);
});

test('wilk liczy szansę na przepłynięcie rzeki', () => {
  assert.equal(bestAnswer(['1 pole', '5 pól'], playerOn('wolf', 24)), 1);
});
