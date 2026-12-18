// Photographs the PRK-4 picnic scene, before and after, into tools/verify/park-picnic-pics/ (gitignored):
// <size>-<noon|low>-<before|after>/{picnic,path}.png at 1280x800 and 390x844.
//
// The picnic is folded into the parkBeauty mesh by park.js (picnicParts()): to take "before" shots,
// check out the pre-fold commit (its picnic is its own mesh); "after" shots are the current tree.
//
//   node tools/verify/park-picnic-shot.mjs [--port 5438]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const i = process.argv.indexOf('--port');
const PORT = i > 0 ? process.argv[i + 1] : '5438';
const OUT = resolve('tools/verify/park-picnic-pics');
console.log('Starting Vite server on port', PORT);
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log('Capturing picnic scene shots...');
  for (const size of ['1280x800', '390x844']) {
    for (const sun of ['noon', 'low']) {
      const q = `?gt=1.6&sun=${sun}`;
      const dir = `${OUT}/${size}-${sun}`;
      mkdirSync(dir, { recursive: true });
      console.log(`  ${size} ${sun}...`);
      const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:${PORT}/tools/verify/verify-park.html${q}`, '--out', dir, '--shots', 'picnic,path', '--size', size], { stdio: 'inherit' });
      if (r.status !== 0) throw new Error(`record-page failed for ${dir}`);
    }
  }
  console.log('Done. Output in', OUT);
} finally {
  vite.kill();
}
