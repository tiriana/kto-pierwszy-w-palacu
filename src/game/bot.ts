// bot.ts – bot podejmuje decyzje silnika; czyta zdolności z konfiguracji, nie zna nazw postaci

import { CONFIG } from './config.ts';
import { appliesToField, stopOnCrossedField } from './movement.ts';
import type { Field, Game, PlayerLike, Rule } from './types.ts';

export type BotStyle = 'smart' | 'random';

export function botStep(engine: Game, style: BotStyle = 'smart'): boolean {
  const pending = engine.state.pending;
  if (!pending) return false;

  const player = engine.state.players[engine.state.currentIdx];
  if (!player.isBot || player.resigned) return false;

  if (pending.kind === 'answer') {
    const escape = escapeIndex(player);
    if (escape !== null) return engine.answer(escape);

    return engine.answer(pickAnswer(pending.options, style, n => engine.random(n), player));
  }
  return engine.act();
}

// Ucieczka lisa: rzucać opłaca się tylko na polach o negatywnym efekcie;
// przy źródle czy skrócie lepiej przyjąć efekt.
export function escapeIndex(player: PlayerLike): number | null {
  const field = CONFIG.fields[player.position];
  if (!field) return null;

  const escapes = (player.animal.onField ?? []).some(rule => rule.use === 'escapeRoll' && appliesToField(rule, field.type));
  if (!escapes) return null;

  return fieldValue(player, player.position) < 0 ? 0 : 1;
}

export function pickAnswer(
  options: string[],
  style: BotStyle,
  randomInt: (n: number) => number,
  player?: PlayerLike
): number {
  return style === 'random' ? randomInt(options.length) : bestAnswer(options, player);
}

// Wybiera opcję, która kończy ruch najdalej: pole docelowe plus wartość pola
// (skrót, źródło, bagno...). Bez gracza zostaje stara reguła: największa liczba.
export function bestAnswer(options: string[], player?: PlayerLike): number {
  if (!player) return largestNumber(options);

  let best = -1;
  let bestScore = -Infinity;
  options.forEach((option, index) => {
    const distance = optionDistance(option);
    if (distance === null) return;

    const score = optionScore(player, distance);
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });
  if (best >= 0) return best;

  return firstPositive(options);
}

// Wartość ruchu o daną liczbę pól. Rzeka zatrzymuje ruch, chyba że postać
// ma na niej regułę przejścia (żaba, wilk) – wtedy liczy się wartość oczekiwana.
function optionScore(player: PlayerLike, distance: number): number {
  const from = player.position;
  const to = Math.min(CONFIG.meta, from + distance);
  const stop = stopOnCrossedField(player, from, to);

  if (stop === null || stop === to) return landingScore(player, stop ?? to);

  const pass = passOutcome(player, stop, to);
  if (!pass) return landingScore(player, stop);

  return pass.chance * landingScore(player, pass.landing) + (1 - pass.chance) * landingScore(player, stop);
}

function landingScore(player: PlayerLike, landing: number): number {
  if (landing >= CONFIG.meta) return 1000;
  return landing + fieldValue(player, landing) + bigChance(player, landing);
}

interface PassOutcome {
  chance: number;
  landing: number;
}

// Zdolność przejścia na polu (np. przepłynięcie rzeki) – szansa i miejsce po sukcesie.
function passOutcome(player: PlayerLike, stop: number, to: number): PassOutcome | null {
  const field = CONFIG.fields[stop];
  if (!field) return null;

  const rule = (player.animal.onField ?? []).find(r =>
    r.trigger === 'pass' && r.use === 'rollGate' && appliesToField(r, field.type)
  );
  if (!rule || rule.use !== 'rollGate') return null;

  const chance = (7 - (rule.min ?? 4)) / 6;
  let landing = to;

  if (rule.onPass?.use === 'optionalShortcut' && field.target !== null) {
    landing = Math.max(to, field.target);
  }

  return { chance, landing };
}

function largestNumber(options: string[]): number {
  let best = -1;
  let bestValue = -Infinity;
  options.forEach((option, index) => {
    const distance = optionDistance(option);
    if (distance !== null && distance > bestValue) {
      best = index;
      bestValue = distance;
    }
  });
  return best >= 0 ? best : firstPositive(options);
}

function firstPositive(options: string[]): number {
  const positive = options.findIndex(option => !/^\s*(nie|no)\b/i.test(option));
  return positive >= 0 ? positive : 0;
}

// Odległość liczymy tylko z opcją jednostki; „Gracz 2” to imię, nie ruch.
function optionDistance(option: string): number | null {
  const match = option.match(/(\d+)\s*(?:pól|pola|pole)/i);
  return match ? Number(match[1]) : null;
}

// Wartość pola dla tego gracza: bazowa reguła typu pola, chyba że postać
// ma własną regułę na to pole (ignoruje je, dostaje dodatkowy ruch...).
function fieldValue(player: PlayerLike, landing: number): number {
  const field = CONFIG.fields[landing];
  if (!field) return 0;

  const base = baseFieldValue(field);
  for (const rule of player.animal.onField ?? []) {
    if (!appliesTo(rule, field.type)) continue;

    if (rule.use === 'ignoreField') return 0;
    if (rule.use === 'extraMove') return 3.5;
    if (rule.use === 'rollGate' && rule.onPass?.ignore) return base / 2;
    if (rule.use === 'escapeRoll') return (base * 5) / 6;
  }
  return base;
}

// Duże okazje o jedną turę w przód: skrót, źródło albo meta w zasięgu
// następnego rzutu. Liczy się tylko mocno, żeby nie zaburzać zwykłych ruchów.
function bigChance(player: PlayerLike, from: number): number {
  if (from >= CONFIG.meta) return 0;

  let best = 0;
  for (let roll = 1; roll <= 6; roll++) {
    const to = Math.min(CONFIG.meta, from + roll);
    const landing = stopOnCrossedField(player, from, to) ?? to;
    if (landing >= CONFIG.meta) return 3;

    const field = CONFIG.fields[landing];
    if (!field || landing <= from) continue;

    const type = CONFIG.fieldTypes[field.type];
    if (type?.rules?.some(rule => rule.use === 'moveToTarget') && field.target !== null) {
      best = Math.max(best, (field.target - landing) / 2);
    } else if (type?.rules?.some(rule => rule.use === 'extraMove')) {
      best = Math.max(best, 1.5);
    }
  }
  return best / 6;
}

function baseFieldValue(field: Field): number {
  let value = 0;
  for (const rule of CONFIG.fieldTypes[field.type]?.rules ?? []) {
    if (rule.use === 'moveToTarget') value += (field.target ?? field.id) - field.id;
    else if (rule.use === 'extraMove') value += 3.5;
    else if (rule.use === 'rollBack') value -= 5;
    else if (rule.use === 'skipTurn') value -= 4;
    else if (rule.use === 'fogNext') value -= 3;
  }
  return value;
}

function appliesTo(rule: Rule, fieldType: string): boolean {
  const field = rule.when?.field;
  if (!field) return true;
  return Array.isArray(field) ? field.includes(fieldType) : field === fieldType;
}
