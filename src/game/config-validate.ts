// config-validate.ts – wykrywa literówki w JSON-ach zanim zacznie się gra

import { CONFIG } from './config.ts';
import { BEHAVIOR_NAMES } from './behaviors.ts';
import type { GameConfig, Rule } from './types.ts';

const ANIMAL_HOOKS = ['onField', 'onRoll', 'onMove', 'onTurnStart'] as const;

function checkRules(errors: string[], label: string, rules: Rule[] | undefined, config: GameConfig): void {
  for (const rule of rules ?? []) {
    if (!BEHAVIOR_NAMES.includes(rule.use)) {
      errors.push(`${label}: nieznane zachowanie "${rule.use}"`);
    }
    if (rule.when?.field !== undefined) {
      const types = Array.isArray(rule.when.field) ? rule.when.field : [rule.when.field];
      for (const type of types) {
        if (!config.fieldTypes[type]) errors.push(`${label}: nieznany typ pola "${type}"`);
      }
    }
  }
}

export function validateConfig(config: GameConfig = CONFIG): boolean {
  const errors: string[] = [];
  const ids = new Set<number>();

  for (const row of config.rows) {
    for (const id of row) {
      if (id === -1) continue;
      if (ids.has(id)) errors.push(`plansza: pole ${id} występuje dwa razy`);
      ids.add(id);
    }
  }
  for (let id = config.start; id <= config.meta; id++) {
    if (!ids.has(id)) errors.push(`plansza: brak pola ${id}`);
  }

  for (const [id, field] of Object.entries(config.fields)) {
    if (!config.fieldTypes[field.type]) errors.push(`pole ${id}: nieznany typ "${field.type}"`);
    if (field.type === 'shortcut' || field.type === 'eagle') {
      if (field.target === null) errors.push(`pole ${id}: ${field.type} bez celu`);
      else if (field.target < config.start || field.target > config.meta) errors.push(`pole ${id}: cel ${field.target} poza planszą`);
    }
  }

  const animalIds = new Set<string>();
  for (const animal of config.animals) {
    if (animalIds.has(animal.id)) errors.push(`postać "${animal.id}" występuje dwa razy`);
    animalIds.add(animal.id);
    for (const hook of ANIMAL_HOOKS) checkRules(errors, `postać ${animal.id}`, animal[hook], config);
  }

  for (const [type, definition] of Object.entries(config.fieldTypes)) {
    checkRules(errors, `pole ${type}`, definition.rules, config);
  }

  if (errors.length > 0) throw new Error(`Nieprawidłowa konfiguracja:\n${errors.join('\n')}`);
  return true;
}
