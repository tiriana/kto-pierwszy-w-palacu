// behaviors.ts – jedyny kod znający mechanikę; postacie i pola tylko go wybierają

import { CONFIG } from './config.ts';
import { say, ask, markUsed } from './rule-helpers.ts';
import { ROLL_BEHAVIORS } from './behaviors-roll.ts';
import type { BehaviorFn, BehaviorName, GameContext, PlayerLike, Rule, RuleValues, Step, TurnRequest, When } from './types.ts';

interface LogRule { log: string; used?: boolean }

const FIELD_BEHAVIORS = {
  *skipTurn(ctx: GameContext, player: PlayerLike, rule: LogRule): Generator<TurnRequest, boolean, number> {
    say(ctx, player, rule.log);
    player.skippingTurn = true;
    return true;
  },

  *fogNext(ctx: GameContext, player: PlayerLike, rule: LogRule): Generator<TurnRequest, boolean, number> {
    say(ctx, player, rule.log);
    player.fogActive = true;
    return true;
  },

  *extraMove(ctx: GameContext, player: PlayerLike, rule: LogRule): Generator<TurnRequest, boolean, number> {
    say(ctx, player, rule.log);
    ctx.extra = true;
    markUsed(player, rule);
    return true;
  },

  *ignoreField(ctx: GameContext, player: PlayerLike, rule: LogRule): Generator<TurnRequest, boolean, number> {
    say(ctx, player, rule.log);
    return true;
  },

  *moveToTarget(
    ctx: GameContext,
    player: PlayerLike,
    rule: LogRule
  ): Generator<TurnRequest, boolean, number> {
    const target = ctx.field?.target;
    if (target === null || target === undefined) return true;
    say(ctx, player, rule.log, { target });
    ctx.move(player, target, true);
    return true;
  },

  *rollBack(ctx: GameContext, player: PlayerLike, rule: LogRule): Generator<TurnRequest, boolean, number> {
    const roll = ctx.roll(player);
    say(ctx, player, rule.log, { roll });
    // Cofanie to przeniesienie, więc rzeka i skróty na drodze nic nie zatrzymują.
    ctx.move(player, Math.max(CONFIG.start, player.position - roll));
    return true;
  },

  *rollGate(
    ctx: GameContext,
    player: PlayerLike,
    rule: {
      min: number;
      rollLog: string;
      passLog?: string;
      failLog?: string;
      onPass?: { use?: BehaviorName; default?: boolean; ignore?: boolean; log?: string };
      onFail?: { use?: BehaviorName; default?: boolean; ignore?: boolean; log?: string };
    }
  ): Generator<TurnRequest, unknown, number> {
    const roll = ctx.roll(player);
    say(ctx, player, rule.rollLog, { roll });

    if (roll >= rule.min) {
      if (rule.passLog) say(ctx, player, rule.passLog, { roll });
      return yield* runStep(ctx, player, rule.onPass);
    }

    if (rule.failLog) say(ctx, player, rule.failLog, { roll });
    return yield* runStep(ctx, player, rule.onFail ?? { default: true });
  },

  *escapeRoll(
    ctx: GameContext,
    player: PlayerLike,
    rule: {
      ask: string;
      options: string[];
      rollLog: string;
      successLog: string;
      failLog: string;
      onFail?: { use?: BehaviorName; default?: boolean; ignore?: boolean; log?: string };
      onDecline?: { use?: BehaviorName; default?: boolean; ignore?: boolean; log?: string };
    }
  ): Generator<TurnRequest, unknown, number> {
    const choice = yield* ask(player, rule);
    if (choice !== 0) return yield* runStep(ctx, player, rule.onDecline ?? { default: true });

    const roll = ctx.roll(player);
    say(ctx, player, rule.rollLog, { roll });
    if (roll === 6) {
      say(ctx, player, rule.successLog);
      return true;
    }
    say(ctx, player, rule.failLog);
    return yield* runStep(ctx, player, rule.onFail ?? { default: true });
  },

  *rollToStay(
    ctx: GameContext,
    player: PlayerLike,
    rule: { min: number; rollLog: string; failLog: string; ask: string; options: string[]; stayLog: string; fleeLog: string }
  ): Generator<TurnRequest, boolean | undefined, number> {
    const roll = ctx.roll(player);
    say(ctx, player, rule.rollLog, { roll });

    if (roll < rule.min) {
      say(ctx, player, rule.failLog, { roll });
      return undefined;
    }

    const choice = yield* ask(player, rule, { roll });
    if (choice === 0) {
      say(ctx, player, rule.stayLog, { roll });
      return true;
    }

    say(ctx, player, rule.fleeLog, { roll });
    return undefined;
  },

  *optionalShortcut(
    ctx: GameContext,
    player: PlayerLike,
    rule: { ask: string; options: string[]; acceptLog: string; declineLog: string }
  ): Generator<TurnRequest, boolean, number> {
    const target = ctx.field?.target ?? null;
    const extra = { roll: ctx.lastRoll, target };
    const choice = yield* ask(player, rule, extra);

    if (choice === 0 && target !== null) {
      say(ctx, player, rule.acceptLog, extra);
      ctx.move(player, target, true);
    } else {
      say(ctx, player, rule.declineLog, extra);
    }
    return true;
  }
};

