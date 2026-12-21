// =============================================================================
// TUMBLEFORD (the plan calls it Western here): THE PLAN (slice 1: the place). Every coordinate of the walkable
// frontier town: the dust ground, Main Street with its three false-front timber boxes, the Depot and the water
// tower, the corral with its stable and trough, the cactus garden, the windmill on its low earth rise, the dry
// arroyo with its ramp, the edge lines and the seeded cacti and rocks: pure data and pure functions (no THREE,
// no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Layout only: the
// pony, the tumbleweeds, the herd and the story come in later slices. Nothing real is named or drawn: no real
// person, town, brand or symbol. The tin star is a town trophy on a hook over the Lost-and-Found (no sheriff,
// no lettering); the arroyo is dry (no water, no wading); nothing is climbable beyond the edge lines.
//
//   x -45 (west)                                              x 45 (east)
//   z -39  ~ the north hoarding ~
//          GENERAL STORE   MILK BAR   LOST-AND-FOUND (false fronts, porches to the street)
//   z 0    ======= MAIN STREET, 8 m wide, x -27..27 =======   boardwalk along the north fronts
//   z 18..30  THE CORRAL (20 x 12 rail fence, gate south + gate east, stable, trough)
//   z 20   DEPOT platform + SPAWN (-33,20), water tower (-39,26), rail siding z 26, x -43..-13
//   z 34..37  THE ARROYO (dry creek bed, 3 m wide, ramp at x 16, then the south fence)
//   east: THE FLATS (tumbleweeds) and the CACTUS GARDEN (34,-2); north-east: the WINDMILL on its rise (20,-18)
// =============================================================================

export const WESTERN_NAME = 'Tumbleford';
export const WESTERN_BOUNDS = Object.freeze({ minX: -45, maxX: 45, minZ: -39, maxZ: 39 });
export const WESTERN_SPAWN = Object.freeze({ x: -33, z: 20 }); // on the spur path at the Depot platform, looking east down the plain

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the buildings: false-front timber boxes with porch roofs (the cat walks under, never onto the roof) --------
export const BUILDINGS = freeze([
  freeze({ id: 'store', x: -19, z: -8, w: 9, d: 6, yaw: 0, sign: 'GENERAL STORE' }),
  freeze({ id: 'milkbar', x: -1, z: -8, w: 10, d: 6, yaw: 0, sign: 'MILK BAR' }),
  freeze({ id: 'lostfound', x: 15, z: -8, w: 6, d: 5, yaw: 0, sign: 'LOST-AND-FOUND' }),
  freeze({ id: 'depot', x: -33, z: 20, w: 8, d: 4, yaw: 0, sign: 'DEPOT' }),
  freeze({ id: 'stable', x: 6, z: 27, w: 6, d: 4, yaw: 0, sign: 'STABLE' }),
]);
export const WATERTOWER = freeze({ x: -39, z: 26, r: 2 }); // a tall timber tank on stilts: seen, never climbed; no ladder, no perch, no jump-onto collider
export const RAILSIDING = freeze({ x1: -43, z1: 26, x2: -13, z2: 26 }); // a short straight rail, 30 m, with the hand-pushed cart (a later slice)

// ---- the corral: a 20 x 12 m rail fence ring with a gate south (the path) and a gate east (the trail) -------
export const CORRAL = freeze({ minX: -10, maxX: 10, minZ: 18, maxZ: 30 });
export const CORRAL_FENCE = freeze([
  [-10, 18, -1.5, 18], [1.5, 18, 10, 18], // the south rail, with the 3 m gate gap where the path meets it
  [10, 18, 10, 22], [10, 26, 10, 30], // the east rail, with the 4 m gate gap where the trail meets it
  [10, 30, -10, 30], // the north rail
  [-10, 30, -10, 18], // the west rail
]); // data only: the builder draws the rails; the gate gaps are where a path or the trail meets them
export const TROUGH = freeze({ x: -4, z: 21, r: 0.7 }); // the water trough in the corral

