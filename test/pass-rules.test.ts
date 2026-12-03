import test from 'node:test';
import assert from 'node:assert';

import { CONFIG } from '../src/game/config.ts';

test('tylko rzeka zatrzymuje ruch przy przejściu', () => {
  const stopping = Object.entries(CONFIG.fieldTypes)
    .filter(([, type]) => type.stopOnPass)
    .map(([name]) => name);

  assert.deepEqual(stopping, ['river']);
});

test('żaden typ pola nie ma własnej reguły przejścia', () => {
  const withTrigger = Object.entries(CONFIG.fieldTypes)
    .filter(([, type]) => (type.rules ?? []).some(rule => rule.trigger !== undefined))
    .map(([name]) => name);

  assert.deepEqual(withTrigger, []);
});

test('reguły przejścia postaci dotyczą tylko rzeki i skrótu kota', () => {
  const pairs = CONFIG.animals.flatMap(animal => (animal.onField ?? [])
    .filter(rule => rule.trigger === 'pass')
    .map(rule => {
      const field = rule.when?.field;
      return `${animal.id}:${Array.isArray(field) ? field.join('|') : field}`;
    }));

  assert.deepEqual(pairs.sort(), ['cat:shortcut', 'frog:river', 'wolf:river']);
});
