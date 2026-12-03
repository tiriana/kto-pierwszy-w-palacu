// bot.ts – bot podejmuje decyzje silnika: rzut albo losowa odpowiedź
export function botStep(engine) {
    const pending = engine.state.pending;
    if (!pending)
        return false;
    const player = engine.state.players[engine.state.currentIdx];
    if (!player.isBot || player.resigned)
        return false;
    if (pending.kind === 'answer') {
        return engine.answer(engine.random(pending.options.length));
    }
    return engine.act();
}
