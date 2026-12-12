import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();
const climbs = area.traversal.hops.filter(h => h.kind === 'climb');
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

// Find climbs that land on FLAT roofs (level 6.6)
const flatClimbs = climbs.filter(c => Math.abs(c.y1 - R.LEVELS.FLAT) < LEVEL_TOL);

console.log(`Climbs to FLAT roofs (level ${R.LEVELS.FLAT}): ${flatClimbs.length}\n`);

flatClimbs.forEach(c => {
  const nearbyDrops = drops.filter(d => 
    Math.hypot(c.x1 - d.x0, c.z1 - d.z0) <= SPOT_R &&
    Math.abs(c.y1 - d.y0) <= LEVEL_TOL
  );
  
  if (nearbyDrops.length === 0) {
    console.log(`STUCK: Climb ${c.id} lands at (${c.x1.toFixed(1)}, ${c.z1.toFixed(1)}, ${c.y1.toFixed(1)}). NO DROPS within ${SPOT_R}m!`);
  } else {
    console.log(`OK: Climb ${c.id} -> drops ${nearbyDrops.map(d => d.id).join(', ')}`);
  }
});