const BEHAVIORS = { ...FIELD_BEHAVIORS, ...ROLL_BEHAVIORS };

export const BEHAVIOR_NAMES = Object.keys(BEHAVIORS) as BehaviorName[];


function* runStep(ctx: GameContext, player: PlayerLike, step?: Step): Generator<TurnRequest, unknown, number> {
  if (!step || step.default) return yield* defaultField(ctx, player);
  if (step.ignore) return true;
  if (step.stop) return false;
  const behavior = BEHAVIORS[step.use as BehaviorName] as unknown as BehaviorFn;
  return yield* behavior(ctx, player, step as Rule, {});
}

export function* defaultField(ctx: GameContext, player: PlayerLike): Generator<TurnRequest, boolean, number> {
  const field = ctx.field;
  const type = field ? CONFIG.fieldTypes[field.type] : undefined;
  if (type && type.rules) yield* runRules(ctx, player, type.rules, { field: field ?? undefined });
  return true;
}

function matches(ctx: GameContext, player: PlayerLike, when: When = {}, values: RuleValues = {}, use?: BehaviorName): boolean {
  if (when.field !== undefined) {
    const types = Array.isArray(when.field) ? when.field : [when.field];
    if (!ctx.field || !types.includes(ctx.field.type)) return false;
  }
  if (when.raw !== undefined && when.raw !== values.raw) return false;
  if (when.adjustedMin !== undefined && !((values.adjusted ?? 0) >= when.adjustedMin)) return false;
  if (when.unused && use !== undefined && player.usedAbilities.has(use)) return false;

  if (when.nextField !== undefined) {
    const next = CONFIG.fields[player.position + 1];
    if (!next || next.type !== when.nextField) return false;
  }
  if (when.aheadWithin !== undefined) {
    const ahead = ctx.state.players.some(p =>
      p.id !== player.id && !p.resigned &&
      p.position > player.position && p.position - player.position <= when.aheadWithin!
    );
    if (!ahead) return false;
  }
  return true;
}

export function* runRules(
  ctx: GameContext,
  player: PlayerLike,
  rules: Rule[],
  values: RuleValues = {}
): Generator<TurnRequest, unknown, number> {
  for (const rule of rules) {
    if (!matches(ctx, player, rule.when, values, rule.use)) continue;
    const behavior = BEHAVIORS[rule.use] as unknown as BehaviorFn;
    const result = yield* behavior(ctx, player, rule, values);
    if (result !== undefined) return result;
  }
  return undefined;
}
