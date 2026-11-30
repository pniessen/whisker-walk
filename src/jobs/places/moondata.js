// =============================================================================
// PLACE JOBS, THE MOON: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z.
// Read with src/world/moonplan.js (Echo crater, the boulders, Skip Ridge, Pip's own numbers) and test/jobsmoon.test.js, which holds every number here equal to the world's own and walks every point.
// The Moon's dust is open ground: the spawn, the crater and the three rocks are all on one plain, a cat walks from any of them to any other.
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });

export const SPAWN = P(0, 45);

// THE CRATER: Echo crater (moonplan.js CRATERS 'echo': x 16, z 12, r 8, floor 1.4 m under the dust). The mum moonling waits in its bowl, blinking and beeping.
export const CRATER = Object.freeze({ x: 16, z: 12, r: 8 });
export const MUM_AT = P(16, 10.5); // in the bowl, a little toward the far side so the whole of her shows over the near rim from the spawn
export const MUM_SCALE = 5;
export const BABY_SCALE = 2.2;
export const LISTEN_WHERE = Object.freeze({ x: CRATER.x, z: CRATER.z, r: 9 }); // the rim and the dust a stride outside it
// where the little one counts as home: just short of its mum, on the way in (it stops LEAD.near short of the cat, who walks up to the mum)
export const HOME_AT = P(16, 11);
export const HOME_WHERE = Object.freeze({ x: 16, z: 11.5, r: 3.5 }); // the lead ends beside the mum, inside the bowl

// THE THREE ROCKS: existing boulders (moonplan.js BOULDERS, colliders of 1.1 to 1.4 m radius) in a ring round the crater, 16 to 29 m from it. The moonling sits just beside one, on the side that
// faces away from the crater's middle at an angle, so its glowing tips and belly show past the stone from the rim; which rock changes from walk to walk (resolve).
export const ROCKS = Object.freeze([
  Object.freeze({ x: 18, z: 28, r: 1.2, side: 1 }), // south, toward the spawn
  Object.freeze({ x: 26, z: -2, r: 1.1, side: 1 }), // north-east
  Object.freeze({ x: 10, z: -16, r: 1.2, side: 1 }), // north, 29 m: the far one (the Beam Hops' stones stand in the way east, so the boulder at 38, 12 is not used)
]);
// Where the moonling sits beside a rock (1.6 m off the stone, sideways from the way the cat comes) and where the search counts it found (1.0 m nearer the crater), per rock.
export function hideAt(rock) {
  const dx = CRATER.x - rock.x, dz = CRATER.z - rock.z, d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d; // toward the crater
  const px = -uz * rock.side, pz = ux * rock.side; // sideways
  return P(Math.round((rock.x + px * (rock.r + 0.55) + ux * 0.2) * 100) / 100, Math.round((rock.z + pz * (rock.r + 0.55) + uz * 0.2) * 100) / 100);
}
export const HIDES = Object.freeze(ROCKS.map(hideAt));
export const FOUND_RADIUS = 1.5; // kindslive.js SEARCH.FOUND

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
export function standAt(x, z, groundY) {
  for (const p of PILLARS) if (Math.hypot(x - p.x, z - p.z) <= p.r + 0.15) return Math.max(p.y, groundY(x, z));
  return groundY(x, z);
}

export const LEAD = Object.freeze({ near: 1.2, far: 7, call: 12, speed: 1.9 });

// The glimpse: from the spawn side toward the crater, then close to its south rim.
export const GLIMPSE = Object.freeze([
  Object.freeze({ x: 3, y: 4.2, z: 40, lookX: 16, lookY: 0.4, lookZ: 11 }),
  Object.freeze({ x: 9, y: 2.4, z: 21, lookX: 16, lookY: 0.2, lookZ: 10.5 }),
]);
