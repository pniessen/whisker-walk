// node startb.mjs : the walk-start moment only, for the "option B" variant (CSS plus a one-sentence card), in every place and both sizes
import { spawnSync } from 'node:child_process';
for (const [w, h] of [[360, 640], [640, 360]]) {
  for (const area of ['neighborhood', 'farm', 'reef']) {
    for (let go = 1; go <= 2; go++) {
      const r = spawnSync('node', [new URL('./run.mjs', import.meta.url).pathname, area, String(w), String(h), 'now,rec,recB', 'start-only'], { stdio: 'inherit' });
      if (r.status === 0) break;
    }
  }
}
