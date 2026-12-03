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

// Wstawia dane gracza do szablonu HTML bez interpretowania ich jako znaczniki
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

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

  setupFieldHoverListeners();
}

// Rysuje strzałki skrótów i orłów. Plansza jest ukryta podczas wczytywania,
// więc wywołujemy to dopiero po pokazaniu ekranu gry (i po zmianie rozmiaru).
function refreshBoardLinks() {
  const boardEl = document.getElementById('board');
  if (boardEl) renderBoardLinks(boardEl);
}

let boardLinkFrame = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(boardLinkFrame);
  boardLinkFrame = requestAnimationFrame(refreshBoardLinks);
});

// Punkt na krawędzi prostokąta w kierunku (towardX, towardY) – linia nie wchodzi
// w pole, tylko kończy się na jego obwódce.
function edgePoint(cx, cy, towardX, towardY, halfW, halfH) {
  const dx = towardX - cx;
  const dy = towardY - cy;
  const scale = Math.min(
    dx === 0 ? Infinity : halfW / Math.abs(dx),
    dy === 0 ? Infinity : halfH / Math.abs(dy)
  );
  return [cx + dx * scale, cy + dy * scale];
}

function renderBoardLinks(boardEl) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const oldSvg = boardEl.querySelector('.board-links');
  if (oldSvg) oldSvg.remove();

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
  makeMarker('board-arrow-shortcut', '#a5d6a7');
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

    const ax = (fromRect.left - boardRect.left) + fromRect.width / 2;
    const ay = (fromRect.top - boardRect.top) + fromRect.height / 2;
    const bx = (toRect.left - boardRect.left) + toRect.width / 2;
    const by = (toRect.top - boardRect.top) + toRect.height / 2;

    const [x1, y1] = edgePoint(ax, ay, bx, by, fromRect.width / 2, fromRect.height / 2);
    const [x2, y2] = edgePoint(bx, by, ax, ay, toRect.width / 2, toRect.height / 2);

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

// Animate player movement through fields with smooth continuous motion
// Returns a Promise that resolves after animation completes
function animatePlayerMove(player, fromPosition, toPosition, animationDuration = 500) {
  return new Promise((resolve) => {
    // Update UI even if no movement occurs (no animation needed)
    if (fromPosition === toPosition) {
      updatePawns(window.Game.players);
      resolve();
      return;
    }

    // Get the field elements to calculate positions
    const fromField = document.getElementById(`field-${fromPosition}`);
    const toField = document.getElementById(`field-${toPosition}`);
    
    if (!fromField || !toField) {
      // Fallback: just update pawns and resolve
      updatePawns(window.Game.players);
      resolve();
      return;
    }

    // Get the pawn element before updating position
    const fromPawnsContainer = document.getElementById(`pawns-${fromPosition}`);
    if (!fromPawnsContainer) {
      updatePawns(window.Game.players);
      resolve();
      return;
    }

    const playerPawns = Array.from(fromPawnsContainer.querySelectorAll('.pawn'));
    const playerPawn = playerPawns.find(p => parseInt(p.dataset.playerId) === player.id);
    
    if (!playerPawn) {
      updatePawns(window.Game.players);
      resolve();
      return;
    }

    // Calculate positions
    const fromRect = fromField.getBoundingClientRect();
    const toRect = toField.getBoundingClientRect();
    const boardContainer = document.getElementById('board-container');
    const boardRect = boardContainer.getBoundingClientRect();

    // Calculate relative positions within the board container
    const startX = fromRect.left - boardRect.left + fromRect.width / 2;
    const startY = fromRect.top - boardRect.top + fromRect.height / 2;
    const endX = toRect.left - boardRect.left + toRect.width / 2;
    const endY = toRect.top - boardRect.top + toRect.height / 2;

    // Calculate the offset needed to move from start to end
    const offsetX = endX - startX;
    const offsetY = endY - startY;

    // Apply animation class with custom duration
    playerPawn.style.setProperty('--move-duration', `${animationDuration}ms`);
    playerPawn.style.setProperty('--move-x', `${offsetX}px`);
    playerPawn.style.setProperty('--move-y', `${offsetY}px`);
    playerPawn.classList.add('moving-smooth');

    // After animation completes, update the actual position
    setTimeout(() => {
      playerPawn.classList.remove('moving-smooth');
      playerPawn.style.removeProperty('--move-duration');
      playerPawn.style.removeProperty('--move-x');
      playerPawn.style.removeProperty('--move-y');
      
      // Update player position and redraw all pawns
      updatePawns(window.Game.players);
      resolve();
    }, animationDuration);
  });
}

