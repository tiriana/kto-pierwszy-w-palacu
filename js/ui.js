// ui.js – renderowanie planszy, pionków, komunikatów, modala

const FIELD_TYPE_META = {
  normal:   { label: '',    icon: '',   css: 'field-normal'   },
  start:    { label: 'START', icon: '🏁', css: 'field-start'   },
  meta:     { label: 'META',  icon: '🏆', css: 'field-meta'    },
  river:    { label: 'Rzeka',  icon: '💧', css: 'field-river'   },
  swamp:    { label: 'Bagno',  icon: '🌿', css: 'field-swamp'   },
  forest:   { label: 'Las',    icon: '🌲', css: 'field-forest'  },
  shortcut: { label: 'Skrót',  icon: '➡️', css: 'field-shortcut'},
  eagle:    { label: 'Orzeł',  icon: '🦅', css: 'field-eagle'   },
  fog:      { label: 'Mgła',   icon: '☁️', css: 'field-fog'     },
  spring:   { label: 'Źródło', icon: '✨', css: 'field-spring'  }
};

// ── Budowanie planszy ────────────────────────────────────────────────────────

function renderBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';

  // BOARD_ROWS: indeks 0 = rząd dolny (pola 0-9)
  // Wyświetlamy od góry do dołu → odwracamy tablicę
  const displayRows = [...BOARD_ROWS].reverse();

  displayRows.forEach((row, rowIdx) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'board-row';

    row.forEach(fieldId => {
      const cellEl = document.createElement('div');

      if (fieldId === -1) {
        cellEl.className = 'field field-empty';
        rowEl.appendChild(cellEl);
        return;
      }

      const field = BOARD[fieldId];
      const meta  = FIELD_TYPE_META[field.type] || FIELD_TYPE_META.normal;

      cellEl.className   = `field ${meta.css}`;
      cellEl.id          = `field-${fieldId}`;
      cellEl.dataset.id  = fieldId;

      // Etykieta skrótu/orła
      let targetBadge = '';
      if (field.target !== null) {
        const arrow = field.type === 'shortcut' ? '➡️' : '🔙';
        targetBadge = `<span class="field-target">${arrow}${field.target}</span>`;
      }

      cellEl.innerHTML = `
        <span class="field-num">${fieldId}</span>
        <span class="field-icon">${meta.icon}</span>
        ${targetBadge}
        <div class="field-pawns" id="pawns-${fieldId}"></div>
      `;

      // Add hover effect for shortcuts and eagles
      if (field.target !== null) {
        cellEl.addEventListener('mouseenter', () => {
          const destEl = document.getElementById(`field-${field.target}`);
          if (destEl) {
            destEl.classList.add('field--destination');
          }
        });
        cellEl.addEventListener('mouseleave', () => {
          const destEl = document.getElementById(`field-${field.target}`);
          if (destEl) {
            destEl.classList.remove('field--destination');
          }
        });
      }

      rowEl.appendChild(cellEl);
    });

    boardEl.appendChild(rowEl);
  });
}

// ── Aktualizacja pionków ─────────────────────────────────────────────────────

function updatePawns(players) {
  // Wyczyść wszystkie komórki z pionkami
  document.querySelectorAll('.field-pawns').forEach(el => { el.innerHTML = ''; });

  players.forEach(player => {
    const pawnsEl = document.getElementById(`pawns-${player.position}`);
    if (!pawnsEl) return;

    const pawn = document.createElement('div');
    pawn.className   = 'pawn';
    pawn.style.backgroundColor = player.color;
    pawn.title       = player.name;
    pawn.textContent = player.emoji;
    pawnsEl.appendChild(pawn);
  });
}

// Alias globalny dla specialFields.js
function updatePawnsGlobal() {
  if (window.Game && window.Game.players) {
    updatePawns(window.Game.players);
  }
}

// ── Panel graczy ─────────────────────────────────────────────────────────────

