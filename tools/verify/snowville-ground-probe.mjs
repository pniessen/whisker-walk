// Prints the painted snow's colour and texture mode at a few world spots (node tools/verify/snowville-ground-probe.mjs x,z x,z ...): checks the recipe without a browser.
import { paintBytes } from '../../src/world/naturegroundpaint.js';
import { SNOWVILLE_GROUND_RECIPE } from '../../src/world/snowvilleground.js';

const box = { minX: -75, maxX: 75, minZ: -75, maxZ: 75 };
const r = paintBytes({ ...SNOWVILLE_GROUND_RECIPE, box });
for (const s of process.argv.slice(2)) {
  const [x, z] = s.split(',').map(Number);
  const i = Math.floor(((x - box.minX) / 150) * r.w), j = Math.floor(((z - box.minZ) / 150) * r.h), o = (j * r.w + i) * 4;
  console.log(s, [...r.data.subarray(o, o + 4)].join(' '));
}
