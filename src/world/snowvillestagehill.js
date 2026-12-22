// Stage "snowvillehill" of Snowville (see snowvillestages.js): the ski hill (cat ski area, slice 1). Fetched only with ?skihill=1 (src/skihillflag.js), so a walk without the switch never downloads it.
// Its plan (catskiareaplan.js and snowvillehillplan.js), its drawing (the ground, the lodge, the board, the hut, the firs, the ridge) and its small live (the three things that answer a press).
import { ST } from './snowvillestages.js';
import * as H from './snowvillehillplan.js';
import { drawHill, drawHillGround } from './snowvillehillparts.js';
import { createHillLive } from './snowvillehilllive.js';
import { createLiftLive } from './snowvilleliftlive.js';
import { createTrailsLive } from './snowvilletrailslive.js';

Object.assign(ST, {
  hill: Object.freeze({
    bounds: H.HILL_BOUNDS,
    fogFar: H.HILL_FOG_FAR,
    ground: H.createHillGround,
    drawGround: drawHillGround,
    draw: drawHill,
    colliders: H.hillColliders,
    pois: H.hillPois,
    hidesHill: H.hidesHill,
    live: createHillLive,
    trails: createTrailsLive, // the Meadow Way, the Fir Twist and Hop Hill (slices 3 and 4): three signs at the top, skis down each
    lift: createLiftLive, // the chairlift (slice 2): chairs on the cable, the ride up, the way back to the lodge
  }),
});
