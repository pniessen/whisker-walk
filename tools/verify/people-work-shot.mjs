// Photographs tools/verify/people-work.html (three 6-frame mock-up strips: sweep, knead, stack) into
// tools/verify/people-work-pics/ (gitignored). --numbers also prints the page's DOM, with each frame's arm angles.
//   node node_modules/vite/bin/vite.js --port 5433 --strictPort      (first)
//   node tools/verify/people-work-shot.mjs [--base http://localhost:5433] [--numbers]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5433');
const OUT = resolve('tools/verify/people-work-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1450,470', '--virtual-time-budget=20000'];
for (const m of ['sweep', 'knead', 'stack']) {
  const url = `${BASE}/tools/verify/people-work.html?strip=${m}`;
  await runBrowser(CHROME, [...FLAGS, `--screenshot=${OUT}/strip-${m}.png`, url], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/strip-${m}.png`);
  if (process.argv.includes('--numbers')) await runBrowser(CHROME, [...FLAGS, '--dump-dom', url], { stdio: 'inherit', timeout: 180000 });
}
