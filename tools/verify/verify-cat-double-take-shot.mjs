// Photographs tools/verify/verify-cat-double-take.html (before and after, the real motion) into tools/verify/cat-double-take-pics/ (gitignored).
//   git show origin/main:src/cat/headlife.js > src/cat/headlife-before.js   (first; delete it after)
//   node node_modules/vite/bin/vite.js --port 5451 --strictPort      (first)
//   node tools/verify/verify-cat-double-take-shot.mjs [--base http://localhost:5451]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5451');
const OUT = resolve('tools/verify/cat-double-take-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const mode of ['before', 'after']) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800',
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${mode}.png`, `${BASE}/tools/verify/verify-cat-double-take.html?mode=${mode}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strip-${mode}.png`);
}
