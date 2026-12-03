// types.ts – typy domenowe współdzielone przez silnik, konfigurację i widok

export type BehaviorName =
  | 'waitOnRiver'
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
  | 'chaseAhead'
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
  log?: string;
}

interface BaseRule {
  when?: When;
  used?: boolean;
}

export type Rule =
  | (BaseRule & { use: 'waitOnRiver'; log: string })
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
  | (BaseRule & { use: 'chaseAhead'; within: number; ask: string; options: string[]; acceptLog: string })
  | (BaseRule & { use: 'springEntry'; ask: string; options: string[]; acceptLog: string; extraLog: string });

export interface AnimalConfig {
  id: string;
  name: string;
  emoji: string;
  color: string;
  onField?: Rule[];
  onRoll?: Rule[];
  onMove?: Rule[];
  onTurnStart?: Rule[];
}

export interface FieldTypeConfig {
  label: string;
  icon: string;
  css: string;
  double?: boolean;
  rules?: Rule[];
}

export interface Field {
  id: number;
  type: string;
  target: number | null;
}

export interface BoardData {
  start: number;
  meta: number;
  rows: number[][];
  fields: Record<string, { type: string; target?: number }>;
}

export interface GameConfig {
  start: number;
  meta: number;
  rows: number[][];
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

export type Question =
  | { kind: 'answer'; message: string; options: string[] };

export type TurnYield =
  | { kind: 'roll'; label: string }
  | { kind: 'continue'; label: string }
  | Question;

export type Pending = TurnYield & { playerId: number };

export type GameEvent =
  | { type: 'log'; text: string }
  | { type: 'roll'; value: number; playerId: number }
  | { type: 'move'; playerId: number; from: number; to: number }
  | { type: 'turn'; playerId: number }
  | { type: 'win'; playerId: number }
  | { type: 'resign'; playerId: number };

export interface PlayerLike {
  id: number;
  name: string;
  emoji: string;
  color: string;
  position: number;
  animal: AnimalConfig;
  isBot: boolean;
  resigned: boolean;
  skippingTurn: boolean;
  waitingOnRiver: boolean;
  fogActive: boolean;
  abilityUsed: boolean;
  resetTurnFlags(): void;
}

export interface GameState {
  players: PlayerLike[];
  currentIdx: number;
  turn: number;
  pending: Pending | null;
  winner: PlayerLike | null;
  over: boolean;
}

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
  move(player: PlayerLike, to: number): boolean;
  field: Field | null;
  extra: boolean;
  lastRoll: number;
}

export type BehaviorFn = (
  ctx: GameContext,
  player: PlayerLike,
  rule: Rule,
  values: RuleValues
) => Generator<TurnYield, unknown, number>;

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
