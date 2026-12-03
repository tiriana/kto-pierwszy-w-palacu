// serve.ts – dev server: kompiluje TS do dist/, serwuje src + zasoby, przeładowuje stronę

import { createServer, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8080;
const TSC = join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const RELOAD_SCRIPT = `<script>new EventSource('/__reload').onmessage = () => location.reload();</script>`;

console.log('Kompilacja TypeScript...');
try {
  execSync(`"${TSC}" -p tsconfig.json`, { stdio: 'inherit', cwd: ROOT });
} catch {
  process.exit(1);
}

const watcher = spawn(TSC, ['-p', 'tsconfig.json', '--watch', '--preserveWatchOutput'], { stdio: 'inherit', cwd: ROOT });
process.on('SIGINT', () => { watcher.kill(); process.exit(0); });

const clients = new Set<ServerResponse>();
let reloadTimer: NodeJS.Timeout | undefined;

function onChange(event: string, file: string | null): void {
  if (!file || !/\.(js|css|html|json)$/.test(file)) return;

  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    for (const res of clients) res.write('data: reload\n\n');
  }, 100);
}

watchPath(DIST);
watchPath(join(ROOT, 'css'));
watchPath(join(ROOT, 'src/data'));
watchPath(join(ROOT, 'index.html'));

function watchPath(target: string): void {
  try {
    watch(target, { recursive: true }, onChange);
  } catch {
    // katalog może nie istnieć – serwer i tak działa
  }
}

function resolveFile(pathname: string): string {
  if (pathname === '/') return join(ROOT, 'index.html');
  if (/^\/(core|game|ui)\//.test(pathname)) return normalize(join(DIST, pathname));
  if (pathname.startsWith('/data/')) return normalize(join(ROOT, 'src/data', pathname.slice('/data/'.length)));
  return normalize(join(ROOT, pathname));
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);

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

  const file = resolveFile(pathname);

  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end();
    return;
  }

  try {
    const raw = await readFile(file);
    const body: Buffer | string = extname(file) === '.html'
      ? String(raw).replace('</body>', `${RELOAD_SCRIPT}</body>`)
      : raw;

    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('404');
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
