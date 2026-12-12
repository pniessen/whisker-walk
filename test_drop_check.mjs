import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

// Check for climb-up / drop symmetry
const climbs = area.traversal.hops.filter(h => h.kind === 'climb');
const drops = area.traversal.hops.filter(h => h.kind === 'drop');

console.log('Climbs:', climbs.length);
climbs.forEach(c => console.log(`  ${c.id}: (${c.x0.toFixed(1)}, ${c.z0.toFixed(1)}) -> (${c.x1.toFixed(1)}, ${c.z1.toFixed(1)}), dy=${c.dy.toFixed(2)}`));

console.log('\nDrops:', drops.length);
drops.forEach(d => console.log(`  ${d.id}: (${d.x0.toFixed(1)}, ${d.z0.toFixed(1)}) -> (${d.x1.toFixed(1)}, ${d.z1.toFixed(1)}), dy=${d.dy.toFixed(2)}`));

// Check if for each climb there's a corresponding drop nearby
console.log('\n\nChecking symmetry:');
climbs.forEach(c => {
  const mirrorDrops = drops.filter(d => 
    Math.hypot(c.x0 - d.x1, c.z0 - d.z1) < 0.5 &&  
    Math.hypot(c.x1 - d.x0, c.z1 - d.z0) < 0.5
  );
  if (mirrorDrops.length === 0) {
    console.log(`ASYMMETRIC: Climb ${c.id} has no mirror drop`);
  } else {
    console.log(`OK: Climb ${c.id} -> ${mirrorDrops.map(d => d.id).join(', ')}`);
  }
});
