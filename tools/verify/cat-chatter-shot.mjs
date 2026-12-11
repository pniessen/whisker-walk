// Photographs tools/verify/cat-chatter.html into tools/verify/cat-chatter-pics/ (gitignored). It starts its own Vite
// dev server and closes it again.
//   node tools/verify/cat-chatter-shot.mjs [--port 5461]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const i = process.argv.indexOf('--port');
const PORT = i > 0 ? Number(process.argv[i + 1]) : 5461;
const OUT = resolve('tools/verify/cat-chatter-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const SHOTS = {
  'span-tabby': 'mode=span',
  'fps30-tabby': 'mode=fps30',
  'span-scar': 'mode=span&scar=1&breed=persian',
  'fps30-scar': 'mode=fps30&scar=1&breed=persian',
  'span-reduced': 'mode=span&rm=1',
};

mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'warn' });
await server.listen();
try {
  for (const [name, query] of Object.entries(SHOTS)) {
    await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--window-size=1280,800', '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`,
      `http://localhost:${PORT}/tools/verify/cat-chatter.html?${query}`], { stdio: 'inherit', timeout: 240000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
} finally {
  await server.close();
}
