// Prints, per shape, the lowest height of the crown's leaf triangles (above the trunk), at scale 1.
import { villageCrown } from '../../src/world/cenotecrowns.js';
for (const [rung, near] of [['high', 5], ['low', 5], ['lite', 5]]) {
  const g = villageCrown(0, 0, 0, 0x6a8a3a, rung, near), p = g.getAttribute('position'), c = g.getAttribute('color');
  const ys = []; for (let i = 0; i < p.count; i++) ys.push([p.getY(i), p.getX(i), p.getZ(i), c.getX(i), c.getY(i), c.getZ(i)]);
  const green = ys.filter((v) => v[4] > v[3] * 1.05 && v[4] > v[5]); // greener than bark
  console.log(rung, 'all min', Math.min(...ys.map((v) => v[0])).toFixed(2), 'leaf min', Math.min(...green.map((v) => v[0])).toFixed(2), 'max', Math.max(...ys.map((v) => v[0])).toFixed(2));
}
