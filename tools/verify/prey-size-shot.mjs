// Photographs tools/verify/prey-size.html into docs/pictures/prey-size/. It starts its own dev server and stops it.
//   node tools/verify/prey-size-shot.mjs [yaw-mouse] [yaw-bird]      (WW_CHROME: a headless Chrome)
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('set WW_CHROME to a headless Chrome');
const PORT = 5437, OUT = 'docs/pictures/prey-size';
mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const run = promisify(execFile);
const flags = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=90000', '--dump-dom'];
try {
  for (const [kind, area, yaw] of [['mouse', 'farm', process.argv[2] ?? 0], ['bird', 'market', process.argv[3] ?? 0]]) {
    for (const [width, size] of [['phone', '390x844'], ['desktop', '1280x800']]) {
      for (const [when, old] of [['before', '&old=1'], ['after', '']]) {
        const url = `http://localhost:${PORT}/tools/verify/prey-size.html?area=${area}&size=${size}&yaw=${yaw}${old}`;
        const { stdout } = await run(CHROME, [...flags, url], { maxBuffer: 2 ** 26, timeout: 300000 });
        const shot = /<pre id="shot"[^>]*>data:image\/jpeg;base64,([^<]*)</.exec(stdout);
        if (!shot) throw new Error(`the page never finished: ${url}`);
        writeFileSync(`${OUT}/${kind}-${width}-${when}.jpg`, Buffer.from(shot[1], 'base64'));
        console.log('wrote', `${OUT}/${kind}-${width}-${when}.jpg`);
      }
    }
  }
} finally {
  await server.close();
}
