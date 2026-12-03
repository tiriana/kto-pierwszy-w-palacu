#!/usr/bin/env node
// sim.js – partie headless: silnik + bot, bez DOM i bez opóźnień

import { createGame } from './js/engine.js';
import { botStep } from './js/bot.js';
import { CONFIG } from './js/config.js';
import { validateConfig } from './js/config-validate.js';

const DEFAULTS = { games: 100, players: '2-7', seed: 1, animals: null, json: false };
const MAX_ACTIONS = 100000;

function parseArgs(argv) {
  const args = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') { args.json = true; continue; }
    const [flag, inline] = arg.split('=');
    const value = inline !== undefined ? inline : argv[++i];
    if (!value) continue;
    if (flag === '--games') args.games = Number(value);
    else if (flag === '--players') args.players = value;
    else if (flag === '--seed') args.seed = Number(value);
    else if (flag === '--animals') args.animals = value.split(',').map(s => s.trim()).filter(Boolean);
  }
  return args;
}

function playerCounts(text) {
  const counts = [];
  for (const part of String(text).split(',')) {
    const range = part.trim().match(/^(\d+)-(\d+)$/);
    if (range) {
      for (let n = Number(range[1]); n <= Number(range[2]); n++) counts.push(n);
    } else if (Number(part)) {
      counts.push(Number(part));
    }
  }
  return counts.filter(n => n >= 2 && n <= CONFIG.animals.length);
}

function playGame(animals, seed) {
  const players = animals.map((animal, i) => ({
    name: `Bot ${i + 1}`,
    animal,
    isBot: true
  }));
  const game = createGame({ players, seed });
  game.start();

  let actions = 0;
  while (!game.state.over && actions < MAX_ACTIONS) {
    if (!botStep(game)) break;
    actions++;
  }
  return { game, actions };
}

function runConfig({ games, count, animals, seed }) {
  const wins = new Map();
  let unfinished = 0;
  let turns = 0;
  let actions = 0;

  for (let i = 0; i < games; i++) {
    const { game, actions: used } = playGame(animals, seed + i);
    turns += game.state.turn;
    actions += used;

    if (!game.state.over || !game.state.winner) {
      unfinished++;
    } else {
      const id = game.state.winner.animal.id;
      wins.set(id, (wins.get(id) || 0) + 1);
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

function printText(report) {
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
const reports = [];

for (const count of playerCounts(args.players)) {
  const animals = args.animals && args.animals.length >= count
    ? args.animals.slice(0, count).map(id => CONFIG.animals.find(a => a.id === id))
    : CONFIG.animals.slice(0, count);

  reports.push(runConfig({ games: args.games, count, animals, seed: args.seed }));
}

if (args.json) {
  console.log(JSON.stringify(reports, null, 2));
} else {
  reports.forEach(printText);
}
