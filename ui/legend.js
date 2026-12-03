// legend.ts – legenda budowana z konfiguracji: pola i postacie
import { CONFIG } from '../game/config.js';
export function renderLegend() {
    renderChips();
    renderDetails();
}
function renderChips() {
    const el = document.getElementById('legend');
    if (!el)
        return;
    el.innerHTML = '';
    for (const type of namedFieldTypes()) {
        const item = document.createElement('span');
        item.className = `legend-item ${type.css}`;
        item.textContent = `${type.icon} ${type.label}`.trim();
        if (type.description)
            item.title = type.description;
        el.appendChild(item);
    }
}
function renderDetails() {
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
function namedFieldTypes() {
    return Object.values(CONFIG.fieldTypes).filter(type => type.label);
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
