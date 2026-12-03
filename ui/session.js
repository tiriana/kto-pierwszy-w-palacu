// session.ts – tworzy grę z formularza startowego
import { createGame } from '../game/engine.js';
import { getAnimal } from '../game/config.js';
function readPlayers() {
    const select = document.getElementById('player-count');
    const count = parseInt(select.value);
    const players = [];
    const usedAnimals = [];
    for (let i = 0; i < count; i++) {
        const nameInput = document.getElementById(`player-name-${i}`);
        const animalSelect = document.getElementById(`player-animal-${i}`);
        const botBox = document.getElementById(`player-bot-${i}`);
        const name = nameInput.value.trim() || `Gracz ${i + 1}`;
        const animalId = animalSelect.value;
        const isBot = botBox.checked;
        if (usedAnimals.includes(animalId)) {
            alert(`Zwierzę "${animalId}" jest już wybrane! Każde zwierzę może wybrać tylko jeden gracz.`);
            return null;
        }
        usedAnimals.push(animalId);
        const animal = getAnimal(animalId);
        if (!animal)
            return null;
        players.push({ name: isBot ? `🤖 ${name}` : name, animal, isBot });
    }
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
export function createSession(forcedSeed) {
    const players = readPlayers();
    if (!players)
        return null;
    const seed = forcedSeed ?? readSeed();
    return { engine: createGame({ players, seed }), seed };
}
