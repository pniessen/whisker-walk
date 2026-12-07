// THE TIGHTROPE TAIL TRIAL ON THE ROOFTOPS: the washing-line run (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// section 2.1, slice 1). Plain data, in the Rooftops' own lazy file (src/trials/places.js). The numbers are the plan's
// (src/world/roofsplan.js), copied so the chunk does not pull the plan in: test/trials.slice1.test.js walks this route over the
// real plan, so a beauty pass that moves a move it uses fails that test instead of breaking the course quietly.
//
// The route, base moves only (a crossing is walked at the balance pace until the skill makes it quicker and steadier), from the
// garages' roof where the alley's bin, shed and garages lead:
//   start on the garages (2.8) -> plank-2 over the back yards (hoop 1) onto ext-7 -> out-7-up the drainpipe onto the outrigger
//   (5.1) -> line-2, the washing line to out-10 (hoop 2, the gusts) -> roofTerrace-up to the terrace (6.6) -> gutter-2 along the
//   back eave (hoop 3) -> stack-5-up onto the chimney stack -> ridge-4 over the slates (hoop 4) to stack-10 (the last hoop):
//   the ridge beside it, ridge-5, is the longest on the Rooftops, and on a pass the cat walks it at once, steady and quick.
//
// The clock: a careful adult takes about 50 s (the plank 9 m, the line 12 m, the gutter 10 m and the ridge 5 m at the balance
// walk's 1.2 m/s about 43 s with the climbs about 8 s, less the stretch the cat walks while the gusts blow). Twice that: 100.

/** @typedef {import('../../types/trials.js').Course} Course */

import { hoopOver, deepFreeze } from '../coursekit.js';

const GARAGE = 2.8; // roofsplan.js LEVELS
const EXTENSION = 3.6;
const OUTRIGGER = 5.1;
const FLAT = 6.6;
const RIDGE = 8.1;

/** @type {Course} */
export const TIGHTROPE_ROOFS = deepFreeze({
  id: 'tightrope-roofs',
  skill: 'tightrope-tail',
  area: 'roofs',
  start: { x: 1, y: GARAGE, z: 29.4 }, // the garages' roof, 0.8 m back from plank-2's end
  route: ['plank-2', 'out-7-up', 'line-2', 'roofTerrace-up', 'gutter-2', 'stack-5-up', 'ridge-4'],
  hoops: [
    hoopOver(1, 3.2, 24), // the middle of plank-2 (the plank rises from 2.8 to 3.6)
    hoopOver(9.25, 4.8, 14), // the middle of line-2 (it sags 0.3 under the outriggers' 5.1)
    hoopOver(9.65, FLAT, 11.6), // the middle of gutter-2
    hoopOver(9.9, RIDGE, 7.5), // the end of ridge-4, on stack-10: ridge-5's end, the finale's start
  ],
  seconds: 100,
  floors: [0, 0, 0, 0], // the yards, the alley and the street below (0 and under)
  hazards: [
    // gusts along the washing line: she is on it and moving while it blows
    { kind: 'wind', id: 'gust', at: { x: 9.25, y: 4.8, z: 14 }, radius: 5.8, crossing: 'line-2', rhythm: { period: 7, tell: 1, active: 2, offset: 1 } },
    // pigeons on the outrigger at the line's far end, within reach of where the line lands (out-10, 15.05 14)
    { kind: 'flock', id: 'pigeons', at: { x: 16.2, y: OUTRIGGER, z: 14.4 }, radius: 1.5, rhythm: { period: 8, tell: 1, active: 1.2, offset: 5 } },
  ],
  finale: { crossing: 'ridge-5' },
});

export const COURSES = Object.freeze([TIGHTROPE_ROOFS]);
