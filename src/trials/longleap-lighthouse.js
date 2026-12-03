// THE LONG LEAP TRIAL AT LIGHTHOUSE POINT (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4, §6.4; the
// plan's Task 4 and its Amendment). Plain data. The numbers are Lighthouse Point's plan's (src/world/lighthouseplan.js:
// TOWER at (-22, -20), the stair's LANDINGS, the railing walk, the drops and the leaps), copied rather than imported so
// the lazy trial chunk does not pull in the whole plan: test/trials.courses.test.js walks this route over the real
// plan, so a beauty pass that moves a move it uses fails that test instead of breaking the course quietly.
//
// The route, base moves only: the railing walk is a balance walk anyone can take (Tightrope Tail only makes it
// quicker), and the Pinnacle is the base leap's. From the foot of the stair on the plateau (6):
//   up stair-1 to the first ledge (8.5; hoop 1) -> stair-2 to the second ledge (11) -> stair-3 to the gallery (13.5;
//   hoop 2, the top ledge) -> round the gallery to the railing walk and along it, 108 to 228 degrees round the tower
//   (the wind blows on it; hoop 3 at its middle, on the rail 0.8 m up) -> off the gallery's rim by drop-gallery onto
//   the second ledge -> back down stair-2 to the first ledge -> drop-landing-1 onto the plateau (hoop 4) -> west over
//   the plateau, past the cottage, to the lip and leap-pinnacle-out (the waves break over the Pinnacle; hoop 5 on its
//   top, where the gulls sit) -> leap-pinnacle-back -> south along the lip to the take-off of long-gull-out (hoop 6).
//   On a pass the cat takes long-gull-out to Gull Rock.
//
// The clock: a careful adult takes about 55 s (the stair's 30 m at its 2.4 m/s about 13 s, the gallery and the
// railing walk's 9 m at the balance walk's 1.2 m/s about 11 s, the drops and stair-2 down about 7 s, 12 m and 18 m
// over the plateau about 9 s, the two leaps about 3 s, and some 12 s waiting on the wind and the waves). Twice that: 110.

/** @typedef {import('../types/trials.js').Course} Course */

import { hoopOver, deepFreeze } from './coursekit.js';

const PLATEAU = 6; // lighthouseplan.js PLATEAU_Y
const GALLERY = 13.5; // GALLERY_Y
const RAIL_TOP = GALLERY + 0.8; // GALLERY_RAIL.top: the railing walk's height along its middle
const PINNACLE = { x: -43.6, z: -12 }; // the Pinnacle's centre

/** @type {Course} */
export const LONG_LEAP_LIGHTHOUSE = deepFreeze({
  id: 'long-leap-lighthouse',
  skill: 'long-leap',
  area: 'lighthouse',
  start: { x: -17.262, y: PLATEAU, z: -15.262 }, // 1.5 m out from the stair's foot (45 degrees round the tower, 5.2 m out)
  route: ['stair-1', 'stair-2', 'stair-3', 'rail-walk', 'drop-gallery', 'stair-2', 'drop-landing-1', 'leap-pinnacle-out', 'leap-pinnacle-back'],
  hoops: [
    hoopOver(-26.787, 8.5, -17.968), // the first ledge (LANDINGS[1])
    hoopOver(-17.145, GALLERY, -18.136), // the stair's top ledge, on the gallery (LANDINGS[3])
    hoopOver(-26.206, RAIL_TOP, -19.106), // the middle of the railing walk (168 degrees, 4.3 m out)
    hoopOver(-28.536, PLATEAU, -17.226), // drop-landing-1's landing, on the plateau
    hoopOver(-42.5, PLATEAU, PINNACLE.z), // leap-pinnacle-out's landing, on the Pinnacle's top
    hoopOver(-39.65, PLATEAU, -30), // the lip: long-gull-out's take-off (the finale)
  ],
  seconds: 110,
  // the ground below, per leg: the shore and the sea's edge (0), except on the tower's legs (to the gallery and to the
  // rail), where coming down to the plateau below the tower fails (spec §3.5); once the plateau's hoop is next, any
  // way down to it is fair, the stair included
  floors: [0, PLATEAU, PLATEAU, 0, 0, 0],
  hazards: [
    // wind along the railing walk, centred on its middle (9 m long)
    { kind: 'wind', id: 'wind', at: { x: -26.206, y: RAIL_TOP, z: -19.106 }, radius: 4.5, crossing: 'rail-walk', rhythm: { period: 7, tell: 1, active: 2, offset: 0 } },
    // waves breaking over the Pinnacle's top, while she is on it or leaping to it
    { kind: 'wave', id: 'wave', at: { x: PINNACLE.x, y: PLATEAU, z: PINNACLE.z }, radius: 1.7, gap: 'leap-pinnacle-out', rhythm: { period: 6, tell: 1, active: 1.5, offset: 3 } },
    // gulls on the Pinnacle's top, a little seaward of its middle and within reach of the landing (-42.5, -12)
    { kind: 'gulls', id: 'gulls', at: { x: PINNACLE.x, y: PLATEAU, z: -12.4 }, radius: 1.5, rhythm: { period: 8, tell: 1, active: 1.2, offset: 5 } },
  ],
  finale: { gap: 'long-gull-out' },
});
