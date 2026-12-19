// =============================================================================
// ROCK CANYON (slice 1: the place). THE PLAN: the winding canyon floor as a chain of overlapping walkable rectangles, the spring, the
// water channel to the cistern, the carved stair to the hall terrace, the oleander patch, the two rows of facades (positions only: flat
// painted quads, never colliders), the echo hall's three stones and the lamp wall: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Nothing real is named or copied: no real place, no tomb,
// no facade copy. The walls are drawn ribbons that push her back; the floor is the only walkable ground. Life (the echo layer, the animals)
// and the story are later slices.
//
//            entrance                                              the cistern and the hall
//   [SPRING]--floor 1--[floor 2]--...--[floor 5]--[floor 6]--[STAIR]--[TERRACE: CISTERN, HALL, ECHO STONES, LAMP WALL]
//   ~~~~~~~~~~ the channel runs along the north wall foot, 0.4 m wide, she steps over it ~~~~~~~~~~~
//   facades: row A on the north wall, row B on the south wall (painted, never climbed)
// =============================================================================

import { mulberry32 } from '../rng.js';

export const ROCKCANYON_NAME = 'Rock Canyon';
export const ROCKCANYON_BOUNDS = Object.freeze({ minX: -55, maxX: 55, minZ: -35, maxZ: 35 });
export const ROCKCANYON_SPAWN = Object.freeze({ x: -52, z: 0 }); // at the entrance, on the first floor rectangle, looking east down the canyon

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const rect = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the floor: a chain of overlapping walkable rectangles along the winding line (the Gorge's pattern); 7 to 12 m wide, never narrower ----
export const FLOOR = freeze([
  rect(-55, -39, -6, 6), // 1: the entrance, the spring at its north end
  rect(-45, -27, -8, 2), // 2: bends south
  rect(-33, -15, -4, 8), // 3: bends back north
  rect(-21, -3, -8, 2), // 4: bends south again
  rect(-9, 9, -4, 8), // 5: the widest bend
  rect(3, 25, -6, 4), // 6: straightens toward the cistern
]);
/** True where the cat stands on the canyon floor: inside any floor rectangle. The drawn walls only surround this chain; the stair and terrace are separate free ground. */
export function onFloor(/** @type {number} */ x, /** @type {number} */ z) {
  return FLOOR.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
}

// ---- the water: the spring at the entrance and the channel along the wall foot to the cistern ----
// The channel is 0.4 m wide and 0.15 m deep: she steps over it (the flood test counts it walkable). A flat painted ribbon, no physics.
export const SPRING = freeze({ x: -52, z: 5.2, r: 1.2 });
export const CISTERN = freeze({ x: 21, z: -18.5, r: 3 }); // the round cistern at the far end, on the terrace
export const CHANNEL = freeze({
  width: 0.4, depth: 0.15,
  // (slice 1: the first line went outside the floor at two corners and straight through the rock to the cistern; it now stays 0.5 m or more inside the floor, climbs the stair's west flank and ends at the cistern's rim, 3.3 m from its centre)
  pts: freeze([[-52, 5.2], [-44, 4.6], [-38, 1], [-31, 1.2], [-26, 4.5], [-19, 1], [-12, 0.6], [-6, 1], [0, 4.5], [6, 2], [12, -2.4], [17.5, -3.4], [17.5, -10], [18.2, -13.6], [19.4, -15.6]]),
});

// ---- the carved stair and the terrace at the canyon's end (positions only) ----------------------------------------------------------------
// (slice 1: w 3 to 4 so the flight's edges stand on the 2 m grid of the drawn rock; toZ -12.5 to -10, the terrace's own edge, since the ramp used to end 2.5 m inside the terrace and left a 0.5 m step at -10)
export const STAIR = freeze({ x: 19, fromZ: -3, toZ: -10, w: 4 }); // one carved flight, 0.2 m risers, a ramp she walks up: no leap, no gap
export const TERRACE_Y = 1.8; // the terrace stands nine 0.2 m risers above the floor
export const TERRACE = rect(9, 25, -22, -10); // the raised ground at the end: the cistern, the hall door, the echo stones, the lamp wall
export const HALL = freeze({ x: 12.5, z: -19.5, w: 5, d: 4 }); // the niche into a small plain hall (a water store with jars): never a tomb
export const ECHO_STONES = freeze([[10, -14.5], [13.5, -14.5], [17, -14.5]].map(([x, z]) => freeze({ x, z }))); // three carved niches that glow (the repeat game, a later slice)
export const LAMP_WALL = freeze({ x: 22.5, z: -13.5 }); // the canyon lamp on the terrace's east wall: the story's finish (a later slice)

// ---- the facades: about 12 flat modules in two rows (A on the north wall, B on the south wall): painted quads, never colliders -----------
// (slice 1: six of the twelve stood inside the floor, up to 3 m from any wall; each now stands on its wall's foot, z = the floor's edge there, and its 5 m span lies on one straight edge)
export const FACADE_W = 5;
export const FACADES = freeze([
  freeze({ row: 'A', x: -50, z: -6 }), freeze({ row: 'A', x: -39, z: -8 }), freeze({ row: 'A', x: -24, z: -4 }),
  freeze({ row: 'A', x: -14, z: -8 }), freeze({ row: 'A', x: 0, z: -4 }), freeze({ row: 'A', x: 13, z: -6 }),
  freeze({ row: 'B', x: -36, z: 2 }), freeze({ row: 'B', x: -22, z: 8 }), freeze({ row: 'B', x: -12, z: 2 }),
  freeze({ row: 'B', x: -4, z: 8 }), freeze({ row: 'B', x: 4, z: 8 }), freeze({ row: 'B', x: 16, z: 4 }),
]);

// ---- the paths: [x1, z1, x2, z2] segments by width (metres): the walk down the middle of the floor, the terrace spur ----------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  // (slice 1: three legs left the floor, ending on the wall's edge; the walk now goes through the overlaps of the chain)
  group(3, [[-52, 0, -42, -1], [-42, -1, -30, -1], [-30, -1, -24, 3], [-24, 3, -18, -1], [-18, -1, -12, -3], [-12, -3, -6, -1], [-6, -1, 0, 2], [0, 2, 6, 0], [6, 0, 13, -1], [13, -1, 19, -1], [19, -1, 19, -3]]), // the canyon walk
  group(2.4, [[19, -3, 19, -12.5]]), // the stair, up to the terrace
  group(2.4, [[19, -12.5, 12.5, -14], [12.5, -14, 12.5, -16.3]]), // the terrace: from the stair head to the hall door
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the seeded scatter: rocks at the wall feet and the only green, a small oleander patch ------------------------------------------------
const SANDS = freeze([0xc9a06a, 0xbf9257, 0xd2ab74]);
/** Where a scatter item may stand: on the floor, off the path, clear of the spring, the channel and the other items already placed. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {{ x: number, z: number }[]} */ taken) {
  if (!onFloor(x, z)) return false;
  if (pathGap(x, z) < 0.6 + r) return false;
  if (Math.hypot(x - SPRING.x, z - SPRING.z) < SPRING.r + 1 + r) return false;
  for (const [cx, cz] of CHANNEL.pts) if (Math.hypot(x - cx, z - cz) < 1 + r) return false;
  for (const t of taken) if (Math.hypot(x - t.x, z - t.z) < 1.6 + r) return false;
  return true;
}
export function canyonRocks() {
  const rnd = mulberry32(0xc4a09);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  const taken = [];
  let placed = 0, tries = 0;
  while (placed < 14 && tries < 400) {
    tries += 1;
    const x = -53 + rnd() * 76, z = -7 + rnd() * 14;
    const s = 0.4 + rnd() * 0.5;
    if (!room(x, z, 0.45 * s, taken)) continue;
    taken.push({ x: round2(x), z: round2(z) });
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: SANDS[Math.floor(rnd() * SANDS.length)] }));
    placed += 1;
  }
  return out;
}
/** The oleander patch: a few bushes near the spring's end of the floor, the only green in the canyon. */
export function oleanders() {
  const rnd = mulberry32(0x013a5);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  const taken = canyonRocks().map((r) => ({ x: r.x, z: r.z }));
  let placed = 0, tries = 0;
  while (placed < 4 && tries < 200) {
    tries += 1;
    const x = -50 + rnd() * 8, z = 2 + rnd() * 3.5;
    const s = 0.7 + rnd() * 0.4;
    if (!room(x, z, 0.5 * s, taken)) continue;
    taken.push({ x: round2(x), z: round2(z) });
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
    placed += 1;
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** Rocks and oleanders only: the facades are painted and never colliders; the spring and the channel are low enough to step over; the cistern's rim is solid. */
export function canyonColliders() {
  return [
    ...canyonRocks().map((r) => ({ x: r.x, z: r.z, r: round2(0.45 * r.s) })),
    ...oleanders().map((o) => ({ x: o.x, z: o.z, r: round2(0.4 * o.s) })),
    { x: CISTERN.x, z: CISTERN.z, r: round2(CISTERN.r + 0.3) }, // the cistern's rim: she steps over the channel, but the rim stone is solid
    // the hall is a block of w x d: two rows of 1 m circles along it (a single circle left its corners open and stood 0.8 m clear of its door side)
    ...[-1.5, -0.5, 0.5, 1.5].flatMap((k) => [-1, 1].map((j) => ({ x: round2(HALL.x + k), z: round2(HALL.z + j), r: 1 }))),
  ];
}

// ---- the look (start: warm and low, sandstone and pale sky; the only green is the oleander) -------------------------------------------
export const LOOK = freeze({
  top: 0xcfd8dd, horizon: 0xf0e2c8, // a pale strip of sky over warm haze
  rock: 0xc9a06a, rockShade: 0xa87f4e, floor: 0xd8b57e,
  path: 0xcba86f, water: 0x7fb0ae, // the channel's cool silver
  green: 0x6f8f56,
});
export const ROCKCANYON_POIS = freeze([
  [-52, 0], // the entrance and the spring
  [-24, 3], // the first bend (was on the wall's edge)
  [0, 2], // the wide bend
  [19, -1], // the stair foot
  [21, -14.4], // the cistern, at its rim
  [12.5, -16.3], // the hall door
  [22.5, -13.5], // the lamp wall
].map(([x, z]) => freeze({ x, z })));
