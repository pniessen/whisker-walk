// Joins the pictures of moor-cloudshade-visible.mjs into contact sheets (ffmpeg). node tools/verify/moor-cloudshade-sheet.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const pics = join(dirname(fileURLToPath(import.meta.url)), 'moor-cloudshade-visible-pics');
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const ff = (inputs, filter, out) => {
  const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs.flatMap((i) => ['-i', join(pics, i)]), '-filter_complex', filter, join(pics, out)], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  console.log(out);
};
const p = (size, look, phase, shot) => `${size}-${look}-${phase}/${shot}.png`;

if (process.argv[2] === 'crop') {
  // a detail, before over after: crop=w:h:x:y of the 1280x800 spawn shot, scaled 3x
  const [w, h, x, y] = process.argv.slice(3).map(Number);
  ff([p('1280x800', 'day', 'before', 'spawn'), p('1280x800', 'day', 'after', 'spawn')],
    `[0]crop=${w}:${h}:${x}:${y},scale=${w * 3}:${h * 3}:flags=neighbor[a];[1]crop=${w}:${h}:${x}:${y},scale=${w * 3}:${h * 3}:flags=neighbor[b];[a][b]vstack`, 'crop.png');
  process.exit(0);
}

// sheet-1280x800.png: rows = spawn, open, ridge (day), spawn+ridge (dusk); before | after; then the 3-frame strip
const rows = [['day', 'spawn'], ['day', 'open'], ['day', 'ridge'], ['dusk', 'spawn'], ['dusk', 'ridge']];
const inputs = rows.flatMap(([look, shot]) => [p('1280x800', look, 'before', shot), p('1280x800', look, 'after', shot)]);
const half = (i) => `[${i}]scale=640:400[v${i}]`;
const pairs = rows.map((_, r) => `[v${2 * r}][v${2 * r + 1}]hstack[h${r}]`);
ff(inputs, `${inputs.map((_, i) => half(i)).join(';')};${pairs.join(';')};${rows.map((_, r) => `[h${r}]`).join('')}vstack=inputs=${rows.length}`, 'sheet-1280x800.png');

// strip-1280x800.png: the spawn shot after 0, 25 and 50 seconds, before on top, after below
const t = ['spawn', 'spawn-t25', 'spawn-t50'];
const sin = ['before', 'after'].flatMap((ph) => t.map((s) => p('1280x800', 'day', ph, s)));
ff(sin, `${sin.map((_, i) => `[${i}]scale=640:400[s${i}]`).join(';')};[s0][s1][s2]hstack=inputs=3[a];[s3][s4][s5]hstack=inputs=3[b];[a][b]vstack`, 'strip-1280x800.png');

// sheet-390x844.png: phone, before over after, spawn | open | ridge (day) and spawn (dusk)
const ph = [['day', 'spawn'], ['day', 'open'], ['day', 'ridge'], ['dusk', 'spawn']];
const pin = ['before', 'after'].flatMap((phase) => ph.map(([look, shot]) => p('390x844', look, phase, shot)));
ff(pin, `[0][1][2][3]hstack=inputs=4[a];[4][5][6][7]hstack=inputs=4[b];[a][b]vstack`, 'sheet-390x844.png');
