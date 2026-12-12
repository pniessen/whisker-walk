// Photographs tools/verify/verify-cat-flank-rub.html (the real flank rub, four rows of five frames) into tools/verify/cat-flank-rub-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5471 --strictPort      (first)
//   node tools/verify/verify-cat-flank-rub-shot.mjs [--base http://localhost:5471] [--seed 3] [--view three|top]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5471');
const SEED = arg('--seed', '3'), VIEW = arg('--view', 'three');
const OUT = resolve('tools/verify/cat-flank-rub-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800',
  '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${VIEW}-seed${SEED}.png`, `${BASE}/tools/verify/verify-cat-flank-rub.html?seed=${SEED}&view=${VIEW}`], { stdio: 'inherit', timeout: 180000 });
console.log('wrote', `${OUT}/strip-${VIEW}-seed${SEED}.png`);
