// types.ts – typy tej gry: plansza, reguły, gracz, zdarzenia

import type { CoreEvent, Pending, RunnerPlayer, RunnerState, TurnRequest } from '../core/types.ts';

export type BehaviorName =
  | 'skipTurn'
  | 'fogNext'
  | 'extraMove'
  | 'ignoreField'
  | 'moveToTarget'
  | 'rollBack'
  | 'rollGate'
  | 'escapeRoll'
  | 'optionalShortcut'
  | 'optionalLeap'
  | 'bonusRoll'
  | 'chooseSteps'
  | 'shiftMove'
  | 'addSteps'
  | 'chaseAhead'
  | 'rollToStay'
  | 'springEntry';

export interface When {
  field?: string | string[];
  raw?: number;
  adjustedMin?: number;
  unused?: boolean;
  nextField?: string;
  aheadWithin?: number;
}

export interface Step {
  use?: BehaviorName;
  default?: boolean;
  ignore?: boolean;
  stop?: boolean;
  log?: string;
}

interface BaseRule {
  when?: When;
  used?: boolean;
  trigger?: 'land' | 'pass';
}

export type Rule =
  | (BaseRule & { use: 'skipTurn'; log: string })
  | (BaseRule & { use: 'fogNext'; log: string })
  | (BaseRule & { use: 'extraMove'; log: string })
  | (BaseRule & { use: 'ignoreField'; log: string })
  | (BaseRule & { use: 'moveToTarget'; log: string })
  | (BaseRule & { use: 'rollBack'; log: string })
  | (BaseRule & { use: 'rollGate'; min: number; rollLog: string; passLog?: string; failLog?: string; onPass?: Step; onFail?: Step })
  | (BaseRule & { use: 'escapeRoll'; ask: string; options: string[]; rollLog: string; successLog: string; failLog: string; onFail?: Step; onDecline?: Step })
  | (BaseRule & { use: 'optionalShortcut'; ask: string; options: string[]; acceptLog: string; declineLog: string })
  | (BaseRule & { use: 'optionalLeap'; distance: number; ask: string; options: string[]; acceptLog: string })
  | (BaseRule & { use: 'bonusRoll'; log: string })
  | (BaseRule & { use: 'chooseSteps'; ask: string; options: string[]; values: number[]; acceptLog: string })
  | (BaseRule & { use: 'shiftMove'; delta: number; ask: string; options: string[] })
  | (BaseRule & { use: 'addSteps'; delta: number; log?: string })
  | (BaseRule & { use: 'chaseAhead'; within: number; ask: string; multiAsk?: string; options: string[]; acceptLog: string })
  | (BaseRule & { use: 'rollToStay'; min: number; rollLog: string; failLog: string; ask: string; options: string[]; stayLog: string; fleeLog: string })
  | (BaseRule & { use: 'springEntry'; ask: string; options: string[]; acceptLog: string; extraLog: string });

export interface AnimalConfig {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description?: string;
  onField?: Rule[];
  onRoll?: Rule[];
  onMove?: Rule[];
  onTurnStart?: Rule[];
}

export interface FieldTypeConfig {
  label: string;
  icon: string;
  css: string;
  description?: string;
  double?: boolean;
  stopOnPass?: boolean;
  rules?: Rule[];
}

export interface Field {
  id: number;
  type: string;
  target: number | null;
}

export interface RiverTile {
  row: number;
  col: number;
  tile: 'straight' | 'bend' | 'tee';
  rotate?: 0 | 90 | 180 | 270;
}

export interface BoardData {
  start: number;
  meta: number;
  rows: number[][];
  river?: RiverTile[];
  fields: Record<string, { type: string; target?: number }>;
}

export interface GameConfig {
  start: number;
  meta: number;
  rows: number[][];
  river: RiverTile[];
  fieldTypes: Record<string, FieldTypeConfig>;
  fields: Record<number, Field>;
  animals: AnimalConfig[];
}

export interface PlayerConfig {
  name: string;
  animal: AnimalConfig;
  isBot?: boolean;
}

export interface RuleValues {
  raw?: number;
  adjusted?: number;
  minVal?: number;
  field?: Field;
  roll?: number;
  [key: string]: unknown;
}

export type Question = Extract<TurnRequest, { kind: 'answer' }>;

export type GameEvent =
  | CoreEvent
  | { type: 'roll'; value: number; playerId: number }
  | { type: 'move'; playerId: number; from: number; to: number; path: number[]; jump: boolean };

export interface PlayerLike extends RunnerPlayer {
  emoji: string;
  color: string;
  position: number;
  animal: AnimalConfig;
  isBot: boolean;
  skippingTurn: boolean;
  fogActive: boolean;
  usedAbilities: Set<string>;
  resetTurnFlags(): void;
}

export type GameState = RunnerState<PlayerLike>;

export type { Pending, TurnRequest };

export interface Rng {
  next(): number;
  int(n: number): number;
  pick<T>(items: T[]): T;
}

export interface GameContext {
  rng: Rng;
  state: GameState;
  emit(event: GameEvent): void;
  log(text: string): void;
  roll(player: PlayerLike): number;
  move(player: PlayerLike, to: number, jump?: boolean): boolean;
  field: Field | null;
  extra: boolean;
  lastRoll: number;
}

export type BehaviorFn = (
  ctx: GameContext,
  player: PlayerLike,
  rule: Rule,
  values: RuleValues
) => Generator<TurnRequest, unknown, number>;

export interface Game {
  state: GameState;
  act(): boolean;
  answer(index: number): boolean;
  resign(playerId: number): boolean;
  current(): PlayerLike;
  random(n: number): number;
  subscribe(fn: (event: GameEvent) => void): void;
  start(): void;
}
