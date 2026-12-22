import * as W from '../../src/world/canyonwildplan.js';
import * as P from '../../src/world/canyonplan.js';
console.log(JSON.stringify({ hyrax: W.hyraxSpots(), agama: W.agamaSpots() }, null, 1));
console.log('rocks', JSON.stringify(P.canyonRocks().map((r) => [r.x, r.z, r.s])));
