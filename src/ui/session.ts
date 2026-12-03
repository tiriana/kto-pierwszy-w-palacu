// session.ts – tworzy grę z formularza startowego

import { createGame } from '../game/engine.ts';
import { getAnimal } from '../game/config.ts';
import type { Game, PlayerConfig } from '../game/types.ts';

function readPlayers(): PlayerConfig[] | null {
  const select = document.getElementById('player-count') as HTMLSelectElement;
  const count = parseInt(select.value);
  const players: PlayerConfig[] = [];
  const usedAnimals: string[] = [];

  for (let i = 0; i < count; i++) {
    const nameInput = document.getElementById(`player-name-${i}`) as HTMLInputElement;
    const animalSelect = document.getElementById(`player-animal-${i}`) as HTMLSelectElement;
    const botBox = document.getElementById(`player-bot-${i}`) as HTMLInputElement;

    const name = nameInput.value.trim() || `Gracz ${i + 1}`;
    const animalId = animalSelect.value;
    const isBot = botBox.checked;

    if (usedAnimals.includes(animalId)) {
      alert(`Zwierzę "${animalId}" jest już wybrane! Każde zwierzę może wybrać tylko jeden gracz.`);
      return null;
    }
    usedAnimals.push(animalId);

    const animal = getAnimal(animalId);
    if (!animal) return null;

    players.push({ name: isBot ? `🤖 ${name}` : name, animal, isBot });
  }

  return players;
}

function readSeed(): number {
  const params = new URLSearchParams(location.search);
  const fromUrl = Number(params.get('seed'));
  const seedInput = document.getElementById('seed-input') as HTMLInputElement | null;
  const fromInput = Number(seedInput?.value);
  const seed = fromUrl || fromInput || Math.floor(Math.random() * 1e9);

  params.set('seed', String(seed));
  try {
    history.replaceState(null, '', `?${params}`);
  } catch {
    // file:// i inne konteksty bez historii – seed zostaje w dzienniku
  }
  return seed;
}

export function createSession(forcedSeed?: number): { engine: Game; seed: number } | null {
  const players = readPlayers();
  if (!players) return null;

  const seed = forcedSeed ?? readSeed();
  return { engine: createGame({ players, seed }), seed };
}
