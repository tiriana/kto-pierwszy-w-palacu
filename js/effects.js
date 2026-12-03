// effects.ts – efekty pól: reguły postaci, potem reguły typu pola
import { CONFIG } from './config.js';
import { runRules, defaultField } from './behaviors.js';
export function* applyField(ctx, player) {
    const field = CONFIG.fields[player.position];
    if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta')
        return false;
    ctx.field = field;
    ctx.extra = false;
    const handled = yield* runRules(ctx, player, player.animal.onField ?? [], { field });
    if (handled === undefined)
        yield* defaultField(ctx, player);
    return ctx.extra;
}
