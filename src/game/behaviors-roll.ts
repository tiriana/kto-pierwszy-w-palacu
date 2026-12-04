// behaviors-roll.ts – zachowania rzutów i ruchów

import { say, ask, markUsed, fieldWord } from './rule-helpers.ts';
import { CONFIG } from './config.ts';
import { stopOnCrossedField } from './movement.ts';
import type { GameContext, PlayerLike, RuleValues, TurnRequest } from './types.ts';

function targetVars(player: PlayerLike, target: PlayerLike): Record<string, unknown> {
  const dist = target.position - player.position;
  return {
    dist,
    fieldWord: fieldWord(dist),
    target: target.position,
    targetName: target.name,
    targetEmoji: target.emoji
  };
}

export const ROLL_BEHAVIORS = {
  *addSteps(
    ctx: GameContext,
    player: PlayerLike,
    rule: { delta: number; log?: string },
    values: RuleValues
  ): Generator<TurnRequest, number, number> {
    const steps = (values.adjusted ?? 0) + rule.delta;
    if (rule.log) say(ctx, player, rule.log, { ...values, steps });
    return steps;
  },

  *optionalLeap(
    ctx: GameContext,
    player: PlayerLike,
    rule: { distance: number; ask: string; options: string[]; acceptLog: string; used?: boolean },
    values: RuleValues
  ): Generator<TurnRequest, number, number> {
    const adjusted = values.adjusted ?? 0;
    const walkTo = Math.min(CONFIG.meta, player.position + adjusted);

    // Lot pyta tylko wtedy, gdy daje coś ponad marsz: więcej pól (mgła) albo
    // ominięcie pola, które zatrzymałoby marsz. Inaczej to pytanie bez treści.
    if (rule.distance <= adjusted && stopOnCrossedField(player, player.position, walkTo) === null) {
      return adjusted;
    }

    const choice = yield* ask(player, rule, values);
    if (choice !== 0) return adjusted;

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, values);
    return rule.distance;
  },

  *bonusRoll(
    ctx: GameContext,
    player: PlayerLike,
    rule: { log: string; used?: boolean },
    values: RuleValues
  ): Generator<TurnRequest, number, number> {
    const bonus = ctx.roll(player);
    const base = values.adjusted ?? values.raw ?? 0;
    const total = base + bonus;
    markUsed(player, rule);
    say(ctx, player, rule.log, { raw: values.raw, base, bonus, total });
    return total;
  },

  *chooseSteps(
    ctx: GameContext,
    player: PlayerLike,
    rule: { ask: string; options: string[]; values: number[]; acceptLog: string; used?: boolean }
  ): Generator<TurnRequest, number, number> {
    const choice = yield* ask(player, rule);
    const steps = rule.values[choice] ?? 1;
    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, { steps });
    return steps;
  },

  *shiftMove(
    _ctx: GameContext,
    player: PlayerLike,
    rule: { ask: string; options: string[] },
    values: RuleValues
  ): Generator<TurnRequest, number, number> {
    const choice = yield* ask(player, rule, values);
    return choice === 0 ? (values.minVal ?? 1) : (values.adjusted ?? 0);
  },

  *chaseAhead(
    ctx: GameContext,
    player: PlayerLike,
    rule: { within: number; ask: string; multiAsk?: string; options: string[]; acceptLog: string; used?: boolean }
  ): Generator<TurnRequest, undefined, number> {
    const ahead = ctx.state.players.filter(p =>
      p.id !== player.id && !p.resigned &&
      p.position > player.position && p.position - player.position <= rule.within
    ).sort((a, b) => b.position - a.position);
    if (ahead.length === 0) return undefined;

    let target: PlayerLike;
    if (ahead.length === 1) {
      target = ahead[0];
      const choice = yield* ask(player, rule, targetVars(player, target));
      if (choice !== 0) return undefined;
    } else {
      // Kilku kandydatów: gracz sam wybiera, kogo dogonić.
      const options = [...ahead.map(p => p.name), rule.options[1] ?? 'Nie'];
      const targets = ahead
        .map(p => `${p.emoji} ${p.name} (${p.position - player.position} ${fieldWord(p.position - player.position)} przed Tobą)`)
        .join(', ');
      const choice = yield* ask(player, { ask: rule.multiAsk ?? rule.ask, options }, { targets });
      if (choice >= ahead.length) return undefined;
      target = ahead[choice];
    }

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, targetVars(player, target));
    ctx.move(player, target.position, true);
    return undefined;
  },

  *springEntry(
    ctx: GameContext,
    player: PlayerLike,
    rule: { ask: string; options: string[]; acceptLog: string; extraLog: string; used?: boolean }
  ): Generator<TurnRequest, boolean, number> {
    const choice = yield* ask(player, rule);
    if (choice !== 0) return false;

    if (!ctx.move(player, player.position + 1)) return false;

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, { position: player.position });
    say(ctx, player, rule.extraLog);
    ctx.extra = true;
    return true;
  }
};