function renderPlayerList(players, currentIdx) {
  const listEl = document.getElementById('players-list');
  if (!listEl) return;
  listEl.innerHTML = '<h4>🐾 Gracze</h4>';

  players.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'player-card' + (i === currentIdx ? ' player-card--active' : '');
    card.style.borderColor = p.color;

    let statusIcon = '';
    if (p.skippingTurn)   statusIcon = ' 🚫';
    if (p.waitingOnRiver) statusIcon = ' 💧';
    if (p.fogActive)      statusIcon = ' ☁️';

    card.innerHTML = `
      <span class="pc-emoji" style="color:${p.color}">${p.emoji}</span>
      <div class="pc-info">
        <strong>${p.name}</strong>${statusIcon}
        <small>Pole: ${p.position} / 64</small>
      </div>
    `;
    listEl.appendChild(card);
  });
}

// ── Dziennik zdarzeń ─────────────────────────────────────────────────────────

const MAX_LOG = 10;

function addLog(msg) {
  const logEl = document.getElementById('log-entries');
  if (!logEl) return;

  const entry = document.createElement('div');
  entry.className   = 'log-entry';
  entry.textContent = msg;
  logEl.prepend(entry);

  // Ograniczenie długości dziennika
  while (logEl.children.length > MAX_LOG) {
    logEl.removeChild(logEl.lastChild);
  }
}

// ── Aktualizacja nagłówka tury ────────────────────────────────────────────────

function updateCurrentPlayer(player) {
  const nameEl = document.getElementById('current-player-name');
  if (nameEl) {
    nameEl.innerHTML = `${player.emoji} <strong>${player.name}</strong> – Twoja kolej!`;
  }
}

// ── Przycisk Rzuć/Kontynuuj ──────────────────────────────────────────────────

function showRollButton(label) {
  const btn = document.getElementById('roll-btn');
  if (btn) {
    btn.textContent = label || 'Rzuć kostką';
    btn.disabled    = false;
    btn.style.display = 'block';
  }
}

function hideRollButton() {
  const btn = document.getElementById('roll-btn');
  if (btn) {
    btn.disabled      = true;
    btn.style.display = 'none';
  }
}

// ── Modal do wyborów gracza ──────────────────────────────────────────────────

let _modalCallback = null;

function showModal(message, options, callback) {
  const modal   = document.getElementById('modal');
  const msgEl   = document.getElementById('modal-message');
  const btnsEl  = document.getElementById('modal-buttons');

  msgEl.innerHTML  = message;
  btnsEl.innerHTML = '';
  _modalCallback   = callback;

  options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className   = 'modal-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => {
      hideModal();
      if (_modalCallback) _modalCallback(idx);
    });
    btnsEl.appendChild(btn);
  });

  modal.classList.remove('hidden');
}

function hideModal() {
  const modal = document.getElementById('modal');
  modal.classList.add('hidden');
}

// ── Formularz startowy – generowanie pól graczy ──────────────────────────────

function buildSetupForm(count, usedAnimals) {
  const form = document.getElementById('players-form');
  if (!form) return;
  form.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = 'setup-player-row';

    // Pole imienia
    const nameInput = document.createElement('input');
    nameInput.type        = 'text';
    nameInput.placeholder = `Gracz ${i + 1}`;
    nameInput.className   = 'setup-name';
    nameInput.id          = `player-name-${i}`;
    nameInput.value       = `Gracz ${i + 1}`;

    // Wybór zwierzęcia
    const animalSel = document.createElement('select');
    animalSel.className = 'setup-animal';
    animalSel.id        = `player-animal-${i}`;

    ANIMALS.forEach(a => {
      const opt    = document.createElement('option');
      opt.value    = a.id;
      opt.textContent = `${a.emoji} ${a.name}`;
      animalSel.appendChild(opt);
    });

    // Domyślne zwierzę: po kolei
    animalSel.value = ANIMALS[i % ANIMALS.length].id;

    row.appendChild(document.createTextNode(`Gracz ${i + 1}: `));
    row.appendChild(nameInput);
    row.appendChild(animalSel);
    form.appendChild(row);
  }
}

// ── Ekrany ────────────────────────────────────────────────────────────────────

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

// ── Ekran wygranej ────────────────────────────────────────────────────────────

function showWinner(player) {
  showModal(
    `🏆 <strong>${player.emoji} ${player.name}</strong> wygrywa! Dotarł/a do Srebrnego Pałacu! 🎉`,
    ['Zagraj ponownie'],
    () => location.reload()
  );
}
