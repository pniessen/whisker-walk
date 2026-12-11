// Photographs tools/verify/verify-roofs-clock.html into tools/verify/roofs-clock-pics/<label>-<evening s>/ (gitignored): the Rooftops'
// clock faces, lamps and the wall under the tower's deck, at sunset, dusk and night.
//   node node_modules/vite/bin/vite.js --port 5483 --strictPort      (first)
//   node tools/verify/roofs-clock-shots.mjs <label>
import { spawnSync } from 'node:child_process';

const label = process.argv[2] || 'now';
const SHOTS = 'face,side,flush,far,alley,card,town,lamp,under,corner,behind';
for (const t of [0, 120, 240]) {
  const url = `http://localhost:5483/tools/verify/verify-roofs-clock.html?evening=${t}`;
  const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', `tools/verify/roofs-clock-pics/${label}-${t}`, '--shots', SHOTS, '--size', '800x560'], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(1);
}
