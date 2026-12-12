import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

console.log('Shed roof area: x 12-17, z 29-34, should be at SHED level', R.LEVELS.SHED);
const testPoints = [
  { name: 'garages (11.4, 31.5)', x: 11.4, z: 31.5 },
  { name: 'shed edge near garages (14.5, 31.5)', x: 14.5, z: 31.5 },
  { name: 'shed roof edge (14.5, 29)', x: 14.5, z: 29 },
  { name: 'shed roof edge (14.5, 29.5)', x: 14.5, z: 29.5 },
  { name: 'shed roof edge (14.5, 30)', x: 14.5, z: 30 },
  { name: 'shed roof center (14.5, 31.5)', x: 14.5, z: 31.5 },
];

testPoints.forEach(p => {
  const y = area.ground.y(p.x, p.z);
  console.log(`${p.name}: y = ${y.toFixed(2)}`);
});
