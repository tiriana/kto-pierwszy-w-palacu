// session.ts – tworzy grę z ustawienia slotów (człowiek / bot / brak)

import { createGame } from '../game/engine.ts';
import { CONFIG } from '../game/config.ts';
import type { Game, PlayerConfig } from '../game/types.ts';

export type SlotMode = 'human' | 'bot' | 'off';

export function participants(modes: SlotMode[]): PlayerConfig[] {
  const players: PlayerConfig[] = [];

  CONFIG.animals.forEach((animal, i) => {
    const mode = modes[i] ?? 'off';
    if (mode === 'off') return;
    players.push({ name: animal.name, animal, isBot: mode === 'bot' });
  });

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

export function createSession(
  modes: SlotMode[],
  forcedSeed?: number
): { engine: Game; seed: number } | null {
  const players = participants(modes);
  if (players.length < 2) {
    alert('Potrzeba co najmniej dwóch graczy – ustaw w slotach człowieka albo bota.');
    return null;
  }

  const seed = forcedSeed ?? readSeed();
  return { engine: createGame({ players, seed }), seed };
}
