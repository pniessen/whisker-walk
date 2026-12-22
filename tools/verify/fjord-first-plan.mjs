// Prints the first-view plan (where the reed beds and flower patches stand), and the ground near the water's head: node tools/verify/fjord-first-plan.mjs
import { firstPlan } from '../../src/world/fjordfirst.js';
import * as P from '../../src/world/fjordharbourplan.js';
const p = firstPlan();
console.log('reeds', p.reeds.length, JSON.stringify(p.reeds.map((r) => [r.x, r.z])));
console.log('patches', p.patches.length, JSON.stringify(p.patches.map((r) => [r.x, r.z])));
for (const [x, z] of [[17.5, 36], [-17.5, 36], [-17.5, 40], [17.5, 40], [8, 45.5], [-8, 45.5], [8, 46.5]]) console.log(x, z, 'gap', P.pathGap(x, z).toFixed(2), 'y', P.FJORDHARBOUR_GROUND.y(x, z).toFixed(2), 'hw', P.halfWidth(z));
console.log(JSON.stringify(P.PATHS.map((q) => [q.w, q.segs.slice(0, 8)])));
