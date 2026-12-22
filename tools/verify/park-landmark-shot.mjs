// Photographs the Park's fountain and walk views into tools/verify/park-landmark-and-walls-pics/<before|after>/ (gitignored).
//   node tools/verify/park-landmark-shot.mjs <before|after> [--size 1280x800] [--port 5471]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const arg = (/** @type {string} */ k, /** @type {string} */ d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const which = process.argv[2] === 'after' ? 'after' : 'before';
const PORT = arg('--port', '5471');
const SIZE = arg('--size', '1280x800');
const OUT = resolve(`tools/verify/park-landmark-and-walls-pics/${which}`);
mkdirSync(OUT, { recursive: true });
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  const url = `http://localhost:${PORT}/tools/verify/verify-park.html?gt=1.6&sun=noon&cat=1`;
  const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', OUT, '--shots', 'walk1,walk2,walk3,fclose,fspire,fcat,seat', '--size', SIZE], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('record-page failed');
} finally {
  vite.kill();
}
