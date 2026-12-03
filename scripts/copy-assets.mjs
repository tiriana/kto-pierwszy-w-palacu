// copy-assets.mjs – czyści dist/ i kopiuje pliki, których tsc nie emituje

import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('index.html', 'dist/index.html');
await cp('css', 'dist/css', { recursive: true });
await cp('src/data', 'dist/data', { recursive: true });
