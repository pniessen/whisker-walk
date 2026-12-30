// Photographs tools/verify/cat-planted-paws.html into tools/verify/cat-planted-paws-pics/ (gitignored): before / after
// sheets of the walk, trot, start, stop, turn on the spot and wide turn, for a short-haired cat and a kitten.
// Starts its own Vite dev server and closes it again.
//   node tools/verify/cat-planted-paws-shot.mjs [--port 5462] [--only walk,stop] [--round 1]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = Number(arg('--port', 5462));
const ROUND = arg('--round', '1');
const ONLY = arg('--only', '').split(',').filter(Boolean);
const OUT = resolve('tools/verify/cat-planted-paws-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const MOTIONS = ['walk', 'trot', 'speedup', 'stop', 'spot', 'turn'].filter((m) => !ONLY.length || ONLY.includes(m));

mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'warn' });
await server.listen();
try {
  for (const kit of [0, 1]) {
    for (const motion of MOTIONS) {
      const name = `round${ROUND}-${kit ? 'kitten' : 'cat'}-${motion}`;
      await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--window-size=1920,850', '--virtual-time-budget=30000', `--screenshot=${OUT}/${name}.png`,
        `http://localhost:${PORT}/tools/verify/cat-planted-paws.html?motion=${motion}&kit=${kit}`], { stdio: 'ignore', timeout: 240000 });
      console.log('wrote', `${OUT}/${name}.png`);
    }
  }
} finally {
  await server.close();
}
