// THE SEA LEGS TRIAL AT THE SEASIDE: the rock hop (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1,
// slice 2). Plain data, in the Seaside's own lazy file (src/trials/places.js). The numbers are the sea's own (src/world/seaside.js:
// the water starts at x 25 and is a wadeable shallow for 1.5 m, then deep), copied so the chunk does not pull the place in:
// test/trials.slice2.test.js walks this route with the water rules over the real build.
//
// The route, base moves only (every cat wades the shallows; the deep water is solid until Sea Legs): start on the sand at the north
// end of the beach -> four stepping rocks down the shallow line (hoops 1 to 4), between waves, the last of them where gulls sit.
// Out past the last rock, in the deep water, a seal sunbathes on a rock with a buoy beside it (src/world/trialdress.js): she cannot
// go there, and on a pass she swims out to it at once (the finale, the first swim).
//
// The fail rule is `washed`: a wave that breaks over her carries her back to the sand (the hazard tumble, slid to the start). The
// clock: a careful adult wades the 21 m at about 2.5 m/s, 9 s, and waits out a wave or two, 6 s more: twice that is 30, and 40 is easy.

/** @typedef {import('../../types/trials.js').Course} Course */

import { deepFreeze, HOOP_LIFT, HOOP_R } from '../coursekit.js';

/** @param {number} x @param {number} foot @param {number} z */
const over = (x, foot, z) => ({ x, y: foot + HOOP_LIFT, z, r: HOOP_R });

// Where the seal's rock is and where the cat swims to: beside it, in the deep water (the rock itself is solid).
export const SEAL_ROCK = Object.freeze({ x: 31.5, z: 4 });
export const SWIM_GOAL = Object.freeze({ x: 29.6, z: 4.6 });

/** @type {Course} */
export const SEA_LEGS_SEASIDE = deepFreeze({
  id: 'sea-legs-seaside',
  skill: 'sea-legs',
  area: 'seaside',
  rule: 'washed',
  start: { x: 24, y: 0, z: 26 }, // on the dry sand above the waterline, a metre from the first rock
  hoops: [over(25.8, 0, 22), over(25.9, 0, 16), over(25.8, 0, 10), over(26, 0, 5)],
  seconds: 40,
  floors: [-1, -1, -1, -1], // not used: only the ground rule reads them
  hazards: [
    // a wave that heaves up the shallows between the first two rocks and the middle two
    { kind: 'wave', id: 'wave-north', at: { x: 25.9, y: 0, z: 19 }, radius: 2.6, rhythm: { period: 7, tell: 1, active: 1.5, offset: 0 } },
    { kind: 'wave', id: 'wave-south', at: { x: 25.9, y: 0, z: 8 }, radius: 2.6, rhythm: { period: 7, tell: 1, active: 1.5, offset: 3.5 } },
    // the gulls on the last rock burst up as she lands among them
    { kind: 'gulls', id: 'gulls', at: { x: 26.6, y: 0, z: 3.4 }, radius: 1.4, rhythm: { period: 8, tell: 1, active: 1.2, offset: 5 } },
  ],
  finale: { swim: SWIM_GOAL },
  // The glint on the seal's rock, seen from the sand: the badge floats on the buoy, and at the shallow line she stops and does a "can't".
  want: { at: { x: 24.9, y: 0, z: 4.6 }, radius: 2.2, badge: { x: 28.4, y: 1.9, z: 6.8 }, motion: 'crouch' },
});

export const COURSES = Object.freeze([SEA_LEGS_SEASIDE]);
