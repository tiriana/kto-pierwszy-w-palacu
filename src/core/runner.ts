// runner.ts – kolejność tur, oczekiwanie na decyzję i rezygnacje; zero reguł gry

import type { Runner, RunnerOptions, RunnerPlayer, RunnerState, TurnRequest } from './types.ts';

export function createRunner<P extends RunnerPlayer>({ players, playTurn, emit }: RunnerOptions<P>): Runner<P> {
  const state: RunnerState<P> = {
    players,
    currentIdx: 0,
    turn: 0,
    pending: null,
    winner: null,
    over: false
  };
  let turnGen: Generator<TurnRequest, void, number> | null = null;

  const log = (text: string): void => emit({ type: 'log', text });
  const current = (): P => state.players[state.currentIdx];

  function step(input?: number): void {
    if (!turnGen) return;

    const result = turnGen.next(input as number);
    if (result.done) {
      turnGen = null;
      state.pending = null;
      if (!state.over) advance();
      return;
    }

    state.pending = { ...result.value, playerId: current().id };
  }

  function begin(): void {
    if (state.over) return;
    state.turn++;
    emit({ type: 'turn', playerId: current().id });
    turnGen = playTurn(current());
    step();
  }

  function nextActiveIndex(fromIdx: number): number | null {
    for (let i = 1; i <= state.players.length; i++) {
      const idx = (fromIdx + i) % state.players.length;
      if (!state.players[idx].resigned) return idx;
    }
    return null;
  }

  function advance(): void {
    const next = nextActiveIndex(state.currentIdx);
    if (next === null) {
      endWithoutWinner();
      return;
    }
    state.currentIdx = next;
    begin();
  }

  function endWithoutWinner(): void {
    state.over = true;
    state.pending = null;
    log('🛑 Wszyscy gracze opuścili grę.');
  }

  function act(): boolean {
    if (state.pending?.kind !== 'wait') return false;
    state.pending = null;
    step();
    return true;
  }

  function answer(index: number): boolean {
    const pending = state.pending;
    if (!pending || pending.kind !== 'answer') return false;
    if (!Number.isInteger(index) || index < 0 || index >= pending.options.length) return false;
    state.pending = null;
    step(index);
    return true;
  }

  function finish(player: P): void {
    if (state.over) return;
    state.over = true;
    state.winner = player;
    state.pending = null;
    emit({ type: 'win', playerId: player.id });
  }

  function resign(playerId: number): boolean {
    const player = state.players.find(p => p.id === playerId);
    if (!player || player.resigned) return false;

    player.resigned = true;
    emit({ type: 'resign', playerId });
    log(`🚪 ${player.name} opuszcza grę.`);
    if (state.over) return true;

    if (current() === player) {
      turnGen = null;
      state.pending = null;
      advance();
    } else if (!state.players.some(p => !p.resigned)) {
      endWithoutWinner();
    }
    return true;
  }

  return { state, act, answer, resign, finish, current, start: begin };
}
