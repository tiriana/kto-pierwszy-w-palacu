// setup.ts – siedem slotów zwierząt, każdy przełącza: człowiek → bot → brak
import { CONFIG } from '../game/config.js';
const modes = CONFIG.animals.map((_, i) => (i < 2 ? 'human' : 'off'));
let onChange = null;
export function getSlotModes() {
    return [...modes];
}
export function setAllBots() {
    modes.fill('bot');
    onChange?.();
}
export function setSlotsChangeListener(fn) {
    onChange = fn;
}
export function renderSetupSlots() {
    const slots = document.getElementById('players-slots');
    if (!slots)
        return;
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
function cycleSlot(index) {
    const order = ['off', 'human', 'bot'];
    const current = order.indexOf(modes[index]);
    modes[index] = order[(current + 1) % order.length];
    onChange?.();
}
