// Photographs tools/verify/cat-cold-paw.html (before and after strips of the cold paw) into tools/verify/cat-cold-paw-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5447 --strictPort      (first)
//   node tools/verify/cat-cold-paw-shot.mjs [--base http://localhost:5447]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5447');
const OUT = resolve('tools/verify/cat-cold-paw-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const SHOTS = { tabby: 'breed=tabby', 'digit-long-legs': 'breed=digit', 'calico-beanie': 'breed=calico&hat=beanie' };
for (const [name, query] of Object.entries(SHOTS)) {
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800',
    '--virtual-time-budget=20000', `--screenshot=${OUT}/strip-${name}.png`, `${BASE}/tools/verify/cat-cold-paw.html?${query}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strip-${name}.png`);
}
