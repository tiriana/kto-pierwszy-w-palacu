// behaviors-roll.ts – zachowania rzutów i ruchów

import { say, ask, markUsed, fieldWord } from './rule-helpers.ts';
import type { GameContext, PlayerLike, RuleValues, TurnRequest } from './types.ts';

export const ROLL_BEHAVIORS = {
  *optionalLeap(
    ctx: GameContext,
    player: PlayerLike,
    rule: { distance: number; ask: string; options: string[]; acceptLog: string; used?: boolean },
    values: RuleValues
  ): Generator<TurnRequest, number, number> {
    const adjusted = values.adjusted ?? 0;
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
    const total = (values.raw ?? 0) + bonus;
    markUsed(player, rule);
    say(ctx, player, rule.log, { raw: values.raw, bonus, total });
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
    rule: { within: number; ask: string; options: string[]; acceptLog: string; used?: boolean }
  ): Generator<TurnRequest, undefined, number> {
    const ahead = ctx.state.players.filter(p =>
      p.id !== player.id && !p.resigned &&
      p.position > player.position && p.position - player.position <= rule.within
    );
    if (ahead.length === 0) return undefined;

    const target = ahead.reduce((a, b) => (a.position > b.position ? a : b));
    const dist = target.position - player.position;
    const extra = {
      dist,
      fieldWord: fieldWord(dist),
      target: target.position,
      targetName: target.name,
      targetEmoji: target.emoji
    };
    const choice = yield* ask(player, rule, extra);

    if (choice === 0) {
      markUsed(player, rule);
      say(ctx, player, rule.acceptLog, extra);
      ctx.move(player, target.position);
    }
    return undefined;
  },

  *springEntry(
    ctx: GameContext,
    player: PlayerLike,
    rule: { ask: string; options: string[]; acceptLog: string; extraLog: string; used?: boolean }
  ): Generator<TurnRequest, { extraRoll: boolean } | undefined, number> {
    const choice = yield* ask(player, rule);
    if (choice !== 0) return undefined;

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, { position: player.position + 1 });
    if (!ctx.move(player, player.position + 1)) return undefined;
    say(ctx, player, rule.extraLog);
    return { extraRoll: true };
  }
};
