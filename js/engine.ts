// engine.ts – stan gry i maszyna tur; zero DOM, zero timerów

import { CONFIG } from './config.ts';
import { Player } from './player.ts';
import { createRng } from './random.ts';
import { playTurn } from './turn.ts';
import type { Game, GameContext, GameEvent, GameState, PlayerConfig, PlayerLike, TurnYield } from './types.ts';

export function createGame({ players, seed }: { players: PlayerConfig[]; seed: number }): Game {
  const rng = createRng(seed);
  const listeners: Array<(event: GameEvent) => void> = [];

  const state: GameState = {
    players: players.map((p, i) => new Player({ id: i, name: p.name, animal: p.animal, isBot: p.isBot })),
    currentIdx: 0,
    turn: 0,
    pending: null,
    winner: null,
    over: false
  };
  let turnGen: Generator<TurnYield, void, number> | null = null;

  const emit = (event: GameEvent): void => { for (const fn of listeners) fn(event); };
  const log = (text: string): void => emit({ type: 'log', text });
  const current = (): PlayerLike => state.players[state.currentIdx];

  function markWinner(player: PlayerLike): void {
    state.over = true;
    state.winner = player;
    state.pending = null;
    log(`🏆 ${player.emoji} ${player.name} dotarł/a do METY!`);
    emit({ type: 'win', playerId: player.id });
  }

  const ctx: GameContext = {
    rng,
    state,
    emit,
    log,
    field: null,
    extra: false,
    lastRoll: 0,

    roll(player: PlayerLike): number {
      const value = rng.int(6) + 1;
      ctx.lastRoll = value;
      emit({ type: 'roll', value, playerId: player.id });
      return value;
    },

    move(player: PlayerLike, to: number): boolean {
      const from = player.position;
      player.position = Math.max(CONFIG.start, Math.min(CONFIG.meta, to));
      emit({ type: 'move', playerId: player.id, from, to: player.position });
      if (player.position < CONFIG.meta) return true;
      markWinner(player);
      return false;
    }
  };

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
    turnGen = playTurn(ctx, current());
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
      state.over = true;
      state.pending = null;
      log('🛑 Wszyscy gracze opuścili grę.');
      return;
    }
    state.currentIdx = next;
    begin();
  }

  function act(): boolean {
    const pending = state.pending;
    if (!pending) return false;

    if (pending.kind === 'roll') {
      const player = current();
      const value = rng.int(6) + 1;
      ctx.lastRoll = value;
      state.pending = null;
      emit({ type: 'roll', value, playerId: player.id });
      step(value);
      return true;
    }

    if (pending.kind === 'continue') {
      state.pending = null;
      step();
      return true;
    }

    return false;
  }

  function answer(index: number): boolean {
    const pending = state.pending;
    if (!pending || pending.kind !== 'answer') return false;
    if (!Number.isInteger(index) || index < 0 || index >= pending.options.length) return false;
    state.pending = null;
    step(index);
    return true;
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
      state.over = true;
      state.pending = null;
      log('🛑 Wszyscy gracze opuścili grę.');
    }
    return true;
  }

  return {
    state,
    act,
    answer,
    resign,
    current,
    random: n => rng.int(n),
    subscribe(fn) { listeners.push(fn); },
    start() { begin(); }
  };
}
