// Photographs tools/verify/mochi-hush.html (shows 2 and 3, before and after, 960x540 and 390x844) into tools/verify/clarity-mochi-hush-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5432 --strictPort      (first)
//   node tools/verify/mochi-hush-shot.mjs [--base http://localhost:5432]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5432');
const OUT = resolve('tools/verify/clarity-mochi-hush-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const [w, h] of [[960, 540], [390, 844]]) for (const mode of ['before', 'after']) for (const show of [2, 3]) {
  const file = `${OUT}/${mode}-show${show}-${w}x${h}.png`;
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=${w},${h}`,
    '--virtual-time-budget=8000', `--screenshot=${file}`, `${BASE}/tools/verify/mochi-hush.html?mode=${mode}&show=${show}&w=${w}&h=${h}&go=1`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', file);
}
