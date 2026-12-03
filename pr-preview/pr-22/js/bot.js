// bot.js – gracz, który tylko klika dostępne przyciski; nie zna zwierząt ani zasad.

const BOT_TICK_MS     = 300;
const BOT_STUCK_TICKS = 40; // ~12 s bez ani jednego kliknięcia

let _botTimer  = null;
let _botTurnId = -1;
let _botPlayerId = null;
let _botStalled = 0;

function startBots() {
  if (_botTimer || !Game.players.some(p => p.isBot)) return;
  _botTimer = setInterval(botTick, BOT_TICK_MS);
}

function stopBots() {
  if (_botTimer) clearInterval(_botTimer);
  _botTimer = null;
}

function botTick() {
  if (Game.phase === 'over') {
    stopBots();
    return;
  }

  const player = currentPlayer();
  if (!player || !player.isBot || player.resigned) {
    _botTurnId   = Game.turnId;
    _botPlayerId = null;
    _botStalled  = 0;
    return;
  }

  if (Game.turnId !== _botTurnId || player.id !== _botPlayerId) {
    _botTurnId   = Game.turnId;
    _botPlayerId = player.id;
    _botStalled  = 0;
  }

  if (botAct()) {
    _botStalled = 0;
    return;
  }

  if (++_botStalled > BOT_STUCK_TICKS) botLeave(player);
}

// Każdy przycisk na ekranie jest poprawną odpowiedzią – bot nie wie, co znaczą.
function botAct() {
  const questionBox = document.getElementById('question-box');
  if (questionBox && !questionBox.classList.contains('hidden')) {
    const buttons = document.querySelectorAll('#question-buttons .question-btn');
    if (buttons.length) {
      buttons[Math.floor(Math.random() * buttons.length)].click();
      return true;
    }
  }

  const roll = document.getElementById('roll-btn');
  if (roll && !roll.disabled) {
    roll.click();
    return true;
  }

  return false;
}

function botLeave(player) {
  const report = `faza: ${Game.phase}, tura: ${Game.turnId}, pole: ${player.position}`;
  player.resigned = true;

  addLog(`🤖 ${player.name} utknął (${report}) – zgłasza problem i opuszcza grę.`);
  console.error(`[bot] ${player.name} utknął – ${report}`);

  cancelQuestion();
  renderPlayerList(Game.players, Game.currentIdx);
  nextTurn();
}
