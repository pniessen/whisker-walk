// THE FENCE RUNNER TRIAL ON THE FARM: the paddock fence (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1,
// slice 2: the last trial and the hardest). Plain data, in the Farm's own lazy file (src/trials/places.js). The numbers are the
// posts along the goat paddock's outer north fence (src/world/farm.js, via src/world/trialsteps.js), copied so the chunk does not pull the
// place in: test/trials.slice2.test.js climbs this route with the climb rule over the real perches.
//
// The route, base climbs only, without touching the ground once she is up: start on the grass outside the paddock's north-east corner -> four
// fence posts a stride apart, level, at 1.2 m (hoops 1 to 4). A fifth post stands 5 m on from the last, level with it, with an egg on
// it: out of a plain hop (2.6 m) and inside Fence Runner's level dash (6 m), so on a pass the cat dashes across to it at once.
//
// The clock: a careful adult takes about 14 s (four short climbs and some 8 s waiting on the goat and the hens). 45 gives a child room.

/** @typedef {import('../../types/trials.js').Course} Course */

import { deepFreeze, HOOP_LIFT, HOOP_R } from '../coursekit.js';

/** @param {number} x @param {number} foot @param {number} z */
const over = (x, foot, z) => ({ x, y: foot + HOOP_LIFT, z, r: HOOP_R });

/** @type {Course} */
export const FENCE_RUNNER_FARM = deepFreeze({
  id: 'fence-runner-farm',
  skill: 'fence-runner',
  area: 'farm',
  start: { x: -23.8, y: 0, z: -17.5 }, // on the grass outside the paddock fence's north-east corner, a metre from the first post
  hoops: [over(-25.2, 1.2, -17.5), over(-27.1, 1.2, -17.5), over(-29, 1.2, -17.5), over(-30.9, 1.2, -17.5)],
  seconds: 45,
  floors: [-1, 0, 0, 0],
  hazards: [
    // the goat that butts the second post as she lands on it
    { kind: 'butt', id: 'goat', at: { x: -26.4, y: 0.6, z: -18.7 }, radius: 1.7, rhythm: { period: 7, tell: 1, active: 1.2, offset: 2 } },
    // the hens on the last two posts' grass flap up
    { kind: 'flock', id: 'hens', at: { x: -30, y: 1.2, z: -18.2 }, radius: 1.6, look: 0xc8602a, rhythm: { period: 8, tell: 1, active: 1.2, offset: 5 } },
  ],
  finale: { perch: { x: -35.9, z: -17.5, y: 1.2 } },
  // The egg on the far post, seen from the grass below it: the badge floats on the first post, and under the far post she tries and stops.
  want: { at: { x: -35.2, y: 0, z: -18.6 }, radius: 2, badge: { x: -25.2, y: 2.4, z: -17.5 }, motion: 'crouch' },
});

export const COURSES = Object.freeze([FENCE_RUNNER_FARM]);
