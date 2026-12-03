// main.js – inicjalizacja i pętla gry

// ── Stan gry ──────────────────────────────────────────────────────────────────
const Game = {
  players: [],
  currentIdx: 0,
  phase: 'setup',   // 'setup' | 'turn-start' | 'waiting-roll' | 'rolling' | 'moving' | 'field' | 'extra-roll' | 'river-continue' | 'over'
  turnId: 0,
  winner: null
};

window.Game = Game;  // udostępnij specjalFields.js i ui.js

// ── Inicjalizacja ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  renderBoard();

  // Zmiana liczby graczy → odbuduj formularz
  const countSel = document.getElementById('player-count');
  countSel.addEventListener('change', () => {
    buildSetupForm(parseInt(countSel.value));
  });
  buildSetupForm(parseInt(countSel.value));

  // Przycisk Start
  document.getElementById('start-btn').addEventListener('click', startGame);

  // Przycisk Rzuć / Kontynuuj
  document.getElementById('roll-btn').addEventListener('click', onRollButton);
});

function startGame() {
  const count = parseInt(document.getElementById('player-count').value);
  const usedAnimals = [];
  const playerData  = [];

  for (let i = 0; i < count; i++) {
    const name     = document.getElementById(`player-name-${i}`).value.trim() || `Gracz ${i + 1}`;
    const animalId = document.getElementById(`player-animal-${i}`).value;
    const isBot    = document.getElementById(`player-bot-${i}`).checked;

    if (usedAnimals.includes(animalId)) {
      alert(`Zwierzę "${getAnimal(animalId).name}" jest już wybrane! Każde zwierzę może wybrać tylko jeden gracz.`);
      return;
    }
    usedAnimals.push(animalId);
    playerData.push({ id: i, name: isBot ? `🤖 ${name}` : name, animalId, colorIndex: i, isBot });
  }

  Game.players    = playerData.map(d => new Player(d));
  Game.currentIdx = 0;
  Game.phase      = 'turn-start';
  Game.turnId     = 0;
  Game.winner     = null;

  showScreen('game-screen');
  refreshBoardLinks();
  renderPlayerList(Game.players, Game.currentIdx);
  updatePawns(Game.players);
  beginTurn();
  startBots();
}

// ── Przebieg tury ─────────────────────────────────────────────────────────────

function beginTurn() {
  if (Game.phase === 'over') return;

  const player = currentPlayer();
  if (player.resigned) {
    nextTurn();
    return;
  }

  Game.turnId++;
  player.resetTurnFlags();
  Game.phase = 'turn-start';

  updateCurrentPlayer(player);
  renderPlayerList(Game.players, Game.currentIdx);
  updatePawns(Game.players);

  // Traci kolejkę (las)
  if (player.skippingTurn) {
    player.skippingTurn = false;
    addLog(`🌲 ${player.name} traci kolejkę w lesie.`);
    setTimeout(nextTurn, 900);
    return;
  }

  // Stoi na rzece – nie rzuca, kontynuuje
  if (player.waitingOnRiver) {
    player.waitingOnRiver = false;
    addLog(`💧 ${player.name} rusza dalej po postoju na rzece.`);
    showRollButton('Kontynuuj ▶');
    Game.phase = 'river-continue';
    return;
  }

  // Sprawdź zdolność Osła: stoi 1 pole przed źródłem
  if (player.animalId === 'donkey' && !player.abilityUsed) {
    const nextField = BOARD[player.position + 1];
    if (nextField && nextField.type === 'spring') {
      showQuestion(
        `🐴 ${player.name} stoi 1 pole przed źródłem! Czy chcesz przejść na źródło i dostać dodatkowy ruch?`,
        ['Tak, na źródło!', 'Nie, rzucaj normalnie'],
        (choice) => {
          if (choice === 0) {
            player.abilityUsed = true;
            const fromPos = player.position;
            player.position += 1;
            addLog(`🐴 ${player.name} używa zdolności Osła i przechodzi na źródło (pole ${player.position})!`);
            animatePlayerMove(player, fromPos, player.position, 500).then(() => {
              updatePawns(Game.players);
              if (checkWin(player)) return;
              // Źródło daje dodatkowy ruch
              addLog(`✨ Źródło! ${player.name} dostaje dodatkowy ruch.`);
              doExtraMove();
            });
          } else {
            offerDiceRoll();
          }
        }
      );
      return;
    }
  }

  offerDiceRoll();
}

