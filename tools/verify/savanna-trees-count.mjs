// Counts the acacias' triangles (new full, new LOW, main's old) for the PR text: node tools/verify/savanna-trees-count.mjs
import * as P from '../../src/world/savannaplan.js';
import * as K from '../../src/world/savannakit.js';
import { drawAcacia } from '../../src/world/savannatrees.js';

const tris = (/** @type {import('../../src/world/savannakit.js').Kit} */ kit) => kit.meshes().reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
const M = K.savannaMaterials();
let hi = 0, lo = 0, old = 0;
for (const a of P.ACACIAS) {
  const k1 = K.createKit('t'), k2 = K.createKit('t'), k3 = K.createKit('t');
  drawAcacia(k1, M, a.x, a.z, a.s, false); drawAcacia(k2, M, a.x, a.z, a.s, true); K.acacia(k3, M, a.x, a.z, a.s);
  hi += tris(k1); lo += tris(k2); old += tris(k3);
}
console.log(JSON.stringify({ trees: P.ACACIAS.length, high: hi, low: lo, old, netHigh: hi - old, netLow: lo - old }));
