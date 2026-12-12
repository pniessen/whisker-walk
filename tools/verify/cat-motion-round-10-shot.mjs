// Photographs tools/verify/cat-motion-round-10.html (three 6-frame mock-up strips: wipe, sniff, lick) into tools/verify/cat-motion-round-10-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5442 --strictPort      (first)
//   node tools/verify/cat-motion-round-10-shot.mjs [--base http://localhost:5442] [--dump probe.html]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5442');
const OUT = resolve('tools/verify/cat-motion-round-10-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const dump = arg('--dump', '');
if (dump) {
  await runBrowser(CHROME, [...FLAGS, '--virtual-time-budget=8000', '--dump-dom', `${BASE}/tools/verify/${dump}`], { stdio: 'inherit', timeout: 120000 });
} else {
  mkdirSync(OUT, { recursive: true });
  for (const m of ['wipe', 'sniff', 'lick']) {
    await runBrowser(CHROME, [...FLAGS, '--window-size=1450,426', '--virtual-time-budget=8000', `--screenshot=${OUT}/strip-${m}.png`,
      `${BASE}/tools/verify/cat-motion-round-10.html?motion=${m}&views=three,side`], { stdio: 'inherit', timeout: 120000 });
    console.log('wrote', `${OUT}/strip-${m}.png`);
  }
}
