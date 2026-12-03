// setup.js – formularz startowy

import { CONFIG } from './config.js';

export function buildSetupForm(count) {
  const form = document.getElementById('players-form');
  if (!form) return;
  form.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = 'setup-player-row';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = `Gracz ${i + 1}`;
    nameInput.className = 'setup-name';
    nameInput.id = `player-name-${i}`;
    nameInput.value = `Gracz ${i + 1}`;

    const animalSel = document.createElement('select');
    animalSel.className = 'setup-animal';
    animalSel.id = `player-animal-${i}`;

    CONFIG.animals.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = `${a.emoji} ${a.name}`;
      animalSel.appendChild(opt);
    });
    animalSel.value = CONFIG.animals[i % CONFIG.animals.length].id;

    const botLabel = document.createElement('label');
    botLabel.className = 'setup-bot';
    const botCheckbox = document.createElement('input');
    botCheckbox.type = 'checkbox';
    botCheckbox.id = `player-bot-${i}`;
    botLabel.appendChild(botCheckbox);
    botLabel.appendChild(document.createTextNode(' 🤖 Bot'));

    row.appendChild(document.createTextNode(`Gracz ${i + 1}: `));
    row.appendChild(nameInput);
    row.appendChild(animalSel);
    row.appendChild(botLabel);
    form.appendChild(row);
  }
}
