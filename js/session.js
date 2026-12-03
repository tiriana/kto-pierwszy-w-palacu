// session.js – tworzy grę z formularza startowego

import { createGame } from './engine.js';
import { getAnimal } from './config.js';

function readPlayers() {
  const count = parseInt(document.getElementById('player-count').value);
  const players = [];
  const usedAnimals = [];

  for (let i = 0; i < count; i++) {
    const name = document.getElementById(`player-name-${i}`).value.trim() || `Gracz ${i + 1}`;
    const animalId = document.getElementById(`player-animal-${i}`).value;
    const isBot = document.getElementById(`player-bot-${i}`).checked;

    if (usedAnimals.includes(animalId)) {
      alert(`Zwierzę "${animalId}" jest już wybrane! Każde zwierzę może wybrać tylko jeden gracz.`);
      return null;
    }
    usedAnimals.push(animalId);
    players.push({ name: isBot ? `🤖 ${name}` : name, animal: getAnimal(animalId), isBot });
  }

  return players;
}

function readSeed() {
  const params = new URLSearchParams(location.search);
  const fromUrl = Number(params.get('seed'));
  const fromInput = Number(document.getElementById('seed-input')?.value);
  const seed = fromUrl || fromInput || Math.floor(Math.random() * 1e9);

  params.set('seed', seed);
  try {
    history.replaceState(null, '', `?${params}`);
  } catch {
    // file:// i inne konteksty bez historii – seed zostaje w dzienniku
  }
  return seed;
}

export function createSession() {
  const players = readPlayers();
  if (!players) return null;

  const seed = readSeed();
  return { engine: createGame({ players, seed }), seed };
}
