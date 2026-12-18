// Renders the before/after pictures for moor-cloudshade-visible.html into moor-cloudshade-visible-pics/.
// Needs `npm run dev -- --port 5199` running. Usage: node tools/verify/moor-cloudshade-visible.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'moor-cloudshade-visible-pics');
const rec = join(here, '..', '..', 'scripts', 'record-page.mjs');
const base = 'http://localhost:5199/tools/verify/moor-cloudshade-visible.html';
const SIZES = { '1280x800': [1280, 800], '390x844': [390, 844] };
const only = process.argv[2];
for (const [size, [w, h]] of Object.entries(SIZES)) {
  for (const [look, query] of [['day', ''], ['dusk', '&dusk=1']]) {
    for (const [phase, flag] of [['before', '&cloudshade=0'], ['after', '']]) {
      const dir = join(out, `${size}-${look}-${phase}`);
      // the strip (t 0, 25, 50) is for the day look only; the three views go first, in time order
      const shots = look === 'day' ? 'spawn,open,ridge,spawn-t25,spawn-t50' : 'spawn,open,ridge';
      if (only && !dir.includes(only)) continue;
      const r = spawnSync('node', [rec, '--url', `${base}?w=${w}&h=${h}${query}${flag}`, '--out', dir, '--size', size, '--shots', shots], { stdio: 'inherit' });
      if (r.status) process.exit(r.status);
    }
  }
}
