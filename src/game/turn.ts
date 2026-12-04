// turn.ts – przebieg jednej tury

import { CONFIG } from './config.ts';
import { applyField } from './effects.ts';
import { runRules } from './behaviors.ts';
import { appliesToField, firstPassField, stopOnCrossedField } from './movement.ts';
import type { GameContext, PlayerLike, RuleValues, TurnRequest } from './types.ts';

export function* playTurn(ctx: GameContext, player: PlayerLike): Generator<TurnRequest, void, number> {
  player.resetTurnFlags();

  if (player.skippingTurn) {
    player.skippingTurn = false;
    ctx.log(`🌲 ${player.name} traci kolejkę w lesie.`);
    return;
  }

  yield* runRules(ctx, player, player.animal.onTurnStart ?? [], {});
  yield* rollLoop(ctx, player, false);
}

function* rollLoop(ctx: GameContext, player: PlayerLike, extra: boolean): Generator<TurnRequest, void, number> {
  let next = extra;
  do {
    void (yield { kind: 'wait', label: next ? '🎲 Dodatkowy ruch' : '🎲 Rzuć kostką' });
    const raw = ctx.roll(player);
    next = yield* resolveRoll(ctx, player, raw);
  } while (next && !ctx.state.over);
}

function* resolveRoll(ctx: GameContext, player: PlayerLike, raw: number): Generator<TurnRequest, boolean, number> {
  let adjusted = raw;

  if (player.fogActive) {
    player.fogActive = false;
    adjusted = Math.max(1, raw - 3);
    ctx.log(`☁️ Mgła! ${player.name} rzucił ${raw} − 3 = ${adjusted}.`);
  } else {
    ctx.log(`${player.emoji} ${player.name} rzucił ${raw}.`);
  }

  // Dodatkowy ruch dotyczy jednego rzutu; bez tego flaga ze źródła ciągnęła
  // kolejne rzuty, bo zwykłe pole jej nie czyściło.
  ctx.extra = false;

  const values: RuleValues = { raw, adjusted, minVal: Math.max(1, adjusted - 1) };
  const result = yield* runRules(ctx, player, player.animal.onRoll ?? [], values);
  const steps = typeof result === 'number' ? result : adjusted;

  const from = player.position;
  let to = Math.min(CONFIG.meta, from + steps);

  const stop = stopOnCrossedField(player, from, to);
  if (stop !== null) {
    ctx.log(`🚶 ${player.name} → pole ${stop}`);
    if (!ctx.move(player, stop)) return false;
    if (stop === to) return false;

    // Postać z regułą przejścia na rzece może spróbować ją przepłynąć.
    const river = CONFIG.fields[stop];
    const passRules = (player.animal.onField ?? [])
      .filter(rule => rule.trigger === 'pass' && appliesToField(rule, river.type));
    ctx.field = river;
    const movedOn = yield* runRules(ctx, player, passRules, { field: river });
    if (movedOn !== true) return false;
  }

  // Pole przejścia (np. skrót kota): postać zatrzymuje się na nim na moment,
  // a jej zdolność decyduje, czy ruch kończy się tam, czy idzie dalej.
  const passField = firstPassField(player, from, to);
  if (passField !== null) {
    ctx.log(`🚶 ${player.name} → pole ${passField}`);
    if (!ctx.move(player, passField)) return false;

    yield* applyField(ctx, player, 'pass');
    if (ctx.state.over) return false;

    if (player.position !== passField) {
      yield* runRules(ctx, player, player.animal.onMove ?? [], { extraMove: false });
      return false;
    }
  }

  if (player.position !== to) {
    ctx.log(`🚶 ${player.name} → pole ${to}`);
    if (!ctx.move(player, to)) return false;
  }

  const extra = yield* applyField(ctx, player, 'land');
  if (ctx.state.over) return false;

  yield* runRules(ctx, player, player.animal.onMove ?? [], { extraMove: extra });
  return ctx.extra;
}
