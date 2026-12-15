// Photographs tools/verify/cat-purr-flutter.html (the napping cat's purr flutter, 12 frames at 1/60 s) into tools/verify/cat-purr-flutter-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5431 --strictPort      (first)
//   node tools/verify/cat-purr-flutter-shot.mjs [--base http://localhost:5431]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5431');
const OUT = resolve('tools/verify/cat-purr-flutter-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=2490,1000',
  '--virtual-time-budget=8000', `--screenshot=${OUT}/strips-purr.png`, `${BASE}/tools/verify/cat-purr-flutter.html`], { stdio: 'inherit', timeout: 120000 });
console.log('wrote', `${OUT}/strips-purr.png`);
