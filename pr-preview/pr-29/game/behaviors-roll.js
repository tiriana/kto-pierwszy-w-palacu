// behaviors-roll.ts – zachowania rzutów i ruchów
import { say, ask, markUsed, fieldWord } from './rule-helpers.js';
import { CONFIG } from './config.js';
import { stopOnCrossedField } from './movement.js';
function targetVars(player, target) {
    const dist = target.position - player.position;
    return {
        dist,
        fieldWord: fieldWord(dist),
        target: target.position,
        targetName: target.name,
        targetEmoji: target.emoji
    };
}
export const ROLL_BEHAVIORS = {
    *addSteps(ctx, player, rule, values) {
        const steps = (values.adjusted ?? 0) + rule.delta;
        if (rule.log)
            say(ctx, player, rule.log, { ...values, steps });
        return steps;
    },
    *optionalLeap(ctx, player, rule, values) {
        const adjusted = values.adjusted ?? 0;
        const walkTo = Math.min(CONFIG.meta, player.position + adjusted);
        // Lot pyta tylko wtedy, gdy daje coś ponad marsz: więcej pól (mgła) albo
        // ominięcie pola, które zatrzymałoby marsz. Inaczej to pytanie bez treści.
        if (rule.distance <= adjusted && stopOnCrossedField(player, player.position, walkTo) === null) {
            return adjusted;
        }
        const choice = yield* ask(player, rule, values);
        if (choice !== 0)
            return adjusted;
        markUsed(player, rule);
        say(ctx, player, rule.acceptLog, values);
        return rule.distance;
    },
    *bonusRoll(ctx, player, rule, values) {
        const bonus = ctx.roll(player);
        const base = values.adjusted ?? values.raw ?? 0;
        const total = base + bonus;
        markUsed(player, rule);
        say(ctx, player, rule.log, { raw: values.raw, base, bonus, total });
        return total;
    },
    *chooseSteps(ctx, player, rule) {
        const choice = yield* ask(player, rule);
        const steps = rule.values[choice] ?? 1;
        markUsed(player, rule);
        say(ctx, player, rule.acceptLog, { steps });
        return steps;
    },
    *shiftMove(_ctx, player, rule, values) {
        const choice = yield* ask(player, rule, values);
        return choice === 0 ? (values.minVal ?? 1) : (values.adjusted ?? 0);
    },
    *chaseAhead(ctx, player, rule) {
        const ahead = ctx.state.players.filter(p => p.id !== player.id && !p.resigned &&
            p.position > player.position && p.position - player.position <= rule.within).sort((a, b) => b.position - a.position);
        if (ahead.length === 0)
            return undefined;
        let target;
        if (ahead.length === 1) {
            target = ahead[0];
            const choice = yield* ask(player, rule, targetVars(player, target));
            if (choice !== 0)
                return undefined;
        }
        else {
            // Kilku kandydatów: gracz sam wybiera, kogo dogonić.
            const options = [...ahead.map(p => p.name), rule.options[1] ?? 'Nie'];
            const targets = ahead
                .map(p => `${p.emoji} ${p.name} (${p.position - player.position} ${fieldWord(p.position - player.position)} przed Tobą)`)
                .join(', ');
            const choice = yield* ask(player, { ask: rule.multiAsk ?? rule.ask, options }, { targets });
            if (choice >= ahead.length)
                return undefined;
            target = ahead[choice];
        }
        markUsed(player, rule);
        say(ctx, player, rule.acceptLog, targetVars(player, target));
        ctx.move(player, target.position, true);
        return undefined;
    },
    *springEntry(ctx, player, rule) {
        const choice = yield* ask(player, rule);
        if (choice !== 0)
            return false;
        if (!ctx.move(player, player.position + 1))
            return false;
        markUsed(player, rule);
        say(ctx, player, rule.acceptLog, { position: player.position });
        say(ctx, player, rule.extraLog);
        ctx.extra = true;
        return true;
    }
};
