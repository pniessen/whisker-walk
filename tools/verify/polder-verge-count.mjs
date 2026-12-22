// Counts the verge's plants and the triangles drawn at once at a few cat spots (npx vite-node tools/verify/polder-verge-count.mjs).
import { createPolderVerge } from '../../src/world/polderverge.js';

const v = createPolderVerge({});
console.log('placed', v.parts.grass.stats.count, v.parts.parsley.stats.count, 'each', v.parts.grass.stats.trianglesEach, v.parts.parsley.stats.trianglesEach);
let worst = 0;
for (const [x, z] of [[50, 44], [50, 36], [50, 30], [50, 20], [50, 10], [50, 0], [50, -8], [48, -15], [40, -15], [30, -15], [20, -15], [30, 22]]) {
  v.update(0, { x, z });
  const n = (/** @type {any} */ p) => /** @type {any} */ (p.object.children[0]).count;
  worst = Math.max(worst, v.drawnTriangles());
  console.log(x, z, n(v.parts.grass), n(v.parts.parsley), v.drawnTriangles());
}
console.log('worst', worst);
