import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

const testPoints = [
  { name: 'garages roof (11.4, 31.5)', x: 11.4, z: 31.5 },
  { name: 'alley (11.4, 33.5)', x: 11.4, z: 33.5 },
  { name: 'alley (11.4, 34.5)', x: 11.4, z: 34.5 },
  { name: 'alley (11.4, 35.5)', x: 11.4, z: 35.5 },
  { name: 'alley (11.4, 40)', x: 11.4, z: 40 },
];

testPoints.forEach(p => {
  const y = area.ground.y(p.x, p.z);
  console.log(`${p.name}: y = ${y.toFixed(2)}`);
});
