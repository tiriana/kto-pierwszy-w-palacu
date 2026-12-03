import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import type { PlayerLike } from '../src/game/types.ts';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/' });

(globalThis as Record<string, unknown>).window = dom.window;
(globalThis as Record<string, unknown>).document = dom.window.document;

const view = await import('../src/ui/view.ts');
const dialogs = await import('../src/ui/dialogs.ts');

const player = {
  id: 0,
  name: '<img src=x onerror="window.__xss=1">',
  emoji: '🦢',
  color: '#fff',
  position: 3,
  resigned: false,
  skippingTurn: false,
  waitingOnRiver: false,
  fogActive: false
} as PlayerLike;

test('imiona graczy nie są interpretowane jako HTML', () => {
  view.renderPlayerList([player], 0);

  assert.equal(document.querySelectorAll('#players-list img').length, 0);
  assert.match(document.querySelector('#players-list strong')?.textContent ?? '', /<img src=x/);
});

test('treść pytania jest tekstem, nie HTML', () => {
  dialogs.showQuestion('<b>wilk</b>', ['Tak', 'Nie'], () => {});

  assert.equal(document.querySelectorAll('#question-message b').length, 0);
  assert.equal(document.getElementById('question-message')?.textContent, '<b>wilk</b>');
  assert.equal(document.querySelectorAll('#question-buttons .question-btn').length, 2);
});
