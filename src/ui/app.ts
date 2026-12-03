// app.ts – spina silnik z widokiem: tryb konfiguracji i gry, kolejka zdarzeń, bot, symulacje

import { CONFIG, setRuleset, type Ruleset } from '../game/config.ts';
import { createSession } from './session.ts';
import { getSlotModes, renderSetupSlots, setAllBots, setSlotsChangeListener } from './setup.ts';
import { botStep, type BotStyle } from '../game/bot.ts';
import * as view from './view.ts';
import * as dialogs from './dialogs.ts';
import * as board from './board-view.ts';
import { appliesToField } from '../game/movement.ts';
import { closeRules, openRules, renderLegend } from './legend.ts';
import { delaysForSpeed, initialSpeed, type Delays } from './delays.ts';
import { createWatchdog } from './watchdog.ts';
import { validateConfig } from '../game/config-validate.ts';

const rulesParam = new URLSearchParams(location.search).get('rules');
const initialRules: Ruleset = rulesParam === 'house' ? 'house' : 'print';
setRuleset(initialRules);
import type { Game, GameEvent, PlayerLike } from '../game/types.ts';
import type { SlotMode } from './session.ts';

validateConfig();

type Mode = 'setup' | 'game';

interface Simulation {
  total: number;
  done: number;
  baseSeed: number;
  running: boolean;
  gameFinished: boolean;
}

let engine: Game | null = null;
let viewPositions = new Map<number, number>();
let delays: Delays = delaysForSpeed(initialSpeed(location.search));
let botStyle: BotStyle = 'smart';
let queue: GameEvent[] = [];
let busy = false;
let generation = 0;
let mode: Mode = 'setup';
let bioAnimalId = CONFIG.animals[0]?.id ?? '';

const SPRING_ALWAYS_KEY = 'kpl.alwaysUseSpring';
const SPRING_ALWAYS_LABEL = 'Zawsze korzystaj ze źródła (nie pytaj ponownie)';

let springAlways = readSpringAlways();

