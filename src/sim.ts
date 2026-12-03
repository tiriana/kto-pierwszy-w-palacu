#!/usr/bin/env node
// sim.ts – partie headless: silnik + bot, bez DOM i bez opóźnień

import { createGame } from './game/engine.ts';
import { botStep, type BotStyle } from './game/bot.ts';
import { CONFIG } from './game/config.ts';
import { validateConfig } from './game/config-validate.ts';
import type { AnimalConfig, Game } from './game/types.ts';

interface Args {
  games: number;
  players: string;
  seed: number;
  animals: string[] | null;
  bot: BotStyle;
  json: boolean;
}

interface Report {
  players: number;
  animals: string[];
  games: number;
  seed: number;
  unfinished: number;
  avgTurns: number;
  avgActions: number;
  wins: Record<string, number>;
}

const DEFAULTS: Args = { games: 100, players: '2-7', seed: 1, animals: null, bot: 'smart', json: false };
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
    else if (flag === '--players') args.players = value;
    else if (flag === '--seed') args.seed = Number(value);
    else if (flag === '--animals') args.animals = value.split(',').map(s => s.trim()).filter(Boolean);
    else if (flag === '--bot') args.bot = value === 'random' ? 'random' : 'smart';
  }

  return args;
}

function playerCounts(text: string): number[] {
  const counts: number[] = [];

  for (const part of text.split(',')) {
    const range = part.trim().match(/^(\d+)-(\d+)$/);
    if (range) {
      for (let n = Number(range[1]); n <= Number(range[2]); n++) counts.push(n);
    } else if (Number(part)) {
      counts.push(Number(part));
    }
  }

  return counts.filter(n => n >= 2 && n <= CONFIG.animals.length);
}

function playGame(animals: AnimalConfig[], seed: number, bot: BotStyle): { game: Game; actions: number } {
  const players = animals.map((animal, i) => ({ name: `Bot ${i + 1}`, animal, isBot: true }));
  const game = createGame({ players, seed });
  game.start();

  let actions = 0;
  while (!game.state.over && actions < MAX_ACTIONS) {
    if (!botStep(game, bot)) break;
    actions++;
  }

  return { game, actions };
}

function runConfig({ games, count, animals, seed }: { games: number; count: number; animals: AnimalConfig[]; seed: number }): Report {
  const wins = new Map<string, number>();
  let unfinished = 0;
  let turns = 0;
  let actions = 0;

  for (let i = 0; i < games; i++) {
    const { game, actions: used } = playGame(animals, seed + i, args.bot);
    turns += game.state.turn;
    actions += used;

    const winner = game.state.winner;
    if (!game.state.over || !winner) {
      unfinished++;
    } else {
      wins.set(winner.animal.id, (wins.get(winner.animal.id) ?? 0) + 1);
    }
  }

  return {
    players: count,
    animals: animals.map(a => a.id),
    games,
    seed,
    unfinished,
    avgTurns: Number((turns / games).toFixed(1)),
    avgActions: Number((actions / games).toFixed(1)),
    wins: Object.fromEntries(wins)
  };
}

function printText(report: Report): void {
  console.log(`${report.players} graczy: ${report.games} gier, przerwanych ${report.unfinished}, `
    + `śr. ${report.avgTurns} tur, śr. ${report.avgActions} decyzji`);

  for (const [animalId, wins] of Object.entries(report.wins).sort((a, b) => b[1] - a[1])) {
    const animal = CONFIG.animals.find(a => a.id === animalId);
    const pct = Math.round((wins / report.games) * 100);
    console.log(`  ${animal ? animal.emoji + ' ' + animal.name : animalId}: ${wins} (${pct}%)`);
  }
}

validateConfig();

const args = parseArgs(process.argv.slice(2));
const reports: Report[] = [];

for (const count of playerCounts(args.players)) {
  let animals = CONFIG.animals.slice(0, count);

  if (args.animals) {
    const chosen = args.animals.slice(0, count)
      .map(id => CONFIG.animals.find(a => a.id === id))
      .filter((a): a is AnimalConfig => a !== undefined);

    if (chosen.length < count) {
      console.error(`Nieznane zwierzę w --animals (dostępne: ${CONFIG.animals.map(a => a.id).join(', ')})`);
      process.exit(1);
    }
    animals = chosen;
  }

  reports.push(runConfig({ games: args.games, count, animals, seed: args.seed }));
}

if (args.json) {
  console.log(JSON.stringify(reports, null, 2));
} else {
  reports.forEach(printText);
}
