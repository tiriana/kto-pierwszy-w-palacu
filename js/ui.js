// ui.js – renderowanie planszy, pionków, komunikatów, modala

const FIELD_TYPE_META = {
  normal:   { label: '',    icon: '',   css: 'field-normal'   },
  start:    { label: 'START', icon: '🏁', css: 'field-start'   },
  meta:     { label: 'META',  icon: '🏆', css: 'field-meta'    },
  river:    { label: 'Rzeka',  icon: '🏞️', css: 'field-river'   },
  swamp:    { label: 'Bagno',  icon: '🌿', css: 'field-swamp'   },
  forest:   { label: 'Las',    icon: '🌲', css: 'field-forest'  },
  shortcut: { label: 'Skrót',  icon: '➡️', css: 'field-shortcut'},
  eagle:    { label: 'Orzeł',  icon: '🦅', css: 'field-eagle'   },
  fog:      { label: 'Mgła',   icon: '🌫️', css: 'field-fog'     },
  spring:   { label: 'Źródło', icon: '💧', css: 'field-spring'  }
};

// ── Budowanie planszy ────────────────────────────────────────────────────────

function renderBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';

  // BOARD_ROWS: indeks 0 = rząd dolny
  // Wyświetlamy od góry do dołu → odwracamy tablicę
  const displayRows = [...BOARD_ROWS].reverse();

  displayRows.forEach((row, rowIdx) => {
    const srcRowIdx = BOARD_ROWS.length - 1 - rowIdx;
    // W BOARD_ROWS (od dołu): parzyste indeksy to rzędy trasy, nieparzyste to zakręty.
    const isPathRow = srcRowIdx % 2 === 0;
    // laneIdx numeruje tylko rzędy trasy (0..6), by wyznaczyć kierunek L↔P.
    const laneIdx   = Math.floor(srcRowIdx / 2);
    const dirClass  = !isPathRow
      ? ''
      : (laneIdx % 2 === 0 ? ' board-row--dir-right' : ' board-row--dir-left');

    const rowEl = document.createElement('div');
    rowEl.className = `board-row${isPathRow ? ' board-row--path' : ''}${dirClass}`;

    row.forEach(fieldId => {
      const cellEl = document.createElement('div');

      if (fieldId === -1) {
        cellEl.className = 'field field-empty';
        rowEl.appendChild(cellEl);
        return;
      }

      const field = BOARD[fieldId];
      const meta  = FIELD_TYPE_META[field.type] || FIELD_TYPE_META.normal;

      cellEl.className   = `field ${meta.css}${(field.type === 'start' || field.type === 'meta') ? ' field-double' : ''}`;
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

      rowEl.appendChild(cellEl);
    });

    boardEl.appendChild(rowEl);
  });

  renderBoardLinks(boardEl);
  setupFieldHoverListeners();
}

function renderBoardLinks(boardEl) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const boardRect = boardEl.getBoundingClientRect();
  const width = boardRect.width;
  const height = boardRect.height;
  if (!width || !height) return;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'board-links');
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const defs = document.createElementNS(SVG_NS, 'defs');
  const makeMarker = (id, color) => {
    const marker = document.createElementNS(SVG_NS, 'marker');
    marker.setAttribute('id', id);
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto-start-reverse');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
    path.setAttribute('fill', color);
    marker.appendChild(path);
    defs.appendChild(marker);
  };
  makeMarker('board-arrow-shortcut', '#333');
  makeMarker('board-arrow-eagle', '#ff4444');
  svg.appendChild(defs);

  for (let fieldId = START_FIELD; fieldId <= META_FIELD; fieldId++) {
    const field = BOARD[fieldId];
    if (!field || field.target === null || (field.type !== 'shortcut' && field.type !== 'eagle')) continue;

    const fromEl = document.getElementById(`field-${fieldId}`);
    const toEl = document.getElementById(`field-${field.target}`);
    if (!fromEl || !toEl) continue;

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();

    let x1 = (fromRect.left - boardRect.left) + fromRect.width / 2;
    let y1 = (fromRect.top - boardRect.top) + fromRect.height / 2;
    let x2 = (toRect.left - boardRect.left) + toRect.width / 2;
    let y2 = (toRect.top - boardRect.top) + toRect.height / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (!len) continue;
    const inset = 12;
    x1 += (dx / len) * inset;
    y1 += (dy / len) * inset;
    x2 -= (dx / len) * inset;
    y2 -= (dy / len) * inset;

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('class', `board-link board-link--${field.type}`);
    line.setAttribute('marker-end', `url(#board-arrow-${field.type})`);
    svg.appendChild(line);
  }

  boardEl.appendChild(svg);
}

