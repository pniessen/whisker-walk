// Photographs tools/verify/cat-tilt.html, before and after, into tools/verify/cat-tilt-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5419 --strictPort      (first)
//   node tools/verify/cat-tilt-shot.mjs [--base http://localhost:5419]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { runBrowser } from '../../scripts/browserclose.mjs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5419');
const OUT = resolve('tools/verify/cat-tilt-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const [label, layer] of [['before', 0], ['after', 1]]) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1310,1074',
    '--virtual-time-budget=60000', `--screenshot=${OUT}/tilt-${label}.png`, `${BASE}/tools/verify/cat-tilt.html?layer=${layer}`], { stdio: 'inherit', timeout: 300000 });
  console.log('wrote', `${OUT}/tilt-${label}.png`);
}
