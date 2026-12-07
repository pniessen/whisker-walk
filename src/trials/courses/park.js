// THE SURE CLAWS TRIAL IN THE PARK: the seat-wall climb (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// section 2.1, slice 1). Plain data, in the Park's own lazy file (src/trials/places.js). The numbers are the Park's bench, seat
// wall and oak (src/world/park.js, via src/world/trialsteps.js), copied so the chunk does not pull the place in:
// test/trials.slice1.test.js climbs this route with the climb rule over the real perches.
//
// The route, base climbs only (1.6 m a hop at most), without touching the ground once she is up:
//   start on the grass by the bench -> the bench (0.58, hoop 1) -> three stone seats (1.15, 1.72, 2.3: hoops 2, 3, 4). A fourth seat
//   stands 3.15 m on from the last, across a gap wider than a plain hop (2.6 m) and inside the longer reach of Sure Claws (3.2 m), so
//   on a pass the cat reaches across to it at once (the finale).
//
// The clock: a careful adult takes about 12 s (four short climbs and some 8 s waiting on the squirrels). 50 gives a child room.

/** @typedef {import('../../types/trials.js').Course} Course */

import { deepFreeze, HOOP_LIFT, HOOP_R } from '../coursekit.js';

/** @param {number} x @param {number} foot @param {number} z */
const over = (x, foot, z) => ({ x, y: foot + HOOP_LIFT, z, r: HOOP_R });

/** @type {Course} */
export const SURE_CLAWS_PARK = deepFreeze({
  id: 'sure-claws-park',
  skill: 'sure-claws',
  area: 'park',
  start: { x: 2.1, y: 0, z: 25.7 }, // on the grass beside the bench, under a metre from it (a short hop up)
  hoops: [over(3, 0.58, 26), over(4.7, 1.15, 25), over(6.4, 1.72, 26), over(6.5, 2.3, 27.9)],
  seconds: 50,
  floors: [-1, 0, 0, 0],
  hazards: [
    // squirrels on the seat wall, scolding: they burst off the middle seat and the top one when she lands beside them
    { kind: 'flock', id: 'squirrels', at: { x: 6.4, y: 1.72, z: 26.4 }, radius: 1.5, look: 0xa8743c, rhythm: { period: 7, tell: 1, active: 1.2, offset: 2 } },
    { kind: 'flock', id: 'squirrels-top', at: { x: 6.9, y: 2.3, z: 28.3 }, radius: 1.4, look: 0xa8743c, rhythm: { period: 8, tell: 1, active: 1.2, offset: 6 } },
  ],
  finale: { perch: { x: 9.65, z: 27.9, y: 2.9 } },
});

// THE LONG ZOOMIES TRIAL (slice 2): the squirrel race. The long gravel walk from the south gate to the fountain (src/world/park.js
// PARK_PATHS[0], x 0 from z 48 to z 20), four hoops down it, and a squirrel that runs the same stretch in the clock's time: she
// beats the squirrel if she beats the clock, and only the clock can fail her (rule `clock`). A jogger's bell rings and he crosses
// the path in front of her, as dressing. The key is weak (decision D2): she can now outrun the squirrel on any walk.
//
// The clock: 17 m from the first hoop's start to the last, at a walking pace of 3.2 m/s or so, is about 6 s; 8 is tight and fair.
/** @type {Course} */
export const LONG_ZOOMIES_PARK = deepFreeze({
  id: 'long-zoomies-park',
  skill: 'long-zoomies',
  area: 'park',
  rule: 'clock',
  start: { x: 0, y: 0, z: 42.5 }, // on the walk, 2.5 m up from the gate's spawn
  hoops: [over(0, 0, 38), over(0, 0, 33), over(0, 0, 29), over(0, 0, 25)],
  seconds: 8,
  floors: [-1, -1, -1, -1], // not used: only the ground rule reads them
  hazards: [
    { kind: 'racer', id: 'squirrel', at: { x: -1.4, y: 0, z: 42 }, to: { x: -1.4, y: 0, z: 24 }, radius: 0, rhythm: { period: 8, tell: 0, active: 0, offset: 0 } },
    { kind: 'crosser', id: 'jogger', at: { x: -7, y: 0, z: 31 }, to: { x: 7, y: 0, z: 31 }, radius: 0, rhythm: { period: 9, tell: 1.2, active: 2.5, offset: 3 } },
  ],
  finale: { run: { x: 3.3, z: 23.4 } }, // a burst of zoomies past the last hoop, round the fountain's edge
  // Every walk a squirrel dashes past her down the long walk and wins; the badge floats over the walk where it starts.
  want: { at: { x: 0, y: 0, z: 40 }, radius: 3.2, badge: { x: 0.8, y: 1.9, z: 35 }, motion: 'dash', to: { x: -1.4, y: 0, z: 22 } },
});

export const COURSES = Object.freeze([SURE_CLAWS_PARK, LONG_ZOOMIES_PARK]);