function setupFieldHoverListeners() {
  const board = document.getElementById('board');
  if (!board) return;
  
  // Mark all interactive fields and set up event delegation
  document.querySelectorAll('[data-id]').forEach(fieldEl => {
    const fieldId = parseInt(fieldEl.dataset.id);
    const field = BOARD[fieldId];
    if (field && field.target !== null) {
      fieldEl.classList.add('field-interactive');
    }
  });
  
  // Use event delegation on the board element for hover effects
  board.addEventListener('mouseenter', handleFieldMouseEnter, true);
  board.addEventListener('mouseleave', handleFieldMouseLeave, true);
}

function handleFieldMouseEnter(event) {
  const fieldEl = event.target.closest('[data-id]');
  if (!fieldEl) return;
  
  const fieldId = parseInt(fieldEl.dataset.id);
  const field = BOARD[fieldId];
  
  if (field && field.target !== null) {
    fieldEl.classList.add('field-highlighted');
    const targetEl = document.getElementById(`field-${field.target}`);
    if (targetEl) {
      targetEl.classList.add('field-highlighted');
    }
  }
}

function handleFieldMouseLeave(event) {
  const fieldEl = event.target.closest('[data-id]');
  if (!fieldEl) return;
  
  const fieldId = parseInt(fieldEl.dataset.id);
  const field = BOARD[fieldId];
  
  if (field && field.target !== null) {
    fieldEl.classList.remove('field-highlighted');
    const targetEl = document.getElementById(`field-${field.target}`);
    if (targetEl) {
      targetEl.classList.remove('field-highlighted');
    }
  }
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
    pawn.dataset.playerId = player.id;  // Store player ID for reliable identification
    pawnsEl.appendChild(pawn);
  });
}

// Animacja ruchu gracza przez pola
// Zwraca Promise, który resolve'uje się po zakończeniu animacji
function animatePlayerMove(player, fromPosition, toPosition, delayPerField = 100) {
  return new Promise((resolve) => {
    // Nie animuj jeśli gracz już znajduje się na pozycji docelowej
    if (fromPosition === toPosition) {
      resolve();
      return;
    }

    // Wyznacz kierunek ruchu
    const direction = toPosition > fromPosition ? 1 : -1;
    const distance = Math.abs(toPosition - fromPosition);
    let currentPos = fromPosition;

    const moveToNextField = () => {
      // Przesuń na następne pole
      currentPos += direction;

      // Aktualizuj wizualizację pionków
      updatePawns(window.Game.players);

      // Dodaj animację do pionka tego gracza
      const pawnsContainer = document.querySelector(`#pawns-${currentPos}`);
      if (pawnsContainer) {
        const playerPawns = Array.from(pawnsContainer.querySelectorAll('.pawn'));
        const playerPawn = playerPawns.find(p => parseInt(p.dataset.playerId) === player.id);
        if (playerPawn) {
          playerPawn.classList.add('moving');
        }
      }

      // Jeśli dotarliśmy do celu, zakończ animację
      if (currentPos === toPosition) {
        setTimeout(() => {
          // Usuń klasę animacji
          const pawnsContainer = document.querySelector(`#pawns-${currentPos}`);
          if (pawnsContainer) {
            const playerPawns = Array.from(pawnsContainer.querySelectorAll('.pawn'));
            const playerPawn = playerPawns.find(p => parseInt(p.dataset.playerId) === player.id);
            if (playerPawn) {
              playerPawn.classList.remove('moving');
            }
          }
          resolve();
        }, delayPerField);
      } else {
        // Zaplanuj następny krok
        setTimeout(moveToNextField, delayPerField);
      }
    };

    // Zacznij animację od pierwszego pola
    moveToNextField();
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
        <small>Pole: ${p.position} / ${META_FIELD}</small>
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
