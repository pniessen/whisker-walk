// Photographs tools/verify/cat-whiskers.html, before and after, into tools/verify/cat-whisker-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5418 --strictPort      (first)
//   node tools/verify/cat-whiskers-shot.mjs [--base http://localhost:5418]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { runBrowser } from '../../scripts/browserclose.mjs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5418');
const OUT = resolve('tools/verify/cat-whisker-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const [label, layer] of [['before', 0], ['after', 1]]) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1270,546',
    '--virtual-time-budget=8000', `--screenshot=${OUT}/whiskers-${label}.png`, `${BASE}/tools/verify/cat-whiskers.html?layer=${layer}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/whiskers-${label}.png`);
}