function offerDiceRoll() {
  showRollButton('🎲 Rzuć kostką');
  Game.phase = 'waiting-roll';
}

// Obsługa kliknięcia przycisku Rzuć / Kontynuuj
function onRollButton() {
  if (Game.phase === 'river-continue') {
    hideRollButton();
    nextTurn();
    return;
  }
  if (Game.phase === 'waiting-roll' || Game.phase === 'extra-roll') {
    hideRollButton();
    performRoll();
  }
}

// ── Rzut kostką ───────────────────────────────────────────────────────────────

function performRoll() {
  const player = currentPlayer();
  const raw    = rollDice();
  Game.phase   = 'rolling';

  animateDice(raw, () => {
    let adjusted = raw;

    // Efekt mgły: odejmij 3 od rzutu, min 1
    if (player.fogActive) {
      player.fogActive = false;
      adjusted = Math.max(1, raw - 3);
      addLog(`☁️ Mgła! ${player.name} rzucił ${raw} − 3 = ${adjusted}.`);
    } else {
      addLog(`${player.emoji} ${player.name} rzucił ${raw}.`);
    }

    // Zdolności przed ruchem (kolejność: Łabędź, Osioł, Świerszcz, Żaba)
    handlePreMoveAbility(player, raw, adjusted);
  });
}

function handlePreMoveAbility(player, raw, adjusted) {
  // ── Łabędź: 6 → opcja przelecenia 9 pól ──────────────────────────────────
  if (player.animalId === 'swan' && raw === 6 && !player.abilityUsed) {
    showQuestion(
      `🦢 Łabędź wyrzucił 6! Czy chcesz przelecieć 9 pól zamiast ${adjusted}?`,
      [`Tak, leć 9 pól!`, `Nie, idź ${adjusted} pól`],
      (choice) => {
        if (choice === 0) {
          player.abilityUsed = true;
          addLog(`🦢 ${player.name} leci 9 pól!`);
          doMove(9, false);
        } else {
          doMove(adjusted, false);
        }
      }
    );
    return;
  }

  // ── Osioł: 6 → automatyczny dodatkowy rzut ───────────────────────────────
  // Używamy raw (rzeczywistą kostkę 6), a nie adjusted – zdolność ignoruje mgłę
  if (player.animalId === 'donkey' && raw === 6 && !player.abilityUsed) {
    player.abilityUsed = true;
    const bonus = rollDice();
    animateDice(bonus, () => {
      const total = raw + bonus;
      addLog(`🐴 ${player.name} wyrzucił 6 + bonus ${bonus} = ${total} pól!`);
      doMove(total, false);
    });
    return;
  }

  // ── Świerszcz: 1 → wybierz 1, 2 lub 3 ───────────────────────────────────
  if (player.animalId === 'cricket' && raw === 1 && !player.abilityUsed) {
    showQuestion(
      `🦗 Świerszcz wyrzucił 1! Ile pól chcesz się przesunąć?`,
      ['1 pole', '2 pola', '3 pola'],
      (choice) => {
        const steps = choice + 1;
        player.abilityUsed = true;
        addLog(`🦗 ${player.name} wybrał przesunięcie o ${steps} pol(a).`);
        doMove(steps, false);
      }
    );
    return;
  }

  // ── Żaba: opcja odjęcia 1 od wyniku ─────────────────────────────────────
  if (player.animalId === 'frog') {
    const minVal = Math.max(1, adjusted - 1);
    if (minVal < adjusted) {
      showQuestion(
        `🐸 Żaba rzuciła ${adjusted}. Czy chcesz odjąć 1 i przejść ${minVal} pól?`,
        [`Tak, ${minVal} pól`, `Nie, ${adjusted} pól`],
        (choice) => {
          const steps = choice === 0 ? minVal : adjusted;
          doMove(steps, false);
        }
      );
      return;
    }
  }

  doMove(adjusted, false);
}

// ── Ruch gracza ───────────────────────────────────────────────────────────────

