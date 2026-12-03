// engine.ts – składa reguły tej gry na rdzeniu tur

import { createRunner } from '../core/runner.ts';
import { CONFIG } from './config.ts';
import { Player } from './player.ts';
import { createRng } from './random.ts';
import { playTurn } from './turn.ts';
import type { Game, GameContext, GameEvent, PlayerConfig, PlayerLike } from './types.ts';

export function createGame({ players, seed }: { players: PlayerConfig[]; seed: number }): Game {
  const rng = createRng(seed);
  const listeners: Array<(event: GameEvent) => void> = [];
  const emit = (event: GameEvent): void => { for (const fn of listeners) fn(event); };
  const log = (text: string): void => emit({ type: 'log', text });

  // Kolejność tur losuje osobny generator, więc kości padają tak samo dla danego ziarna
  const order = [...players];
  const orderRng = createRng(seed + 1);
  for (let i = order.length - 1; i > 0; i--) {
    const j = orderRng.int(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }

  let ctx: GameContext;
  const runner = createRunner<PlayerLike>({
    players: order.map((p, i) => new Player({ id: i, name: p.name, animal: p.animal, isBot: p.isBot })),
    playTurn: player => playTurn(ctx, player),
    emit
  });

  ctx = {
    rng,
    state: runner.state,
    emit,
    log,
    field: null,
    extra: false,
    lastRoll: 0,

    roll(player: PlayerLike): number {
      const value = rng.int(6) + 1;
      ctx.lastRoll = value;
      emit({ type: 'roll', value, playerId: player.id });
      return value;
    },

    move(player: PlayerLike, to: number, jump = false): boolean {
      const from = player.position;
      player.position = Math.max(CONFIG.start, Math.min(CONFIG.meta, to));
      const path: number[] = [];
      if (!jump) {
        const step = player.position >= from ? 1 : -1;
        for (let id = from + step; id !== player.position + step; id += step) path.push(id);
      }
      emit({ type: 'move', playerId: player.id, from, to: player.position, path, jump });
      if (player.position < CONFIG.meta) return true;
      log(`🏆 ${player.emoji} ${player.name} dotarł/a do METY!`);
      runner.finish(player);
      return false;
    }
  };

  return {
    state: runner.state,
    act: runner.act,
    answer: runner.answer,
    resign: runner.resign,
    current: runner.current,
    random: n => rng.int(n),
    subscribe(fn) { listeners.push(fn); },
    start: runner.start
  };
}
