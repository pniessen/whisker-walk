import * as R from './src/world/roofsplan.js';
import { SPOT_R } from './src/traversal.js';
import { LEVEL_TOL } from './src/ground.js';

const area = R.roofsArea();
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

// Find drops on OUTRIGGER level (5.1)
const outriggerDrops = drops.filter(d => Math.abs(d.y0 - R.LEVELS.OUTRIGGER) < LEVEL_TOL);

console.log(`Drops FROM OUTRIGGER level (${R.LEVELS.OUTRIGGER}): ${outriggerDrops.length}`);
outriggerDrops.forEach(d => {
  console.log(`  ${d.id}: (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}) -> (${d.x1.toFixed(1)}, ${d.z1.toFixed(1)})`);
});

console.log('\nOutrigger blocks (roofs cat can climb to):');
const outriggers = R.BLOCKS.filter(b => b.id.startsWith('out-'));
outriggers.forEach(o => {
  console.log(`  ${o.id}: x ${o.x0.toFixed(1)}..${o.x1.toFixed(1)}, z ${o.z0.toFixed(1)}..${o.z1.toFixed(1)}`);
});
