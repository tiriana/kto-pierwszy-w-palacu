// copy-assets.mjs – pliki, których tsc nie emituje, trafiają do dist/

import { cp, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await cp('index.html', 'dist/index.html');
await cp('css', 'dist/css', { recursive: true });
await cp('data', 'dist/data', { recursive: true });