// ---- the dry arroyo: a creek bed at the south edge, ramped and walkable; no water, no wading, no holes -----
export const ARROYO = freeze({ minZ: 34, maxZ: 37, depth: 0.6, rampX: 16 }); // 3 m wide, 0.6 m deep, the ramp at x 16; then the south fence beyond it

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(8, [[-27, 0, 27, 0]]), // Main Street: the dust spine, east to west across the middle
  group(1.6, [[-27, -4.8, 27, -4.8]]), // the boardwalk along the north fronts
  group(2.4, [[-33, 20, -27, 1]]), // the spur: from the Depot platform to the west end of the street
  group(2, [[0, 4, 0, 17]]), // the corral path: from the street's south edge to the corral's south gate
  group(2, [[16, 4, 16, 33]]), // the arroyo path: from the street to the ramp at x 16
  group(2.4, [[10, 24], [22, 24], [30, 12], [28, -4], [18, -16], [2, -20], [-14, -16], [-24, -4], [-24, 10], [-16, 20]]), // the Long Trail: the closed loop, about 150 m
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    /** @type {number[][]} */
    const pairs = [];
    for (let i = 0; i < g.segs.length; i++) {
      const s = g.segs[i];
      if (s.length === 4) pairs.push([s[0], s[1], s[2], s[3]]);
      else if (i + 1 < g.segs.length) pairs.push([s[0], s[1], g.segs[i + 1][0], g.segs[i + 1][1]]); // [x, z] points: walk consecutive ones
    }
    for (const [ax, az, bx, bz] of pairs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
/** No water in Tumbleford: the arroyo is dry. */
export const inWater = (/** @type {number} */ _x, /** @type {number} */ _z) => false;
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the zones ----------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('street', 0, 0, 18, 'Main Street'),
  Z('depot', -33, 20, 8, 'The Depot'),
  Z('corral', 0, 24, 9, 'The Corral'),
  Z('flats', 30, 12, 10, 'The Tumbleweed Flats'),
  Z('garden', 34, -2, 7, 'The Cactus Garden'),
  Z('lookout', 20, -18, 8, 'The Windmill Lookout'),
  Z('arroyo', 16, 35, 6, 'The Arroyo'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the windmill and its rise: a low earth rise (a walk, under 15 degrees), the windmill still in slice 1 ---
export const RISE = freeze({ x: 20, z: -18, r: 6, h: 1.5 }); // 1.5 m over a 6 m radius is about 14 degrees: a walk, not a climb
export const WINDMILL = freeze({ x: 20, z: -18 }); // the windmill on the rise: the story's key moment; still in slice 1

// ---- the edges: data lines the builder draws (the bounds already stop the cat; nothing here is climbable) ---------
export const EDGE_LINES = freeze([
  [-44, -38.5, 44, -38.5], // the north hoarding: a continuous timber hoarding
  [-44, 38.5, 44, 38.5], // the south fence, beyond the arroyo
  [-44.5, -38, -44.5, 38], // the west rail fence
  [44.5, -38, 44.5, 38], // the east rail fence
  [-43, -30, -43, 30], // the west prickly-pear hedge (a solid collider when drawn)
  [43, -30, 43, 30], // the east prickly-pear hedge (a solid collider when drawn)
]);

import { mulberry32 } from '../rng.js';

// ---- the seeded cacti and rocks: rounded green shapes (a cat cannot get pricked) and plain stones ----------------
const ROOM = freeze({ minX: -41, maxX: 41, minZ: -35, maxZ: 32 });
/** Where a cactus or rock may stand: inside the room, clear of the paths, the corral, the buildings, the arroyo and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (x < ROOM.minX || x > ROOM.maxX || z < ROOM.minZ || z > ROOM.maxZ) return false;
  if (pathGap(x, z) < 1.5 + r) return false;
  if (x > CORRAL.minX - 2 - r && x < CORRAL.maxX + 2 + r && z > CORRAL.minZ - 2 - r && z < CORRAL.maxZ + 2 + r) return false;
  if (x > -28 - r && x < 28 + r && z > -13 - r && z < -2 + r) return false; // the building fronts
  if (z > ARROYO.minZ - 2 - r) return false; // the arroyo and its ramp
  if (Math.hypot(x - WESTERN_SPAWN.x, z - WESTERN_SPAWN.z) < 5) return false;
  if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 3 + r) return false;
  return true;
}
export function cacti() {
  const rnd = mulberry32(0x7a17);
  /** @type {{ x: number, z: number, r: number, s: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < 24 && tries < 600) {
    tries += 1;
    const inGarden = placed < 14; // the cactus garden cluster, east; the rest scattered on the flats and the east plain
    const x = inGarden ? 28 + rnd() * 12 : 20 + rnd() * 22;
    const z = inGarden ? -8 + rnd() * 12 : -6 + rnd() * 34;
    const r = 0.45, s = 0.8 + rnd() * 0.7;
    if (!room(x, z, r)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r, s: round2(s) }));
    placed += 1;
  }
  return out;
}
export function rocks() {
  const rnd = mulberry32(0x31c9);
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < 8 && tries < 300) {
    tries += 1;
    const x = -40 + rnd() * 80, z = -34 + rnd() * 64;
    const r = 0.5;
    if (!room(x, z, r)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r }));
    placed += 1;
  }
  return out;
}

// ---- everything solid -------------------------------------------------------------------------------------------------------------------------
/** The cacti, the rocks, the trough, the windmill base and the water tower's stilts, as { x, z, r } circles (the walk's colliders). The buildings, the rails and the edge lines are data the builder draws; the tower is seen, never climbed. */
export function westernColliders() {
  return [
    ...cacti().map((c) => ({ x: c.x, z: c.z, r: c.r })),
    ...rocks().map((k) => ({ x: k.x, z: k.z, r: k.r })),
    { x: TROUGH.x, z: TROUGH.z, r: TROUGH.r },
    { x: WINDMILL.x, z: WINDMILL.z, r: 0.7 },
    { x: WATERTOWER.x, z: WATERTOWER.z, r: 0.6 },
  ];
}

// ---- the look (start: sand, dust-orange, timber brown and sky-blue; red only on the far mesas and flags) -------------
export const LOOK = freeze({
  top: 0x9cc0e0, horizon: 0xf0d9a8, // a huge pale sky over a warm haze
  sand: 0xd8c08a, dust: 0xc9a86a, timber: 0x8a6a48, rock: 0xb39a78, cactus: 0x6a8a4a, path: 0xcbb27e,
});
export const WESTERN_POIS = freeze([
  [-33, 20], // the Depot platform and the spawn
  [-1, -4.5], // the Milk Bar porch
  [0, 24], // the corral, at the gate
  [21.5, -17], // the Windmill Lookout, beside the windmill
  [-19, -5], // the General Store's porch
  [34, -2], // the cactus garden
].map(([x, z]) => freeze({ x, z })));
