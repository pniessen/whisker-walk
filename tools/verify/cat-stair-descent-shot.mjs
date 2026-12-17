// Photographs tools/verify/cat-stair-descent.html (real before/after strips: the walk and the hop) into tools/verify/cat-stair-descent-pics/ (gitignored).
// It starts its own dev server and stops it again:
//   node tools/verify/cat-stair-descent-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-stair-descent-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5471 } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
try {
  for (const m of ['walk', 'hop']) {
    await runBrowser(CHROME, [...FLAGS, '--window-size=1280,800', '--virtual-time-budget=25000', `--screenshot=${OUT}/strip-${m}.png`,
      `${base}/tools/verify/cat-stair-descent.html?motion=${m}`], { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', `${OUT}/strip-${m}.png`);
  }
} finally {
  await server.close();
}