function doMove(steps, ignoreField) {
  const player  = currentPlayer();
  const fromPos = player.position;
  const newPos  = Math.min(META_FIELD, player.position + steps);
  player.position = newPos;
  Game.phase    = 'moving';

  addLog(`🚶 ${player.name} → pole ${newPos}`);
  
  // Animuj ruch gracza, potem obsłuż pole
  animatePlayerMove(player, fromPos, newPos, 500).then(() => {
    updatePawns(Game.players);
    renderPlayerList(Game.players, Game.currentIdx);

    if (checkWin(player)) return;

    if (ignoreField) {
      // Efekt pola ignorowany (np. po cofnięciu na bagnie)
      addLog(`(efekt pola ${newPos} ignorowany)`);
      finishField(false);
    } else {
      Game.phase = 'field';
      handleSpecialField(player, Game, (extraMove) => {
        finishField(extraMove);
      });
    }
  });
}

// ── Po obsłużeniu pola ────────────────────────────────────────────────────────

function finishField(extraMove) {
  const player = currentPlayer();

  if (checkWin(player)) return;
  updatePawns(Game.players);
  renderPlayerList(Game.players, Game.currentIdx);

  // Zdolności po ruchu
  handlePostMoveAbility(player, extraMove);
}

function handlePostMoveAbility(player, extraMove) {
  // ── Wilk: doganianie ─────────────────────────────────────────────────────
  if (player.animalId === 'wolf' && !player.abilityUsed) {
    const ahead = Game.players.filter(p =>
      p.id !== player.id &&
      p.position > player.position &&
      p.position - player.position <= 3
    );
    if (ahead.length > 0) {
      const target = ahead.reduce((a, b) => a.position > b.position ? a : b);
      const dist = target.position - player.position;
      const fieldWord = dist === 1 ? 'pole' : 'pola';
      showQuestion(
        `🐺 ${escapeHtml(player.name)}! ${target.emoji} ${escapeHtml(target.name)} jest tylko ${dist} ${fieldWord} przed Tobą. Dogonić?`,
        ['Doganiaj!', 'Nie'],
        (choice) => {
          if (choice === 0) {
            player.abilityUsed = true;
            const fromPos = player.position;
            player.position    = target.position;
            addLog(`🐺 ${player.name} dogania ${target.name} na polu ${target.position}!`);
            animatePlayerMove(player, fromPos, target.position, 500).then(() => {
              updatePawns(Game.players);
              if (checkWin(player)) return;
              afterPostAbility(extraMove);
            });
          } else {
            afterPostAbility(extraMove);
          }
        }
      );
      return;
    }
  }

  afterPostAbility(extraMove);
}

function afterPostAbility(extraMove) {
  if (extraMove) {
    doExtraMove();
  } else {
    nextTurn();
  }
}

// ── Dodatkowy ruch (źródło, Żaba na bagnie) ───────────────────────────────────

function doExtraMove() {
  const player = currentPlayer();
  addLog(`🎲 ${player.name} dostaje dodatkowy ruch!`);
  showRollButton('🎲 Dodatkowy ruch');
  Game.phase = 'extra-roll';
}

// ── Koniec tury ───────────────────────────────────────────────────────────────

function nextTurn() {
  const nextIdx = nextActiveIndex(Game.currentIdx);
  if (nextIdx === null) {
    Game.phase = 'over';
    addLog('🛑 Wszyscy gracze opuścili grę.');
    return;
  }

  Game.currentIdx = nextIdx;
  Game.phase      = 'turn-start';
  setTimeout(beginTurn, 400);
}

function nextActiveIndex(fromIdx) {
  for (let step = 1; step <= Game.players.length; step++) {
    const idx = (fromIdx + step) % Game.players.length;
    if (!Game.players[idx].resigned) return idx;
  }
  return null;
}

// ── Pomocnicze ────────────────────────────────────────────────────────────────

function currentPlayer() {
  return Game.players[Game.currentIdx];
}

function checkWin(player) {
  if (player.position >= META_FIELD) {
    player.position = META_FIELD;
    Game.phase      = 'over';
    Game.winner     = player;
    addLog(`🏆 ${player.emoji} ${player.name} dotarł/a do METY!`);
    updatePawns(Game.players);
    renderPlayerList(Game.players, Game.currentIdx);
    setTimeout(() => showWinner(player), 600);
    return true;
  }
  return false;
}
