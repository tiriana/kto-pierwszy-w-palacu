#!/usr/bin/env node
// sim.js – partie headless: silnik + bot, bez DOM i bez opóźnień

import { createGame } from './js/engine.js';
import { botStep } from './js/bot.js';
import { ANIMALS } from './js/animals.js';

const DEFAULTS = { games: 100, players: '2-5', seed: 1, animals: null, json: false };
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
  return counts.filter(n => n >= 2 && n <= ANIMALS.length);
}

function playGame(animalIds, seed) {
  const players = animalIds.map((animalId, i) => ({
    name: `Bot ${i + 1}`,
    animalId,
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

function runConfig({ games, count, animalIds, seed }) {
  const wins = new Map();
  let unfinished = 0;
  let turns = 0;
  let actions = 0;

  for (let i = 0; i < games; i++) {
    const { game, actions: used } = playGame(animalIds, seed + i);
    turns += game.state.turn;
    actions += used;

    if (!game.state.over || !game.state.winner) {
      unfinished++;
    } else {
      const id = game.state.winner.animalId;
      wins.set(id, (wins.get(id) || 0) + 1);
    }
  }

  return {
    players: count,
    animals: animalIds,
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
    const animal = ANIMALS.find(a => a.id === animalId);
    const pct = Math.round((wins / report.games) * 100);
    console.log(`  ${animal ? animal.emoji + ' ' + animal.name : animalId}: ${wins} (${pct}%)`);
  }
}

const args = parseArgs(process.argv.slice(2));
const reports = [];

for (const count of playerCounts(args.players)) {
  const animalIds = args.animals && args.animals.length >= count
    ? args.animals.slice(0, count)
    : ANIMALS.slice(0, count).map(a => a.id);

  reports.push(runConfig({ games: args.games, count, animalIds, seed: args.seed }));
}

if (args.json) {
  console.log(JSON.stringify(reports, null, 2));
} else {
  reports.forEach(printText);
}
