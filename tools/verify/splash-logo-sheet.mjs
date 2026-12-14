// A contact sheet (3 x 2, each picture 640 wide) of six pictures, for looking at one ending's moments side by side (not committed output).
//   node tools/verify/splash-logo-sheet.mjs out.png a.png b.png c.png d.png e.png f.png   (fewer than six: the last is repeated)
import { spawnSync } from 'node:child_process';
import { FFMPEG } from '../../scripts/record-page.mjs';

const [out, ...ins] = process.argv.slice(2);
while (ins.length < 6) ins.push(ins[ins.length - 1]);
const args = ['-y', '-loglevel', 'error'];
for (const f of ins) args.push('-i', f);
const scale = ins.map((_, i) => `[${i}:v]scale=640:-1[s${i}]`).join(';');
const stack = ins.map((_, i) => `[s${i}]`).join('') + 'xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0[o]';
args.push('-filter_complex', `${scale};${stack}`, '-map', '[o]', '-frames:v', '1', out);
const r = spawnSync(FFMPEG, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
