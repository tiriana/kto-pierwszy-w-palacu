// dice.js – rzut kostką i animacja

// Zwraca losową liczbę oczek 1–6
function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}

// Animuje kostkę przez ~800ms, po czym ustawia finalną wartość i woła callback
function animateDice(finalValue, callback) {
  const diceEl = document.getElementById('dice-display');
  const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  let ticks = 0;
  const maxTicks = 12;
  const interval = setInterval(() => {
    const rand = Math.floor(Math.random() * 6);
    diceEl.textContent = faces[rand];
    diceEl.classList.add('rolling');
    ticks++;
    if (ticks >= maxTicks) {
      clearInterval(interval);
      diceEl.textContent = faces[finalValue - 1];
      diceEl.classList.remove('rolling');
      diceEl.classList.add('rolled');
      setTimeout(() => {
        diceEl.classList.remove('rolled');
        if (callback) callback();
      }, 300);
    }
  }, 70);
}
