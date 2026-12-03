// legend.ts – legenda budowana z konfiguracji: pasek pól i okno zasad
import { CONFIG } from '../game/config.js';
export function renderLegend() {
    renderRulesBody();
}
function namedFieldTypes() {
    return Object.values(CONFIG.fieldTypes).filter(type => type.label);
}
function renderRulesBody() {
    const body = document.getElementById('legend-body');
    if (!body)
        return;
    body.innerHTML = '';
    body.appendChild(list('Pola', namedFieldTypes().map(type => ({
        icon: type.icon,
        name: type.label,
        css: type.css,
        text: type.description ?? ''
    }))));
    body.appendChild(list('Postacie', CONFIG.animals.map(animal => ({
        icon: animal.emoji,
        name: animal.name,
        css: '',
        text: animal.description ?? ''
    }))));
}
export function openRules() {
    document.getElementById('rules-modal')?.classList.remove('hidden');
    document.getElementById('rules-box')?.focus();
}
export function closeRules() {
    document.getElementById('rules-modal')?.classList.add('hidden');
}
function list(title, rows) {
    const section = document.createElement('section');
    const heading = document.createElement('h4');
    heading.textContent = title;
    section.appendChild(heading);
    const dl = document.createElement('dl');
    dl.className = 'legend-list';
    for (const row of rows) {
        const term = document.createElement('dt');
        const badge = document.createElement('span');
        badge.className = `legend-item ${row.css}`.trim();
        const icon = document.createElement('span');
        icon.textContent = row.icon;
        badge.append(icon, document.createTextNode(` ${row.name}`.trimEnd()));
        term.appendChild(badge);
        const description = document.createElement('dd');
        description.textContent = row.text;
        dl.append(term, description);
    }
    section.appendChild(dl);
    return section;
}
