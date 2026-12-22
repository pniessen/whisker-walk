// Prints a map of the lawn beside the first track and the lane: '#' path (with its edge), 'r' a lavender row, '.' free: node tools/verify/lavender-nature-corners-grid.mjs x0 x1 z0 z1
import * as P from '../../src/world/lavenderplan.js';
import { onRow } from '../../src/world/lavenderfirst.js';

const [x0, x1, z0, z1] = process.argv.slice(2).map(Number), ground = P.createLavenderGround(), sol = P.lavenderColliders();
for (let z = z0; z <= z1; z += 0.5) {
  let line = `${String(z).padStart(5)} `;
  for (let x = x0; x <= x1; x += 0.5) line += P.pathGap(x, z) < 0.6 ? '#' : onRow(x, z, ground, sol) ? 'r' : '.';
  console.log(line);
}
console.log(`x from ${x0} to ${x1}, a column is 0.5 m`);
