// Photographs tools/verify/cat-gait-bound.html into tools/verify/cat-gait-bound-pics/ (gitignored).
// Starts its own Vite dev server and closes it again.
//   node tools/verify/cat-gait-bound-shot.mjs [--port 5461]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const i = process.argv.indexOf('--port');
const PORT = i > 0 ? Number(process.argv[i + 1]) : 5461;
const OUT = resolve('tools/verify/cat-gait-bound-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const SHOTS = {
  'tabby-28': 'breed=tabby&speed=28',
  'tabby-31': 'breed=tabby&speed=31',
  'tabby-35': 'breed=tabby&speed=35',
  'mainecoon-28': 'breed=mainecoon&speed=28',
  'mainecoon-31': 'breed=mainecoon&speed=31',
  'mainecoon-35': 'breed=mainecoon&speed=35',
};

mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'warn' });
await server.listen();
try {
  for (const [name, query] of Object.entries(SHOTS)) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--window-size=1024,600', '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`,
      `http://localhost:${PORT}/tools/verify/cat-gait-bound.html?${query}`], { stdio: 'inherit', timeout: 240000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
} finally {
  await server.close();
}
