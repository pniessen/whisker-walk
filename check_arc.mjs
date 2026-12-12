import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

console.log('Checking arc path from (12, 32.6, 2.8) to (12, 34.6, 0):');

const takeoff = { x: 12, z: 32.6, y: 2.8 };
const landing = { x: 12, z: 34.6, y: 0 };

for (let t = 0; t <= 1; t += 0.1) {
  const x = takeoff.x + (landing.x - takeoff.x) * t;
  const z = takeoff.z + (landing.z - takeoff.z) * t;
  const groundY = area.ground.y(x, z);
  const arcY = takeoff.y + (landing.y - takeoff.y) * t + 4 * 0.5 * t * (1 - t); // assume apex ~0.5

  console.log(`t=${t.toFixed(1)}: pos (${x.toFixed(1)}, ${z.toFixed(1)}, ${arcY.toFixed(2)}), ground ${groundY.toFixed(2)}, ok=${arcY > groundY - 0.0001 ? 'YES' : 'NO'}`);
}
