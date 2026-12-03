import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/' });

(globalThis as Record<string, unknown>).window = dom.window;
(globalThis as Record<string, unknown>).document = dom.window.document;

const { CONFIG } = await import('../src/game/config.ts');
const { renderLegend } = await import('../src/ui/legend.ts');

renderLegend();

test('legenda pól i postaci pochodzi z konfiguracji', () => {
  const named = Object.values(CONFIG.fieldTypes).filter(type => type.label);
  const chips = document.querySelectorAll('#legend .legend-item');
  assert.equal(chips.length, named.length);
  assert.equal(chips[0].getAttribute('title'), CONFIG.fieldTypes.start?.description);

  const terms = document.querySelectorAll('#legend-body dt');
  assert.equal(terms.length, named.length + CONFIG.animals.length);

  const descriptions = [...document.querySelectorAll('#legend-body dd')].map(d => d.textContent?.trim() ?? '');
  assert.equal(descriptions.length, terms.length);
  assert.ok(descriptions.every(text => text.length > 0), 'każdy wpis ma opis');
});
