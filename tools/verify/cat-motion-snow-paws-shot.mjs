// Photographs tools/verify/cat-motion-snow-paws.html (three 6-frame mock-up strips: lift, shake, shiver) into tools/verify/cat-motion-snow-paws-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5441 --strictPort      (first)
//   node tools/verify/cat-motion-snow-paws-shot.mjs [--base http://localhost:5441] [--only lift]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5441');
const ONLY = arg('--only', '');
const OUT = resolve('tools/verify/cat-motion-snow-paws-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const VIEWS = { lift: 'side,three', shake: 'front,side', shiver: 'side,three' };
for (const m of ['lift', 'shake', 'shiver']) {
  if (ONLY && ONLY !== m) continue;
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1450,426',
    '--virtual-time-budget=8000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/cat-motion-snow-paws.html?motion=${m}&views=${VIEWS[m]}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
