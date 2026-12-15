// Photographs tools/verify/cat-motion-round-4.html (three 6-frame mock-up strips) into tools/verify/cat-motion-round-4-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5434 --strictPort      (first)
//   node tools/verify/cat-motion-round-4-shot.mjs [--base http://localhost:5434] [--only circle,tuck,wrap]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5434');
const ONLY = arg('--only', '').split(',').filter(Boolean);
const OUT = resolve('tools/verify/cat-motion-round-4-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
// window sizes: 110 + 6 x 260 wide, 26 + rows x 200 high (circle: top and 3/4, today and mock-up; tuck: side and front; wrap: top and 3/4)
const SHAPES = { circle: [1670, 826], tuck: [1670, 826], wrap: [1670, 826] };
for (const [m, [w, h]] of Object.entries(SHAPES)) {
  if (ONLY.length && !ONLY.includes(m)) continue;
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=${w},${h}`,
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/cat-motion-round-4.html?m=${m}${arg('--q', '')}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
