// THE LONG LEAP TRIAL ON THE ROOFTOPS (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4, §6.4; the plan's
// Task 4 and its Amendment). Plain data. The numbers are the Rooftops plan's (src/world/roofsplan.js), copied rather
// than imported so the lazy trial chunk does not pull in the whole plan: test/trials.courses.test.js walks this route
// over the real plan, so a beauty pass that moves a move it uses fails that test instead of breaking the course quietly.
//
// The route, base moves only (no Long Leap, no Tightrope Tail, no climb over 1.6 m), from the back extensions along
// the side returns (z 18) up to the tank's rim on the warehouse:
//   start on ext-7 (3.6) -> leap the side returns east: return-7-east (hoop 1, on ext-8), return-8-east (the washing
//   hangs over it), return-9-east (hoop 2, on ext-10, where the pigeons sit) -> up the drainpipe to out-10 (5.1) ->
//   up by the back window's sill to the roof terrace (6.6; hoop 3; the dozing cat lies on the sill beside it) ->
//   up the pipe to stack-20 (8.1) -> along ridge-6 (hoop 4, half way) to stack-29.4 -> up to the corner shop (9.6) ->
//   across it and up the pipe to the warehouse (11.1; hoop 5) -> across the warehouse, up the crate to the tank (12.6)
//   -> its rim, the take-off of long-lantern (hoop 6). On a pass the cat takes long-lantern to the lantern roof.
//
// The clock: a careful adult takes about 65 s (the three leaps and three climbs about 12 s, ridge-6's 9.1 m at the
// balance walk's 1.2 m/s about 8 s, 20 m over the corner shop and 63 m over the warehouse at 3.5 m/s about 24 s, the
// last climbs and turns about 6 s, and some 15 s waiting on the washing, the sleeper and the pigeons). Twice that: 130.

/** @typedef {import('../types/trials.js').Course} Course */

import { hoopOver, deepFreeze } from './coursekit.js';

const EXTENSION = 3.6; // roofsplan.js LEVELS
const OUTRIGGER = 5.1;
const FLAT = 6.6;
const RIDGE = 8.1;
const WAREHOUSE = 11.1;
const TANK = 12.6;

/** @type {Course} */
export const LONG_LEAP_ROOFS = deepFreeze({
  id: 'long-leap-roofs',
  skill: 'long-leap',
  area: 'roofs',
  start: { x: 1.75, y: EXTENSION, z: 18 }, // the middle of ext-7's width, on the side returns' line
  route: [
    'return-7-east', 'return-8-east', 'return-9-east', 'out-10-up', 'roofTerrace-up', 'stack-20-up', 'ridge-6',
    'cornerShop-up', 'warehouse-up', 'tank-up',
  ],
  hoops: [
    hoopOver(5.4, EXTENSION, 18), // return-7-east's landing, on ext-8
    hoopOver(15.4, EXTENSION, 18), // return-9-east's landing, on ext-10
    hoopOver(17, FLAT, 11.2), // the top of roofTerrace-up, on the roof terrace
    hoopOver(24.7, RIDGE, 7.5), // half way along ridge-6 (20.15 -> 29.25 at z 7.5)
    hoopOver(34, WAREHOUSE, -13.8), // the top of warehouse-up, on the warehouse's edge
    hoopOver(-25, TANK, -34), // the tank's rim: long-lantern's take-off (the finale)
  ],
  seconds: 130,
  floors: [0, 0, 0, 0, 0, 0], // the ground below, per leg: the yards, the alley and the street (0 and under)
  hazards: [
    // washing on a line across return-8-east (8.1 -> 10.4 at z 18), a metre over the extensions' roofs
    { kind: 'washing', id: 'washing', at: { x: 9.25, y: EXTENSION + 1, z: 18 }, radius: 1.2, gap: 'return-8-east', rhythm: { period: 6, tell: 1, active: 1.5, offset: 0 } },
    // a dozing cat on the back window's sill beside roofTerrace-up (17, 12.8 -> 11.2), on the terrace's back wall (z 12)
    { kind: 'sleeper', id: 'sleeper', at: { x: 18.3, y: OUTRIGGER + 0.6, z: 12.17 }, radius: 2, rhythm: { period: 8, tell: 1, active: 2, offset: 2.5 } },
    // pigeons on ext-10, beside return-9-east's landing (15.4, 18)
    { kind: 'flock', id: 'flock', at: { x: 16.3, y: EXTENSION, z: 18.8 }, radius: 1.5, rhythm: { period: 7, tell: 1, active: 1.2, offset: 4.5 } },
  ],
  finale: { gap: 'long-lantern' },
  // The lock (docs/superpowers/specs/2026-12-09-long-leap-job-design.md section 2): the 🏹 floats over the tank's rim, the take-off of the gap she cannot jump yet;
  // at the rim the cat crouches ("can't"); a press of jump there makes the badge flash once. Gone with the skill. Saves nothing.
  want: { at: { x: -25, y: TANK, z: -34 }, radius: 1.6, badge: { x: -25, y: TANK + 1.5, z: -34 }, motion: 'crouch', look: 'long-lantern' },
});
