// Photographs tools/verify/seaside-first-view.html into tools/verify/seaside-first-view-pics/<folder>/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5433 --strictPort      (first)
//   node tools/verify/seaside-first-view-shot.mjs --folder before [--base http://localhost:5433] [--only arrive,cat]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5433');
const FOLDER = arg('--folder', 'after');
const ONLY = arg('--only', 'arrive,path1,path2,cat,close').split(',');
const SIZES = arg('--sizes', 'desktop,phone').split(',');
const OUT = resolve(`tools/verify/seaside-first-view-r2-r2-r2-pics/${FOLDER}`);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const ALL = { desktop: [1280, 800], phone: [390, 844] };
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=60000'];
for (const s of SIZES) {
  const [w, h] = ALL[s];
  for (const v of ONLY) {
    const file = `${OUT}/${s}-${v}.png`;
    await runBrowser(CHROME, [...FLAGS, `--window-size=${w},${h}`, `--screenshot=${file}`, `${BASE}/tools/verify/seaside-first-view.html?v=${v}&size=${w}x${h}`], { stdio: 'inherit', timeout: 300000 });
    console.log('wrote', file);
  }
}
