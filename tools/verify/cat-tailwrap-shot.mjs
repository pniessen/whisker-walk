// Photographs tools/verify/cat-tailwrap.html, before (today's sit tail) and after (wrapped round the paws), into
// tools/verify/cat-tailwrap-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first)
//   node tools/verify/cat-tailwrap-shot.mjs [--base http://localhost:5437]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const OUT = resolve('tools/verify/cat-tailwrap-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const SHOTS = [
  ['before', 'before=1', 6], ['after', '', 6],
  ['before-behind', 'before=1&views=behind&breeds=tabby', 1], ['after-behind', 'views=behind&breeds=tabby', 1],
];
for (const [name, q, rows] of SHOTS) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=1930,${26 + rows * 190}`,
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strips-${name}.png`, `${BASE}/tools/verify/cat-tailwrap.html?${q}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strips-${name}.png`);
}
