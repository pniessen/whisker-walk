// Photographs tools/verify/verify-cat-tail-up.html (the tail-up approach, before and after) at her own walk and at a
// slow one, into tools/verify/cat-tail-up-pics/ (gitignored). Starts its own Vite server and closes it.
//   node tools/verify/cat-tail-up-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFile } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const OUT = resolve('tools/verify/cat-tail-up-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const run = promisify(execFile);
const server = await createServer({ logLevel: 'error', server: { port: 5437 } });
await server.listen();
try {
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');
  const path = `${server.config.base}tools/verify/verify-cat-tail-up.html`.replace(/^\/+/, '/');
  const origin = new URL(base).origin;
  for (const [name, speed] of [['walk', 3.8], ['slow', 1.4]]) {
    const file = `${OUT}/strip-${name}.png`;
    await run(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1536,2666',
      '--virtual-time-budget=20000', `--screenshot=${file}`, `${origin}${path}?speed=${speed}`], { timeout: 180000 });
    console.log('wrote', file);
  }
} finally {
  await server.close();
}
