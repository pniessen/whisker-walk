// Photographs tools/verify/island-beauty-isl1.html (ISL-1 beauty pass: worn stones,
// damp edges, bridge leaves) into tools/verify/beauty-island-meeting-stones-pics/ (gitignored).
// It starts its own dev server and stops it.
//   node tools/verify/island-beauty-isl1-shot.mjs
// Headless shell or $WW_CHROME only.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/beauty-island-meeting-stones-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5438, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const shots = [
  'stones-walk',
  'island-top',
  'bridge-island-end',
  'bridge-leaves',
];
try {
  for (const name of shots) {
    const url = `${base}/tools/verify/island-beauty-isl1.html#shot=${encodeURIComponent(name)}`;
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--window-size=1280,800', '--virtual-time-budget=20000',
      `--screenshot=${OUT}/${name}.png`, url],
      { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
} finally {
  await server.close();
}
