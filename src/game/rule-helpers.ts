// rule-helpers.ts – wspólne funkcje dla zachowań

import type { GameContext, PlayerLike, Question, Rule, RuleValues } from './types.ts';

export function fmt(template: string, vars: Record<string, unknown>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (vars[key] !== undefined ? String(vars[key]) : match));
}

export function vars(player: PlayerLike, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { player: player.name, emoji: player.emoji, ...extra };
}

export function say(ctx: GameContext, player: PlayerLike, template: string, extra?: Record<string, unknown>): void {
  ctx.log(fmt(template, vars(player, extra)));
}

export function* ask(
  player: PlayerLike,
  rule: { ask: string; options: string[] },
  extra: Record<string, unknown> = {}
): Generator<Question, number, number> {
  const values = vars(player, extra);
  return yield {
    kind: 'answer',
    message: fmt(rule.ask, values),
    options: rule.options.map(option => fmt(option, values))
  };
}

export function markUsed(player: PlayerLike, rule: { used?: boolean; use?: string }): void {
  if (rule.used && rule.use) player.usedAbilities.add(rule.use);
}

export function fieldWord(dist: number): string {
  return dist === 1 ? 'pole' : 'pola';
}
