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
    fogActive;
    usedAbilities;
    constructor({ id, name, animal, isBot }) {
        this.id = id;
        this.name = name;
        this.animal = animal;
        this.color = animal.color;
        this.position = CONFIG.start;
        this.isBot = !!isBot;
        this.resigned = false;
        this.skippingTurn = false;
        this.fogActive = false;
        this.usedAbilities = new Set();
    }
    get emoji() {
        return this.animal.emoji;
    }
    resetTurnFlags() {
        this.usedAbilities = new Set();
    }
}
