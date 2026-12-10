// Photographs tools/verify/persian-ears.html into tools/verify/persian-ears-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first)
//   node tools/verify/persian-ears-shot.mjs <tag: before|after> [--base http://localhost:5437]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { runBrowser } from '../../scripts/browserclose.mjs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const TAG = process.argv[2] ?? 'after';
const OUT = resolve('tools/verify/persian-ears-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const sheets = { persian: 'persian', others: 'siamese,tabby,mainecoon' };
for (const [name, breeds] of Object.entries(sheets)) {
  const rows = breeds.split(',').length;
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,' + 300 * rows,
    '--virtual-time-budget=8000', '--screenshot=' + OUT + '/' + name + '-' + TAG + '.png', BASE + '/tools/verify/persian-ears.html?breeds=' + breeds], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', OUT + '/' + name + '-' + TAG + '.png');
}
