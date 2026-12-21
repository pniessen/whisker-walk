// =============================================================================
// BOOKSHOP LANE: THE PLAN (slice 1: the place). Every coordinate of the walkable lane:
// the cobbled lane and its aprons, the four shop fronts (Books, Maps, Tea and the
// second-hand Books), the three window bays with their scenes (the Docks, the Reef and
// the Moor), the reading garden with its pear tree, two benches, low wall and string
// lamps, the arch and the paths, and the seeded hedges: pure data and pure functions
// (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z,
// east is +x, metres. 56 x 20 m. Where things are:
//
//     [Books] x-22..-12, z-10..-3            [Maps] x-6..4, z-10..-3
//     (Docks window)                         (Reef window)
//     [ARCH + spawn] == the lane (cobbles), x-24..14, z-3..3 == > east
//     [Tea] x-16..-4, z3..10                 [Second-hand Books] x0..10, z3..10
//     (Moor window)                          (Inkpot's chair at the door)
//                        THE READING GARDEN  x14..28, z-9..9
//                        (pear tree, two benches, low wall, string lamps)
//
// The shops are painted fronts with no doors (the spec's section 3); each window bay is
// 2.4 m wide and 1.8 m high with a flower-box ledge at its 0.45 m sill, the hop-up
// perch, and the card works from the ledge and from the cobbles in front. No real place,
// street, person or building is named or drawn. Life, story and the bookmark trail come
// in later slices (the spec's section 10).
// =============================================================================

import { mulberry32 } from '../rng.js';

export const BOOKSHOPLANE_NAME = 'Bookshop Lane';
export const BOOKSHOPLANE_BOUNDS = Object.freeze({ minX: -28, maxX: 28, minZ: -10, maxZ: 10 });
export const BOOKSHOPLANE_SPAWN = Object.freeze({ x: -26, z: 0 }); // under the arch, looking east down the lane

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the cobbles and the zones (the spec's section 3) --------------------------------------------------------------
export const COBBLES = freeze({ minX: -24, maxX: 14, minZ: -3, maxZ: 3 }); // the cobbled lane, 38 x 6 m
const zone = (/** @type {string} */ id, /** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {string} */ name) => freeze({ id, minX, maxX, minZ, maxZ, name });
export const ZONES = freeze([
  zone('arch', -28, -24, -3, 3, 'The Arch'),
  zone('lane', -24, 14, -3, 3, 'The Lane'),
  zone('bookshop', -22, -12, -10, -3, 'The Bookshop'),
  zone('mapshop', -6, 4, -10, -3, 'The Map Shop'),
  zone('tearoom', -16, -4, 3, 10, 'The Tea Room'),
  zone('secondhand', 0, 10, 3, 10, 'The Second-hand Bookshop'),
  zone('garden', 14, 28, -9, 9, 'The Reading Garden'),
]);
/** The zone id at (x, z), or null when she is between the zones. */
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => x >= k.minX && x <= k.maxX && z >= k.minZ && z <= k.maxZ)?.id ?? null;

// ---- the arch: the gateway at the west end, where she walks in ----------------------------------------------------------------
export const ARCH = freeze({ x: -26, z: 0, w: 4, d: 6 }); // a stone gateway, 4 x 6 m, straddling the lane
/** @type {[number, number][]} */
const archPosts = [[-26, -2.6], [-26, 2.6]];
export const ARCH_POSTS = freeze(archPosts.map(([x, z]) => freeze({ x, z, r: 0.3 }))); // the two posts; the gap between them is the gateway (a deliberate opening)

// ---- the four shop fronts: painted fronts with no doors (the spec's section 3) -------------------------------------
const shop = (/** @type {string} */ id, /** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {string} */ sign, /** @type {{ x: number, z: number, w: number, h: number, sill: number, scene: string } | null} */ win) => freeze({ id, minX, maxX, minZ, maxZ, sign, window: win });
export const SHOPS = freeze([
  shop('bookshop', -22, -12, -10, -3, 'Books', freeze({ x: -17, z: -3, w: 2.4, h: 1.8, sill: 0.45, scene: 'docks' })),
  shop('mapshop', -6, 4, -10, -3, 'Maps', freeze({ x: -1, z: -3, w: 2.4, h: 1.8, sill: 0.45, scene: 'reef' })),
  shop('tearoom', -16, -4, 3, 10, 'Tea', freeze({ x: -10, z: 3, w: 2.4, h: 1.8, sill: 0.45, scene: 'moor' })),
  shop('secondhand', 0, 10, 3, 10, 'Second-hand Books', null),
]);

