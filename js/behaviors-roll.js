// behaviors-roll.js – zachowania rzutów i ruchów

import { say, ask, markUsed, fieldWord } from './rule-helpers.js';

export const ROLL_BEHAVIORS = {
  *optionalLeap(ctx, player, rule, values) {
    const choice = yield* ask(player, rule, values);
    if (choice !== 0) return values.adjusted;

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, values);
    return rule.distance;
  },

  *bonusRoll(ctx, player, rule, values) {
    const bonus = ctx.roll(player);
    const total = values.raw + bonus;
    markUsed(player, rule);
    say(ctx, player, rule.log, { raw: values.raw, bonus, total });
    return total;
  },

  *chooseSteps(ctx, player, rule) {
    const choice = yield* ask(player, rule);
    const steps = rule.values[choice];
    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, { steps });
    return steps;
  },

  *shiftMove(ctx, player, rule, values) {
    const choice = yield* ask(player, rule, values);
    return choice === 0 ? values.minVal : values.adjusted;
  },

  *chaseAhead(ctx, player, rule) {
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

  *springEntry(ctx, player, rule) {
    const choice = yield* ask(player, rule);
    if (choice !== 0) return undefined;

    markUsed(player, rule);
    say(ctx, player, rule.acceptLog, { position: player.position + 1 });
    if (!ctx.move(player, player.position + 1)) return undefined;
    say(ctx, player, rule.extraLog);
    return { extraRoll: true };
  }
};
