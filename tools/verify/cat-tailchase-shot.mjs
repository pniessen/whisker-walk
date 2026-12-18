// Photographs tools/verify/cat-tailchase.html (the tail chase's spin, a kitten and a grown cat, from above and the side)
// into tools/verify/cat-tailchase-pics/ (gitignored). It starts its own dev server and stops it.
//   node tools/verify/cat-tailchase-shot.mjs [--port 5437]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const port = Number(arg('--port', '5437'));
const OUT = resolve('tools/verify/cat-tailchase-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port, strictPort: true } });
await server.listen();
try {
  // not execFileSync: the server answers from this process
  await promisify(execFile)(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--window-size=1690,746',
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strip.png`, `http://localhost:${port}/tools/verify/cat-tailchase.html`], { timeout: 180000 });
  console.log('wrote', `${OUT}/strip.png`);
} finally {
  await server.close();
}
