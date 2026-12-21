// Photographs tools/verify/cat-motion-stair-descent.html (three mock-up strips) into tools/verify/cat-motion-stair-descent-pics/
// (gitignored); the copies in docs/superpowers/specs/img/cat-motion-stair-descent/ are what the design shows.
// It starts its own dev server and stops it again:
//   node tools/verify/cat-motion-stair-descent-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-motion-stair-descent-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5463 } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
try {
  for (const m of ['brace', 'haunches', 'hop']) {
    await runBrowser(CHROME, [...FLAGS, '--window-size=1574,596', '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${m}.png`,
      `${base}/tools/verify/cat-motion-stair-descent.html?motion=${m}`], { stdio: 'inherit', timeout: 150000 });
    console.log('wrote', `${OUT}/strip-${m}.png`);
  }
} finally {
  await server.close();
}
