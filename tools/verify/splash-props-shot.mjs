// Photographs tools/verify/splash-props.html (the loading screen's butterfly and nap bed) into tools/verify/splash-props-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5427 --strictPort      (first)
//   node tools/verify/splash-props-shot.mjs NAME 'v=3d&e=4&t=1,2' WIDTH,HEIGHT [--base http://localhost:5427]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const [name, query, size] = process.argv.slice(2);
const i = process.argv.indexOf('--base');
const BASE = i > 0 ? process.argv[i + 1] : 'http://localhost:5427';
const OUT = resolve('tools/verify/splash-props-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--window-size=${size}`, '--hide-scrollbars',
  '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`, `${BASE}/tools/verify/splash-props.html?${query}`], { stdio: 'ignore', timeout: 180000 });
console.log('wrote', `${OUT}/${name}.png`);
