// dialogs.ts – pytania, zwycięzca i nakładka z zasadami
export function showQuestion(message, options, onChoose) {
    showModal(message, options, onChoose, '❓ Pytanie');
}
export function showModal(message, options, callback, title) {
    const modal = document.getElementById('modal');
    const titleEl = document.getElementById('modal-title');
    const msgEl = document.getElementById('modal-message');
    const btnsEl = document.getElementById('modal-buttons');
    if (!modal || !msgEl || !btnsEl)
        return;
    if (titleEl) {
        titleEl.textContent = title ?? '';
        titleEl.classList.toggle('hidden', !title);
    }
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
export function hideModal() {
    const modal = document.getElementById('modal');
    if (modal)
        modal.classList.add('hidden');
}
export function showWinner(player) {
    showModal(`🏆 ${player.emoji} ${player.name} wygrywa! Dotarł/a do Srebrnego Pałacu! 🎉`, ['Zagraj ponownie'], () => location.reload(), '🏆 Zwycięstwo');
}
