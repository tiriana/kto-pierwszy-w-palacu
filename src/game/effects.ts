// effects.ts – efekty pól: reguły postaci, potem reguły typu pola

import { CONFIG } from './config.ts';
import { runRules, defaultField } from './behaviors.ts';
import type { GameContext, PlayerLike, TurnRequest } from './types.ts';

export function* applyField(
  ctx: GameContext,
  player: PlayerLike,
  mode: 'land' | 'pass' = 'land'
): Generator<TurnRequest, boolean, number> {
  const field = CONFIG.fields[player.position];
  if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta') return false;

  ctx.field = field;
  ctx.extra = false;

  // Reguła z triggerem "pass" działa tylko wtedy, gdy pole jest przechodzone,
  // a nie kiedy ruch się na nim kończy.
  const rules = (player.animal.onField ?? []).filter(rule =>
    mode === 'pass' ? rule.trigger === 'pass' : rule.trigger !== 'pass'
  );
  const handled = yield* runRules(ctx, player, rules, { field });

  // Przy przejściu nie działa domyślna reguła pola – liczy się tylko zdolność postaci.
  if (mode === 'land' && handled === undefined) yield* defaultField(ctx, player);

  return ctx.extra;
}
