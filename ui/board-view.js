// board-view.ts – rysowanie planszy, rzeki i strzałek skrótów/orłów
import { CONFIG } from '../game/config.js';
const SVG_NS = 'http://www.w3.org/2000/svg';
// Ramiona wychodzą 3 jednostki poza kafelek, żeby rzeka nie pękała w 2px szczelinach.
const OVERSHOOT = 3;
const EDGE = 100 + OVERSHOOT;
export const RIVER_PATHS = {
    straight: `M -${OVERSHOOT} 50 L ${EDGE} 50`,
    bend: `M 50 -${OVERSHOOT} L 50 18 Q 50 50 82 50 L ${EDGE} 50`,
    tee: `M -${OVERSHOOT} 50 L ${EDGE} 50 M 50 50 L 50 ${EDGE}`
};
export function renderBoard() {
    const boardEl = document.getElementById('board');
    if (!boardEl)
        return;
    boardEl.innerHTML = '';
    const displayRows = [...CONFIG.rows].reverse();
    displayRows.forEach((row, rowIdx) => {
        const srcRowIdx = CONFIG.rows.length - 1 - rowIdx;
        const rowEl = document.createElement('div');
        rowEl.className = `board-row${srcRowIdx % 2 === 0 ? ' board-row--path' : ''}`;
        row.forEach(fieldId => {
            const cellEl = document.createElement('div');
            if (fieldId === -1) {
                cellEl.className = 'field field-empty';
                rowEl.appendChild(cellEl);
                return;
            }
            const field = CONFIG.fields[fieldId];
            const meta = CONFIG.fieldTypes[field.type] ?? CONFIG.fieldTypes.normal;
            cellEl.className = `field ${meta.css}${meta.double ? ' field-double' : ''}`;
            cellEl.id = `field-${fieldId}`;
            cellEl.dataset.id = String(fieldId);
            let targetBadge = '';
            if (field.target !== null) {
                const arrow = field.type === 'shortcut' ? '→' : '←';
                targetBadge = `<span class="field-target">${arrow}${field.target}</span>`;
            }
            cellEl.innerHTML = `
        <span class="field-num">${fieldId}</span>
        <span class="field-icon">${meta.icon}</span>
        ${targetBadge}
        <div class="field-pawns" id="pawns-${fieldId}"></div>
      `;
            rowEl.appendChild(cellEl);
        });
        boardEl.appendChild(rowEl);
    });
    renderRiver(boardEl);
    setupFieldHoverListeners();
}
function renderRiver(boardEl) {
    const layer = document.createElement('div');
    layer.className = 'river-layer';
    for (const tile of CONFIG.river) {
        const cell = document.createElement('div');
        cell.className = 'river-tile';
        cell.style.gridRow = String(tile.row + 1);
        cell.style.gridColumn = String(tile.col + 1);
        if (tile.rotate)
            cell.style.transform = `rotate(${tile.rotate}deg)`;
        cell.appendChild(riverTileSvg(tile.tile));
        layer.appendChild(cell);
    }
    boardEl.appendChild(layer);
}
function riverTileSvg(kind) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.overflow = 'visible';
    for (const [color, width] of [['var(--river-edge)', 52], ['var(--river-fill)', 46]]) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', RIVER_PATHS[kind]);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', String(width));
        path.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(path);
    }
    return svg;
}
// Plansza jest ukryta przy wczytaniu, więc strzałki rysujemy dopiero po pokazaniu ekranu.
export function refreshBoardLinks() {
    const boardEl = document.getElementById('board');
    if (boardEl)
        renderBoardLinks(boardEl);
}
let boardLinkFrame = 0;
window.addEventListener('resize', () => {
    cancelAnimationFrame(boardLinkFrame);
    boardLinkFrame = requestAnimationFrame(refreshBoardLinks);
});
// Skok w tym samym rzędzie to łuk nad kafelkami; między rzędami zostaje prostą.
function sameRowArc(fromRect, toRect, boardRect, size) {
    const ax = fromRect.left - boardRect.left + fromRect.width / 2;
    const bx = toRect.left - boardRect.left + toRect.width / 2;
    const at = fromRect.top - boardRect.top;
    const y = at > size ? at : at + fromRect.height;
    const corridor = at > size ? at - size * 0.55 : at + fromRect.height + size * 0.55;
    return `M ${ax} ${y} C ${ax} ${corridor} ${bx} ${corridor} ${bx} ${y}`;
}
function edgePoint(cx, cy, towardX, towardY, halfW, halfH) {
    const dx = towardX - cx;
    const dy = towardY - cy;
    const scale = Math.min(dx === 0 ? Infinity : halfW / Math.abs(dx), dy === 0 ? Infinity : halfH / Math.abs(dy));
    return [cx + dx * scale, cy + dy * scale];
}
function renderBoardLinks(boardEl) {
    const oldSvg = boardEl.querySelector('.board-links');
    if (oldSvg)
        oldSvg.remove();
    const boardRect = boardEl.getBoundingClientRect();
    const width = boardRect.width;
    const height = boardRect.height;
    if (!width || !height)
        return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'board-links');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const defs = document.createElementNS(SVG_NS, 'defs');
    const makeMarker = (id, color) => {
        const marker = document.createElementNS(SVG_NS, 'marker');
        marker.setAttribute('id', id);
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '8');
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '6');
        marker.setAttribute('markerHeight', '6');
        marker.setAttribute('orient', 'auto-start-reverse');
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
        path.setAttribute('fill', color);
        marker.appendChild(path);
        defs.appendChild(marker);
    };
    makeMarker('board-arrow-shortcut', '#2D2D2A');
    makeMarker('board-arrow-eagle', '#E67B73');
    svg.appendChild(defs);
    for (const field of Object.values(CONFIG.fields)) {
        if (field.target === null || (field.type !== 'shortcut' && field.type !== 'eagle'))
            continue;
        const fromEl = document.getElementById(`field-${field.id}`);
        const toEl = document.getElementById(`field-${field.target}`);
        if (!fromEl || !toEl)
            continue;
        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();
        const sameRow = Math.abs(fromRect.top - toRect.top) < 1;
        const shape = document.createElementNS(SVG_NS, sameRow ? 'path' : 'line');
        if (sameRow) {
            shape.setAttribute('d', sameRowArc(fromRect, toRect, boardRect, fromRect.height));
            shape.setAttribute('fill', 'none');
        }
        else {
            const ax = fromRect.left - boardRect.left + fromRect.width / 2;
            const ay = fromRect.top - boardRect.top + fromRect.height / 2;
            const bx = toRect.left - boardRect.left + toRect.width / 2;
            const by = toRect.top - boardRect.top + toRect.height / 2;
            const [x1, y1] = edgePoint(ax, ay, bx, by, fromRect.width / 2, fromRect.height / 2);
            const [x2, y2] = edgePoint(bx, by, ax, ay, toRect.width / 2, toRect.height / 2);
            shape.setAttribute('x1', String(x1));
            shape.setAttribute('y1', String(y1));
            shape.setAttribute('x2', String(x2));
            shape.setAttribute('y2', String(y2));
        }
        shape.dataset.from = String(field.id);
        shape.dataset.to = String(field.target);
        shape.setAttribute('class', `board-link board-link--${field.type}`);
        shape.setAttribute('marker-end', `url(#board-arrow-${field.type})`);
        svg.appendChild(shape);
    }
    boardEl.appendChild(svg);
}
function setupFieldHoverListeners() {
    const board = document.getElementById('board');
    if (!board)
        return;
    document.querySelectorAll('[data-id]').forEach(fieldEl => {
        const field = CONFIG.fields[parseInt(fieldEl.dataset.id ?? '0')];
        if (field && field.target !== null)
            fieldEl.classList.add('field-interactive');
    });
    board.addEventListener('mouseenter', handleFieldMouseEnter, true);
    board.addEventListener('mouseleave', handleFieldMouseLeave, true);
}
function highlightTarget(event, add) {
    const fieldEl = event.target?.closest('[data-id]');
    if (!fieldEl)
        return;
    const field = CONFIG.fields[parseInt(fieldEl.dataset.id ?? '0')];
    if (!field || field.target === null)
        return;
    fieldEl.classList.toggle('field-highlighted', add);
    const targetEl = document.getElementById(`field-${field.target}`);
    if (targetEl)
        targetEl.classList.toggle('field-highlighted', add);
}
function handleFieldMouseEnter(event) { highlightTarget(event, true); }
function handleFieldMouseLeave(event) { highlightTarget(event, false); }
