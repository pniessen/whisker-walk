// Photographs tools/verify/skate-board-spots.html into tools/verify/skate-board-spots-pics/<label>.png (gitignored). For a before/after, run it once on each version of src/skate/spots.js.
//   node node_modules/vite/bin/vite.js --port 5431 --strictPort      (first)
//   node tools/verify/skate-board-spots-shot.mjs --label before|after [--base http://localhost:5431]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5431');
const label = arg('--label', 'after');
const OUT = resolve('tools/verify/skate-board-spots-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1800,700',
  '--virtual-time-budget=20000', `--screenshot=${OUT}/${label}.png`, `${BASE}/tools/verify/skate-board-spots.html?label=${label}`], { stdio: 'inherit', timeout: 180000 });
console.log('wrote', `${OUT}/${label}.png`);
