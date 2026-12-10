// Photographs tools/verify/cat-sit-scratch.html (one sit-scratch, 10 frames, before and after, side and 3/4) into tools/verify/cat-sit-scratch-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5431 --strictPort      (first)
//   node tools/verify/cat-sit-scratch-shot.mjs [--base http://localhost:5431]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5431');
const OUT = resolve('tools/verify/cat-sit-scratch-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=2090,706',
  '--virtual-time-budget=8000', `--screenshot=${OUT}/strips-sit-scratch.png`, `${BASE}/tools/verify/cat-sit-scratch.html`], { stdio: 'inherit', timeout: 120000 });
console.log('wrote', `${OUT}/strips-sit-scratch.png`);
