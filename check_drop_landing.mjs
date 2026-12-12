import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

const testPoints = [
  { name: 'garages roof (11.4, 31.5)', x: 11.4, z: 31.5 },
  { name: 'back yard (11.4, 32.0)', x: 11.4, z: 32.0 },
  { name: 'back yard (11.4, 32.5)', x: 11.4, z: 32.5 },
  { name: 'back yard (11.4, 33.0)', x: 11.4, z: 33.0 },
  { name: 'back yard (11.4, 33.5)', x: 11.4, z: 33.5 },
  { name: 'boundary (11.4, 34.0)', x: 11.4, z: 34.0 },
  { name: 'alley (11.4, 34.5)', x: 11.4, z: 34.5 },
  { name: 'alley (11.4, 35.5)', x: 11.4, z: 35.5 },
];

testPoints.forEach(p => {
  const y = area.ground.y(p.x, p.z);
  console.log(`${p.name}: y = ${y.toFixed(2)}`);
});

console.log('\nDrop constraints:');
console.log(`DROP_REACH = 2.5 m horizontal, DROP_MAX = 3.0 m vertical`);
console.log(`From (11.4, 31.5, 2.8) the landing must be:`);
console.log(`  - Horizontal distance <= 2.5 m: z <= 34.0`);
console.log(`  - At GROUND level (0.0 or close to it)`);
