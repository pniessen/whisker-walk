// Photographs tools/verify/people-seated.html (three 6-frame mock-up strips: tilt, peek, roll) into tools/verify/people-seated-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5432 --strictPort      (first)
//   node tools/verify/cat-motion-round-shot.mjs [--base http://localhost:5432]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5432');
const OUT = resolve('tools/verify/people-seated-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const m of ['bench', 'stool', 'ground']) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1450,430',
    '--virtual-time-budget=8000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/people-seated.html?strip=${m}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
