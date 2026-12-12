import * as R from './src/world/roofsplan.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

console.log('Checking if drop take-off spots are actually ON their roofs:');
drops.forEach(d => {
  const groundAtTakeoff = area.ground.y(d.x0, d.z0);
  const isOnLevel = Math.abs(groundAtTakeoff - d.y0) <= LEVEL_TOL;
  
  if (!isOnLevel) {
    console.log(`PROBLEM: Drop ${d.id}: take-off (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}) expects height ${d.y0.toFixed(2)}, actual ground ${groundAtTakeoff.toFixed(2)}, diff ${Math.abs(groundAtTakeoff - d.y0).toFixed(3)}`);
  }
});

console.log('\n\nChecking if drop landing spots are actually ON their roofs:');
drops.forEach(d => {
  const groundAtLanding = area.ground.y(d.x1, d.z1);
  const isOnLevel = Math.abs(groundAtLanding - d.y1) <= LEVEL_TOL;
  
  if (!isOnLevel) {
    console.log(`PROBLEM: Drop ${d.id}: landing (${d.x1.toFixed(1)}, ${d.z1.toFixed(1)}) expects height ${d.y1.toFixed(2)}, actual ground ${groundAtLanding.toFixed(2)}, diff ${Math.abs(groundAtLanding - d.y1).toFixed(3)}`);
  }
});
