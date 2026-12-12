import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

console.log(`SPOT_R=${SPOT_R}, LEVEL_TOL=${LEVEL_TOL}\n`);

console.log('Checking if drops are findable from their landing spots:');
drops.forEach(d => {
  const groundAtLanding = area.ground.y(d.x1, d.z1);
  const isReachable = Math.hypot(d.x1 - d.x0, d.z1 - d.z0) <= SPOT_R && Math.abs(groundAtLanding - d.y1) <= LEVEL_TOL;
  
  if (!isReachable) {
    console.log(`PROBLEM: Drop ${d.id}: landing (${d.x1.toFixed(1)}, ${d.z1.toFixed(1)}) to take-off (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}), dist=${Math.hypot(d.x1 - d.x0, d.z1 - d.z0).toFixed(2)} (max ${SPOT_R}), level diff=${Math.abs(groundAtLanding - d.y1).toFixed(3)} (max ${LEVEL_TOL})`);
  }
});

// Also check which roof corners don't have nearby drops
console.log('\n\nFlat roofs and their edges:');
const flatRoofs = R.BLOCKS.filter(b => b.kind === 'flat' && b.y === R.LEVELS.FLAT);
flatRoofs.forEach(roof => {
  console.log(`\n${roof.id} (${roof.y}): x ${roof.x0.toFixed(1)}..${roof.x1.toFixed(1)}, z ${roof.z0.toFixed(1)}..${roof.z1.toFixed(1)}`);
  
  // Check the edge points
  const edges = [
    { name: 'south edge', x: (roof.x0 + roof.x1) / 2, z: roof.z0 },
    { name: 'north edge', x: (roof.x0 + roof.x1) / 2, z: roof.z1 },
    { name: 'west edge', x: roof.x0, z: (roof.z0 + roof.z1) / 2 },
    { name: 'east edge', x: roof.x1, z: (roof.z0 + roof.z1) / 2 },
  ];
  
  edges.forEach(edge => {
    const nearbyDrops = drops.filter(d => 
      Math.hypot(d.x0 - edge.x, d.z0 - edge.z) <= SPOT_R &&
      Math.abs(area.ground.y(edge.x, edge.z) - d.y0) <= LEVEL_TOL
    );
    
    if (nearbyDrops.length === 0) {
      console.log(`  ${edge.name} (${edge.x.toFixed(1)}, ${edge.z.toFixed(1)}): NO NEARBY DROP`);
    } else {
      console.log(`  ${edge.name}: ${nearbyDrops.map(d => d.id).join(', ')}`);
    }
  });
});
