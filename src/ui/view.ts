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

export async function animatePlayerMove(
  playerId: number,
  from: number,
  to: number,
  duration: number,
  path: number[] = [],
  jump = false
): Promise<void> {
  if (!duration || from === to) return;

  const boardEl = document.getElementById('board');
  const pawn = findPawn(playerId, from);
  if (!boardEl || !pawn) return;

  const boardRect = boardEl.getBoundingClientRect();
  const center = (id: number): [number, number] | null => {
    const field = document.getElementById(`field-${id}`);
    if (!field) return null;
    const rect = field.getBoundingClientRect();
    return [
      rect.left - boardRect.left + rect.width / 2,
      rect.top - boardRect.top + rect.height / 2
    ];
  };

  const start = center(from);
  if (!start) return;

  const ghost = pawn.cloneNode(true) as HTMLElement;
  ghost.className = 'pawn pawn-flying';
  placePawn(ghost, start);
  boardEl.appendChild(ghost);
  pawn.style.visibility = 'hidden';

  if (jump) await flyAlongArrow(ghost, from, to, center, duration);
  else await walkFields(ghost, path.length ? path : [to], center, duration);

  ghost.remove();
  pawn.style.visibility = '';
}

function placePawn(ghost: HTMLElement, [x, y]: [number, number]): void {
  ghost.style.left = `${x}px`;
  ghost.style.top = `${y}px`;
}

// Ruch pieszy: pionek przechodzi przez każde pole po kolei, także na zakrętach.
async function walkFields(
  ghost: HTMLElement,
  path: number[],
  center: (id: number) => [number, number] | null,
  duration: number
): Promise<void> {
  const per = Math.max(35, Math.round(duration / path.length));
  ghost.style.transition = `left ${per}ms ease-in-out, top ${per}ms ease-in-out`;

  for (const id of path) {
    const at = center(id);
    if (!at) break;
    placePawn(ghost, at);
    await new Promise(resolve => setTimeout(resolve, per));
  }
}

// Skok (skrót, orzeł): pionek jedzie po narysowanej strzałce.
async function flyAlongArrow(
  ghost: HTMLElement,
  from: number,
  to: number,
  center: (id: number) => [number, number] | null,
  duration: number
): Promise<void> {
  const arrow = document.querySelector<SVGPathElement>(
    `.board-links path[data-from="${from}"][data-to="${to}"]`
  );
  const target = center(to);

  if (!arrow) {
    ghost.style.transition = `left ${duration}ms ease-in-out, top ${duration}ms ease-in-out`;
    if (target) placePawn(ghost, target);
    await new Promise(resolve => setTimeout(resolve, duration));
    return;
  }

  ghost.style.transition = 'none';
  const length = arrow.getTotalLength();
  const started = performance.now();

  await new Promise<void>(resolve => {
    const step = (now: number): void => {
      const k = Math.min(1, (now - started) / duration);
      const point = arrow.getPointAtLength(length * k);
      ghost.style.left = `${point.x}px`;
      ghost.style.top = `${point.y}px`;
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });

  if (target) {
    ghost.style.transition = 'left 90ms ease-out, top 90ms ease-out';
    placePawn(ghost, target);
    await new Promise(resolve => setTimeout(resolve, 90));
  }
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

export function renderPlayerSlots(
  players: PlayerLike[],
  currentIdx: number,
  positionOf: (player: PlayerLike) => number = p => p.position
): void {
  const slots = document.getElementById('players-slots');
  if (!slots) return;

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

export function updateCurrentPlayer(player: PlayerLike): void {
  const nameEl = document.getElementById('current-player-name');
  if (nameEl) {
    nameEl.innerHTML = `${player.emoji} <strong>${escapeHtml(player.name)}</strong> – Twoja kolej!`;
  }
}

// ── Dziennik ─────────────────────────────────────────────────────────────────

const MAX_LOG = 500;

// Dopisujemy na końcu i przewijamy na dół: istniejące wpisy się nie przesuwają.
export function addLog(msg: string): void {
  const logEl = document.getElementById('log-entries');
  if (!logEl) return;

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = msg;
  logEl.appendChild(entry);

  while (logEl.children.length > MAX_LOG) {
    logEl.removeChild(logEl.firstChild as Node);
  }

  const body = document.getElementById('info-body');
  if (body) body.scrollTop = body.scrollHeight;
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
