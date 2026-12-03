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

// Ziarno jest jednorazowe: po starcie znika z adresu i z pola, więc kolejna
// gra losuje nowe. Wpisane albo podane w adresie obowiązuje tylko tę grę.
function takeSeed(): number {
  const params = new URLSearchParams(location.search);
  const seedInput = document.getElementById('seed-input') as HTMLInputElement | null;
  const fromInput = Number(seedInput?.value);
  const fromUrl = Number(params.get('seed'));
  const seed = fromInput || fromUrl || Math.floor(Math.random() * 1e9);

  if (seedInput) seedInput.value = '';
  params.delete('seed');
  const query = params.toString();
  try {
    history.replaceState(null, '', query ? `?${query}` : location.pathname);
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

  const seed = forcedSeed ?? takeSeed();
  return { engine: createGame({ players, seed }), seed };
}
