// view.ts – pionki, kostka, panel graczy, dziennik, przycisk rzutu

import { CONFIG } from '../game/config.ts';
import type { PlayerLike } from '../game/types.ts';

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

// Wstawia dane gracza do szablonu HTML bez interpretowania ich jako znaczniki
function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  } as Record<string, string>)[ch]);
}

export function showScreen(id: string): void {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

// ── Pionki ───────────────────────────────────────────────────────────────────

export function renderPawns(
  players: PlayerLike[],
  positionOf: (player: PlayerLike) => number = p => p.position
): void {
  document.querySelectorAll('.field-pawns').forEach(el => { el.innerHTML = ''; });

  players.forEach(player => {
    const pawnsEl = document.getElementById(`pawns-${positionOf(player)}`);
    if (!pawnsEl) return;

    const pawn = document.createElement('div');
    pawn.className = 'pawn';
    pawn.style.backgroundColor = player.color;
    pawn.title = player.name;
    pawn.textContent = player.emoji;
    pawn.dataset.playerId = String(player.id);
    pawnsEl.appendChild(pawn);
  });
}

function findPawn(playerId: number, position: number): HTMLElement | null {
  const pawnsEl = document.getElementById(`pawns-${position}`);
  if (!pawnsEl) return null;
  return Array.from(pawnsEl.querySelectorAll<HTMLElement>('.pawn'))
    .find(p => parseInt(p.dataset.playerId ?? '') === playerId) ?? null;
}

export function animatePlayerMove(playerId: number, from: number, to: number, duration: number): Promise<void> {
  if (!duration || from === to) return Promise.resolve();

  const pawn = findPawn(playerId, from);
  const fromField = document.getElementById(`field-${from}`);
  const toField = document.getElementById(`field-${to}`);
  const container = document.getElementById('board-container');
  if (!pawn || !fromField || !toField || !container) return Promise.resolve();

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

export function animateDice(value: number, duration = 800): Promise<void> {
  const diceEl = document.getElementById('dice-display');
  if (!diceEl) return Promise.resolve();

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

export function renderPlayerList(
  players: PlayerLike[],
  currentIdx: number,
  positionOf: (player: PlayerLike) => number = p => p.position
): void {
  const listEl = document.getElementById('players-list');
  if (!listEl) return;
  listEl.innerHTML = '<h4>🐾 Gracze</h4>';

  players.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'player-card'
      + (i === currentIdx ? ' player-card--active' : '')
      + (p.resigned ? ' player-card--left' : '');
    card.style.borderColor = p.color;

    const statusIcon = [
      p.skippingTurn ? '🚫' : '',
      p.waitingOnRiver ? '💧' : '',
      p.fogActive ? '☁️' : ''
    ].filter(Boolean).join(' ');

    card.innerHTML = `
      <span class="pc-emoji" style="color:${p.color}">${p.emoji}</span>
      <div class="pc-info">
        <strong>${escapeHtml(p.name)}</strong>
        <small>${p.resigned ? 'Opuścił grę' : `Pole: ${positionOf(p)} / ${CONFIG.meta}`}</small>
      </div>
      <span class="pc-status" aria-hidden="true">${statusIcon}</span>
    `;
    listEl.appendChild(card);
  });
}

export function updateCurrentPlayer(player: PlayerLike): void {
  const nameEl = document.getElementById('current-player-name');
  if (nameEl) {
    nameEl.innerHTML = `${player.emoji} <strong>${escapeHtml(player.name)}</strong> – Twoja kolej!`;
  }
}

// ── Dziennik ─────────────────────────────────────────────────────────────────

const MAX_LOG = 10;

export function addLog(msg: string): void {
  const logEl = document.getElementById('log-entries');
  if (!logEl) return;

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = msg;
  logEl.prepend(entry);

  while (logEl.children.length > MAX_LOG) {
    logEl.removeChild(logEl.lastChild as Node);
  }
}

// ── Przycisk Rzuć / Kontynuuj ────────────────────────────────────────────────

export function showRollButton(label?: string): void {
  const btn = document.getElementById('roll-btn') as HTMLButtonElement | null;
  if (!btn) return;
  btn.textContent = label ?? 'Rzuć kostką';
  btn.disabled = false;
  btn.style.display = 'block';
  btn.focus({ preventScroll: true });
}

export function hideRollButton(): void {
  const btn = document.getElementById('roll-btn') as HTMLButtonElement | null;
  if (!btn) return;
  btn.disabled = true;
  btn.style.display = 'none';
}
