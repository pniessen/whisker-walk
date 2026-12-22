import * as P from '../../src/world/savannaplan.js';
const rows = P.ACACIAS.map((a) => ({ ...a, d: P.trailDistance(a.x, a.z) })).sort((a, b) => a.d - b.d).slice(0, 12);
for (const a of rows) console.log(a.x, a.z, a.s, a.d.toFixed(1));
console.log(P.TRAIL_LOOP.filter((_, i) => i % 3 === 0).map((p) => `${p.x},${p.z}`).join(' '));
