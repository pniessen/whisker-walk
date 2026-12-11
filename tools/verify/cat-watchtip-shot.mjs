// Photographs tools/verify/cat-watchtip.html (the watching tail tip, before and after, standing and sitting) into
// tools/verify/cat-watchtip-pics/ (gitignored). Starts its own Vite server and stops it.
//   node tools/verify/cat-watchtip-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-watchtip-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5437 } });
await server.listen();
try {
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');
  await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1250,1870',
    '--virtual-time-budget=30000', `--screenshot=${OUT}/strips-watchtip.png`, `${base}/tools/verify/cat-watchtip.html`], { stdio: 'inherit', timeout: 300000 });
  console.log('wrote', `${OUT}/strips-watchtip.png`);
} finally {
  await server.close();
}
