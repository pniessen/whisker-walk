import * as R from './src/world/roofsplan.js';
import { SPOT_R, SPOT_BODY } from './src/traversal.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop');
const colliders = R.ROOFS_COLLIDERS;

console.log(`SPOT_R=${SPOT_R}, SPOT_BODY=${SPOT_BODY}\n`);

console.log('Checking for colliders near drop spots:');
drops.forEach(d => {
  const nearbyColliders = colliders.filter(c => 
    Math.hypot(c.x - d.x0, c.z - d.z0) < SPOT_R + c.r + SPOT_BODY
  );
  
  if (nearbyColliders.length > 0) {
    console.log(`\nDrop ${d.id}: (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)})`);
    console.log(`  Nearby colliders blocking approach:`);
    nearbyColliders.forEach(c => {
      const dist = Math.hypot(c.x - d.x0, c.z - d.z0);
      console.log(`    ${c.r.toFixed(2)} m radius at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}), distance ${dist.toFixed(2)} m`);
    });
  }
});
