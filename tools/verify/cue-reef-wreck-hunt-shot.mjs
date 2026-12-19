// Pictures for the Reef galleon hunt cue marks (?cues=1 on top, ?cues=0 below): three scenes at two sizes
// (map, clue, X/chest), into tools/verify/cue-reef-wreck-hunt-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5291 --strictPort      (first)
//   node tools/verify/cue-reef-wreck-hunt-shot.mjs [--base http://localhost:5291]
// Headless shell only (scripts/chromepath.mjs): never the installed Chrome.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { FFMPEG } from '../../scripts/record-page.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--base', 'http://localhost:5291');
const OUT = resolve('tools/verify/cue-reef-wreck-hunt-pics');
mkdirSync(OUT, { recursive: true });
const SHOTS = arg('--only', 'map,clue,x').split(',');
const SIZES = [['wide', '1280x800'], ['phone', '390x844']];
const LOOKS = [['on', ''], ['off', '&cues=0']];

const SHEET_ONLY = process.argv.includes('--sheet-only'); // rebuild the sheets from the pictures already taken
for (const shot of SHEET_ONLY ? [] : SHOTS) for (const [sn, size] of SIZES) for (const [ln, q] of LOOKS) {
  const dir = join(OUT, `${shot}-${sn}-${ln}`);
  const r = spawnSync('node', ['scripts/record-page.mjs', '--url', `${BASE}/tools/verify/cue-reef-wreck-hunt.html?shot=${shot}${q}`, '--size', size, '--out', dir, '--shots', shot], { stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '180000' } });
  console.log(r.status === 0 ? 'ok' : 'FAILED', shot, sn, ln);
}
for (const [sn, size] of SIZES) {
  const files = SHOTS.flatMap((s) => ['on', 'off'].map((l) => join(OUT, `${s}-${sn}-${l}`, `${s}.png`))).filter(existsSync);
  if (!files.length) continue;
  const [w, h] = size.split('x').map(Number), sw = Math.round(w / 2), sh = Math.round(h / 2);
  const rows = files.length / 2;
  const inputs = files.flatMap((f) => ['-i', f]);
  const scale = files.map((_, i) => `[${i}:v]scale=${sw}:${sh}[s${i}]`).join(';');
  // one row per scene: left ?cues=1 (on), right ?cues=0 (off)
  const row = (k) => `[s${2 * k}][s${2 * k + 1}]hstack=2[r${k}]`;
  const stack = rows === 1 ? row(0).replace('[r0]', '') : `${Array.from({ length: rows }, (_, k) => row(k)).join(';')};${Array.from({ length: rows }, (_, k) => `[r${k}]`).join('')}vstack=${rows}`;
  const out = join(OUT, `sheet-${sn}.png`);
  const f = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${scale};${stack}`, out], { stdio: 'inherit' });
  console.log(f.status === 0 ? 'sheet' : 'sheet FAILED', out);
}