// ---- the landmarks: positions only (the spec's section 3) ---------------------------------------------------------------
export const BOOKS_TABLE = freeze({ x: -14, z: -2.5, w: 1.6, d: 0.8 }); // the bookseller's outdoor table, with the book the bookmark lifts from
export const INKPOT_CHAIR = freeze({ x: 5, z: 2.4 }); // the shop cat's chair at the second-hand bookshop's door
/** @type {[number, number][]} */
const teaTableSpots = [[-14, 2.4], [-11, 2.4], [-8, 2.4]];
export const TEA_TABLES = freeze(teaTableSpots.map(([x, z]) => freeze({ x, z, r: 0.45 }))); // the tea room's three outdoor tables
export const GARDEN = freeze({ minX: 14, maxX: 28, minZ: -9, maxZ: 9 }); // the reading garden, 14 x 18 m
export const PEAR_TREE = freeze({ x: 21, z: 0, s: 2.2 }); // the pear tree at the garden's middle
/** @type {[number, number][]} */
const benchSpots = [[18.5, -4.5], [18.5, 4.5]];
export const GARDEN_BENCHES = freeze(benchSpots.map(([x, z]) => freeze({ x, z, yaw: z < 0 ? 0 : Math.PI }))); // the two benches, facing the tree
/** @type {number[][]} */
const lowWallRuns = [[14, -9, 28, -9]];
export const LOW_WALL = freeze(lowWallRuns.map((e) => freeze(e))); // the garden's low wall; the string lamps hang from it to the pear tree

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) -----------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-26, 0, 14, 0]]), // the lane: from under the arch east to the garden's west edge
  group(2, [[14, 0, 21, 0]]), // the garden's walk: from the lane to the pear tree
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

// ---- the seeded hedges: a few round hedgerow bushes in the reading garden -----------------------------------------------------------
/** Where a hedge may stand: inside the garden, clear of the paths, the pear tree, the benches and the bounds. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = BOOKSHOPLANE_BOUNDS;
  if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) return false;
  if (x < GARDEN.minX + 0.5 + r || x > GARDEN.maxX - 0.5 - r || z < GARDEN.minZ + 0.5 + r || z > GARDEN.maxZ - 0.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (Math.hypot(x - PEAR_TREE.x, z - PEAR_TREE.z) < 3 + r) return false;
  for (const b of GARDEN_BENCHES) if (Math.hypot(x - b.x, z - b.z) < 2.5 + r) return false;
  return true;
}
export function hedges() {
  const rnd = mulberry32(0x5ea5);
  /** @type {{ x: number, z: number, r: number, tone: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 6 && tries < 400) {
    tries += 1;
    const r = 0.5 + rnd() * 0.3;
    const x = GARDEN.minX + 0.5 + rnd() * (GARDEN.maxX - GARDEN.minX - 1);
    const z = GARDEN.minZ + 0.5 + rnd() * (GARDEN.maxZ - GARDEN.minZ - 1);
    if (!room(x, z, r)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r), tone: round2(rnd()) }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------
/** The arch's posts, the pear tree's trunk, the benches, the bookseller's table, the tea tables, the chair and the hedges, as { x, z, r } circles (the walk's colliders). The shop fronts and the window ledges are data for the builder, not colliders. */
export function bookshoplaneColliders() {
  return [
    ...ARCH_POSTS.map((p) => ({ x: p.x, z: p.z, r: p.r })),
    { x: PEAR_TREE.x, z: PEAR_TREE.z, r: round2(0.28 * PEAR_TREE.s) },
    ...GARDEN_BENCHES.map((b) => ({ x: b.x, z: b.z, r: 0.45 })),
    { x: BOOKS_TABLE.x, z: BOOKS_TABLE.z, r: 0.6 },
    ...TEA_TABLES.map((t) => ({ x: t.x, z: t.z, r: t.r })),
    { x: INKPOT_CHAIR.x, z: INKPOT_CHAIR.z, r: 0.35 },
    ...hedges().map((h) => ({ x: h.x, z: h.z, r: h.r })),
  ];
}

// ---- the look (start: a warm late afternoon; cobbles, cream fronts, warm lamps) ---------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x9db8d6, horizon: 0xf3d5a6, // a soft blue over an amber haze
  cobbles: 0xc9a06a, path: 0xc9a06a, // warm cobbles
  front: 0xf3e9d8, wood: 0x8a5a34, // cream fronts, warm wood
  leaf: 0x6f8f56, grass: 0x7f9c63, // the pear tree and the garden
  lamp: 0xffd9a0, // the string lamps, warm and early
});
/** @type {[number, number][]} */
const poiSpots = [
  [-26, 0], // the arch, where she walks in
  [-17, -2], // the bookshop's window (the Docks scene)
  [-1, -2], // the map shop's window (the Reef scene)
  [-10, 2], // the tea room's window (the Moor scene)
  [5, 2.4], // Inkpot's chair at the second-hand bookshop's door
  [18.5, -4.5], // a garden bench
  [21, 0], // the pear tree
];
export const BOOKSHOPLANE_POIS = freeze(poiSpots.map(([x, z]) => freeze({ x, z })));
