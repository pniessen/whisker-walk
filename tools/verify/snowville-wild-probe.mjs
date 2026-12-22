// Prints which candidate spots for Snowville's wild animals are free (probe for the animals pass; no pictures).
import * as P from '../../src/world/snowvilleplan.js';

const firs = P.scatterFirs().filter((k) => !k.rim).map((k) => [k.x, k.z, 0.42 * k.s + 0.3]);
const rocks = P.scatterRocks().map((k) => [k.x, k.z, k.s * 0.9 + 0.3]);
const lamps = P.LAMPS.map((l) => [l.x, l.z, 0.8]);
const free = (x, z) => P.clearOf(x, z, 0.6) && ![...firs, ...rocks, ...lamps, [P.SNOWMAN.x, P.SNOWMAN.z, 1.4], [P.BOARD.x, P.BOARD.z, 1.4]].some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);
const out = [];
for (let z = 30; z >= -30; z -= 2) for (let x = -34; x <= 34; x += 2) if (free(x, z)) out.push(`${x},${z}`);
console.log(out.join(' '));
console.log('firs', firs.map((f) => `${f[0].toFixed(1)},${f[1].toFixed(1)}`).join(' '));
console.log('rocks', rocks.map((f) => `${f[0].toFixed(1)},${f[1].toFixed(1)}`).join(' '));
