// Photographs tools/verify/cat-wade.html, before (main's wade) and after (paws lifting one at a time), into tools/verify/cat-wade-pics/ (gitignored).
//   git worktree add --detach tools/verify/cat-wade-pics/before origin/main      (main's src, for the before picture; remove it after)
//   node node_modules/vite/bin/vite.js --port 5418 --strictPort      (first)
//   node tools/verify/cat-wade-shot.mjs [--base http://localhost:5418]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5418');
const OUT = resolve('tools/verify/cat-wade-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
for (const [label, src, freqK] of [['before', '/tools/verify/cat-wade-pics/before/src', 0.7], ['after', '/src', 0.55]]) {
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=2470,536',
    '--virtual-time-budget=10000', `--screenshot=${OUT}/strips-${label}.png`, `${BASE}/tools/verify/cat-wade.html?label=${label}&base=${src}&freqK=${freqK}`], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', `${OUT}/strips-${label}.png`);
}
