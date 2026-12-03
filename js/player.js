// player.ts – klasa gracza
import { CONFIG } from './config.js';
export class Player {
    id;
    name;
    animal;
    color;
    position;
    isBot;
    resigned;
    // Flagi stanu na kolejkę / rundę
    skippingTurn;
    waitingOnRiver;
    fogActive;
    abilityUsed;
    constructor({ id, name, animal, isBot }) {
        this.id = id;
        this.name = name;
        this.animal = animal;
        this.color = animal.color;
        this.position = CONFIG.start;
        this.isBot = !!isBot;
        this.resigned = false;
        this.skippingTurn = false;
        this.waitingOnRiver = false;
        this.fogActive = false;
        this.abilityUsed = false;
    }
    get emoji() {
        return this.animal.emoji;
    }
    resetTurnFlags() {
        this.abilityUsed = false;
    }
}
