// watchdog.ts – bot, który nie podejmie decyzji, opuszcza stół
export function createWatchdog({ getEngine, onStuck, timeoutMs = 12000 }) {
    let lastKey = '';
    let lastAt = Date.now();
    return function check() {
        const engine = getEngine();
        if (!engine || engine.state.over)
            return;
        const pending = engine.state.pending;
        const key = pending ? `${pending.kind}:${pending.playerId}:${engine.state.turn}` : '';
        if (key !== lastKey) {
            lastKey = key;
            lastAt = Date.now();
            return;
        }
        const player = engine.state.players[engine.state.currentIdx];
        if (pending && player.isBot && Date.now() - lastAt > timeoutMs) {
            lastAt = Date.now();
            onStuck(player);
        }
    };
}
