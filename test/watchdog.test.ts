import test from 'node:test';
import assert from 'node:assert';

import { createWatchdog } from '../src/ui/watchdog.ts';
import type { Game, PlayerLike } from '../src/game/types.ts';

function fakeGame(isBot: boolean): Game {
  const player = { id: 0, name: isBot ? 'Bot' : 'Człowiek', isBot, resigned: false } as PlayerLike;
  return {
    state: {
      players: [player],
      currentIdx: 0,
      turn: 1,
      pending: { kind: 'wait', label: 'Rzuć', playerId: 0 },
      winner: null,
      over: false
    }
  } as unknown as Game;
}

test('watchdog zgłasza bota, który nie podejmie decyzji', () => {
  const game = fakeGame(true);
  const reported: string[] = [];
  const check = createWatchdog({ getEngine: () => game, onStuck: p => reported.push(p.name), timeoutMs: -1 });

  check();
  check();

  assert.deepEqual(reported, ['Bot']);
});

test('watchdog nie zgłasza człowieka przy stole', () => {
  const game = fakeGame(false);
  const reported: string[] = [];
  const check = createWatchdog({ getEngine: () => game, onStuck: p => reported.push(p.name), timeoutMs: -1 });

  check();
  check();

  assert.deepEqual(reported, []);
});
