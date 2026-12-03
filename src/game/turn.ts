// turn.ts – przebieg jednej tury

import { CONFIG } from './config.ts';
import { applyField } from './effects.ts';
import { runRules } from './behaviors.ts';
import { firstPassField, stopOnCrossedField } from './movement.ts';
import type { GameContext, PlayerLike, RuleValues, TurnRequest } from './types.ts';

export function* playTurn(ctx: GameContext, player: PlayerLike): Generator<TurnRequest, void, number> {
  player.resetTurnFlags();

  if (player.skippingTurn) {
    player.skippingTurn = false;
    ctx.log(`🌲 ${player.name} traci kolejkę w lesie.`);
    return;
  }

  const start = (yield* runRules(ctx, player, player.animal.onTurnStart ?? [], {})) as { extraRoll?: boolean } | undefined;
  if (start?.extraRoll) {
    yield* rollLoop(ctx, player, true);
    return;
  }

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

  const values: RuleValues = { raw, adjusted, minVal: Math.max(1, adjusted - 1) };
  const result = yield* runRules(ctx, player, player.animal.onRoll ?? [], values);
  const steps = typeof result === 'number' ? result : adjusted;

  const from = player.position;
  let to = Math.min(CONFIG.meta, from + steps);

  const stop = stopOnCrossedField(player, from, to);
  if (stop !== null) to = stop;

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
  return extra;
}
