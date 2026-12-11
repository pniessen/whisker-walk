// Pictures for the cue marks' limits (owner 2026-12-10): before (origin/main, served from a second checkout) against after (this branch),
// into tools/verify/cue-limits-pics/ (gitignored). Both servers need this folder's cue-limits.html.
//   node node_modules/vite/bin/vite.js --port 5391 --strictPort            (here: after)
//   the same in a checkout of origin/main with --port 5392                 (before)
//   node tools/verify/cue-limits-shot.mjs [--only market,seaside]
// Headless shell only (scripts/chromepath.mjs): never the installed Chrome.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { FFMPEG } from '../../scripts/record-page.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = resolve('tools/verify/cue-limits-pics');
mkdirSync(OUT, { recursive: true });
const SHOTS = arg('--only', 'market,lighthouse,seaside').split(',');
const LOOKS = [['before', 'http://localhost:5392'], ['after', 'http://localhost:5391']];

for (const shot of SHOTS) {
  const files = [];
  for (const [look, base] of LOOKS) {
    const dir = join(OUT, `${shot}-${look}`);
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `${base}/tools/verify/cue-limits.html?shot=${shot}`, '--size', '1280x800', '--out', dir, '--shots', shot], { stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '180000' } });
    console.log(r.status === 0 ? 'ok' : 'FAILED', shot, look);
    if (existsSync(join(dir, `${shot}.png`))) files.push(join(dir, `${shot}.png`));
  }
  if (files.length === 2) spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', files[0], '-i', files[1], '-filter_complex', '[0:v]scale=640:400[a];[1:v]scale=640:400[b];[a][b]hstack=2', join(OUT, `${shot}-sheet.png`)], { stdio: 'inherit' });
}
