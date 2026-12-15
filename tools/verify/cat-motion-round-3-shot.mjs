// Photographs tools/verify/cat-motion-round-3.html (three 6-frame mock-up strips) into tools/verify/cat-motion-round-3-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5433 --strictPort      (first)
//   node tools/verify/cat-motion-round-3-shot.mjs [--base http://localhost:5433]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5433');
const OUT = resolve('tools/verify/cat-motion-round-3-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
// window sizes: 110 + 6 x 260 wide, 26 + rows x 200 high (nose and edge: one view, today and mock-up; ear: two views)
const SHAPES = { nose: [1670, 426], edge: [1670, 426], ear: [1670, 826] };
for (const [m, [w, h]] of Object.entries(SHAPES)) {
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=${w},${h}`,
    '--virtual-time-budget=8000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/cat-motion-round-3.html?m=${m}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
