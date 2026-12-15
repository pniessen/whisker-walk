// Photographs tools/verify/verify-cat-lip-lick.html (before/after strips, 1280x800) into tools/verify/cat-lip-lick-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5432 --strictPort      (first)
//   node tools/verify/verify-cat-lip-lick-shot.mjs [--base http://localhost:5432]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5432');
const OUT = resolve('tools/verify/cat-lip-lick-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const who of ['plain', 'dressed']) for (const view of ['front', 'three']) {
  const file = `${OUT}/lip-lick-${who}-${view}.png`;
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800',
    '--virtual-time-budget=8000', `--screenshot=${file}`, `${BASE}/tools/verify/verify-cat-lip-lick.html?who=${who}&view=${view}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', file);
}
