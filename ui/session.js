// session.ts – tworzy grę z ustawienia slotów (człowiek / bot / brak)
import { createGame } from '../game/engine.js';
import { CONFIG } from '../game/config.js';
export function participants(modes) {
    const players = [];
    CONFIG.animals.forEach((animal, i) => {
        const mode = modes[i] ?? 'off';
        if (mode === 'off')
            return;
        players.push({ name: animal.name, animal, isBot: mode === 'bot' });
    });
    return players;
}
function readSeed() {
    const params = new URLSearchParams(location.search);
    const fromUrl = Number(params.get('seed'));
    const seedInput = document.getElementById('seed-input');
    const fromInput = Number(seedInput?.value);
    const seed = fromUrl || fromInput || Math.floor(Math.random() * 1e9);
    params.set('seed', String(seed));
    try {
        history.replaceState(null, '', `?${params}`);
    }
    catch {
        // file:// i inne konteksty bez historii – seed zostaje w dzienniku
    }
    return seed;
}
export function createSession(modes, forcedSeed) {
    const players = participants(modes);
    if (players.length < 2) {
        alert('Potrzeba co najmniej dwóch graczy – ustaw w slotach człowieka albo bota.');
        return null;
    }
    const seed = forcedSeed ?? readSeed();
    return { engine: createGame({ players, seed }), seed };
}
