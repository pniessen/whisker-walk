// Lists Snowville's firs (a helper for the big-plants pass): node tools/verify/snowville-firs-list.mjs
import * as P from '../../src/world/snowvilleplan.js';
const f = P.scatterFirs();
console.log(f.length, f.filter((k) => !k.rim).length);
for (const k of f.filter((q) => !q.rim)) console.log(k.x.toFixed(1), k.z.toFixed(1), k.s.toFixed(2), k.tiers);
