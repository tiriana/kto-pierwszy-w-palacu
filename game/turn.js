// turn.ts – przebieg jednej tury
import { CONFIG } from './config.js';
import { applyField } from './effects.js';
import { runRules } from './behaviors.js';
export function* playTurn(ctx, player) {
    player.resetTurnFlags();
    if (player.skippingTurn) {
        player.skippingTurn = false;
        ctx.log(`🌲 ${player.name} traci kolejkę w lesie.`);
        return;
    }
    if (player.waitingOnRiver) {
        player.waitingOnRiver = false;
        ctx.log(`💧 ${player.name} rusza dalej po postoju na rzece.`);
        yield { kind: 'wait', label: 'Kontynuuj ▶' };
        return;
    }
    const start = (yield* runRules(ctx, player, player.animal.onTurnStart ?? [], {}));
    if (start?.extraRoll) {
        yield* rollLoop(ctx, player, true);
        return;
    }
    yield* rollLoop(ctx, player, false);
}
function* rollLoop(ctx, player, extra) {
    let next = extra;
    do {
        void (yield { kind: 'wait', label: next ? '🎲 Dodatkowy ruch' : '🎲 Rzuć kostką' });
        const raw = ctx.roll(player);
        next = yield* resolveRoll(ctx, player, raw);
    } while (next && !ctx.state.over);
}
function* resolveRoll(ctx, player, raw) {
    let adjusted = raw;
    if (player.fogActive) {
        player.fogActive = false;
        adjusted = Math.max(1, raw - 3);
        ctx.log(`☁️ Mgła! ${player.name} rzucił ${raw} − 3 = ${adjusted}.`);
    }
    else {
        ctx.log(`${player.emoji} ${player.name} rzucił ${raw}.`);
    }
    const values = { raw, adjusted, minVal: Math.max(1, adjusted - 1) };
    const result = yield* runRules(ctx, player, player.animal.onRoll ?? [], values);
    const steps = typeof result === 'number' ? result : adjusted;
    const to = Math.min(CONFIG.meta, player.position + steps);
    ctx.log(`🚶 ${player.name} → pole ${to}`);
    if (!ctx.move(player, to))
        return false;
    const extra = yield* applyField(ctx, player);
    if (ctx.state.over)
        return false;
    yield* runRules(ctx, player, player.animal.onMove ?? [], { extraMove: extra });
    return extra;
}
