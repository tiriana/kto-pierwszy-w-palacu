#!/usr/bin/env node
// serve.js – serwer statyczny z live reloadem do lokalnego developmentu
// (moduły ES nie działają z file://)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('.', import.meta.url).pathname;
const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const RELOAD_SCRIPT = `<script>new EventSource('/__reload').onmessage = () => location.reload();</script>`;

const clients = new Set();
let reloadTimer = null;

function onChange(event, file) {
  if (!file || !/\.(js|css|html|json)$/.test(file)) return;

  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    for (const res of clients) res.write('data: reload\n\n');
  }, 100);
}

watchPath(join(ROOT, 'js'));
watchPath(join(ROOT, 'css'));
watchPath(join(ROOT, 'data'));
watchPath(join(ROOT, 'index.html'));

function watchPath(target) {
  try {
    watch(target, { recursive: true }, onChange);
  } catch {
    // katalog może nie istnieć – serwer i tak działa
  }
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

  if (pathname === '/__reload') {
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive'
    });
    res.write('\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  const file = normalize(join(ROOT, pathname === '/' ? 'index.html' : pathname));

  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end();
    return;
  }

  try {
    let body = await readFile(file);
    if (extname(file) === '.html') {
      body = String(body).replace('</body>', `${RELOAD_SCRIPT}</body>`);
    }
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('404');
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
