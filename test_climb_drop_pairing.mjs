import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();

const climbs = area.traversal.hops.filter(h => h.kind === 'climb');
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

console.log('After climbing to a roof, can the cat immediately find a drop on that same roof?\n');

climbs.forEach(c => {
  // After this climb, the cat lands at (c.x1, c.z1, c.y1)
  const nearbyDrops = drops.filter(d =>
    Math.hypot(c.x1 - d.x0, c.z1 - d.z0) <= SPOT_R &&
    Math.abs(c.y1 - d.y0) <= LEVEL_TOL
  );

  if (nearbyDrops.length === 0) {
    console.log(`STUCK: After climb ${c.id}, cat lands at (${c.x1.toFixed(1)}, ${c.z1.toFixed(1)}, ${c.y1.toFixed(1)}). No nearby drop within ${SPOT_R}m.`);

    // Find which drops ARE on this roof level
    const dropsOnSameLevel = drops.filter(d => Math.abs(c.y1 - d.y0) <= LEVEL_TOL);
    if (dropsOnSameLevel.length > 0) {
      dropsOnSameLevel.forEach(d => {
        const dist = Math.hypot(c.x1 - d.x0, c.z1 - d.z0);
        console.log(`    Available drop ${d.id} at (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}), distance ${dist.toFixed(2)}m (need ${SPOT_R}m)`);
      });
    }
  }
});
