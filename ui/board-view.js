// board-view.ts – rysowanie planszy i strzałek skrótów/orłów
import { CONFIG } from '../game/config.js';
export function renderBoard() {
    const boardEl = document.getElementById('board');
    if (!boardEl)
        return;
    boardEl.innerHTML = '';
    const displayRows = [...CONFIG.rows].reverse();
    displayRows.forEach((row, rowIdx) => {
        const srcRowIdx = CONFIG.rows.length - 1 - rowIdx;
        const isPathRow = srcRowIdx % 2 === 0;
        const laneIdx = Math.floor(srcRowIdx / 2);
        const dirClass = !isPathRow
            ? ''
            : (laneIdx % 2 === 0 ? ' board-row--dir-right' : ' board-row--dir-left');
        const rowEl = document.createElement('div');
        rowEl.className = `board-row${isPathRow ? ' board-row--path' : ''}${dirClass}`;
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
                const arrow = field.type === 'shortcut' ? '➡️' : '🔙';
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
    setupFieldHoverListeners();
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
function edgePoint(cx, cy, towardX, towardY, halfW, halfH) {
    const dx = towardX - cx;
    const dy = towardY - cy;
    const scale = Math.min(dx === 0 ? Infinity : halfW / Math.abs(dx), dy === 0 ? Infinity : halfH / Math.abs(dy));
    return [cx + dx * scale, cy + dy * scale];
}
function renderBoardLinks(boardEl) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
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
    makeMarker('board-arrow-shortcut', '#a5d6a7');
    makeMarker('board-arrow-eagle', '#ff4444');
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
        const ax = (fromRect.left - boardRect.left) + fromRect.width / 2;
        const ay = (fromRect.top - boardRect.top) + fromRect.height / 2;
        const bx = (toRect.left - boardRect.left) + toRect.width / 2;
        const by = (toRect.top - boardRect.top) + toRect.height / 2;
        const [x1, y1] = edgePoint(ax, ay, bx, by, fromRect.width / 2, fromRect.height / 2);
        const [x2, y2] = edgePoint(bx, by, ax, ay, toRect.width / 2, toRect.height / 2);
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', String(x1));
        line.setAttribute('y1', String(y1));
        line.setAttribute('x2', String(x2));
        line.setAttribute('y2', String(y2));
        line.setAttribute('class', `board-link board-link--${field.type}`);
        line.setAttribute('marker-end', `url(#board-arrow-${field.type})`);
        svg.appendChild(line);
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
