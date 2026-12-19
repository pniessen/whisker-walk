// Photographs tools/verify/verify-cat-air-sniff.html (before/after strips, standing and sitting, and the chin-up hold under
// hats) into tools/verify/cat-air-sniff-pics/ (gitignored). It starts its own dev server and stops it.
//   node tools/verify/cat-air-sniff-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome. The page is kept in git (.gitignore).
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-air-sniff-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5437, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const shots = [['stand', 'state=follow'], ['sit', 'state=requestPet'], ['hats-stand', 'state=follow&hats=1'], ['hats-sit', 'state=requestPet&hats=1']];
try {
  for (const [name, query] of shots) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800',
      '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`, `${base}/tools/verify/verify-cat-air-sniff.html?${query}`], { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
} finally {
  await server.close();
}
