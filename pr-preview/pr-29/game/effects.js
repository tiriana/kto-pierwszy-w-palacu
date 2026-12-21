// effects.ts – efekty pól: reguły postaci, potem reguły typu pola
import { CONFIG } from './config.js';
import { runRules, defaultField } from './behaviors.js';
export function* applyField(ctx, player, mode = 'land') {
    const field = CONFIG.fields[player.position];
    if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta')
        return false;
    ctx.field = field;
    ctx.extra = false;
    // Reguła z triggerem "pass" działa tylko wtedy, gdy pole jest przechodzone,
    // a nie kiedy ruch się na nim kończy.
    const rules = (player.animal.onField ?? []).filter(rule => mode === 'pass' ? rule.trigger === 'pass' : rule.trigger !== 'pass');
    const handled = yield* runRules(ctx, player, rules, { field });
    // Przy przejściu nie działa domyślna reguła pola – liczy się tylko zdolność postaci.
    if (mode === 'land' && handled === undefined)
        yield* defaultField(ctx, player);
    return ctx.extra;
}
