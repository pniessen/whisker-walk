// Photographs the Park's water and weather pass, before and after, into tools/verify/park-water-and-weather-pics/{before,after}/ (gitignored),
// the same file names in both: <size>-<view>.png for the views below.
//   node tools/verify/park-water-weather-shot.mjs [--port 5438] [--sizes 1280x800,390x844] [--only before|after]
// Starts its own vite server and stops it at the end. Headless shell only (scripts/chromepath.mjs).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, renameSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = arg('--port', '5438');
const SIZES = arg('--sizes', '1280x800,390x844').split(',');
const ONLY = arg('--only', '');
const OUT = resolve('tools/verify/park-water-and-weather-r2-pics');
const VIEWS = 'wpath1,wpath2,wpath3,wclose,wcat';
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const which of ['before', 'after']) {
    if (ONLY && ONLY !== which) continue;
    for (const size of SIZES) {
      const tmp = `${OUT}/tmp-${which}-${size}`;
      mkdirSync(tmp, { recursive: true });
      const q = `?water=${which === 'after' ? 1 : 0}&glint=1&gt=1.6&sun=noon&wt=7`;
      const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:${PORT}/tools/verify/verify-park.html${q}`, '--out', tmp, '--shots', VIEWS, '--size', size], { stdio: 'inherit' });
      if (r.status !== 0) throw new Error(`record-page failed for ${tmp}`);
      mkdirSync(`${OUT}/${which}`, { recursive: true });
      for (const f of readdirSync(tmp)) renameSync(`${tmp}/${f}`, `${OUT}/${which}/${size}-${f}`);
    }
  }
} finally {
  vite.kill();
}
