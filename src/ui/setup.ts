// setup.ts – siedem slotów zwierząt, każdy przełącza: człowiek → bot → brak

import { CONFIG } from '../game/config.ts';
import type { SlotMode } from './session.ts';

const modes: SlotMode[] = CONFIG.animals.map((_, i) => (i < 2 ? 'human' : 'off'));
let onChange: (() => void) | null = null;

export function getSlotModes(): SlotMode[] {
  return [...modes];
}

export function setAllBots(): void {
  modes.fill('bot');
  onChange?.();
}

export function setSlotsChangeListener(fn: () => void): void {
  onChange = fn;
}

export function renderSetupSlots(): void {
  const slots = document.getElementById('players-slots');
  if (!slots) return;
  slots.innerHTML = '';

  CONFIG.animals.forEach((animal, i) => {
    const mode = modes[i];
    const slot = document.createElement('div');
    slot.className = `player-slot${mode === 'off' ? ' is-disabled' : ''}`;
    slot.id = `player-slot-${i}`;

    const num = document.createElement('span');
    num.className = 'slot-num';
    num.textContent = String(i + 1);

    const emoji = document.createElement('span');
    emoji.className = 'slot-emoji';
    emoji.textContent = animal.emoji;

    const name = document.createElement('span');
    name.className = 'slot-name';
    name.textContent = animal.name;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'slot-toggle';
    toggle.textContent = mode === 'bot' ? '🤖' : mode === 'human' ? '👤' : '∅';
    toggle.title = mode === 'bot' ? 'Bot – kliknij, żeby wyłączyć' : mode === 'human' ? 'Człowiek – kliknij, żeby zrobić bota' : 'Brak – kliknij, żeby dodać człowieka';
    toggle.addEventListener('click', () => cycleSlot(i));

    slot.append(num, emoji, name, toggle);
    slots.appendChild(slot);
  });
}

function cycleSlot(index: number): void {
  const order: SlotMode[] = ['off', 'human', 'bot'];
  const current = order.indexOf(modes[index]);
  modes[index] = order[(current + 1) % order.length];
  onChange?.();
}
