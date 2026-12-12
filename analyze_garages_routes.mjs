import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();

console.log('After garages-up climb, cat lands at (11.4, 31.5, GARAGE 2.8)\n');

console.log('Looking for nearby traversal moves:');

const climbs = area.traversal.hops.filter(h => h.kind === 'climb');
const drops = area.traversal.hops.filter(h => h.kind === 'drop');
const leaps = area.traversal.hops.filter(h => h.kind === 'leap');
const crossings = area.traversal.crossings;

const landingPos = { x: 11.4, z: 31.5, y: 2.8 };

// Check climbs (more hops up - shouldn't have any from GARAGE level)
const nearbyCl = climbs.filter(c => {
  const dist = Math.hypot(landingPos.x - c.x0, landingPos.z - c.z0);
  return dist < SPOT_R && Math.abs(c.y0 - landingPos.y) < LEVEL_TOL;
});

// Check drops (hops down)
const nearbyDr = drops.filter(d => {
  const dist = Math.hypot(landingPos.x - d.x0, landingPos.z - d.z0);
  return dist < SPOT_R && Math.abs(d.y0 - landingPos.y) < LEVEL_TOL;
});

// Check leaps (level hops)
const nearbyLp = leaps.filter(l => {
  const dist = Math.hypot(landingPos.x - l.x0, landingPos.z - l.z0);
  return dist < SPOT_R && Math.abs(l.y0 - landingPos.y) < LEVEL_TOL;
});

// Check crossings
const nearbyCr = crossings.filter(c => {
  for (const end of c.ends) {
    const dist = Math.hypot(landingPos.x - end.x, landingPos.z - end.z);
    if (dist < SPOT_R && Math.abs(end.y - landingPos.y) < LEVEL_TOL) return true;
  }
  return false;
});

console.log(`\nClimbs (up): ${nearbyCl.length}`);
nearbyCl.forEach(c => console.log(`  ${c.id}`));

console.log(`\nDrops (down): ${nearbyDr.length}`);
nearbyDr.forEach(d => console.log(`  ${d.id}`));

console.log(`\nLeaps (level): ${nearbyLp.length}`);
nearbyLp.forEach(l => console.log(`  ${l.id}`));

console.log(`\nCrossings: ${nearbyCr.length}`);
nearbyCr.forEach(c => console.log(`  ${c.id}`));

console.log(`\n=> The cat is STUCK at (11.4, 31.5) with NO MOVES available!`);
