// Photographs tools/verify/people-lighthouse-keeper.html (keeper from front and side, with ending frames) into
// tools/verify/people-lighthouse-keeper-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5433 --strictPort      (first)
//   node tools/verify/people-lighthouse-keeper-shot.mjs [--base http://localhost:5433]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5433');
const OUT = resolve('tools/verify/people-lighthouse-keeper-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });

const shots = [
  { name: 'keeper-front', size: '1280x800' },
  { name: 'keeper-side', size: '1280x800' },
  { name: 'keeper-glasses-frame1', size: '390x844' },
  { name: 'keeper-glasses-frame2', size: '390x844' },
  { name: 'keeper-glasses-frame3', size: '390x844' },
];

for (const shot of shots) {
  const url = `${BASE}/tools/verify/people-lighthouse-keeper.html?size=${shot.size}`;
  const [w, h] = shot.size.split('x').map(Number);
  const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=${w + 100},${h + 100}`, '--virtual-time-budget=20000'];
  await runBrowser(CHROME, [...FLAGS, `--screenshot=${OUT}/${shot.name}.png`, url], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/${shot.name}.png`);
}
