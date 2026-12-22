// Prints the River's trees and the colliders near the arrival: node tools/verify/river-undergrowth-probe.mjs
import * as R from '../../src/world/river.js';
const t = R.riverTrees();
for (const k of Object.keys(t)) for (const p of t[k]) if (p.x > -5 && p.z > 12 && p.x < 56) console.log(k, p.x.toFixed(1), p.z.toFixed(1), p.scale.toFixed(2));
