// bot.ts – bot podejmuje decyzje silnika; nie zna reguł postaci
import { CONFIG } from './config.js';
import { appliesToField, stopOnCrossedField } from './movement.js';
export function botStep(engine, style = 'smart') {
    const pending = engine.state.pending;
    if (!pending)
        return false;
    const player = engine.state.players[engine.state.currentIdx];
    if (!player.isBot || player.resigned)
        return false;
    if (pending.kind === 'answer') {
        const escape = escapeIndex(player);
        if (escape !== null)
            return engine.answer(escape);
        return engine.answer(pickAnswer(pending.options, style, n => engine.random(n), player));
    }
    return engine.act();
}
// Ucieczka lisa: rzucać opłaca się tylko na polach o negatywnym efekcie;
// przy źródle czy skrócie lepiej przyjąć efekt.
export function escapeIndex(player) {
    const field = CONFIG.fields[player.position];
    if (!field)
        return null;
    const escapes = (player.animal.onField ?? []).some(rule => rule.use === 'escapeRoll' && appliesToField(rule, field.type));
    if (!escapes)
        return null;
    return fieldValue(player, player.position) < 0 ? 0 : 1;
}
export function pickAnswer(options, style, randomInt, player) {
    return style === 'random' ? randomInt(options.length) : bestAnswer(options, player);
}
// Wybiera opcję, która kończy ruch najdalej: pole docelowe plus wartość pola
// (skrót, źródło, bagno...). Bez gracza zostaje stara reguła: największa liczba.
export function bestAnswer(options, player) {
    if (!player)
        return largestNumber(options);
    let best = -1;
    let bestScore = -Infinity;
    options.forEach((option, index) => {
        const distance = optionDistance(option);
        if (distance === null)
            return;
        const landing = Math.min(CONFIG.meta, player.position + distance);
        const effective = stopOnCrossedField(player, player.position, landing) ?? landing;
        const score = effective >= CONFIG.meta
            ? 1000
            : effective + fieldValue(player, effective) + bigChance(player, effective);
        if (score > bestScore) {
            best = index;
            bestScore = score;
        }
    });
    if (best >= 0)
        return best;
    return firstPositive(options);
}
function largestNumber(options) {
    let best = -1;
    let bestValue = -Infinity;
    options.forEach((option, index) => {
        const distance = optionDistance(option);
        if (distance !== null && distance > bestValue) {
            best = index;
            bestValue = distance;
        }
    });
    return best >= 0 ? best : firstPositive(options);
}
function firstPositive(options) {
    const positive = options.findIndex(option => !/^\s*(nie|no)\b/i.test(option));
    return positive >= 0 ? positive : 0;
}
// Odległość liczymy tylko z opcją jednostki; „Gracz 2” to imię, nie ruch.
function optionDistance(option) {
    const match = option.match(/(\d+)\s*(?:pól|pola|pole)/i);
    return match ? Number(match[1]) : null;
}
// Wartość pola dla tego gracza: bazowa reguła typu pola, chyba że postać
// ma własną regułę na to pole (ignoruje je, dostaje dodatkowy ruch...).
function fieldValue(player, landing) {
    const field = CONFIG.fields[landing];
    if (!field)
        return 0;
    const base = baseFieldValue(field);
    for (const rule of player.animal.onField ?? []) {
        if (!appliesTo(rule, field.type))
            continue;
        if (rule.use === 'ignoreField')
            return 0;
        if (rule.use === 'extraMove')
            return 3.5;
        if (rule.use === 'rollGate' && rule.onPass?.ignore)
            return base / 2;
        if (rule.use === 'escapeRoll')
            return (base * 5) / 6;
    }
    return base;
}
// Duże okazje o jedną turę w przód: skrót, źródło albo meta w zasięgu
// następnego rzutu. Liczy się tylko mocno, żeby nie zaburzać zwykłych ruchów.
function bigChance(player, from) {
    if (from >= CONFIG.meta)
        return 0;
    let best = 0;
    for (let roll = 1; roll <= 6; roll++) {
        const to = Math.min(CONFIG.meta, from + roll);
        const landing = stopOnCrossedField(player, from, to) ?? to;
        if (landing >= CONFIG.meta)
            return 3;
        const field = CONFIG.fields[landing];
        if (!field || landing <= from)
            continue;
        const type = CONFIG.fieldTypes[field.type];
        if (type?.rules?.some(rule => rule.use === 'moveToTarget') && field.target !== null) {
            best = Math.max(best, (field.target - landing) / 2);
        }
        else if (type?.rules?.some(rule => rule.use === 'extraMove')) {
            best = Math.max(best, 1.5);
        }
    }
    return best / 6;
}
function baseFieldValue(field) {
    let value = 0;
    for (const rule of CONFIG.fieldTypes[field.type]?.rules ?? []) {
        if (rule.use === 'moveToTarget')
            value += (field.target ?? field.id) - field.id;
        else if (rule.use === 'extraMove')
            value += 3.5;
        else if (rule.use === 'rollBack' || rule.use === 'skipTurn')
            value -= 3.5;
        else if (rule.use === 'fogNext')
            value -= 3;
    }
    return value;
}
function appliesTo(rule, fieldType) {
    const field = rule.when?.field;
    if (!field)
        return true;
    return Array.isArray(field) ? field.includes(fieldType) : field === fieldType;
}
