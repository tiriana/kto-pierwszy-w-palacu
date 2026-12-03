import test from 'node:test';
import assert from 'node:assert';

import { createGame } from '../js/engine.js';
import { BOARD, BOARD_ROWS } from '../js/board.js';
import { createRng } from '../js/random.js';
import { botStep } from '../js/bot.js';

const ANIMAL_ORDER = ['swan', 'donkey', 'fox', 'frog', 'wolf', 'cat', 'cricket'];

function bots(count) {
  return ANIMAL_ORDER.slice(0, count).map((animalId, i) => ({
    name: `Bot ${i + 1}`,
    animalId,
    isBot: true
  }));
}

function playToEnd(game) {
  const log = [];
  game.subscribe(event => { if (event.type === 'log') log.push(event.text); });
  game.start();

  let decisions = 0;
  while (!game.state.over && decisions < 100000) {
    if (!botStep(game)) break;
    decisions++;
  }
  return { log, decisions };
}

test('plansza ma 123 unikalne pola, a skróty i orły prowadzą w dobrą stronę', () => {
  const seen = new Set();
  for (const row of BOARD_ROWS) {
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

test('generator z ziarnem daje powtarzalne liczby', () => {
  const a = createRng(42);
  const b = createRng(42);
  const c = createRng(43);

  const seqA = Array.from({ length: 20 }, () => a.int(1000));
  const seqB = Array.from({ length: 20 }, () => b.int(1000));
  const seqC = Array.from({ length: 20 }, () => c.int(1000));

  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
});

test('boty same rozgrywają partie 2–7 graczy do końca', () => {
  for (const count of [2, 3, 4, 5, 6, 7]) {
    for (const seed of [1, 7, 42]) {
      const game = createGame({ players: bots(count), seed });
      playToEnd(game);

      assert.equal(game.state.over, true, `seed ${seed}, ${count} graczy`);
      assert.equal(game.state.winner.position, 123);
      for (const player of game.state.players) {
        assert.equal(player.resigned, false, 'bot nie powinien rezygnować w normalnej grze');
        assert.ok(player.position >= 1 && player.position <= 123);
      }
    }
  }
});

test('ten sam seed daje identyczny przebieg partii', () => {
  const first = createGame({ players: bots(3), seed: 2024 });
  const second = createGame({ players: bots(3), seed: 2024 });

  const a = playToEnd(first);
  const b = playToEnd(second);

  assert.deepEqual(a.log, b.log);
  assert.deepEqual(
    first.state.players.map(p => p.position),
    second.state.players.map(p => p.position)
  );
});

test('bot nie zagrywa za człowieka', () => {
  const game = createGame({
    players: [
      { name: 'Człowiek', animalId: 'swan', isBot: false },
      { name: 'Bot', animalId: 'donkey', isBot: true }
    ],
    seed: 3
  });
  game.start();

  assert.equal(game.state.pending.kind, 'roll');
  assert.equal(botStep(game), false);
  assert.equal(game.state.pending.kind, 'roll');
  assert.equal(game.state.turn, 1);
});

test('rezygnacja usuwa gracza z obiegu, a bez graczy kończy grę', () => {
  const game = createGame({ players: bots(2), seed: 11 });
  game.start();

  game.resign(1);
  assert.equal(game.state.players[1].resigned, true);
  assert.equal(game.state.over, false);

  const current = game.state.players[game.state.currentIdx];
  game.resign(current.id);
  assert.equal(game.state.over, true);
  assert.equal(game.state.pending, null);
});
