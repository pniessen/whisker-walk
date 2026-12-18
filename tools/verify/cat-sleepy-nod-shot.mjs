// Photographs tools/verify/verify-cat-sleepy-nod.html, before (today's sit and nap) and after (the nod), into
// tools/verify/cat-sleepy-nod-pics/ (gitignored). Serves the page itself and closes its server.
//   node tools/verify/cat-sleepy-nod-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-sleepy-nod-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5431 } });
await server.listen();
const BASE = `http://localhost:${server.config.server.port}`;
try {
  for (const [label, ease] of [['before', 0], ['after', 1]]) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1850,786',
      '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${label}.png`, `${BASE}/tools/verify/verify-cat-sleepy-nod.html?ease=${ease}&label=${label}`], { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', `${OUT}/strip-${label}.png`);
  }
} finally {
  await server.close();
}
