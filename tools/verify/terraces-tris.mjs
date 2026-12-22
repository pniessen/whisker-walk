// Counts the triangles of Andean Terraces' merged buckets: node tools/verify/terraces-tris.mjs
import { createKit } from '../../src/world/hollowkit.js';
import * as K from '../../src/world/terracesparts.js';
const kit = createKit('t');
K.drawAll(kit, K.terraceMaterials());
let all = 0;
for (const m of kit.meshes()) { const n = m.geometry.attributes.position.count / 3; all += n; console.log(m.name, n); }
console.log('total', all);
