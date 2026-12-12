// Photographs tools/verify/creatures.html into tools/verify/creatures-pics/ (gitignored). It starts its own dev server and stops it.
//   node tools/verify/creatures-shot.mjs [--label before] [--only squirrel]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const LABEL = arg('--label', 'sheet'), ONLY = arg('--only', ''), PORT = Number(arg('--port', '5431'));
const OUT = resolve('tools/verify/creatures-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const run = promisify(execFile);
const flags = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1600,1308', '--hide-scrollbars', '--virtual-time-budget=90000'];
const url = (more) => `http://localhost:${PORT}/tools/verify/creatures.html?only=${encodeURIComponent(ONLY)}${more}`;
try {
  const { stdout } = await run(CHROME, [...flags, '--dump-dom', url('&info=1')], { maxBuffer: 2 ** 26, timeout: 300000 });
  const found = /<pre id="info"[^>]*>([\s\S]*?)<\/pre>/.exec(stdout);
  if (!found) throw new Error('the page never finished');
  const info = JSON.parse(found[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  console.log(JSON.stringify(info));
  for (let p = 0; p < info.pages; p++) {
    const file = `${OUT}/${LABEL}-${p + 1}.png`;
    await run(CHROME, [...flags, `--screenshot=${file}`, url(`&page=${p}`)], { timeout: 300000 });
    console.log('wrote', file);
  }
} finally {
  await server.close();
}
