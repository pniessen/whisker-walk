// Stage "lighthouseground" of Lighthouse Point (see lighthousestages.js): the nature kit's painted ground (lighthousegroundkit.js: the cove's sand, the plateau's turf, the stones and tufts). A stage of its own
// because the kit's painter and the dressing are about 10 kB gzipped, which would take the story stage over its ceiling. lighthouselife.js calls it through ST.ground when the life is made, which runs after the
// area loader has awaited this stage with the base chunk.
import { ST } from './lighthousestages.js';
import { createLighthouseGround } from './lighthousegroundkit.js';

Object.assign(ST, { ground: Object.freeze({ createLighthouseGround }) });
