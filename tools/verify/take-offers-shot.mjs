// Pictures for "I can't pick this up" (owner 2026-12-10): before (origin/main, served from a second checkout) against after (this branch),
// into tools/verify/take-offers-pics/ (gitignored). Both servers need this folder's take-offers.html.
//   node node_modules/vite/bin/vite.js --port 5491 --strictPort            (here: after)
//   the same in a checkout of origin/main with --port 5492                 (before)
//   node tools/verify/take-offers-shot.mjs [--only blocked,free] [--after-only]
// Headless shell only (scripts/chromepath.mjs): never the installed Chrome.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { FFMPEG } from '../../scripts/record-page.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = resolve('tools/verify/take-offers-pics');
mkdirSync(OUT, { recursive: true });
const SHOTS = arg('--only', 'blocked,free').split(',');
const LOOKS = [['before', 'http://localhost:5492'], ['after', 'http://localhost:5491']].filter(([look]) => !process.argv.includes('--after-only') || look === 'after');

for (const shot of SHOTS) {
  const files = [];
  for (const [look, base] of LOOKS) {
    const dir = join(OUT, `${shot}-${look}`);
    const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `${base}/tools/verify/take-offers.html?shot=${shot}`, '--size', '1280x800', '--out', dir, '--shots', shot], { stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '180000' } });
    console.log(r.status === 0 ? 'ok' : 'FAILED', shot, look);
    if (existsSync(join(dir, `${shot}.png`))) files.push(join(dir, `${shot}.png`));
  }
  if (files.length === 2) spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', files[0], '-i', files[1], '-filter_complex', '[0:v]scale=640:400[a];[1:v]scale=640:400[b];[a][b]hstack=2', join(OUT, `${shot}-before-after.png`)]);
}
