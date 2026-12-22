// Prints the sand's height on a coarse grid (north up) so the light pass's washes can be put on rises and in hollows.
import * as P from '../../src/world/dunesplan.js';
for (let z = -40; z <= 40; z += 5) {
  let row = String(z).padStart(4) + ' ';
  for (let x = -45; x <= 45; x += 5) row += P.duneY(x, z).toFixed(1).padStart(5);
  console.log(row);
}
