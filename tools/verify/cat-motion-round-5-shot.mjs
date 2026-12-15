// Photographs tools/verify/cat-motion-round-5.html (three 6-frame flat mock-up sheets) into tools/verify/cat-motion-round-5-pics/ (gitignored).
//   node tools/verify/cat-motion-round-5-shot.mjs [--only bunt,listen,nod]      (the page is a static file: no dev server)
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const ONLY = arg('--only', '').split(',').filter(Boolean);
const OUT = resolve('tools/verify/cat-motion-round-5-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(resolve('tools/verify/cat-motion-round-5.html')).href;
for (const m of ['bunt', 'listen', 'nod']) {
  if (ONLY.length && !ONLY.includes(m)) continue;
  const file = OUT + '/strip-' + m + '.png';
  execFileSync(CHROME, ['--headless', '--no-sandbox', '--window-size=1352,640', '--virtual-time-budget=5000', '--screenshot=' + file, PAGE + '?m=' + m], { stdio: 'inherit', timeout: 120000 });
  console.log('wrote', file);
}
