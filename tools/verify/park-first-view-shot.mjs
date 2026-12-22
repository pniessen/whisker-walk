// Photographs the Park first-view pass into tools/verify/park-first-view-pics/<before|after>/ (gitignored).
//   node tools/verify/park-first-view-shot.mjs before|after [--port 5441]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const which = process.argv[2] === 'before' ? 'before' : 'after';
const i = process.argv.indexOf('--port');
const PORT = i > 0 ? process.argv[i + 1] : '5441';
const OUT = resolve('tools/verify/park-first-view-pics', which);
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const size of ['1280x800', '390x844']) {
    const dir = `${OUT}/${size}`;
    mkdirSync(dir, { recursive: true });
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:${PORT}/tools/verify/verify-park.html?gt=1.6&sun=noon`, '--out', dir, '--shots', 'first1,first2,first3,firstw,firstc', '--size', size], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`record-page failed for ${dir}`);
  }
} finally {
  vite.kill();
}
