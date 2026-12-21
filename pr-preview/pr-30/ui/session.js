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
// Ziarno jest jednorazowe: po starcie znika z adresu i z pola, więc kolejna
// gra losuje nowe. Wpisane albo podane w adresie obowiązuje tylko tę grę.
function takeSeed() {
    const params = new URLSearchParams(location.search);
    const seedInput = document.getElementById('seed-input');
    const fromInput = Number(seedInput?.value);
    const fromUrl = Number(params.get('seed'));
    const seed = fromInput || fromUrl || Math.floor(Math.random() * 1e9);
    if (seedInput)
        seedInput.value = '';
    params.delete('seed');
    const query = params.toString();
    try {
        history.replaceState(null, '', query ? `?${query}` : location.pathname);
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
    const seed = forcedSeed ?? takeSeed();
    return { engine: createGame({ players, seed }), seed };
}
