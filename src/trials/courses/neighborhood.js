// THE SPRING PAWS TRIAL IN THE NEIGHBORHOOD: the garden hop (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// section 2.1, slice 1). Plain data, in the Neighborhood's own lazy file (src/trials/places.js). The numbers are the east
// lawn's garden-hop perches (src/world/neighborhood.js, via src/world/trialsteps.js), copied so the chunk does not pull the
// place in: test/trials.slice1.test.js climbs this route with the climb rule over the real perches.
//
// The route, base climbs only (1.6 m a hop at most), without touching the ground once she is up:
//   start on the lawn by the first bin -> bin (0.9, hoop 1) -> bin (1.2, hoop 2) -> crate (1.9, hoop 3) -> the shed's roof
//   (2.6, hoop 4). Over the shed a post stands with a nest on it, 2.1 m up: more than a plain climb, one Spring Paws makes, so on
//   a pass the cat springs up to it at once (the finale).
//
// The clock: a careful adult takes about 12 s (four short climbs and some 8 s waiting on the sprinkler and the dog). Twice that
// would be tight for a child's first trial, so it is 40, long enough to wait out both hazards twice.

/** @typedef {import('../../types/trials.js').Course} Course */

import { deepFreeze, HOOP_LIFT, HOOP_R } from '../coursekit.js';

/** @param {number} x @param {number} foot @param {number} z */
const over = (x, foot, z) => ({ x, y: foot + HOOP_LIFT, z, r: HOOP_R });

/** @type {Course} */
export const SPRING_NEIGHBORHOOD = deepFreeze({
  id: 'spring-paws-neighborhood',
  skill: 'spring-paws',
  area: 'neighborhood',
  start: { x: 19.9, y: 0, z: 2 }, // on the lawn, a metre from the first bin
  hoops: [over(21, 0.9, 2), over(22.5, 1.2, 2.8), over(24.2, 1.9, 2.2), over(26, 2.6, 2.8)],
  seconds: 40,
  floors: [-1, 0, 0, 0], // the first leg is the lawn she climbs up from; after the first bin the lawn is the ground below
  hazards: [
    // a sprinkler on the lawn between the bins: the head turns and the jet sweeps round them
    { kind: 'sprinkler', id: 'sprinkler', at: { x: 21.8, y: 0.9, z: 3.6 }, radius: 1.9, rhythm: { period: 6, tell: 1, active: 1.5, offset: 0 } },
    // the dog, dozing in the shade of the shed, wakes beside the crate and the shed's roof
    { kind: 'sleeper', id: 'dog', at: { x: 25.2, y: 0.6, z: 3.6 }, radius: 2, rhythm: { period: 8, tell: 1, active: 2, offset: 3.5 } },
  ],
  finale: { perch: { x: 26, z: 2.8, y: 4.7 } },
});

export const COURSES = Object.freeze([SPRING_NEIGHBORHOOD]);
