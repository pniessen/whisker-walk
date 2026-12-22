// Photographs the PRK-5 drifting leaves, before (no leaves) and after, into tools/verify/park-leaves-pics/ (gitignored):
// <tag>/<size>-<before|after>/{leafwide,leafclose,leafunder}.png at 1280x800 and 390x844.
//   node tools/verify/park-leaves-shot.mjs [--port 5438] [--tag r1]
// Starts its own vite server and stops it at the end.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = arg('--port', '5438');
const TAG = arg('--tag', 'r1');
const SIZES = arg('--sizes', '1280x800,390x844').split(',');
const WHICH = arg('--which', 'before,after').split(',');
const OUT = resolve('tools/verify/park-leaves-pics', TAG);
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const size of SIZES) {
    for (const which of WHICH) {
      const q = `?leaves=${which === 'after' ? 1 : 0}&lt=6&sun=noon&leaf=${arg('--leaf', '0')}&cat=${arg('--cat', '0')}&lit=${arg('--lit', '0')}`;
      const dir = `${OUT}/${size}-${which}`;
      mkdirSync(dir, { recursive: true });
      const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:${PORT}/tools/verify/verify-park.html${q}`, '--out', dir, '--shots', arg('--shots', 'leafwide,leafclose,leafunder'), '--size', size], { stdio: 'inherit' });
      if (r.status !== 0) throw new Error(`record-page failed for ${dir}`);
    }
  }
} finally {
  vite.kill();
}
