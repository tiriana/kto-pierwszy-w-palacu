// app.ts – spina silnik z widokiem: kolejka zdarzeń, opóźnienia, bot
import { createSession } from './session.js';
import { buildSetupForm } from './setup.js';
import { botStep } from './bot.js';
import * as view from './view.js';
import * as dialogs from './dialogs.js';
import * as board from './board-view.js';
import { delaysForSpeed, initialSpeed } from './delays.js';
import { createWatchdog } from './watchdog.js';
import { validateConfig } from './config-validate.js';
validateConfig();
let engine = null;
let viewPositions = new Map();
let delays = delaysForSpeed(initialSpeed(location.search));
let queue = [];
let busy = false;
function positionOf(player) {
    return viewPositions.get(player.id) ?? player.position;
}
function playerById(id) {
    const player = engine?.state.players.find(p => p.id === id);
    if (!player)
        throw new Error(`Nie ma gracza o id ${id}`);
    return player;
}
// ── Start gry ────────────────────────────────────────────────────────────────
function startGame() {
    const session = createSession();
    if (!session)
        return;
    engine = session.engine;
    viewPositions = new Map(engine.state.players.map(p => [p.id, p.position]));
    queue = [];
    view.showScreen('game-screen');
    board.refreshBoardLinks();
    view.renderPlayerList(engine.state.players, 0, positionOf);
    view.renderPawns(engine.state.players, positionOf);
    view.addLog(`🎲 Ziarno: ${session.seed}`);
    engine.subscribe(onEvent);
    engine.start();
    void drain();
}
// ── Odtwarzanie zdarzeń silnika ──────────────────────────────────────────────
function onEvent(event) {
    queue.push(event);
    void drain();
}
// Każda zmiana stanu silnika kończy się drain(), bo decyzja może pojawić się
// bez żadnego zdarzenia (np. odpowiedź „nie” kończy się od razu rzutem).
function afterEngineCall() {
    void drain();
}
async function drain() {
    if (busy)
        return;
    busy = true;
    try {
        while (queue.length > 0)
            await applyEvent(queue.shift());
    }
    catch (err) {
        console.error('[ui] błąd odtwarzania zdarzeń:', err);
        queue = [];
    }
    finally {
        busy = false;
    }
    afterDrain();
}
function wait(ms) {
    return ms > 0 ? new Promise(resolve => setTimeout(resolve, ms)) : Promise.resolve();
}
async function applyEvent(event) {
    switch (event.type) {
        case 'log':
            view.addLog(event.text);
            break;
        case 'turn':
            view.updateCurrentPlayer(playerById(event.playerId));
            view.renderPlayerList(engine.state.players, engine.state.currentIdx, positionOf);
            await wait(delays.turn);
            break;
        case 'roll':
            await view.animateDice(event.value, delays.roll);
            break;
        case 'move':
            await view.animatePlayerMove(event.playerId, positionOf(playerById(event.playerId)), event.to, delays.move);
            viewPositions.set(event.playerId, event.to);
            view.renderPawns(engine.state.players, positionOf);
            view.renderPlayerList(engine.state.players, engine.state.currentIdx, positionOf);
            break;
        case 'win':
            dialogs.showWinner(playerById(event.playerId));
            break;
        case 'resign':
            view.renderPlayerList(engine.state.players, engine.state.currentIdx, positionOf);
            break;
    }
}
// ── Decyzje: człowiek albo bot ───────────────────────────────────────────────
function afterDrain() {
    const game = engine;
    if (!game || game.state.over)
        return;
    const pending = game.state.pending;
    if (!pending)
        return;
    const player = game.state.players[game.state.currentIdx];
    if (player.isBot) {
        setTimeout(botAct, delays.turn);
        return;
    }
    if (pending.kind === 'answer') {
        dialogs.showQuestion(pending.message, pending.options, index => {
            game.answer(index);
            afterEngineCall();
        });
    }
    else {
        view.showRollButton(pending.label);
    }
}
function botAct() {
    const game = engine;
    if (!game || game.state.over)
        return;
    try {
        botStep(game);
        afterEngineCall();
    }
    catch (err) {
        const player = game.state.players[game.state.currentIdx];
        reportAndResign(player, `błąd: ${err instanceof Error ? err.message : String(err)}`);
    }
}
function reportAndResign(player, report) {
    const text = `🤖 ${player.name} utknął (${report}) – zgłasza problem i opuszcza grę.`;
    view.addLog(text);
    console.error(`[bot] ${text}`);
    engine?.resign(player.id);
    afterEngineCall();
}
const watchBots = createWatchdog({
    getEngine: () => engine,
    onStuck: player => {
        const game = engine;
        reportAndResign(player, `faza: ${game?.state.pending?.kind}, tura: ${game?.state.turn}, pole: ${player.position}`);
    }
});
setInterval(watchBots, 1000);
// ── Inicjalizacja ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    board.renderBoard();
    const countSel = document.getElementById('player-count');
    if (countSel) {
        countSel.addEventListener('change', () => buildSetupForm(parseInt(countSel.value)));
        buildSetupForm(parseInt(countSel.value));
    }
    document.getElementById('start-btn')?.addEventListener('click', startGame);
    document.getElementById('roll-btn')?.addEventListener('click', () => {
        view.hideRollButton();
        if (engine) {
            engine.act();
            afterEngineCall();
        }
    });
    const speedSel = document.getElementById('speed-select');
    if (speedSel) {
        speedSel.value = String(initialSpeed(location.search));
        speedSel.addEventListener('change', () => { delays = delaysForSpeed(speedSel.value); });
    }
});
