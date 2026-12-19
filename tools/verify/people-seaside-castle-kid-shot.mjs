// Photographs tools/verify/people-seaside-castle-kid.html (views and poses) into
// tools/verify/people-seaside-castle-kid-pics/ (gitignored). Two sizes: 1280x800 and 390x844.
//   node node_modules/vite/bin/vite.js --port 5433 --strictPort      (first)
//   node tools/verify/people-seaside-castle-kid-shot.mjs [--base http://localhost:5433]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5433');
const OUT = resolve('tools/verify/people-seaside-castle-kid-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });

// Two sizes: desktop 1280x800, mobile 390x844
const SIZES = [
  { name: 'desktop', w: 1280, h: 800 },
  { name: 'mobile', w: 390, h: 844 }
];

// Three views with three poses: close, front, side; idle (standing), kneel, wave
const VIEWS = [
  { view: 'close', pose: 'idle', label: 'close-idle' },
  { view: 'close', pose: 'kneel', label: 'close-kneel' },
  { view: 'front', pose: 'idle', label: 'front-idle' },
  { view: 'front', pose: 'kneel', label: 'front-kneel' },
  { view: 'front', pose: 'wave', label: 'front-wave' },
  { view: 'side', pose: 'idle', label: 'side-idle' },
  { view: 'side', pose: 'kneel', label: 'side-kneel' }
];

const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftswift', '--enable-unsafe-swiftshader', '--virtual-time-budget=20000'];

for (const size of SIZES) {
  for (const v of VIEWS) {
    const url = `${BASE}/tools/verify/people-seaside-castle-kid.html?view=${v.view}&pose=${v.pose}&size=${size.w}x${size.h}`;
    const outName = `kid-${size.name}-${v.label}.png`;
    const screenshot = `${OUT}/${outName}`;
    await runBrowser(CHROME, [...FLAGS, `--window-size=${size.w},${size.h}`, `--screenshot=${screenshot}`, url], { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', screenshot);
  }
}
