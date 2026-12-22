// =============================================================================
// TUMBLEFORD: THE PLAN (slice 1: the place). A made-up frontier town on a dry
// plain, about 90 x 78 m: one long street of false-front timber boxes (the
// General Store, the Milk Bar, the Lost-and-Found), the Depot and the tall water
// tank at the south-west, the Corral at the south-centre, the Long Trail loop
// out over the tumbleweed flats past the cactus garden to the Windmill
// Lookout, and a dry creek bed (an arroyo) ramped and walkable at the south.
// Pure data and pure functions (no THREE, no clock, no Math.random; the
// scatters use seeded streams). North is -z, east is +x, metres, and the box
// runs x -45..45, z -39..39 as the spec's layout gives it. Respect rules (the
// spec's binding section): a town of our own making; no sheriff, no star badge
// beyond a plain tin star on a hook, no guns, no jail, no alcohol, no gambling,
// no Native American imagery or sacred places, no real town or brand names; the
// mesas are unnamed generic far cards, never climbable. The pony, the herd, the
// wind and the story come in later slices.
//
//   z=-39 . . . far flat red-orange mesa cards in haze (beyond the box) . . .
//   [hoarding] GENERAL STORE (-26,-19)   MILK BAR (-6,-19)   LOST-AND-FOUND (16,-19)
//   MAIN STREET, 8 m wide, the dust spine, west to east (the boardwalk north of it)
//   THE CORRAL (4,16): a 20 x 12 m fence ring with its gate   WATER TANK (-34,22) on stilts
//   the Depot platform (-32,28): the spawn; a straight rail siding runs east
//   THE LONG TRAIL: the corral gate, out east over the flats, past the CACTUS GARDEN,
//   up to the WINDMILL LOOKOUT (30,-4) on a low earth rise, home along the north
//   z=36..39 THE ARROYO: a dry creek bed, 3 m wide, ramped and walkable
// =============================================================================

import { mulberry32 } from '../rng.js';

export const TUMBLEFORD_NAME = 'Tumbleford';
export const TUMBLEFORD_BOUNDS = Object.freeze({ minX: -45, maxX: 45, minZ: -39, maxZ: 39 }); // the spec's about 90 x 78 m plain
export const TUMBLEFORD_SPAWN = Object.freeze({ x: -32, z: 28 }); // at the Depot platform where the balloon lands, on the street's footpath

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: none in this place -----------------------------------------------------------------------------------------------
// The arroyo is a dry creek bed: a ramped, walkable shallow channel, no wading
// and no water (the spec's rule). There is no water anywhere in slice 1, so
// inWater is always false and there are no decks.
export const WATERS = freeze(/** @type {readonly { id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number, decks: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[] }[]} */ ([]));
/** True where the cat would be in water: never; the arroyo is dry and walkable, the tank's drip is scenery. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.length > 0;
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const BUILDINGS = freeze(/** @type {{ id: string, x: number, z: number, w: number, d: number }[]} */ ([
  freeze({ id: 'store', x: -26, z: -19, w: 8, d: 5 }), // the General Store: a porch, barrels, a hay bale, one job stop
  freeze({ id: 'milkbar', x: -6, z: -19, w: 9, d: 5 }), // the Milk Bar: the heart; a wide porch with two stools and a counter; no bottles, no cards
  freeze({ id: 'lostfound', x: 16, z: -19, w: 6, d: 4.5 }), // the Lost-and-Found: a small office; the plain tin star hangs on a hook here; lost-pet notices, no cell
])); // each is a false-front timber box with a porch roof the cat walks under (never onto: no roof walk)
export const TIN_STAR = freeze({ x: 16, z: -16.4, note: 'a plain six-point tin star, no lettering, no circle tips, on a hook over the Lost-and-Found: a town trophy, not a badge; the cat may be given it only as a keepsake (an owner decision)' });
export const DEPOT = freeze({ x: -32, z: 28, w: 6, d: 3 }); // the small station platform where the balloon lands (a later slice); a bench is a rest
export const TANK = freeze({ x: -36, z: 22, r: 2.2, h: 6 }); // (x was -34: its collider sat 0.6 m into the Depot footpath at x=-32) // the tall timber water tank on stilts: seen, not climbed; its spout drips (a later slice)
export const SIDING = freeze({ fromX: -29, toX: 1, z: 31 }); // the straight rail siding, 30 m, Depot to a buffer stop; the handcar (a stretch slice) runs it; rails are decoration, never colliders
export const CORRAL = freeze({ x: 4, z: 16, w: 20, d: 12, gate: freeze({ x: -6, z: 12 }) }); // the 20 x 12 m rail fence ring with its gate gap at the west corner: the ride starts there; she is never walled in
export const STABLE = freeze({ x: 11, z: 13.5, r: 1.2 }); // the stable lean-to inside the ring
export const TROUGH = freeze({ x: 4, z: 19 }); // the water trough in the corral (dry in slice 1's data)
export const CACTUS_GARDEN = freeze({ minX: 24, maxX: 42, minZ: 4, maxZ: 20 }); // rounded green cactus shapes: never a spined hazard; the game has no damage
export const LOOKOUT = freeze({ x: 30, z: -4, rise: 0.8 }); // the Windmill Lookout: a low earth rise (under 15 degrees), the best view
export const WINDMILL = freeze({ x: 30, z: -4, r: 0.7 }); // the windmill its own weight jams with a ball of tumbleweed (the story's key, a later slice); its tower is a collider
export const ARROYO = freeze({ width: 3, depth: 0.6, fromX: -40, toX: 40, ramp: freeze({ x: -12 }) }); // the dry creek bed south of the town: ramped and walkable, no wading, no holes
export const MESA_CARDS = freeze({ note: 'far flat red-orange mesa cards in haze beyond the box: generic trapezoids of our own proportions, never named, never climbable, never a copy of a famous silhouette' });

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('street', -6, -11, 24, 'Main Street'),
  Z('depot', -32, 26, 9, 'The Depot'),
  Z('corral', 4, 16, 12, 'The Corral'),
  Z('flats', 24, 14, 14, 'The Tumbleweed Flats'),
  Z('lookout', 30, -4, 9, 'The Windmill Lookout'),
  Z('arroyo', 0, 37, 20, 'The Arroyo'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs, role = /** @type {'street' | 'boards' | 'arroyo' | 'longtrail' | 'trail'} */ ('trail')) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))), role }); // role: how the builder draws it
