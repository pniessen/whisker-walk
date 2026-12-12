import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop' && h.id.includes('garage'));
const garagesClimb = area.traversal.hops.find(h => h.id === 'garages-up');

console.log('Garages climb:');
console.log(`  Landing at (${garagesClimb.x1.toFixed(1)}, ${garagesClimb.z1.toFixed(1)}, ${garagesClimb.y1.toFixed(2)})`);

console.log('\nGarages-related drops:');
drops.forEach(d => {
  const groundAtTakeoff = area.ground.y(d.x0, d.z0);
  const dist = Math.hypot(garagesClimb.x1 - d.x0, garagesClimb.z1 - d.z0);
  const levelDiff = Math.abs(d.y0 - garagesClimb.y1);

  console.log(`  ${d.id}: take-off (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}, expected ${d.y0.toFixed(2)}, actual ${groundAtTakeoff.toFixed(2)})`);
  console.log(`    Distance from climb landing: ${dist.toFixed(2)}m (need ${SPOT_R}m), level diff: ${levelDiff.toFixed(3)} (need ${LEVEL_TOL})`);
  console.log(`    Reachable: ${dist <= SPOT_R && levelDiff <= LEVEL_TOL ? 'YES' : 'NO'}`);
});
