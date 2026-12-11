// Photographs tools/verify/cat-nap-settle.html, before (the loaf in one frame) and after (the settle), entry and exit, into
// tools/verify/cat-nap-settle-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5418 --strictPort      (first)
//   node tools/verify/cat-nap-settle-shot.mjs [--base http://localhost:5418]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5418');
const OUT = resolve('tools/verify/cat-nap-settle-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const mode of ['entry', 'exit']) {
  for (const [label, ease] of [['before', 0], ['after', 1]]) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=2490,230',
      '--virtual-time-budget=8000', `--screenshot=${OUT}/${mode}-${label}.png`, `${BASE}/tools/verify/cat-nap-settle.html?mode=${mode}&ease=${ease}&label=${label}`], { stdio: 'inherit', timeout: 120000 });
    console.log('wrote', `${OUT}/${mode}-${label}.png`);
  }
}