function readSpringAlways(): boolean {
  try {
    return localStorage.getItem(SPRING_ALWAYS_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberSpringAlways(): void {
  springAlways = true;
  try {
    localStorage.setItem(SPRING_ALWAYS_KEY, '1');
  } catch {
    // np. tryb prywatny – preferencja zostaje tylko w tej sesji
  }
}

// Lis na źródle może zignorować jego efekt, ale to prawie nigdy się nie opłaca:
// pierwszy raz pytamy, czy zawsze korzystać ze źródła, potem już nie.
function springIgnoreIndex(player: PlayerLike, options: string[]): number | null {
  const field = CONFIG.fields[player.position];
  if (field?.type !== 'spring') return null;
  if (!(player.animal.onField ?? []).some(rule => rule.use === 'escapeRoll' && appliesToField(rule, field.type))) return null;

  const decline = options.findIndex(option => /^\s*(nie|no)\b/i.test(option));
  return decline >= 0 ? decline : null;
}

let simulation: Simulation | null = null;
interface AnimalStats {
  wins: number;
  games: number;
  positions: number;
}

const simulationStats = new Map<string, AnimalStats>();
let simulationUnfinished = 0;
let simulationStuck = 0;
let simulationGames = 0;

function positionOf(player: PlayerLike): number {
  return viewPositions.get(player.id) ?? player.position;
}

function playerById(id: number): PlayerLike {
  const player = engine?.state.players.find(p => p.id === id);
  if (!player) throw new Error(`Nie ma gracza o id ${id}`);
  return player;
}

// ── Karta info: dziennik, opis postaci albo wyniki ───────────────────────────

type InfoView = 'log' | 'results' | 'bio';
let infoKind: InfoView = 'bio';

// Karta informacyjna ma dwie zakładki (dziennik i wyniki); opis postaci jest
// osobnym widokiem przed grą, bez zakładek, więc nic nie zmienia wysokości.
function showInfo(kind: InfoView): void {
  infoKind = kind;
  document.getElementById('log-entries')?.classList.toggle('hidden', kind !== 'log');
  document.getElementById('sim-results-view')?.classList.toggle('hidden', kind !== 'results');
  document.getElementById('info-bio')?.classList.toggle('hidden', kind !== 'bio');
  document.getElementById('info-tabs')?.classList.toggle('hidden', kind === 'bio');
  document.getElementById('info-title')?.classList.toggle('hidden', kind !== 'bio');

  document.getElementById('tab-log')?.classList.toggle('is-active', kind === 'log');
  document.getElementById('tab-results')?.classList.toggle('is-active', kind === 'results');
}

function showBio(animalId: string): void {
  const animal = CONFIG.animals.find(a => a.id === animalId);
  const bio = document.getElementById('info-bio');
  if (!animal || !bio) return;

  bioAnimalId = animal.id;
  bio.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'bio-head';
  const emoji = document.createElement('span');
  emoji.textContent = animal.emoji;
  const name = document.createElement('strong');
  name.textContent = animal.name;
  head.append(emoji, name);

  const text = document.createElement('p');
  text.className = 'bio-text';
  text.textContent = animal.description ?? '';

  bio.append(head, text);
}

function bindSlotPreview(): void {
  CONFIG.animals.forEach((animal, i) => {
    const slot = document.getElementById(`player-slot-${i}`);
    if (!slot) return;

    const preview = (): void => showBio(animal.id);
    slot.addEventListener('mouseenter', preview);
    slot.addEventListener('focusin', preview);
  });
}

// ── Plansza: dopasowanie do dostępnego miejsca ───────────────────────────────

function fitBoard(): void {
  const wrapper = document.getElementById('board-wrapper');
  const boardEl = document.getElementById('board');
  if (!wrapper || !boardEl) return;

  const rows = CONFIG.rows.length;
  const cols = 17;
  const chrome = 14; // padding 6+6 i obramowanie 1+1
  const gap = 2;
  // W układzie poziomym kolumna planszy ma szerokość auto, więc bierzemy limit
  // ekranu minus minimalna szerokość panelu (340) i odstępy (24 + 12).
  const stacked = window.innerWidth <= 1100 || window.innerWidth < window.innerHeight;
  const availableW = stacked ? wrapper.clientWidth : window.innerWidth - 376;
  const availableH = wrapper.clientHeight;
  if (!availableW || !availableH) return;

  const byWidth = (availableW - chrome - (cols - 1) * gap) / cols;
  const byHeight = (availableH - chrome - (rows - 1) * gap) / rows;
  const minSize = window.innerWidth <= 1100 ? 30 : 16;
  const size = Math.max(minSize, Math.floor(Math.min(byWidth, byHeight)));
  boardEl.style.setProperty('--field-size', `${size}px`);
}

function clearPawns(): void {
  document.querySelectorAll('.field-pawns').forEach(el => { el.innerHTML = ''; });
}

// ── Tryby: konfiguracja i gra ────────────────────────────────────────────────

function showSetup(): void {
  generation++;
  engine = null;
  queue = [];
  viewPositions = new Map();
  mode = 'setup';

  document.getElementById('setup-actions')?.classList.remove('hidden');
  document.getElementById('game-actions')?.classList.add('hidden');

  renderSetupSlots();
  bindSlotPreview();

  clearPawns();
  view.hideRollButton();
  showBio(bioAnimalId);
  showInfo('bio');
  fitBoard();
  board.refreshBoardLinks();
}

function startGame(forcedSeed?: number, keepView = false): void {
  const session = createSession(getSlotModes(), forcedSeed);
  if (!session) {
    showInfo('bio');
    return;
  }

  generation++;
  engine = session.engine;
  viewPositions = new Map(engine.state.players.map(p => [p.id, p.position]));
  queue = [];
  mode = 'game';

  document.getElementById('setup-actions')?.classList.add('hidden');
  document.getElementById('game-actions')?.classList.remove('hidden');

  const logEl = document.getElementById('log-entries');
  if (logEl) logEl.innerHTML = '';
  showInfo(keepView ? infoKind : simulation?.running ? 'results' : 'log');

  view.renderPlayerSlots(engine.state.players, 0, positionOf);
  view.renderPawns(engine.state.players, positionOf);
  view.addLog(`🎲 Ziarno: ${session.seed}`);

  fitBoard();
  board.refreshBoardLinks();

  engine.subscribe(onEvent);
  engine.start();
  void drain();
}

// ── Odtwarzanie zdarzeń silnika ──────────────────────────────────────────────

function onEvent(event: GameEvent): void {
  queue.push(event);
  void drain();
}

// Każda zmiana stanu silnika kończy się drain(), bo decyzja może pojawić się
// bez żadnego zdarzenia (np. odpowiedź „nie” kończy się od razu rzutem).
function afterEngineCall(): void {
  void drain();
}

async function drain(): Promise<void> {
  if (busy) return;
  const gen = generation;
  busy = true;
  try {
    while (queue.length > 0 && gen === generation) await applyEvent(queue.shift() as GameEvent);
  } catch (err) {
    console.error('[ui] błąd odtwarzania zdarzeń:', err);
    queue = [];
  } finally {
    busy = false;
  }
  afterDrain();
}

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise(resolve => setTimeout(resolve, ms)) : Promise.resolve();
}

async function applyEvent(event: GameEvent): Promise<void> {
  const gen = generation;

  switch (event.type) {
    case 'log':
      view.addLog(event.text);
      break;

    case 'turn':
      view.updateCurrentPlayer(playerById(event.playerId));
      view.renderPlayerSlots(engine!.state.players, engine!.state.currentIdx, positionOf);
      await wait(delays.turn);
      if (gen !== generation) return;
      break;

    case 'roll':
      await view.animateDice(event.value, delays.roll);
      if (gen !== generation) return;
      break;

    case 'move':
      await view.animatePlayerMove(event.playerId, positionOf(playerById(event.playerId)), event.to, delays.move, event.path, event.jump);
      if (gen !== generation) return;
      viewPositions.set(event.playerId, event.to);
      view.renderPawns(engine!.state.players, positionOf);
      view.renderPlayerSlots(engine!.state.players, engine!.state.currentIdx, positionOf);
      break;

    case 'win':
      if (simulation?.running) finishSimulationGame(playerById(event.playerId));
      else dialogs.showWinner(playerById(event.playerId));
      break;

    case 'resign':
      view.renderPlayerSlots(engine!.state.players, engine!.state.currentIdx, positionOf);
      break;
  }
}

// ── Decyzje: człowiek albo bot ───────────────────────────────────────────────

function afterDrain(): void {
  const game = engine;
  if (!game) return;

  if (game.state.over) {
    if (simulation?.running && !simulation.gameFinished) finishSimulationGame(null);
    return;
  }

  const pending = game.state.pending;
  if (!pending) return;

  const player = game.state.players[game.state.currentIdx];
  if (player.isBot) {
    setTimeout(botAct, delays.turn);
    return;
  }

  if (pending.kind === 'answer') {
    const decline = springIgnoreIndex(player, pending.options);
    if (decline !== null) {
      if (springAlways) {
        game.answer(decline);
        afterEngineCall();
        return;
      }

      dialogs.showQuestion(
        pending.message,
        [...pending.options, SPRING_ALWAYS_LABEL],
        index => {
          if (index >= pending.options.length) rememberSpringAlways();
          game.answer(index < pending.options.length ? index : decline);
          afterEngineCall();
        }
      );
      return;
    }

    dialogs.showQuestion(pending.message, pending.options, index => {
      game.answer(index);
      afterEngineCall();
    });
  } else {
    view.showRollButton(pending.label);
  }
}

function botAct(): void {
  const game = engine;
  if (!game || game.state.over) return;
  try {
    botStep(game, botStyle);
    afterEngineCall();
  } catch (err) {
    const player = game.state.players[game.state.currentIdx];
    reportAndResign(player, `błąd: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function reportAndResign(player: PlayerLike, report: string): void {
  const text = `🤖 ${player.name} utknął (${report}) – zgłasza problem i opuszcza grę.`;
  view.addLog(text);
  console.error(`[bot] ${text}`);
  engine?.resign(player.id);
  afterEngineCall();
}

const watchBots = createWatchdog({
  getEngine: () => engine,
  onStuck: player => {
    const game = engine;
    simulationStuck++;
    updateSimulationUi();
    reportAndResign(player, `faza: ${game?.state.pending?.kind}, tura: ${game?.state.turn}, pole: ${player.position}`);
  }
});
setInterval(watchBots, 1000);

// ── Symulacje ────────────────────────────────────────────────────────────────

function startSimulation(): void {
  const game = engine;
  if (!game) {
    alert('Najpierw rozpocznij grę z botami.');
    return;
  }
  if (!game.state.players.every(p => p.isBot)) {
    alert('Wszyscy gracze muszą być botami, żeby uruchomić symulację.');
    return;
  }

  const gamesInput = document.getElementById('sim-games') as HTMLInputElement | null;
  const total = Math.max(1, Number(gamesInput?.value) || 1);

  simulation = {
    total,
    done: 0,
    baseSeed: Math.floor(Math.random() * 1e9),
    running: true,
    gameFinished: false
  };
  updateSimulationUi();
  showInfo('results');
  startGame(simulation.baseSeed);
}

function stopSimulation(): void {
  if (!simulation) return;
  simulation.running = false;

  if (engine && !engine.state.over) {
    view.addLog('⏹️ Symulacja zatrzymana');
    for (const player of engine.state.players) engine.resign(player.id);
    afterEngineCall();
  }

  updateSimulationUi();
}

function finishSimulationGame(winner: PlayerLike | null): void {
  if (!simulation || simulation.gameFinished) return;

  simulation.gameFinished = true;
  simulation.done++;
  simulationGames++;

  for (const player of engine?.state.players ?? []) {
    const stats = simulationStats.get(player.animal.id) ?? { wins: 0, games: 0, positions: 0 };
    stats.games++;
    stats.positions += player.position;
    if (winner && player.id === winner.id) stats.wins++;
    simulationStats.set(player.animal.id, stats);
  }
  if (!winner) simulationUnfinished++;

  updateSimulationUi();

  if (simulation.running && simulation.done < simulation.total) {
    setTimeout(startNextSimulationGame, 30);
  } else {
    simulation.running = false;
    updateSimulationUi();
  }
}

function startNextSimulationGame(): void {
  if (!simulation || !simulation.running) return;
  simulation.gameFinished = false;
  startGame(simulation.baseSeed + simulation.done, true);
}

function clearSimulationResults(): void {
  simulationStats.clear();
  simulationUnfinished = 0;
  simulationStuck = 0;
  simulationGames = 0;
  updateSimulationUi();
}

function gamesWord(n: number): string {
  const last = n % 10;
  const tens = n % 100;
  if (n === 1) return 'grę';
  if (last >= 2 && last <= 4 && (tens < 12 || tens > 14)) return 'gry';
  return 'gier';
}

function updateSimulationUi(): void {
  const progress = document.getElementById('sim-progress');
  const results = document.getElementById('sim-results-view');
  const startBtn = document.getElementById('sim-start') as HTMLButtonElement | null;
  const stopBtn = document.getElementById('sim-stop') as HTMLButtonElement | null;

  if (startBtn) startBtn.disabled = !!simulation?.running;
  if (stopBtn) stopBtn.disabled = !simulation?.running;

  if (progress) {
    if (!simulation) {
      progress.textContent = simulationGames > 0 ? `Ostatnie: ${simulationGames} ${gamesWord(simulationGames)}` : '';
    } else if (simulation.running) {
      progress.textContent = `Gra ${simulation.done + 1} / ${simulation.total}`;
    } else if (simulation.done >= simulation.total) {
      progress.textContent = `Zakończono ${simulation.done} ${gamesWord(simulation.done)}`;
    } else {
      progress.textContent = `Zatrzymano po ${simulation.done} ${gamesWord(simulation.done)}`;
    }
  }

  if (!results) return;
  results.innerHTML = '';

  const sorted = [...simulationStats.entries()].sort((a, b) => b[1].wins - a[1].wins);

  for (const [animalId, stats] of sorted) {
    const animal = CONFIG.animals.find(a => a.id === animalId);
    const pct = simulationGames ? Math.round((stats.wins / simulationGames) * 100) : 0;
    const average = (stats.positions / stats.games).toFixed(1).replace('.', ',');
    const row = document.createElement('div');
    row.className = 'sim-win';
    row.textContent = `${animal ? animal.emoji + ' ' + animal.name : animalId} — ${stats.wins} (${pct}%) · śr. ${average}`;
    results.appendChild(row);
  }

  if (simulationUnfinished > 0) {
    const row = document.createElement('div');
    row.className = 'sim-win';
    row.textContent = `Przerwane — ${simulationUnfinished}`;
    results.appendChild(row);
  }

  if (simulationStuck > 0) {
    const row = document.createElement('div');
    row.className = 'sim-win sim-stuck';
    row.textContent = `🤖 Zgubiły się — ${simulationStuck}`;
    results.appendChild(row);
  }

  if (sorted.length === 0 && simulationUnfinished === 0) {
    const row = document.createElement('div');
    row.textContent = 'Brak wyników';
    results.appendChild(row);
  }

}

// ── Inicjalizacja ────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  board.renderBoard();
  renderLegend();
  showSetup();

  setSlotsChangeListener(() => {
    renderSetupSlots();
    bindSlotPreview();
  });

  document.getElementById('all-bots-btn')?.addEventListener('click', () => {
    setAllBots();
    renderSetupSlots();
    bindSlotPreview();
  });

  document.getElementById('start-btn')?.addEventListener('click', () => startGame());
  document.getElementById('change-players-btn')?.addEventListener('click', () => {
    if (simulation?.running) stopSimulation();
    simulation = null;
    showSetup();
  });

  document.getElementById('roll-btn')?.addEventListener('click', () => {
    view.hideRollButton();
    if (engine) {
      engine.act();
      afterEngineCall();
    }
  });

  document.getElementById('tab-log')?.addEventListener('click', () => showInfo('log'));
  document.getElementById('tab-results')?.addEventListener('click', () => {
    showInfo('results');
    updateSimulationUi();
  });
  document.getElementById('sim-start')?.addEventListener('click', startSimulation);
  document.getElementById('sim-stop')?.addEventListener('click', stopSimulation);
  document.getElementById('sim-clear')?.addEventListener('click', clearSimulationResults);

  document.getElementById('rules-btn')?.addEventListener('click', openRules);
  document.getElementById('rules-close')?.addEventListener('click', closeRules);
  document.getElementById('rules-overlay')?.addEventListener('click', closeRules);

  const rulesSel = document.getElementById('rules-mode') as HTMLSelectElement | null;
  if (rulesSel) {
    rulesSel.value = initialRules;
    rulesSel.addEventListener('change', () => {
      const rules: Ruleset = rulesSel.value === 'house' ? 'house' : 'print';
      setRuleset(rules);

      const params = new URLSearchParams(location.search);
      if (rules === 'house') params.set('rules', 'house');
      else params.delete('rules');
      try {
        const query = params.toString();
        history.replaceState(null, '', query ? `?${query}` : location.pathname);
      } catch {
        // bez historii zostaje sama zmiana w tej sesji
      }

      renderLegend();
      showSetup();
    });
  }

  const botStyleSel = document.getElementById('bot-style') as HTMLSelectElement | null;
  if (botStyleSel) {
    botStyle = botStyleSel.value === 'random' ? 'random' : 'smart';
    botStyleSel.addEventListener('change', () => {
      botStyle = botStyleSel.value === 'random' ? 'random' : 'smart';
    });
  }

  const speedSel = document.getElementById('speed-select') as HTMLSelectElement | null;
  if (speedSel) {
    speedSel.value = String(initialSpeed(location.search));
    speedSel.addEventListener('change', () => { delays = delaysForSpeed(speedSel.value); });
  }

  window.addEventListener('resize', () => {
    fitBoard();
    board.refreshBoardLinks();
  });
});
