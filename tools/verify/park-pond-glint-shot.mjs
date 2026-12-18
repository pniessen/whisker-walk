// Photographs the PRK-3 pond and fountain glints, before and after, into tools/verify/park-pond-glint-pics/ (gitignored):
// <size>-<noon|low>-<before|after>/{pond,fountain}.png at 1280x800 and 390x844.
//   node tools/verify/park-pond-glint-shot.mjs [--port 5437]
// Starts its own vite server and stops it at the end. Headless shell only (scripts/chromepath.mjs).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const i = process.argv.indexOf('--port');
const PORT = i > 0 ? process.argv[i + 1] : '5437';
const OUT = resolve('tools/verify/park-pond-glint-pics');
const vite = spawn('node', ['node_modules/vite/bin/vite.js', '--port', PORT, '--strictPort'], { stdio: 'ignore' });
try {
  for (let n = 0; n < 60; n++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const size of ['1280x800', '390x844']) {
    for (const sun of ['noon', 'low']) {
      for (const which of ['before', 'after']) {
        const q = `?glint=${which === 'after' ? 1 : 0}&gt=1.6&sun=${sun}`;
        const dir = `${OUT}/${size}-${sun}-${which}`;
        mkdirSync(dir, { recursive: true });
        const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:${PORT}/tools/verify/verify-park.html${q}`, '--out', dir, '--shots', 'pond,fountain,gpond,gfount', '--size', size], { stdio: 'inherit' });
        if (r.status !== 0) throw new Error(`record-page failed for ${dir}`);
      }
    }
  }
} finally {
  vite.kill();
}
