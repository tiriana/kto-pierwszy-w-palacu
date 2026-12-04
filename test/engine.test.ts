import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

import { createGame } from '../src/game/engine.ts';
import { CONFIG } from '../src/game/config.ts';
import { createRng } from '../src/game/random.ts';
import { botStep } from '../src/game/bot.ts';
import { appliesToField, firstPassField } from '../src/game/movement.ts';
import { validateConfig } from '../src/game/config-validate.ts';
import { BEHAVIOR_NAMES } from '../src/game/behaviors.ts';
import type { AnimalConfig, Game, GameConfig, PlayerConfig } from '../src/game/types.ts';

function bots(count: number): PlayerConfig[] {
  return CONFIG.animals.slice(0, count).map((animal, i) => ({
    name: `Bot ${i + 1}`,
    animal,
    isBot: true
  }));
}

function playToEnd(game: Game): { log: string[]; decisions: number } {
  const log: string[] = [];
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
  const seen = new Set<number>();
  for (const row of CONFIG.rows) {
    for (const id of row) {
      if (id === -1) continue;
      assert.ok(!seen.has(id), `pole ${id} występuje dwa razy`);
      seen.add(id);
    }
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({ length: 123 }, (_, i) => i + 1));

  for (const field of Object.values(CONFIG.fields)) {
    if (field.target === null) continue;
    if (field.type === 'shortcut') assert.ok(field.target > field.id, `skrót ${field.id} → ${field.target}`);
    if (field.type === 'eagle') assert.ok(field.target < field.id, `orzeł ${field.id} → ${field.target}`);
    assert.ok(CONFIG.fields[field.target], `pole ${field.id} wskazuje na nieistniejące ${field.target}`);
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
      assert.ok(game.state.winner);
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
      { name: 'Człowiek', animal: CONFIG.animals[0], isBot: false },
      { name: 'Bot', animal: CONFIG.animals[1], isBot: true }
    ],
    seed: 3
  });
  game.start();

  assert.equal(game.state.pending?.kind, 'wait');
  assert.equal(botStep(game), false);
  assert.equal(game.state.pending?.kind, 'wait');
  assert.equal(game.state.turn, 1);
});

test('rezygnacja usuwa gracza z obiegu, a bez graczy kończy grę', () => {
  const game = createGame({ players: bots(2), seed: 11 });
  game.start();

  game.resign(1);
  assert.equal(game.state.players[1].resigned, true);
  assert.equal(game.state.over, false);

  const currentPlayer = game.state.players[game.state.currentIdx];
  game.resign(currentPlayer.id);
  assert.equal(game.state.over, true);
  assert.equal(game.state.pending, null);
});

test('walidacja wykrywa zduplikowaną postać i nieznane zachowanie', () => {
  assert.equal(validateConfig(), true);

  const duplicate = { ...CONFIG, animals: [...CONFIG.animals, CONFIG.animals[0]] };
  assert.throws(() => validateConfig(duplicate), /występuje dwa razy/);

  const unknown = {
    ...CONFIG,
    animals: [{ ...CONFIG.animals[0], onRoll: [{ use: 'nie-ma-takiego' }] }]
  } as unknown as GameConfig;
  assert.throws(() => validateConfig(unknown), /nieznane zachowanie/);
});

test('schema JSON zgadza się z rejestrem zachowań i typami pól', () => {
  const animalsSchema = JSON.parse(
    readFileSync(new URL('../src/data/schema/animals.schema.json', import.meta.url), 'utf8')
  ) as { $defs: { rule: { properties: { use: { enum: string[] } } } } };

  assert.deepEqual(
    [...animalsSchema.$defs.rule.properties.use.enum].sort(),
    [...BEHAVIOR_NAMES].sort(),
    'enum use w schema musi równać się rejestrowi zachowań'
  );

  const typesSchema = JSON.parse(
    readFileSync(new URL('../src/data/schema/field-types.schema.json', import.meta.url), 'utf8')
  ) as { properties: Record<string, unknown> };

  assert.deepEqual(
    Object.keys(typesSchema.properties).sort(),
    Object.keys(CONFIG.fieldTypes).sort(),
    'schema musi znać dokładnie te typy pól'
  );
});

function leaper(distance: number): AnimalConfig {
  const swan = CONFIG.animals.find(animal => animal.id === 'swan');
  assert.ok(swan?.onRoll);

  return {
    ...swan,
    onRoll: swan.onRoll.map(rule => ({ ...rule, distance }))
  };
}

function leapAsked(distance: number): boolean | null {
  for (let seed = 1; seed <= 300; seed++) {
    const game = createGame({
      players: [
        { name: 'Łabędź', animal: leaper(distance), isBot: true },
        { name: 'Osioł', animal: CONFIG.animals[1], isBot: true }
      ],
      seed
    });
    const log: string[] = [];
    game.subscribe(event => { if (event.type === 'log') log.push(event.text); });
    game.start();
    if (game.state.players[game.state.currentIdx].animal.id !== 'swan') continue;

    game.act();
    if (!log.some(text => text.includes('rzucił 6'))) continue;
    return game.state.pending?.kind === 'answer';
  }
  return null;
}

test('lot pyta tylko wtedy, gdy daje więcej pól niż marsz', () => {
  assert.equal(leapAsked(3), false);
  assert.equal(leapAsked(9), true);
});

function grantsExtra(player: any, fieldId: number): boolean {
  const field = CONFIG.fields[fieldId];
  if (!field) return false;

  const fromType = CONFIG.fieldTypes[field.type]?.rules?.some(rule => rule.use === 'extraMove');
  const fromAnimal = (player.animal.onField ?? []).some(
    (rule: any) => rule.use === 'extraMove' && appliesToField(rule, field.type)
  );
  return Boolean(fromType || fromAnimal);
}

test('dodatkowy rzut przysługuje tylko po polu, które go daje', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const game = createGame({ players: bots(7), seed });
    let landings: number[] = [];
    game.subscribe(event => {
      if (event.type === 'roll') landings = [];
      if (event.type === 'move') landings.push(event.to);
    });
    game.start();

    let guard = 0;
    while (!game.state.over && guard < 20000) {
      const pending = game.state.pending;
      const player = game.state.players[game.state.currentIdx];

      if (pending?.kind === 'wait' && pending.label.includes('Dodatkowy')) {
        assert.ok(
          landings.some(id => grantsExtra(player, id)),
          `seed ${seed}: dodatkowy rzut bez pola, które go daje (${landings.join(', ')})`
        );
      }

      if (!botStep(game)) break;
      guard++;
    }
  }
});

test('rzeka jest obsługiwana raz, a nie drugi raz jako pole przejścia', () => {
  const frog = CONFIG.animals.find(animal => animal.id === 'frog');
  assert.ok(frog);

  const river = Object.values(CONFIG.fields).find(field => field.type === 'river');
  assert.ok(river);

  const player = { position: Math.max(0, river.id - 4), animal: frog };
  assert.equal(firstPassField(player as never, player.position, river.id + 3), null);

  const cat = CONFIG.animals.find(animal => animal.id === 'cat');
  const shortcut = Object.values(CONFIG.fields).find(field => field.type === 'shortcut');
  assert.ok(cat && shortcut);

  const catPlayer = { position: Math.max(0, shortcut.id - 2), animal: cat };
  assert.equal(firstPassField(catPlayer as never, catPlayer.position, shortcut.id + 1), shortcut.id);
});
