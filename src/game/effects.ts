// effects.ts – efekty pól: reguły postaci, potem reguły typu pola

import { CONFIG } from './config.ts';
import { runRules, defaultField } from './behaviors.ts';
import type { GameContext, PlayerLike, TurnRequest } from './types.ts';

export function* applyField(ctx: GameContext, player: PlayerLike): Generator<TurnRequest, boolean, number> {
  const field = CONFIG.fields[player.position];
  if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta') return false;

  ctx.field = field;
  ctx.extra = false;

  const handled = yield* runRules(ctx, player, player.animal.onField ?? [], { field });
  if (handled === undefined) yield* defaultField(ctx, player);

  return ctx.extra;
}
