import test from 'node:test';
import assert from 'node:assert';
import { CONFIG, setRuleset } from '../src/game/config.ts';
import { validateConfig } from '../src/game/config-validate.ts';
import { createGame } from '../src/game/engine.ts';
import { botStep } from '../src/game/bot.ts';

const identity = (): { id: string; name: string; emoji: string; color: string }[] =>
  CONFIG.animals.map(({ id, name, emoji, color }) => ({ id, name, emoji, color }));

test('zasady domowe zostawiają te same postacie i przechodzą walidację', () => {
  setRuleset('print');
  const printed = identity();

  setRuleset('house');
  assert.deepEqual(identity(), printed);
  assert.doesNotThrow(() => validateConfig());

  setRuleset('print');
});

test('zasady domowe dają się rozegrać do końca', () => {
  setRuleset('house');

  for (let seed = 1; seed <= 3; seed++) {
    const players = CONFIG.animals.map((animal, i) => ({
      name: `Bot ${i + 1}`,
      animal,
      isBot: true
    }));
    const game = createGame({ players, seed });
    game.start();

    let actions = 0;
    while (!game.state.over && actions < 20000) {
      assert.equal(botStep(game, 'smart'), true, `seed ${seed}: bot nie ma ruchu na polu ${game.state.players[game.state.currentIdx].position}`);
      actions++;
    }

    assert.equal(game.state.over, true, `seed ${seed}: gra się nie skończyła`);
    assert.ok(game.state.winner);
  }

  setRuleset('print');
});
