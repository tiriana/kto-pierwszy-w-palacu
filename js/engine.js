// engine.ts – stan gry i maszyna tur; zero DOM, zero timerów
import { CONFIG } from './config.js';
import { Player } from './player.js';
import { createRng } from './random.js';
import { playTurn } from './turn.js';
export function createGame({ players, seed }) {
    const rng = createRng(seed);
    const listeners = [];
    const state = {
        players: players.map((p, i) => new Player({ id: i, name: p.name, animal: p.animal, isBot: p.isBot })),
        currentIdx: 0,
        turn: 0,
        pending: null,
        winner: null,
        over: false
    };
    let turnGen = null;
    const emit = (event) => { for (const fn of listeners)
        fn(event); };
    const log = (text) => emit({ type: 'log', text });
    const current = () => state.players[state.currentIdx];
    function markWinner(player) {
        state.over = true;
        state.winner = player;
        state.pending = null;
        log(`🏆 ${player.emoji} ${player.name} dotarł/a do METY!`);
        emit({ type: 'win', playerId: player.id });
    }
    const ctx = {
        rng,
        state,
        emit,
        log,
        field: null,
        extra: false,
        lastRoll: 0,
        roll(player) {
            const value = rng.int(6) + 1;
            ctx.lastRoll = value;
            emit({ type: 'roll', value, playerId: player.id });
            return value;
        },
        move(player, to) {
            const from = player.position;
            player.position = Math.max(CONFIG.start, Math.min(CONFIG.meta, to));
            emit({ type: 'move', playerId: player.id, from, to: player.position });
            if (player.position < CONFIG.meta)
                return true;
            markWinner(player);
            return false;
        }
    };
    function step(input) {
        if (!turnGen)
            return;
        const result = turnGen.next(input);
        if (result.done) {
            turnGen = null;
            state.pending = null;
            if (!state.over)
                advance();
            return;
        }
        state.pending = { ...result.value, playerId: current().id };
    }
    function begin() {
        if (state.over)
            return;
        turnGen = playTurn(ctx, current());
        step();
    }
    function nextActiveIndex(fromIdx) {
        for (let i = 1; i <= state.players.length; i++) {
            const idx = (fromIdx + i) % state.players.length;
            if (!state.players[idx].resigned)
                return idx;
        }
        return null;
    }
    function advance() {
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
    function act() {
        const pending = state.pending;
        if (!pending)
            return false;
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
    function answer(index) {
        const pending = state.pending;
        if (!pending || pending.kind !== 'answer')
            return false;
        if (!Number.isInteger(index) || index < 0 || index >= pending.options.length)
            return false;
        state.pending = null;
        step(index);
        return true;
    }
    function resign(playerId) {
        const player = state.players.find(p => p.id === playerId);
        if (!player || player.resigned)
            return false;
        player.resigned = true;
        emit({ type: 'resign', playerId });
        log(`🚪 ${player.name} opuszcza grę.`);
        if (state.over)
            return true;
        if (current() === player) {
            turnGen = null;
            state.pending = null;
            advance();
        }
        else if (!state.players.some(p => !p.resigned)) {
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
