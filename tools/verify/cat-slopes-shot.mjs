// Photographs tools/verify/cat-slopes.html into tools/verify/cat-slopes-pics/ (gitignored): before / after sheets of a walk
// uphill, downhill, across a slope, over a bump and standing on a slope, for a short-haired cat and a kitten.
// Starts its own Vite dev server and closes it again.
//   node tools/verify/cat-slopes-shot.mjs [--port 5463] [--only up,down] [--round 1] [--deg 15] [--kit 0|1]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const PORT = Number(arg('--port', 5463));
const ROUND = arg('--round', '1');
const DEG = arg('--deg', '15');
const ONLY = arg('--only', '').split(',').filter(Boolean);
const KITS = arg('--kit', '') === '' ? [0, 1] : [Number(arg('--kit', '0'))];
const OUT = resolve('tools/verify/cat-slopes-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const MOTIONS = ['up', 'down', 'across', 'bump', 'stand'].filter((m) => !ONLY.length || ONLY.includes(m));

mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'warn' });
await server.listen();
try {
  for (const kit of KITS) {
    for (const motion of MOTIONS) {
      const name = `round${ROUND}-${kit ? 'kitten' : 'cat'}-${motion}`;
      await runBrowser(CHROME, ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--window-size=1920,1090', '--virtual-time-budget=30000', `--screenshot=${OUT}/${name}.png`,
        `http://localhost:${PORT}/tools/verify/cat-slopes.html?motion=${motion}&kit=${kit}&deg=${DEG}`], { stdio: 'ignore', timeout: 240000 });
      console.log('wrote', `${OUT}/${name}.png`);
    }
  }
} finally {
  await server.close();
}
