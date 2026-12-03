// turn.ts – przebieg jednej tury

import { CONFIG } from './config.ts';
import { applyField } from './effects.ts';
import { runRules } from './behaviors.ts';
import type { GameContext, PlayerLike, RuleValues, TurnYield } from './types.ts';

export function* playTurn(ctx: GameContext, player: PlayerLike): Generator<TurnYield, void, number> {
  ctx.state.turn++;
  ctx.emit({ type: 'turn', playerId: player.id });
  player.resetTurnFlags();

  if (player.skippingTurn) {
    player.skippingTurn = false;
    ctx.log(`🌲 ${player.name} traci kolejkę w lesie.`);
    return;
  }

  if (player.waitingOnRiver) {
    player.waitingOnRiver = false;
    ctx.log(`💧 ${player.name} rusza dalej po postoju na rzece.`);
    yield { kind: 'continue', label: 'Kontynuuj ▶' };
    return;
  }

  const start = (yield* runRules(ctx, player, player.animal.onTurnStart ?? [], {})) as { extraRoll?: boolean } | undefined;
  if (start?.extraRoll) {
    yield* rollLoop(ctx, player, true);
    return;
  }

  yield* rollLoop(ctx, player, false);
}

function* rollLoop(ctx: GameContext, player: PlayerLike, extra: boolean): Generator<TurnYield, void, number> {
  let next = extra;
  do {
    const raw = yield { kind: 'roll', label: next ? '🎲 Dodatkowy ruch' : '🎲 Rzuć kostką' };
    next = yield* resolveRoll(ctx, player, raw);
  } while (next && !ctx.state.over);
}

function* resolveRoll(ctx: GameContext, player: PlayerLike, raw: number): Generator<TurnYield, boolean, number> {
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
  const to = Math.min(CONFIG.meta, player.position + steps);

  ctx.log(`🚶 ${player.name} → pole ${to}`);
  if (!ctx.move(player, to)) return false;

  const extra = yield* applyField(ctx, player);
  if (ctx.state.over) return false;

  yield* runRules(ctx, player, player.animal.onMove ?? [], { extraMove: extra });
  return extra;
}
