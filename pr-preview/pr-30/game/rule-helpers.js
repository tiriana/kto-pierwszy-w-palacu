// rule-helpers.ts – wspólne funkcje dla zachowań
export function fmt(template, vars) {
    return template.replace(/\{(\w+)\}/g, (match, key) => (vars[key] !== undefined ? String(vars[key]) : match));
}
export function vars(player, extra = {}) {
    return { player: player.name, emoji: player.emoji, ...extra };
}
export function say(ctx, player, template, extra) {
    ctx.log(fmt(template, vars(player, extra)));
}
export function* ask(player, rule, extra = {}) {
    const values = vars(player, extra);
    return yield {
        kind: 'answer',
        message: fmt(rule.ask, values),
        options: rule.options.map(option => fmt(option, values))
    };
}
export function markUsed(player, rule) {
    if (rule.used && rule.use)
        player.usedAbilities.add(rule.use);
}
export function fieldWord(dist) {
    return dist === 1 ? 'pole' : 'pola';
}
