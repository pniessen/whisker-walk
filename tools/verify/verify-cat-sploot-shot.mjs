// Photographs tools/verify/verify-cat-sploot.html (the real sploot motion, 5 frames, four rows) into tools/verify/cat-sploot-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5443 --strictPort      (first)
//   node tools/verify/verify-cat-sploot-shot.mjs [--base http://localhost:5443] [--dump probe.html]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { runBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5443');
const OUT = resolve('tools/verify/cat-sploot-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const FLAGS = ['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const dump = arg('--dump', '');
const one = arg('--query', ''); // one extra picture: --query '?times=3&views=side,top&breeds=tabby,tabby' --size 1280,800 --name close
if (dump) {
  await runBrowser(CHROME, [...FLAGS, '--virtual-time-budget=20000', '--dump-dom', `${BASE}/tools/verify/${dump}`], { stdio: 'inherit', timeout: 180000 });
} else if (one) {
  mkdirSync(OUT, { recursive: true });
  const name = arg('--name', 'close');
  await runBrowser(CHROME, [...FLAGS, `--window-size=${arg('--size', '1280,800')}`, '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`, `${BASE}/tools/verify/verify-cat-sploot.html${one}`], { stdio: 'inherit', timeout: 180000 });
  console.log('wrote', `${OUT}/${name}.png`);
} else {
  mkdirSync(OUT, { recursive: true });
  for (const [name, query] of [['strip', ''], ['strip-reduced-motion', '?rm=1']]) {
    await runBrowser(CHROME, [...FLAGS, '--window-size=1280,800', '--virtual-time-budget=20000', `--screenshot=${OUT}/${name}.png`,
      `${BASE}/tools/verify/verify-cat-sploot.html${query}`], { stdio: 'inherit', timeout: 180000 });
    console.log('wrote', `${OUT}/${name}.png`);
  }
}
