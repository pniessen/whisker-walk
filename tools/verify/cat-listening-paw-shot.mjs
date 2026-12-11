// Photographs tools/verify/cat-listening-paw.html (before and after rows in one sheet), standing and sitting, into
// tools/verify/cat-listening-paw-pics/ (gitignored). Starts its own vite server and stops it.
//   node tools/verify/cat-listening-paw-shot.mjs
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const OUT = resolve('tools/verify/cat-listening-paw-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 5431 } });
await server.listen();
const base = `http://localhost:${server.config.server.port}`;
try {
  for (const pose of ['follow', 'requestPet']) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1660,946',
      '--virtual-time-budget=8000', `--screenshot=${OUT}/strips-${pose}.png`, `${base}/tools/verify/cat-listening-paw.html?pose=${pose}`], { stdio: 'inherit', timeout: 120000 });
    console.log('wrote', `${OUT}/strips-${pose}.png`);
  }
} finally {
  await server.close();
}
