// specialFields.js – logika pól specjalnych z uwzględnieniem zdolności zwierząt
//
// Publiczne API:
//   handleSpecialField(player, game, onDone)
//     player  – obiekt Player
//     game    – obiekt stanu gry (z main.js)
//     onDone  – callback(extraMove) wywoływany po obsłużeniu pola
//               extraMove = true → gracz ma dodatkowy ruch

function handleSpecialField(player, game, onDone) {
  const fieldId  = player.position;
  const field    = BOARD[fieldId];
  const animal   = player.animal;

  if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta') {
    onDone(false);
    return;
  }

  switch (field.type) {

    // ── Rzeka ────────────────────────────────────────────────────────────────
    case 'river':
      if (animal.id === 'swan') {
        addLog(`${player.emoji} ${player.name} – Łabędź leci ponad rzeką!`);
        onDone(false);
      } else if (animal.id === 'frog' || animal.id === 'wolf') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką na rzece: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Sukces! ${player.name} przepływa rzekę!`);
            onDone(false);
          } else {
            addLog(`💧 ${player.name} utknął na rzece – traci kolejkę.`);
            player.waitingOnRiver = true;
            onDone(false);
          }
        });
      } else if (animal.id === 'fox') {
        _foxEscape(player, game, onDone);
      } else {
        addLog(`💧 ${player.name} utknął na rzece – traci kolejkę.`);
        player.waitingOnRiver = true;
        onDone(false);
      }
      break;

    // ── Las ──────────────────────────────────────────────────────────────────
    case 'forest':
      if (animal.id === 'fox') {
        addLog(`${player.emoji} ${player.name} – Lis nie traci się w lesie!`);
        onDone(false);
      } else if (animal.id === 'cat') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką w lesie: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Kot zwinnie omija gęsty las!`);
            onDone(false);
          } else {
            addLog(`🌲 ${player.name} gubi się w lesie – traci kolejkę.`);
            player.skippingTurn = true;
            onDone(false);
          }
        });
      } else if (animal.id === 'cricket') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką w lesie: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Świerszcz przeskakuje przez las!`);
            onDone(false);
          } else {
            addLog(`🌲 ${player.name} gubi się w lesie – traci kolejkę.`);
            player.skippingTurn = true;
            onDone(false);
          }
        });
      } else {
        addLog(`🌲 ${player.name} gubi się w lesie – traci kolejkę.`);
        player.skippingTurn = true;
        onDone(false);
      }
      break;

    // ── Bagno ────────────────────────────────────────────────────────────────
    case 'swamp':
      if (animal.id === 'swan') {
        addLog(`${player.emoji} ${player.name} – Łabędź unosi się ponad bagnem!`);
        onDone(false);
      } else if (animal.id === 'frog') {
        addLog(`${player.emoji} ${player.name} – Żaba kocha bagno! Dodatkowy ruch!`);
        onDone(true);
      } else if (animal.id === 'cricket') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką na bagnie: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Świerszcz przeskakuje bagno!`);
            onDone(false);
          } else {
            _applySwamp(player, onDone);
          }
        });
      } else if (animal.id === 'fox') {
        _foxEscape(player, game, onDone);
      } else {
        _applySwamp(player, onDone);
      }
      break;

    // ── Skrót ────────────────────────────────────────────────────────────────
    case 'shortcut':
      if (animal.id === 'cat') {
        // Kot rzuca kostką – 4,5,6 → może skorzystać ze skrótu (opcjonalnie)
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką na skrócie: ${checkRoll}`);
          if (checkRoll >= 4) {
            showModal(
              `🐱 Kot rzucił ${checkRoll}! Czy chcesz skorzystać ze skrótu → pole ${field.target}?`,
              ['Tak, skorzystaj!', 'Nie, zostań'],
              (choice) => {
                if (choice === 0) {
                  addLog(`➡️ ${player.name} korzysta ze skrótu → pole ${field.target}!`);
                  const fromPos = player.position;
                  player.position = field.target;
                  animatePlayerMove(player, fromPos, field.target, 80).then(() => {
                    updatePawns(game.players);
                    onDone(false);
                  });
                } else {
                  addLog(`${player.emoji} ${player.name} rezygnuje ze skrótu.`);
                  Promise.resolve().then(() => onDone(false));
                }
              }
            );
          } else {
            // Rzut < 4: Kot musi wziąć skrót (jak wszyscy)
            addLog(`➡️ ${player.name} przenosi się na pole ${field.target}!`);
            const fromPos = player.position;
            player.position = field.target;
            animatePlayerMove(player, fromPos, field.target, 80).then(() => {
              updatePawns(game.players);
              onDone(false);
            });
          }
        });
      } else if (animal.id === 'fox') {
        _foxEscape(player, game, onDone);
      } else {
        addLog(`➡️ ${player.name} korzysta ze skrótu → pole ${field.target}!`);
        const fromPos = player.position;
        player.position = field.target;
        animatePlayerMove(player, fromPos, field.target, 80).then(() => {
          updatePawns(game.players);
          onDone(false);
        });
      }
      break;

    // ── Orzeł ────────────────────────────────────────────────────────────────
    case 'eagle':
      if (animal.id === 'donkey' || animal.id === 'cricket') {
        const who = animal.id === 'donkey' ? 'Osioł' : 'Świerszcz';
        addLog(`${player.emoji} ${player.name} – ${who} nie boi się orła!`);
        onDone(false);
      } else if (animal.id === 'wolf') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką na polu orła: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Wilk odstraszy orła!`);
            onDone(false);
          } else {
            addLog(`🦅 ${player.name} ucieka przed orłem → pole ${field.target}!`);
            const fromPos = player.position;
            player.position = field.target;
            animatePlayerMove(player, fromPos, field.target, 80).then(() => {
              updatePawns(game.players);
              onDone(false);
            });
          }
        });
      } else if (animal.id === 'fox') {
        _foxEscape(player, game, onDone);
      } else {
        addLog(`🦅 ${player.name} ucieka przed orłem → pole ${field.target}!`);
        const fromPos = player.position;
        player.position = field.target;
        animatePlayerMove(player, fromPos, field.target, 80).then(() => {
          updatePawns(game.players);
          onDone(false);
        });
      }
      break;

    // ── Mgła ─────────────────────────────────────────────────────────────────
    case 'fog':
      if (animal.id === 'fox') {
        addLog(`${player.emoji} ${player.name} – Lis widzi przez mgłę!`);
        onDone(false);
      } else if (animal.id === 'cat') {
        const checkRoll = rollDice();
        animateDice(checkRoll, () => {
          addLog(`${player.emoji} ${player.name} rzuca kostką w mgle: ${checkRoll}`);
          if (checkRoll >= 4) {
            addLog(`✅ Kot czuje drogę przez mgłę!`);
            onDone(false);
          } else {
            addLog(`☁️ ${player.name} gubi się w mgle – następna kolejka −3 od rzutu!`);
            player.fogActive = true;
            onDone(false);
          }
        });
      } else {
        addLog(`☁️ ${player.name} gubi się w mgle – następna kolejka −3 od rzutu!`);
        player.fogActive = true;
        onDone(false);
      }
      break;

    // ── Źródło ───────────────────────────────────────────────────────────────
    case 'spring':
      addLog(`✨ ${player.name} trafia na magiczne źródło – dodatkowy ruch!`);
      onDone(true);
      break;

    default:
      onDone(false);
  }
}

