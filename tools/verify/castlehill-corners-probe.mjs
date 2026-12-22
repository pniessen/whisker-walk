// Prints the path gap, nearest collider gap and hill height at candidate spots (a picking aid, not a test).
import * as P from '../../src/world/castlehillplan.js';
const cols = P.castleHillColliders();
const pts = process.argv.slice(2).map((s) => s.split(',').map(Number));
for (const [x, z] of pts) {
  const near = cols.map((c) => ({ d: Math.hypot(x - c.x, z - c.z) - c.r, c })).sort((a, b) => a.d - b.d)[0];
  console.log(x, z, 'pathGap', P.pathGap(x, z).toFixed(2), 'collider gap', near.d.toFixed(2), `(${near.c.x},${near.c.z})`, 'hill', P.hillY(x, z));
}
