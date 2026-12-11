// Photographs tools/verify/cat-motion-elder.html (three 6-frame mock-up sheets) into tools/verify/cat-motion-elder-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first)
//   node tools/verify/cat-motion-elder-shot.mjs [--base http://localhost:5437]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const OUT = resolve('tools/verify/cat-motion-elder-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const m of ['walk', 'settle', 'stretch']) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1416,710',
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/cat-motion-elder.html?motion=${m}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
