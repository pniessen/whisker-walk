// Photographs tools/verify/cat-groom-lick.html (the grooming cycle, one full cycle in 10 frames) into tools/verify/cat-groom-lick-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5447 --strictPort      (first)
//   node tools/verify/cat-groom-lick-shot.mjs [--base http://localhost:5447]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5447');
const OUT = resolve('tools/verify/cat-groom-lick-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
mkdirSync(OUT, { recursive: true });
const SHOTS = [
  ['tabby-side', 'who=tabby&views=side'],
  ['tabby-three', 'who=tabby&views=three'],
  ['longcoat-side', 'who=persian&views=side'],
  ['longcoat-three', 'who=persian&views=three'],
];
for (const [name, query] of SHOTS) {
  await runBrowser(CHROME, [...FLAGS, '--window-size=1400,180', '--virtual-time-budget=8000', `--screenshot=${OUT}/${name}.png`,
    `${BASE}/tools/verify/cat-groom-lick.html?${query}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/${name}.png`);
}
