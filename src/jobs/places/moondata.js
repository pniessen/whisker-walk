// =============================================================================
// PLACE JOBS, THE MOON: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z.
// Read with src/world/moonplan.js (Echo crater, Skip Ridge, Pip's own numbers) and test/jobsmoon.test.js, which holds every number here equal to the world's own and walks every point.
// The Moon's dust is open ground: the spawn, the crater and the ridge are on one plain, a cat walks from any of them to any other.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(0, 45);

// THE CRATER: Echo crater (moonplan.js CRATERS 'echo': x 16, z 12, r 8, floor 1.4 m under the dust). The mum moonling waits in its bowl, blinking and beeping.
export const CRATER = Object.freeze({ x: 16, z: 12, r: 8 });
export const MUM_AT = P(11.5, 11.5); // in the bowl's west side: the whole of her shows over the near rim from the spawn, and she is not in line with the ridge, which the cat sees over her from the south rim
export const MUM_SCALE = 5;
export const BABY_SCALE = 2.2;
export const LISTEN_WHERE = Object.freeze({ x: CRATER.x, z: CRATER.z, r: 9 }); // the rim and the dust a stride outside it
// where she notices the job (not 6 m round the mum, which lies inside LISTEN_WHERE): this circle holds the whole of LISTEN_WHERE, so from every side she is outside it and walks step 1.
// It leans west, away from the sled lane's errand start, and stops short of the straight way to the brave errand (test/jobsnoticezones.test.js).
export const NOTICE_AT = P(13.5, 11);
export const NOTICE_WIDE = 12.5;
// where the little one counts as home: at its mum (it stops LEAD.near short of the cat, who walks up to the mum: from the ridge in the north or from the spawn side, it ends within 1.2 m of her)
export const HOME_AT = MUM_AT;
export const HOME_WHERE = Object.freeze({ x: 11.5, z: 11.5, r: 3.5 }); // the lead ends beside the mum, inside the bowl

// THE RIDGE: the little one bounces away from the crater, north over the plain, and up Skip Ridge (moonplan.js SKIP: two pillars of 2.6 and 5.0 m, the Moon's plain budget climbs them in one and two hops, no skill) to glow
// and squeak on a pillar's top; which pillar changes from walk to walk (resolve). The cat must climb to it; it then bounces down after her and home.
export const BABY_START = P(15, 1.5); // just over the crater's north rim: where it is first seen, springing away
export const BOUNCE_PATH = Object.freeze([P(13, -14), P(9, -27), P(6.3, -32.1)]); // over the plain to the first pillar's foot (RIDGE_MARK), then up
export const BABY_RUN = 4.5; // m/s: a bounce away, faster than it follows
export const RETRY = P(6.3, -32.1); // the dust at the first pillar's south-west foot, where the climb begins (moonplan.js RIDGE_MARK)

// PIP: the world's own little robot (moonpip.js), driven for the job through areaData.jobFlags.pip. He rolls ahead of the cat toward the crater and waits at its south rim.
export const PIP_RIM = P(15, 22.5); // the south rim, 10.5 m from the crater's middle: far enough from the bowl that he does not roll into it, near enough to be in view of it
export const PIP_SPEED = 2.2;
export const PIP_WAIT_FAR = 11; // m: the cat has fallen this far behind and he stops, turned to her
export const PIP_WAIT_NEAR = 6;

// THE MOONLING'S BOUNCE (low gravity): a stride of this length is one bounce this high; a leap onto a higher stone is one bounce as high as the climb needs.
export const BOUNCE = Object.freeze({ stride: 1.3, height: 0.32, leap: 0.9, leapRise: 1.1 });
// Skip Ridge's two pillars (moonplan.js SKIP): a moonling that follows a cat over them stands on their tops. The test holds them equal to the plan.
export const PILLARS = Object.freeze([Object.freeze({ x: 7.5, z: -34.5, y: 2.6, r: 1.6 }), Object.freeze({ x: 9.8, z: -37.0, y: 5.0, r: 1.6 })]);
// How high a moonling stands at (x, z) over the ground `groundY(x, z)`: on a pillar's top inside its ring, else on the dust.
export function standAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {(x: number, z: number) => number} */ groundY) {
  for (const p of PILLARS) if (Math.hypot(x - p.x, z - p.z) <= p.r + 0.15) return Math.max(p.y, groundY(x, z));
  return groundY(x, z);
}

export const LEAD = Object.freeze({ near: 1.2, far: 7, call: 12, speed: 1.9 });

// The glimpse: from the spawn side toward the crater, then close to its south rim.
export const GLIMPSE = Object.freeze([
  Object.freeze({ x: 3, y: 4.2, z: 40, lookX: 16, lookY: 0.4, lookZ: 11 }),
  Object.freeze({ x: 9, y: 2.4, z: 21, lookX: 16, lookY: 0.2, lookZ: 10.5 }),
]);