export const PATHS = freeze([
  // (Layout fix: Main Street was at z=-16, straight through the three buildings' wall rows; it is now z=-11, just south of their porches, which face it)
  group(8, [[-42, -11, 40, -11]], 'street'),// Main Street: the dust spine, 8 m wide, east to west (no kerb, no drop)
  group(1.5, [[-32, -14.9, 20, -14.9]], 'boards'),// the short boardwalk footpath along the building fronts (was behind them at z=-22.2, on their back walls)
  group(1.6, [[-32, -14.9, -32, 28]]), // the footpath from the boardwalk down to the Depot platform
  group(2, [[-6, 12, -20, 20], [-20, 20, -32, 28]]), // the way from the corral gate out to the Depot (the 4 m track [-6,16]-[-6,12] along the west rail is removed: it only ran down the fence line)
  group(2, [[4, 12, 20, 2], [20, 2, 28, -0.6], [28, -0.6, 33.5, -1.5], [33.5, -1.5, 34, -5], [34, -5, 31, -7]], 'longtrail'),// the Long Trail's first leg: the corral east, past the flats, round the windmill's east side (it ended on the tower)
  group(2, [[31, -7, 14, -10], [14, -10, -2, -10], [-2, -10, -6, 4], [-6, 4, -6, 12]], 'longtrail'), // the Long Trail home: back west along the north edge and down to the gate (began on the windmill's collider)
  group(1.5, [[-12, -11, -12, 37]]), // the path down to the arroyo ramp
  group(2, [[-40, 37, 40, 37]], 'arroyo'),// the walkable bed of the arroyo itself: a ramped, dry channel, 3 m wide
  group(1.5, [[-32, 28, -20, 36]]), // the link from the Depot down to the arroyo walk
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = (bx - ax) ** 2 + (bz - az) ** 2;
      if (len === 0) continue; // no zero-length path segments
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len);
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the seeded scatters: rounded cacti in the garden and a few mesquite dots on the flats ------------------------------------------
/** Where a cactus may stand: inside the cactus garden, clear of the paths and the trail with a margin. */
function cactusRoom(/** @type {number} */ x, /** @type {number} */ z) {
  const g = CACTUS_GARDEN;
  if (x < g.minX + 1 || x > g.maxX - 1 || z < g.minZ + 1 || z > g.maxZ - 1) return false;
  if (pathGap(x, z) < 1.5) return false;
  return true;
}
export function cactiScatter() {
  const rnd = mulberry32(0xcaff00);
  /** @type {{ x: number, z: number, s: number, yaw: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 8 && tries < 400) {
    tries += 1;
    const x = CACTUS_GARDEN.minX + 1 + rnd() * (CACTUS_GARDEN.maxX - CACTUS_GARDEN.minX - 2);
    const z = CACTUS_GARDEN.minZ + 1 + rnd() * (CACTUS_GARDEN.maxZ - CACTUS_GARDEN.minZ - 2);
    if (!cactusRoom(x, z)) continue;
    if (out.some((k) => Math.hypot(x - k.x, z - k.z) < 2.5)) continue; // at least 2.5 m apart: a garden, not a hedge of posts
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(0.6 + rnd() * 0.8), yaw: round2(rnd() * Math.PI * 2) })); // rounded green shapes, never a hazard
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** The three buildings' boxes (two wall rows each, so she cannot stand inside), the tank on its stilts, the windmill's tower, the stable lean-to, the trough and the cacti, as { x, z, r } circles (the walk's colliders). The rails, the mesa cards and the far hoarding are drawn by the builder; the arroyo is dry ground; there is no water. */
export function tumblefordColliders() {
  const rows = [];
  for (const b of BUILDINGS) {
    const half = b.d / 2;
    // (Layout fix: two rows left a 1.6 m open corridor between them and 1.1 m gaps between circles on the 9 m Milk Bar: she could walk into the walls. Now three rows, circles never more than 2.4 m apart.)
    const n = Math.ceil((b.w - 2.4) / 2.4) + 1;
    for (let i = 0; i < n; i++) {
      const x = round2(b.x - b.w / 2 + 1.2 + i * (b.w - 2.4) / (n - 1));
      for (const z of [b.z - half + 0.6, b.z, b.z + half - 0.6]) rows.push({ x, z: round2(z), r: 1.1 });
    }
  }
  return [
    ...rows,
    { x: TANK.x, z: TANK.z, r: TANK.r },
    { x: WINDMILL.x, z: WINDMILL.z, r: WINDMILL.r },
    { x: STABLE.x, z: STABLE.z, r: STABLE.r },
    { x: TROUGH.x, z: TROUGH.z, r: 1.0 },
    ...cactiScatter().map((k) => ({ x: k.x, z: k.z, r: round2(0.35 * k.s) })),
  ];
}

// ---- the look (start: sand, dust-orange, timber brown, sky-blue; red only on the far mesas and flags) -------------------------------------------------
export const LOOK = freeze({
  top: 0xa9c4d8, horizon: 0xf0e4c8, // a huge pale sky over the plain
  sand: 0xd8c49a, dust: 0xb99a68, path: 0xc0a074, // the dry plain; the street's dust; the trails
  timber: 0x8a6a4a, roof: 0x6f5a42, rock: 0xb08858, // the false fronts and porch roofs; the cactus garden's ground
  mesa: 0xc06a3e, flag: 0xb8362a, cactus: 0x7a9a5e, // the far mesa cards; the red trail flags (an accent only); the rounded cacti
});
export const TUMBLEFORD_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [-32, 28], // the spawn, at the Depot platform
  [-6, -15], // the Milk Bar porch, the heart of the town (a step off the street's dust, in front of the wide porch)
  [-26, -15], // the General Store porch
  [16, -15], // the Lost-and-Found, with the tin star on its hook
  [4, 16], // the Corral, where the Long Trail starts
  [31, -7], // the Windmill Lookout, the best view (was (30, -4): the tower's own collider; this is the trail's joint at its foot)
  [-12, 37], // the arroyo ramp, the dry creek bed
  [32, 12], // the cactus garden, on the flats
].map(([x, z]) => freeze({ x, z }))));
