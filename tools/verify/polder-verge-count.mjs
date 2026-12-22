// Counts the verge's plants and the triangles drawn at once at a few cat spots (npx vite-node tools/verify/polder-verge-count.mjs).
import { createPolderVerge } from '../../src/world/polderverge.js';

const v = createPolderVerge({});
console.log('placed', v.parts.grass.stats.count, v.parts.parsley.stats.count, 'each', v.parts.grass.stats.trianglesEach, v.parts.parsley.stats.trianglesEach);
let worst = 0;
const spots = []; for (let z = 45; z >= -16; z -= 1) spots.push([50, z]); for (let x = 50; x >= 14; x -= 1) spots.push([x, -15]); for (let z = 44; z >= 17; z -= 1) spots.push([47, z]);
for (const [x, z] of spots) {
  v.update(0, { x, z });
  const n = (/** @type {any} */ p) => /** @type {any} */ (p.object.children[0]).count;
  worst = Math.max(worst, v.drawnTriangles());
}
console.log('worst', worst);
