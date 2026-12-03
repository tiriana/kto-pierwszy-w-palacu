// turn.js – przebieg jednej tury

import { BOARD, META_FIELD } from './board.js';
import { applyField } from './effects.js';
import { preMoveAbility, postMoveAbility } from './abilities.js';

export function* playTurn(ctx, player) {
  const { state } = ctx;
  state.turn++;
  ctx.emit({ type: 'turn', playerId: player.id });
  player.resetTurnFlags();

  if (player.skippingTurn) {
    player.skippingTurn = false;
    ctx.log(`🌲 ${player.name} traci kolejkę w lesie.`);
    return;
  }

  if (player.waitingOnRiver) {
    player.waitingOnRiver = false;
    ctx.log(`💧 ${player.name} rusza dalej po postoju na rzece.`);
    yield { kind: 'continue', label: 'Kontynuuj ▶' };
    return;
  }

  if (player.animalId === 'donkey' && !player.abilityUsed) {
    const next = BOARD[player.position + 1];
    if (next && next.type === 'spring') {
      const choice = yield {
        kind: 'answer',
        message: `🐴 ${player.name} stoi 1 pole przed źródłem! Czy chcesz przejść na źródło i dostać dodatkowy ruch?`,
        options: ['Tak, na źródło!', 'Nie, rzucaj normalnie']
      };
      if (choice === 0) {
        player.abilityUsed = true;
        ctx.log(`🐴 ${player.name} używa zdolności Osła i przechodzi na źródło (pole ${player.position + 1})!`);
        if (!ctx.move(player, player.position + 1)) return;
        ctx.log(`✨ Źródło! ${player.name} dostaje dodatkowy ruch.`);
        yield* rollLoop(ctx, player, true);
        return;
      }
    }
  }

  yield* rollLoop(ctx, player, false);
}

function* rollLoop(ctx, player, extra) {
  let next = extra;
  do {
    const raw = yield { kind: 'roll', label: next ? '🎲 Dodatkowy ruch' : '🎲 Rzuć kostką' };
    next = yield* resolveRoll(ctx, player, raw);
  } while (next && !ctx.state.over);
}

function* resolveRoll(ctx, player, raw) {
  const { state } = ctx;
  let adjusted = raw;

  if (player.fogActive) {
    player.fogActive = false;
    adjusted = Math.max(1, raw - 3);
    ctx.log(`☁️ Mgła! ${player.name} rzucił ${raw} − 3 = ${adjusted}.`);
  } else {
    ctx.log(`${player.emoji} ${player.name} rzucił ${raw}.`);
  }

  const steps = yield* preMoveAbility(ctx, player, raw, adjusted);
  const to = Math.min(META_FIELD, player.position + steps);

  ctx.log(`🚶 ${player.name} → pole ${to}`);
  if (!ctx.move(player, to)) return false;

  const extra = yield* applyField(ctx, player);
  if (state.over) return false;

  return yield* postMoveAbility(ctx, player, extra);
}
