// dialogs.ts – pytania, modal i ekran zwycięzcy

import type { PlayerLike } from '../game/types.ts';

export function showQuestion(message: string, options: string[], onChoose: (index: number) => void): void {
  const questionBox = document.getElementById('question-box');
  const msgEl = document.getElementById('question-message');
  const btnsEl = document.getElementById('question-buttons');
  if (!questionBox || !msgEl || !btnsEl) return;

  msgEl.textContent = message;
  btnsEl.innerHTML = '';

  options.forEach((option, idx) => {
    const btn = document.createElement('button');
    btn.className = 'question-btn';
    btn.textContent = option;
    btn.addEventListener('click', () => {
      hideQuestion();
      onChoose(idx);
    });
    btnsEl.appendChild(btn);
  });

  questionBox.classList.remove('hidden');
  questionBox.focus();
}

export function hideQuestion(): void {
  const questionBox = document.getElementById('question-box');
  if (questionBox) questionBox.classList.add('hidden');
}

export function showModal(message: string, options: string[], callback: (index: number) => void): void {
  const modal = document.getElementById('modal');
  const msgEl = document.getElementById('modal-message');
  const btnsEl = document.getElementById('modal-buttons');
  if (!modal || !msgEl || !btnsEl) return;

  msgEl.textContent = message;
  btnsEl.innerHTML = '';

  options.forEach((option, idx) => {
    const btn = document.createElement('button');
    btn.className = 'modal-btn';
    btn.textContent = option;
    btn.addEventListener('click', () => {
      hideModal();
      callback(idx);
    });
    btnsEl.appendChild(btn);
  });

  modal.classList.remove('hidden');
  document.getElementById('modal-box')?.focus();
}

export function hideModal(): void {
  const modal = document.getElementById('modal');
  if (modal) modal.classList.add('hidden');
}

export function showWinner(player: PlayerLike): void {
  showModal(
    `🏆 ${player.emoji} ${player.name} wygrywa! Dotarł/a do Srebrnego Pałacu! 🎉`,
    ['Zagraj ponownie'],
    () => location.reload()
  );
}
