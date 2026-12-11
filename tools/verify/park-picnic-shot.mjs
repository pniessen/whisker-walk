// Pictures of the Park picnic job's noticing and walk-up, at 960x540 and 390x844, into tools/verify/clarity-park-picnic-pics/ (gitignored).
//   node tools/verify/park-picnic-shot.mjs before|after [path to chrome-headless-shell]
// It starts its own dev server on port 5393 and stops it again. "before" is this page run with origin/main's src/ checked out.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const look = process.argv[2] === 'before' ? 'before' : 'after';
const chrome = process.argv[3] ?? join(homedir(), 'soak/chrome-headless-shell/chrome-headless-shell');
const OUT = resolve('tools/verify/clarity-park-picnic-pics');
mkdirSync(OUT, { recursive: true });
const URL_ = 'http://localhost:5393/tools/verify/park-picnic.html';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5393', '--strictPort'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(URL_)).ok) break; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  for (const size of ['960x540', '390x844']) {
    const dir = join(OUT, `${look}-${size}`);
    const r = spawnSync(process.execPath, ['scripts/record-page.mjs', '--url', URL_, '--size', size, '--out', dir, '--shots', 'far,glimpse,notice,walk,there', '--chrome', chrome], { stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '180000' } });
    console.log(r.status === 0 ? 'ok' : 'FAILED', look, size);
  }
} finally {
  server.kill();
}
