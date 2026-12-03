// types.ts – kontrakt rdzenia gier turowych; rdzeń nie zna żadnych reguł

export interface RunnerPlayer {
  id: number;
  name: string;
  resigned: boolean;
}

export type TurnRequest =
  | { kind: 'wait'; label: string }
  | { kind: 'answer'; message: string; options: string[] };

export type Pending = TurnRequest & { playerId: number };

export type CoreEvent =
  | { type: 'log'; text: string }
  | { type: 'turn'; playerId: number }
  | { type: 'win'; playerId: number }
  | { type: 'resign'; playerId: number };

export interface RunnerState<P extends RunnerPlayer> {
  players: P[];
  currentIdx: number;
  turn: number;
  pending: Pending | null;
  winner: P | null;
  over: boolean;
}

export interface RunnerOptions<P extends RunnerPlayer> {
  players: P[];
  playTurn: (player: P) => Generator<TurnRequest, void, number>;
  emit: (event: CoreEvent) => void;
}

export interface Runner<P extends RunnerPlayer> {
  state: RunnerState<P>;
  act(): boolean;
  answer(index: number): boolean;
  resign(playerId: number): boolean;
  finish(player: P): void;
  current(): P;
  start(): void;
}
