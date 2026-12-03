// player.js – klasa gracza

import { CONFIG } from './config.js';

export class Player {
  constructor({ id, name, animal, isBot }) {
    this.id         = id;
    this.name       = name;
    this.animal     = animal;
    this.color      = animal.color;
    this.position   = CONFIG.start;
    this.isBot      = !!isBot;
    this.resigned   = false;

    // Flagi stanu na kolejkę / rundę
    this.skippingTurn     = false;  // traci najbliższą kolejkę (las)
    this.waitingOnRiver   = false;  // stoi na rzece – następna kolejka bez rzutu
    this.fogActive        = false;  // następna kolejka: odejmij 3 od rzutu (min 1)
    this.abilityUsed      = false;  // czy specjalna zdolność została użyta w tej kolejce
  }

  get emoji() {
    return this.animal.emoji;
  }

  resetTurnFlags() {
    this.abilityUsed = false;
  }
}
