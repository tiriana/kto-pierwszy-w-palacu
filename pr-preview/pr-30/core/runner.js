// runner.ts – kolejność tur, oczekiwanie na decyzję i rezygnacje; zero reguł gry
export function createRunner({ players, playTurn, emit }) {
    const state = {
        players,
        currentIdx: 0,
        turn: 0,
        pending: null,
        winner: null,
        over: false
    };
    let turnGen = null;
    const log = (text) => emit({ type: 'log', text });
    const current = () => state.players[state.currentIdx];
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
        state.turn++;
        emit({ type: 'turn', playerId: current().id });
        turnGen = playTurn(current());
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
            endWithoutWinner();
            return;
        }
        state.currentIdx = next;
        begin();
    }
    function endWithoutWinner() {
        state.over = true;
        state.pending = null;
        log('🛑 Wszyscy gracze opuścili grę.');
    }
    function act() {
        if (state.pending?.kind !== 'wait')
            return false;
        state.pending = null;
        step();
        return true;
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
    function finish(player) {
        if (state.over)
            return;
        state.over = true;
        state.winner = player;
        state.pending = null;
        emit({ type: 'win', playerId: player.id });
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
            endWithoutWinner();
        }
        return true;
    }
    return { state, act, answer, resign, finish, current, start: begin };
}
