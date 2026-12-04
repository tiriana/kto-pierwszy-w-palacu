// movement.ts – które pola ruch przecina i co go zatrzymuje

import { CONFIG } from './config.ts';
import type { PlayerLike, Rule } from './types.ts';

// Pola od from+1 do to włącznie; pole startowe nie liczy się jako przejście.
export function fieldsCrossed(from: number, to: number): number[] {
  const ids: number[] = [];
  for (let id = from + 1; id <= to; id++) ids.push(id);
  return ids;
}

export function stopOnCrossedField(player: PlayerLike, from: number, to: number): number | null {
  for (const id of fieldsCrossed(from, to)) {
    const field = CONFIG.fields[id];
    if (!field) continue;

    const type = CONFIG.fieldTypes[field.type];
    if (type?.stopOnPass && !ignoresField(player, field.type)) return id;
  }
  return null;
}

// Pole przechodzone po drodze (bez pola docelowego), na którym postać ma regułę przejścia.
export function firstPassField(player: PlayerLike, from: number, to: number): number | null {
  for (const id of fieldsCrossed(from, to - 1)) {
    const field = CONFIG.fields[id];
    if (!field) continue;
    if (CONFIG.fieldTypes[field.type]?.stopOnPass) continue;
    if (hasPassRule(player, field.type)) return id;
  }
  return null;
}

export function ignoresField(player: PlayerLike, fieldType: string): boolean {
  return (player.animal.onField ?? []).some(rule => rule.use === 'ignoreField' && appliesToField(rule, fieldType));
}

export function hasPassRule(player: PlayerLike, fieldType: string): boolean {
  return (player.animal.onField ?? []).some(rule => rule.trigger === 'pass' && appliesToField(rule, fieldType));
}

export function appliesToField(rule: Rule, fieldType: string): boolean {
  const field = rule.when?.field;
  if (!field) return true;
  return Array.isArray(field) ? field.includes(fieldType) : field === fieldType;
}
