const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = ['board.js', 'animals.js', 'player.js', 'dice.js', 'specialFields.js', 'ui.js', 'main.js', 'bot.js'];

// Ładuje prawdziwy index.html i skrypty gry, ale z zegarem i losowaniem pod kontrolą testu.
function loadGame(seed = 1) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true });
  const w = dom.window;

  for (const file of SCRIPTS) {
    const el = w.document.createElement('script');
    el.textContent = fs.readFileSync(path.join(ROOT, 'js', file), 'utf8');
    w.document.body.appendChild(el);
  }
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));

  let rand = seed;
  w.Math.random = () => {
    rand = (rand * 1664525 + 1013904223) >>> 0;
    return rand / 4294967296;
  };

  let now = 0;
  let nextId = 1;
  const queue = [];
  w.setTimeout = (fn, ms = 0) => { queue.push({ id: nextId, at: now + ms, fn, every: 0 }); return nextId++; };
  w.setInterval = (fn, ms = 0) => { queue.push({ id: nextId, at: now + ms, fn, every: ms }); return nextId++; };
  w.clearTimeout = w.clearInterval = id => {
    const i = queue.findIndex(t => t.id === id);
    if (i !== -1) queue.splice(i, 1);
  };

  return {
    w, doc: w.document,
    start(playerCount = 2, names = [], bots = []) {
      const select = w.document.getElementById('player-count');
      select.value = String(playerCount);
      select.dispatchEvent(new w.Event('change'));
      names.forEach((name, i) => { w.document.getElementById(`player-name-${i}`).value = name; });
      bots.forEach(i => { w.document.getElementById(`player-bot-${i}`).checked = true; });
      w.document.getElementById('start-btn').click();
    },
    // Wykonuje wszystkie zaplanowane kroki animacji, aż gra czeka na gracza.
    async flush() {
      while (queue.length) {
        queue.sort((a, b) => a.at - b.at || a.id - b.id);
        const timer = queue.shift();
        now = timer.at;
        if (timer.every) queue.push({ ...timer, at: now + timer.every });
        timer.fn();
        await new Promise(resolve => setImmediate(resolve));
      }
    },
    // Przewija zegar do momentu spełnienia warunku; nie usuwa zaplanowanych timerów.
    async runUntil(predicate, maxMs = 1800000) {
      while (queue.length) {
        queue.sort((a, b) => a.at - b.at || a.id - b.id);
        const timer = queue[0];
        if (timer.at > maxMs) break;
        queue.shift();
        now = timer.at;
        if (timer.every) queue.push({ ...timer, at: now + timer.every });
        timer.fn();
        await new Promise(resolve => setImmediate(resolve));
        if (predicate()) return now;
      }
      return now;
    },
  };
}

test('plansza ma 123 unikalne pola, a skróty i orły prowadzą w dobrą stronę', () => {
  const { w } = loadGame();
  const BOARD = w.eval('BOARD');
  const seen = new Set();
  for (const row of w.eval('BOARD_ROWS')) {
    for (const id of row) {
      if (id === -1) continue;
      assert.ok(!seen.has(id), `pole ${id} występuje dwa razy`);
      seen.add(id);
    }
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({ length: 123 }, (_, i) => i + 1));

  for (let id = 1; id <= 123; id++) {
    const field = BOARD[id];
    if (field.target === null) continue;
    if (field.type === 'shortcut') assert.ok(field.target > id, `skrót ${id} → ${field.target}`);
    if (field.type === 'eagle') assert.ok(field.target < id, `orzeł ${id} → ${field.target}`);
    assert.ok(BOARD[field.target], `pole ${id} wskazuje na nieistniejące ${field.target}`);
  }
});

test('rozgrywka 2–5 graczy kończy się zwycięzcą na mecie', async () => {
  for (const playerCount of [2, 3, 4, 5]) {
    const game = loadGame(playerCount);
    game.start(playerCount);

    for (let step = 0; step < 500 && game.w.Game.phase !== 'over'; step++) {
      const question = game.doc.getElementById('question-box');
      if (!question.classList.contains('hidden')) {
        game.doc.querySelector('#question-buttons .question-btn').click();
      } else {
        game.doc.getElementById('roll-btn').click();
      }
      await game.flush();
    }

    const { Game } = game.w;
    assert.equal(Game.phase, 'over');
    assert.equal(Game.winner.position, 123);
    for (const player of Game.players) {
      assert.ok(player.position >= 1 && player.position <= 123, `pole ${player.position}`);
    }
  }
});

test('imiona graczy nie są interpretowane jako HTML', () => {
  const { w, doc, start } = loadGame();
  start(2, ['<img src=x onerror="window.__xss=1">']);

  assert.equal(w.__xss, undefined);
  assert.equal(doc.querySelectorAll('#players-list img, #current-player-name img').length, 0);
  assert.match(doc.querySelector('#players-list strong').textContent, /<img src=x/);
});

test('boty same rozgrywają partie 2–5 graczy do końca', async () => {
  for (const playerCount of [2, 3, 4, 5]) {
    for (const seed of [1, 7, 42]) {
      const game = loadGame(seed * 100 + playerCount);
      game.start(playerCount, [], Array.from({ length: playerCount }, (_, i) => i));
      await game.runUntil(() => game.w.Game.phase === 'over');

      const { Game } = game.w;
      assert.equal(Game.phase, 'over', `seed ${seed}, ${playerCount} graczy`);
      assert.equal(Game.winner.position, 123);
      for (const player of Game.players) {
        assert.equal(player.resigned, false, 'bot nie powinien rezygnować w normalnej grze');
        assert.ok(player.position >= 1 && player.position <= 123, `pole ${player.position}`);
      }
    }
  }
});

test('bot zgłasza problem i opuszcza grę, gdy nie może wykonać ruchu', async () => {
  const game = loadGame(5);
  game.start(2, [], [0, 1]);

  // Stan, z którego żaden przycisk nie wychodzi – bot musi to wykryć.
  game.w.eval('hideRollButton()');
  game.w.Game.phase = 'moving';

  await game.runUntil(() => game.w.Game.players[0].resigned, 60000);
  assert.equal(game.w.Game.players[0].resigned, true);
  assert.match(game.doc.getElementById('log-entries').textContent, /opuszcza grę/);

  await game.runUntil(() => game.w.Game.phase === 'over');
  assert.equal(game.w.Game.phase, 'over');
  assert.equal(game.w.Game.winner.position, 123);
});

test('bot nie zagrywa za człowieka', async () => {
  const game = loadGame(3);
  game.start(2, [], [1]);

  await game.runUntil(() => game.w.Game.phase === 'waiting-roll', 5000);
  const phase = game.w.Game.phase;
  await game.runUntil(() => false, 3000);

  assert.equal(game.w.Game.phase, phase);
  assert.equal(game.w.Game.players[0].position, 1);
});
