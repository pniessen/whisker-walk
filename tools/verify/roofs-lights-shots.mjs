// Photographs tools/verify/verify-roofs-lights.html into tools/verify/roofs-lights-pics/ (gitignored): the Rooftops' string lights (ROF-4)
// before (?nolights) and after, at three evening times, in a wide and a close view, plus the wide view at phone size at dusk.
//   node node_modules/vite/bin/vite.js --port 5447 --strictPort      (first)
//   node tools/verify/roofs-lights-shots.mjs [--base http://localhost:5447]
// Headless shell only (scripts/record-page.mjs picks it): never the installed Chrome.
import { spawnSync } from 'node:child_process';
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const i = process.argv.indexOf('--base');
const BASE = i > 0 ? process.argv[i + 1] : 'http://localhost:5447';
const OUT = resolve('tools/verify/roofs-lights-pics');
mkdirSync(OUT, { recursive: true });
const VIEWS = {
  wide: { cam: '9,7.5,28,9,9.2,6', size: '1280x800' },
  close: { cam: '7.5,10.4,15,7.5,9.2,6.7', size: '1280x800' },
  phone: { cam: '9,7.5,22,9,9.2,6', size: '390x844' },
};
// the Rooftops are always evening: 0 s is sunset (the day look: bulbs dull), 120 s dusk, 240 s night (full glow)
const SHOTS = [
  ...['wide', 'close'].flatMap((v) => [0, 120, 240].map((t) => [v, t])),
  ['phone', 120],
];
for (const [view, t] of SHOTS) {
  for (const which of ['before', 'after']) {
    const { cam, size } = VIEWS[view];
    const url = `${BASE}/tools/verify/verify-roofs-lights.html?area=roofs&evening=${t}&bare&size=${size}&cam=${cam}${which === 'before' ? '&nolights' : ''}`;
    const tmp = resolve(OUT, 'tmp');
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', tmp, '--shots', 'view', '--size', size], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`shot failed: ${view} ${t} ${which}`);
    renameSync(resolve(tmp, 'view.png'), resolve(OUT, `${view}-t${String(t).padStart(3, '0')}-${which}.png`));
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.log('wrote', OUT);
