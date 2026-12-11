// Photographs tools/verify/cat-knead-face.html (the kneading cat's face, before and after the lid fix) into
// docs/pictures/cat-knead-734/face-lids.png.
//   node node_modules/vite/bin/vite.js --port 5447 --strictPort      (first)
//   node tools/verify/cat-knead-face-shot.mjs [--base http://localhost:5447]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const i = process.argv.indexOf('--base');
const BASE = i > 0 ? process.argv[i + 1] : 'http://localhost:5447';
const OUT = resolve('docs/pictures/cat-knead-734/face-lids.png');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(resolve('docs/pictures/cat-knead-734'), { recursive: true });
execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1160,628',
  '--virtual-time-budget=20000', `--screenshot=${OUT}`, `${BASE}/tools/verify/cat-knead-face.html`], { stdio: 'inherit', timeout: 480000 });
console.log('wrote', OUT);
