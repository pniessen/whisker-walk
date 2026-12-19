// Photographs tools/verify/cat-sunny-roll.html into tools/verify/cat-sunny-roll-pics/ (gitignored).
// It starts its own Vite dev server and closes it again.
//   node tools/verify/cat-sunny-roll-shot.mjs [--port 5461]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const i = process.argv.indexOf('--port');
const PORT = i > 0 ? Number(process.argv[i + 1]) : 5461;
const OUT = resolve('tools/verify/cat-sunny-roll-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const SHOTS = {
  'side-tabby': 'mode=span&breed=tabby&view=side',
  '3q-tabby': 'mode=span&breed=tabby&view=threequarter',
  'side-persian': 'mode=span&breed=persian&view=side',
  '3q-persian': 'mode=span&breed=persian&view=threequarter',
  'side-rain': 'mode=span&breed=tabby&view=side&rain=1',
};

mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'warn' });
await server.listen();
try {
  for (const [name, query] of Object.entries(SHOTS)) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--window-size=1280,800', '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`,
      `http://localhost:${PORT}/tools/verify/cat-sunny-roll.html?${query}`], { stdio: 'inherit', timeout: 240000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
} finally {
  await server.close();
}
