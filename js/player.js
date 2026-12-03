// player.js – klasa gracza

import { getAnimal } from './animals.js';
import { START_FIELD } from './board.js';

export const PLAYER_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00838f', '#c2185b'];

export class Player {
  constructor({ id, name, animalId, colorIndex, isBot }) {
    this.id         = id;
    this.name       = name;
    this.animalId   = animalId;
    this.color      = PLAYER_COLORS[colorIndex % PLAYER_COLORS.length];
    this.position   = START_FIELD;
    this.isBot      = !!isBot;
    this.resigned   = false;

    // Flagi stanu na kolejkę / rundę
    this.skippingTurn     = false;  // traci najbliższą kolejkę (las)
    this.waitingOnRiver   = false;  // stoi na rzece – następna kolejka bez rzutu
    this.fogActive        = false;  // następna kolejka: odejmij 3 od rzutu (min 1)
    this.abilityUsed      = false;  // czy specjalna zdolność została użyta w tej kolejce
  }

  get animal() {
    return getAnimal(this.animalId);
  }

  get emoji() {
    const animal = this.animal;
    return animal ? animal.emoji : '?';
  }

  resetTurnFlags() {
    this.abilityUsed = false;
  }
}
