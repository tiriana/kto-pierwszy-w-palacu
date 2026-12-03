#!/usr/bin/env node
// sim.ts – partie headless z pliku konfiguracyjnego

import { readFileSync } from 'node:fs';
import { createGame } from './game/engine.ts';
import { botStep, type BotStyle } from './game/bot.ts';
import { CONFIG, setRuleset, type Ruleset } from './game/config.ts';
import { validateConfig } from './game/config-validate.ts';
import type { AnimalConfig } from './game/types.ts';

interface SimConfig {
  players: number;
  bot: BotStyle;
  seed: number | null;
}

interface Args {
  games: number;
  config: string;
  seed?: number;
  bot?: BotStyle;
  players?: number;
  rules: Ruleset;
  json: boolean;
}

interface AnimalReport {
  wins: number;
  games: number;
  avgField: number;
}

interface Report {
  players: number;
  games: number;
  seed: number | 'random';
  bot: BotStyle;
  rules: Ruleset;
  unfinished: number;
  animals: Record<string, AnimalReport>;
}

const DEFAULT_CONFIG = 'sim.config.json';
const DEFAULTS: Args = { games: 100, config: DEFAULT_CONFIG, rules: 'print', json: false };
const MAX_ACTIONS = 100000;

function parseArgs(argv: string[]): Args {
  const args: Args = { ...DEFAULTS };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') { args.json = true; continue; }

    const [flag, inline] = arg.split('=');
    const value = inline ?? argv[++i];
    if (!value) continue;

    if (flag === '--games') args.games = Number(value);
    else if (flag === '--config') args.config = value;
    else if (flag === '--seed') args.seed = Number(value);
    else if (flag === '--players') args.players = Number(value);
    else if (flag === '--bot') args.bot = value === 'random' ? 'random' : 'smart';
    else if (flag === '--rules') args.rules = value === 'house' ? 'house' : 'print';
  }

  return args;
}

function loadConfig(path: string): SimConfig {
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    fail(`nie mogę odczytać pliku konfiguracji: ${path}`);
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    fail(`plik konfiguracji nie jest poprawnym JSON-em: ${path}`);
  }

  const players = Number(data.players);
  if (!Number.isInteger(players) || players < 2 || players > CONFIG.animals.length) {
    fail(`"players" musi być liczbą 2–${CONFIG.animals.length}`);
  }

  if (data.bot !== undefined && data.bot !== 'smart' && data.bot !== 'random') {
    fail('"bot" musi być "smart" albo "random"');
  }
  const bot: BotStyle = data.bot === 'random' ? 'random' : 'smart';

  if (data.seed === 'random') return { players, bot, seed: null };

  const seed = data.seed === undefined ? 1 : Number(data.seed);
  if (!Number.isInteger(seed) || seed < 1) fail('"seed" musi być liczbą całkowitą ≥ 1 albo "random"');

  return { players, bot, seed };
}

function fail(message: string): never {
  console.error(`Błąd: ${message}`);
  process.exit(1);
}

function playGame(animals: AnimalConfig[], seed: number, bot: BotStyle) {
  const players = animals.map((animal, i) => ({ name: `Bot ${i + 1}`, animal, isBot: true }));
  const game = createGame({ players, seed });
  game.start();

  let actions = 0;
  while (!game.state.over && actions < MAX_ACTIONS) {
    if (!botStep(game, bot)) break;
    actions++;
  }

  return game;
}

function run({ games, animals, seed, bot, rules }: { games: number; animals: AnimalConfig[]; seed: number | null; bot: BotStyle; rules: Ruleset }): Report {
  const stats = new Map<string, AnimalReport>();
  for (const animal of animals) stats.set(animal.id, { wins: 0, games: 0, avgField: 0 });

  const fields = new Map<string, number>();
  let unfinished = 0;

  for (let i = 0; i < games; i++) {
    const gameSeed = seed === null ? Math.floor(Math.random() * 1e9) : seed + i;
    const game = playGame(animals, gameSeed, bot);
    const winner = game.state.winner;
    if (!game.state.over || !winner) unfinished++;

    for (const player of game.state.players) {
      const stat = stats.get(player.animal.id);
      if (!stat) continue;
      stat.games++;
      stat.wins += winner && player.id === winner.id ? 1 : 0;
      fields.set(player.animal.id, (fields.get(player.animal.id) ?? 0) + player.position);
    }
  }

  for (const [animalId, stat] of stats) {
    stat.avgField = Number(((fields.get(animalId) ?? 0) / Math.max(1, stat.games)).toFixed(1));
  }

  return {
    players: animals.length,
    games,
    seed: seed === null ? 'random' : seed,
    bot,
    rules,
    unfinished,
    animals: Object.fromEntries(stats)
  };
}

function printText(report: Report): void {
  console.log(`${report.players} graczy, ${report.games} gier, seed ${report.seed}, bot ${report.bot}, `
    + `zasady ${report.rules === 'house' ? 'domowe' : 'oryginalne'}, przerwanych ${report.unfinished}`);

  const rows = Object.entries(report.animals).sort((a, b) => b[1].wins - a[1].wins);
  for (const [animalId, stat] of rows) {
    const animal = CONFIG.animals.find(a => a.id === animalId);
    const name = animal ? `${animal.emoji} ${animal.name}` : animalId;
    const pct = Math.round((stat.wins / Math.max(1, stat.games)) * 100);
    const avg = stat.avgField.toFixed(1).replace('.', ',');
    console.log(`  ${name} — ${stat.wins} wygranych (${pct}%) · śr. pole ${avg}`);
  }
}

const args = parseArgs(process.argv.slice(2));
if (args.seed !== undefined && (!Number.isInteger(args.seed) || args.seed < 1)) {
  fail('--seed musi być liczbą całkowitą ≥ 1');
}
const config = loadConfig(args.config);
setRuleset(args.rules);
validateConfig();

const players = args.players ?? config.players;
if (!Number.isInteger(players) || players < 2 || players > CONFIG.animals.length) {
  fail(`--players musi być liczbą 2–${CONFIG.animals.length}`);
}
if (!Number.isInteger(args.games) || args.games < 1) fail('--games musi być liczbą ≥ 1');

const report = run({
  games: args.games,
  animals: CONFIG.animals.slice(0, players),
  seed: args.seed ?? config.seed,
  bot: args.bot ?? config.bot,
  rules: args.rules
});

if (args.json) console.log(JSON.stringify(report, null, 2));
else printText(report);
