// player.ts – klasa gracza

import { CONFIG } from './config.ts';
import type { AnimalConfig } from './types.ts';

export class Player {
  id: number;
  name: string;
  animal: AnimalConfig;
  color: string;
  position: number;
  isBot: boolean;
  resigned: boolean;

  // Flagi stanu na kolejkę / rundę
  skippingTurn: boolean;
  waitingOnRiver: boolean;
  fogActive: boolean;
  abilityUsed: boolean;

  constructor({ id, name, animal, isBot }: { id: number; name: string; animal: AnimalConfig; isBot?: boolean }) {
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

  get emoji(): string {
    return this.animal.emoji;
  }

  resetTurnFlags(): void {
    this.abilityUsed = false;
  }
}