// ── Pomocnicze ──────────────────────────────────────────────────────────────

// Efekt bagna: rzuć kostką, cofnij się o tyle pól
function _applySwamp(player, onDone) {
  const swampRoll = rollDice();
  animateDice(swampRoll, () => {
    addLog(`🌿 ${player.name} wpada w bagno! Rzut: ${swampRoll} – cofa się o ${swampRoll} pól.`);
    const fromPos = player.position;
    player.position = Math.max(START_FIELD, player.position - swampRoll);
    animatePlayerMove(player, fromPos, player.position, 80).then(() => {
      updatePawnsGlobal();
      onDone(false);
    });
  });
}

// Ucieczka Lisa: rzuca kostką, jeśli 6 – ignoruje pole
function _foxEscape(player, game, onDone) {
  showModal(
    `🦊 Lis może spróbować ucieczki od efektu pola! Rzucić kostką? (6 = ignorujesz pole)`,
    ['Rzuć!', 'Nie, przyjmij efekt'],
    (choice) => {
      if (choice === 0) {
        const escRoll = rollDice();
        animateDice(escRoll, () => {
          addLog(`🦊 ${player.name} rzuca na ucieczkę: ${escRoll}`);
          if (escRoll === 6) {
            addLog(`✅ Lis ucieka! Ignoruje pole.`);
            onDone(false);
          } else {
            addLog(`❌ Nie udało się uciec.`);
            // Zastosuj efekt normalnie (bez Lisiej zdolności ucieczki)
            _applyFieldNoFox(player, game, onDone);
          }
        });
      } else {
        _applyFieldNoFox(player, game, onDone);
      }
    }
  );
}

// Aplikuje efekt pola dla Lisa (po nieudanej próbie ucieczki)
function _applyFieldNoFox(player, game, onDone) {
  const field = BOARD[player.position];
  switch (field.type) {
    case 'river':
      addLog(`💧 ${player.name} utknął na rzece – traci kolejkę.`);
      player.waitingOnRiver = true;
      onDone(false);
      break;
    case 'swamp':
      _applySwamp(player, onDone);
      break;
    case 'shortcut':
      addLog(`➡️ ${player.name} korzysta ze skrótu → pole ${field.target}!`);
      const fromPosShortcut = player.position;
      player.position = field.target;
      animatePlayerMove(player, fromPosShortcut, field.target, 80).then(() => {
        updatePawns(game.players);
        onDone(false);
      });
      break;
    case 'eagle':
      addLog(`🦅 ${player.name} ucieka przed orłem → pole ${field.target}!`);
      const fromPosEagle = player.position;
      player.position = field.target;
      animatePlayerMove(player, fromPosEagle, field.target, 80).then(() => {
        updatePawns(game.players);
        onDone(false);
      });
      break;
    case 'spring':
      addLog(`✨ ${player.name} trafia na magiczne źródło – dodatkowy ruch!`);
      onDone(true);
      break;
    default:
      onDone(false);
  }
}
