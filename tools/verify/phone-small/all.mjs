// node all.mjs now,proposal,rec [reef-360x640,...] : the whole matrix, one session after the other (the machine is shared, so no parallel runs). A failed session is tried once more.
import { spawnSync } from 'node:child_process';
const variants = process.argv[2] || 'now,proposal,rec';
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const [w, h] of [[360, 640], [640, 360]]) {
  for (const area of ['reef', 'farm', 'moon', 'neighborhood']) {
    if (only && !only.includes(`${area}-${w}x${h}`)) continue;
    for (let go = 1; go <= 2; go++) {
      const r = spawnSync('node', [new URL('./run.mjs', import.meta.url).pathname, area, String(w), String(h), variants], { stdio: 'inherit' });
      if (r.status === 0) break;
      console.error('FAILED', area, w, h, 'try', go);
    }
  }
}
