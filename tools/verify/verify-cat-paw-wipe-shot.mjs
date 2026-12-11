// Photographs tools/verify/verify-cat-paw-wipe.html (the sneeze and the paw wipe, before and after) into tools/verify/cat-paw-wipe-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5447 --strictPort      (first)
//   node tools/verify/verify-cat-paw-wipe-shot.mjs [--base http://localhost:5447]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5447');
const OUT = resolve('tools/verify/cat-paw-wipe-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
mkdirSync(OUT, { recursive: true });
const SHOTS = [
  ['before', 'wipe=off'], ['after', ''], ['after-right-paw', 'coin=right'],
  ['after-tophat', 'wear=tophat&who=tabby,kitten'], ['after-glasses', 'wear=glasses&who=tabby,kitten'],
];
for (const [name, query] of SHOTS) {
  await runBrowser(CHROME, [...FLAGS, '--window-size=1280,800', '--virtual-time-budget=8000', `--screenshot=${OUT}/${name}.png`,
    `${BASE}/tools/verify/verify-cat-paw-wipe.html?${query}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/${name}.png`);
}
