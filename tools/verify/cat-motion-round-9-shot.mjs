// Photographs tools/verify/cat-motion-round-9.html (three 6-frame mock-up strips: yawn, double, tap) into tools/verify/cat-motion-round-9-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5439 --strictPort      (first)
//   node tools/verify/cat-motion-round-9-shot.mjs [--base http://localhost:5439] [--only yawn]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5439');
const ONLY = arg('--only', '');
const OUT = resolve('tools/verify/cat-motion-round-9-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const VIEWS = { yawn: 'side,three', double: 'three,front', tap: 'side,three' };
for (const m of ['yawn', 'double', 'tap']) {
  if (ONLY && ONLY !== m) continue;
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1450,426',
    '--virtual-time-budget=8000', `--screenshot=${OUT}/strip-${m}.png`, `${BASE}/tools/verify/cat-motion-round-9.html?motion=${m}&views=${VIEWS[m]}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
}