// Global alias for specialFields.js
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
    card.className = 'player-card'
      + (i === currentIdx ? ' player-card--active' : '')
      + (p.resigned ? ' player-card--left' : '');
    card.style.borderColor = p.color;

    const statusIcon = [
      p.skippingTurn   ? '🚫' : '',
      p.waitingOnRiver ? '💧' : '',
      p.fogActive      ? '☁️' : ''
    ].filter(Boolean).join(' ');

    card.innerHTML = `
      <span class="pc-emoji" style="color:${p.color}">${p.emoji}</span>
      <div class="pc-info">
        <strong>${escapeHtml(p.name)}</strong>${statusIcon ? ' ' + statusIcon : ''}
        <small>${p.resigned ? 'Opuścił grę' : `Pole: ${p.position} / ${META_FIELD}`}</small>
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
    nameEl.innerHTML = `${player.emoji} <strong>${escapeHtml(player.name)}</strong> – Twoja kolej!`;
  }
}

// ── Przycisk Rzuć/Kontynuuj ──────────────────────────────────────────────────

function showRollButton(label) {
  const btn = document.getElementById('roll-btn');
  if (btn) {
    btn.textContent = label || 'Rzuć kostką';
    btn.disabled    = false;
    btn.style.display = 'block';
    btn.focus({ preventScroll: true });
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
  document.getElementById('modal-box').focus();
}

function hideModal() {
  const modal = document.getElementById('modal');
  modal.classList.add('hidden');
}

// ── Pytania w panelu bocznym ──────────────────────────────────────────────────

let _questionCallback = null;

function showQuestion(message, options, callback) {
  const questionBox = document.getElementById('question-box');
  const msgEl = document.getElementById('question-message');
  const btnsEl = document.getElementById('question-buttons');

  msgEl.innerHTML = message;
  btnsEl.innerHTML = '';
  _questionCallback = callback;

  options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'question-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => {
      hideQuestion();
      if (_questionCallback) _questionCallback(idx);
    });
    btnsEl.appendChild(btn);
  });

  questionBox.classList.remove('hidden');
  questionBox.focus();
}

function hideQuestion() {
  const questionBox = document.getElementById('question-box');
  questionBox.classList.add('hidden');
}

function cancelQuestion() {
  _questionCallback = null;
  hideQuestion();
}

// ── Formularz startowy – generowanie pól graczy ──────────────────────────────

function buildSetupForm(count) {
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

    const botLabel = document.createElement('label');
    botLabel.className = 'setup-bot';
    const botCheckbox = document.createElement('input');
    botCheckbox.type = 'checkbox';
    botCheckbox.id   = `player-bot-${i}`;
    botLabel.appendChild(botCheckbox);
    botLabel.appendChild(document.createTextNode(' 🤖 Bot'));

    row.appendChild(document.createTextNode(`Gracz ${i + 1}: `));
    row.appendChild(nameInput);
    row.appendChild(animalSel);
    row.appendChild(botLabel);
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
    `🏆 <strong>${player.emoji} ${escapeHtml(player.name)}</strong> wygrywa! Dotarł/a do Srebrnego Pałacu! 🎉`,
    ['Zagraj ponownie'],
    () => location.reload()
  );
}
