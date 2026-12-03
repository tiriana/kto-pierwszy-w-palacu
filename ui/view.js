// view.ts – pionki, kostka, panel graczy, dziennik, przycisk rzutu
import { CONFIG } from '../game/config.js';
const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
// Wstawia dane gracza do szablonu HTML bez interpretowania ich jako znaczniki
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}
// ── Pionki ───────────────────────────────────────────────────────────────────
export function renderPawns(players, positionOf = p => p.position) {
    document.querySelectorAll('.field-pawns').forEach(el => { el.innerHTML = ''; });
    players.forEach(player => {
        const pawnsEl = document.getElementById(`pawns-${positionOf(player)}`);
        if (!pawnsEl)
            return;
        const pawn = document.createElement('div');
        pawn.className = 'pawn';
        pawn.style.backgroundColor = player.color;
        pawn.title = player.name;
        pawn.textContent = player.emoji;
        pawn.dataset.playerId = String(player.id);
        pawnsEl.appendChild(pawn);
    });
}
function findPawn(playerId, position) {
    const pawnsEl = document.getElementById(`pawns-${position}`);
    if (!pawnsEl)
        return null;
    return Array.from(pawnsEl.querySelectorAll('.pawn'))
        .find(p => parseInt(p.dataset.playerId ?? '') === playerId) ?? null;
}
export function animatePlayerMove(playerId, from, to, duration) {
    if (!duration || from === to)
        return Promise.resolve();
    const pawn = findPawn(playerId, from);
    const fromField = document.getElementById(`field-${from}`);
    const toField = document.getElementById(`field-${to}`);
    const container = document.getElementById('board-container');
    if (!pawn || !fromField || !toField || !container)
        return Promise.resolve();
    const fromRect = fromField.getBoundingClientRect();
    const toRect = toField.getBoundingClientRect();
    const dx = (toRect.left - fromRect.left) + (toRect.width - fromRect.width) / 2;
    const dy = (toRect.top - fromRect.top) + (toRect.height - fromRect.height) / 2;
    pawn.style.setProperty('--move-duration', `${duration}ms`);
    pawn.style.setProperty('--move-x', `${dx}px`);
    pawn.style.setProperty('--move-y', `${dy}px`);
    pawn.classList.add('moving-smooth');
    return new Promise(resolve => setTimeout(() => {
        pawn.classList.remove('moving-smooth');
        pawn.style.removeProperty('--move-duration');
        pawn.style.removeProperty('--move-x');
        pawn.style.removeProperty('--move-y');
        resolve();
    }, duration));
}
// ── Kostka ───────────────────────────────────────────────────────────────────
export function animateDice(value, duration = 800) {
    const diceEl = document.getElementById('dice-display');
    if (!diceEl)
        return Promise.resolve();
    if (duration <= 0) {
        diceEl.textContent = DICE_FACES[value - 1];
        return Promise.resolve();
    }
    return new Promise(resolve => {
        const step = 70;
        let ticks = 0;
        const maxTicks = Math.max(1, Math.round(duration / step));
        const interval = setInterval(() => {
            diceEl.textContent = DICE_FACES[Math.floor(Math.random() * DICE_FACES.length)];
            diceEl.classList.add('rolling');
            ticks++;
            if (ticks >= maxTicks) {
                clearInterval(interval);
                diceEl.textContent = DICE_FACES[value - 1];
                diceEl.classList.remove('rolling');
                diceEl.classList.add('rolled');
                setTimeout(() => {
                    diceEl.classList.remove('rolled');
                    resolve();
                }, Math.min(300, duration));
            }
        }, step);
    });
}
// ── Panel graczy ─────────────────────────────────────────────────────────────
export function renderPlayerSlots(players, currentIdx, positionOf = p => p.position) {
    const slots = document.getElementById('players-slots');
    if (!slots)
        return;
    const total = Math.max(CONFIG.animals.length, players.length);
    slots.innerHTML = '';
    for (let i = 0; i < total; i++) {
        const p = players[i];
        const slot = document.createElement('div');
        slot.className = 'player-slot';
        const num = document.createElement('span');
        num.className = 'slot-num';
        num.textContent = String(i + 1);
        slot.appendChild(num);
        if (!p) {
            slot.classList.add('is-disabled');
            const filler = document.createElement('span');
            filler.className = 'slot-name';
            filler.textContent = 'wolne miejsce';
            slot.appendChild(filler);
            slots.appendChild(slot);
            continue;
        }
        slot.classList.toggle('is-active', i === currentIdx);
        slot.classList.toggle('is-left', p.resigned);
        const statusIcon = [
            p.skippingTurn ? '🚫' : '',
            p.fogActive ? '☁️' : ''
        ].filter(Boolean).join(' ');
        const emoji = document.createElement('span');
        emoji.className = 'slot-emoji';
        emoji.textContent = p.emoji;
        emoji.style.color = p.color;
        const name = document.createElement('span');
        name.className = 'slot-name';
        name.textContent = p.name;
        name.title = p.name;
        const status = document.createElement('span');
        status.className = 'slot-status';
        status.textContent = statusIcon;
        const pos = document.createElement('span');
        pos.className = 'slot-pos';
        pos.textContent = p.resigned ? 'Opuścił grę' : `Pole: ${positionOf(p)} / ${CONFIG.meta}`;
        slot.append(emoji, name, status, pos);
        slots.appendChild(slot);
    }
}
export function updateCurrentPlayer(player) {
    const nameEl = document.getElementById('current-player-name');
    if (nameEl) {
        nameEl.innerHTML = `${player.emoji} <strong>${escapeHtml(player.name)}</strong> – Twoja kolej!`;
    }
}
// ── Dziennik ─────────────────────────────────────────────────────────────────
const MAX_LOG = 500;
// Dopisujemy na końcu i przewijamy na dół: istniejące wpisy się nie przesuwają.
export function addLog(msg) {
    const logEl = document.getElementById('log-entries');
    if (!logEl)
        return;
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.textContent = msg;
    logEl.appendChild(entry);
    while (logEl.children.length > MAX_LOG) {
        logEl.removeChild(logEl.firstChild);
    }
    const body = document.getElementById('info-body');
    if (body)
        body.scrollTop = body.scrollHeight;
}
// ── Przycisk Rzuć / Kontynuuj ────────────────────────────────────────────────
export function showRollButton(label) {
    const btn = document.getElementById('roll-btn');
    if (!btn)
        return;
    btn.textContent = label ?? 'Rzuć kostką';
    btn.disabled = false;
    btn.style.display = 'block';
    btn.focus({ preventScroll: true });
}
export function hideRollButton() {
    const btn = document.getElementById('roll-btn');
    if (!btn)
        return;
    btn.disabled = true;
    btn.style.display = 'none';
}
