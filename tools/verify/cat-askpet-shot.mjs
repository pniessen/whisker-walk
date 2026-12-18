// Photographs tools/verify/cat-askpet.html, before (today's static crouch) and after (the startle), into tools/verify/cat-askpet-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5417 --strictPort      (first)
//   node tools/verify/cat-askpet-shot.mjs [--base http://localhost:5417]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5417');
const OUT = resolve('tools/verify/cat-askpet-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const [label, ease] of [['before', 0], ['after', 1]]) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=2490,536',
    '--virtual-time-budget=8000', `--screenshot=${OUT}/strips-${label}.png`, `${BASE}/tools/verify/cat-askpet.html?ease=${ease}&label=${label}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strips-${label}.png`);
}
