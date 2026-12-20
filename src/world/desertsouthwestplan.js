// =============================================================================
// LONG SHADOW FLATS: THE PLAN (slice 1: the place). A desert Southwest of flat red ground (100 x 80 m, at most 0.6 m of roll):
// the mile post and the straight road at the south edge running north toward the buttes; Sunset Rock (a 1.2 m knoll) in the west;
// the dry wash cut 0.4 m, a 70 m diagonal from the north-east down to the south-west, with the Rock Pool in its shallow end;
// the Gap in the north-east between two near buttes (11 and 13 m, 10 m apart); Mosey's juniper shade and the shelter knoll in the
// south-east. The far buttes, the spire with its two low ridges and the three horses are horizon shapes OUTSIDE the bounds, never
// targets: the spire is only admired from afar and is never named (the spec's respect rules). Pure data and pure functions (no
// THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. No real place, street,
// person or building is named; no people at all (animals only, a later slice); no Navajo content of our own making.
//
//        the far buttes and the spire (horizon, out of bounds, never named, never a target) ~ ~ ~ ~ ~
//                          BUTTE 11 m        THE GAP (10 m apart)        BUTTE 13 m
//                             _/_                |  \                        \_\
//        the wash runs from the north-east (40, -34) down to the south-west (-36, 30); the ROCK POOL in its shallow end
//   THE ROAD: mile post (0, 38) at the south edge, straight north to (0, -36), toward the buttes
//   SUNSET ROCK (-38, 6): a 1.2 m knoll, the best photo; the road's west track leads to it
//   THE SHADE (30, 30): Mosey's juniper and the shelter knoll; a worn track runs north to the Gap
//   SPAWN (0, 36) on the road at the mile post, looking north up it
//   open desert is walkable everywhere inside the bounds; the edges thicken with sagebrush and a low rise
// =============================================================================

import { mulberry32 } from '../rng.js';

export const DESERTSOUTHWEST_NAME = 'Long Shadow Flats'; // our own made-up land: no real place, street, person or building is named anywhere a child sees
export const DESERTSOUTHWEST_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -40, maxZ: 40 }); // 100 x 80 m walkable (est.), as the spec's layout section says
export const DESERTSOUTHWEST_SPAWN = Object.freeze({ x: 0, z: 36 }); // on the road at the mile post, 1 m inside its edge, looking north up it toward the buttes

const freeze = Object.freeze;

// ---- the ground and the wash: flat red ground, the wash cut 0.4 m, ankle-deep water in the pool --------------------------------------------------------------------
export const GROUND = freeze({ heightfield: true, red: true, roll: 0.6 }); // flat red ground with at most 0.6 m of roll (est.): no cliffs, no drop
export const WASH = freeze({ from: freeze({ x: 40, z: -34 }), to: freeze({ x: -36, z: 30 }), cut: 0.4, width: 3 }); // the dry wash: a 70 m diagonal from the north-east down to the south-west, cut 0.4 m (est.), about 3 m wide
export const ROCK_POOL = freeze({ x: -32, z: 26, r: 3.5, depth: 0.15 }); // the Rock Pool in the wash's shallow end: ankle deep (0.15 m, est.), wading never swimming
/** True where the cat would be in water: the pool's shallow dish (the wash bed itself is dry ground she walks down into). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return Math.hypot(x - ROCK_POOL.x, z - ROCK_POOL.z) < ROCK_POOL.r;
}

// ---- the landmarks (positions only in slice 1): the mile post, Sunset Rock, the Gap's buttes, the shade ----------------------------------------------------------------
export const MILE_POST = freeze({ x: 0, z: 38 }); // the mile post and the road's start: the arrival, at the south edge's middle
export const SUNSET_ROCK = freeze({ x: -38, z: 6, h: 1.2, r: 2.5 }); // Sunset Rock: a 1.2 m knoll in the west, the best photo and the story's end; the only thing to hop on (small rocks of our own)
export const BUTTE_1 = freeze({ x: -8, z: -34, h: 11, r: 5 }); // the first near butte of the Gap: 11 m tall (est.), a wall with no ledges (buttes are not toys)
export const BUTTE_2 = freeze({ x: 8, z: -32, h: 13, r: 5 }); // the second near butte: 13 m tall (est.), 10 m apart (est.): the Gap between them is the sunset trek
export const THE_GAP = freeze({ x: 0, z: -33, w: 10 }); // the Gap: between the two buttes, 10 m apart (est.); the sunset trek runs through its long shadows
export const SHADE = freeze({ x: 30, z: 30, r: 4 }); // Mosey's juniper shade (south-east): home; the shelter knoll beside it (a later slice's prop)
export const SHELTER_KNOLL = freeze({ x: 34, z: 33, h: 1 }); // the shelter knoll beside the shade: a small rise of our own, hop-able

// ---- the horizon (OUTSIDE the bounds, never targets): the far buttes, the spire, the ridges, the horses -----------------------------------------------------------------------------------------
export const HORIZON = freeze({
  spire: freeze({ x: -120, z: -140, note: 'the spire with its two low ridges: admired from afar only, never named, never a target (the spec\'s respect rules)' }),
  farButtes: freeze([freeze({ x: -90, z: -110 }), freeze({ x: 60, z: -120 }), freeze({ x: 110, z: -60 })]), // a ring of flat butte shapes 90 to 130 m out
  horses: freeze([freeze({ x: -70, z: -90 }), freeze({ x: -66, z: -94 }), freeze({ x: -74, z: -92 })]), // three horses walking slowly: ordinary animals, far away
});

// ---- the paths: [x1, z1, x2, z2] segments by width (metres); open desert is walkable everywhere inside the bounds -----------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(4, [[0, 40, 0, -36]]), // the road: straight north from the mile post toward the buttes, carrying on past the edge
  group(2, [[0, 6, -38, 6]]), // the road's west track: from the road to Sunset Rock
  group(2, [[30, 30, 30, -20], [30, -20, 8, -30]]), // the shade's track: from the juniper north, then west to the Gap's east butte
  group(2, [[-38, 6, -36, 26]]), // the wash bank's track: from Sunset Rock down to the Rock Pool's north bank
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

// ---- the zones the spec names ----------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('road', 0, 2, 26, 'The Road'),
  Z('sunset', -38, 6, 8, 'Sunset Rock'),
  Z('wash', 2, -2, 30, 'The Dry Wash'),
  Z('pool', -32, 26, 7, 'The Rock Pool'),
  Z('gap', 0, -33, 12, 'The Gap'),
  Z('shade', 32, 31, 8, 'The Juniper Shade'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded scatters: sagebrush thickening at the edges, small rocks of our own, the juniper -----------------------------------------------------------------------------
const DRY = freeze([0x9a8f6a, 0x8f9a6a, 0xa89a72]);
/** Where a scatter may stand: inside the bounds, clear of the paths, the pool, the buttes, the knolls and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = DESERTSOUTHWEST_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - BUTTE_1.x, z - BUTTE_1.z) < BUTTE_1.r + 1.5 + r) return false;
  if (Math.hypot(x - BUTTE_2.x, z - BUTTE_2.z) < BUTTE_2.r + 1.5 + r) return false;
  if (Math.hypot(x - SUNSET_ROCK.x, z - SUNSET_ROCK.z) < SUNSET_ROCK.r + 1 + r) return false;
  if (Math.hypot(x - SHELTER_KNOLL.x, z - SHELTER_KNOLL.z) < 2 + r) return false;
  if (Math.hypot(x - DESERTSOUTHWEST_SPAWN.x, z - DESERTSOUTHWEST_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ count, /** @type {(i: number) => [number, number]} */ spot) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    const [bx, bz] = spot(i);
    const x = bx + (rnd() - 0.5) * 2.4, z = bz + (rnd() - 0.5) * 2.4;
    const s = 0.7 + rnd() * 0.6;
    if (!room(x, z, 0.4 * s)) continue;
    out.push(freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, colour: DRY[Math.floor(rnd() * DRY.length)] }));
  }
  return out;
}
/** The sagebrush: thickening toward the edges (the spec's edges rule), scattered on a seeded stream. */
export function sagebrush() {
  const edge = (/** @type {number} */ i) => { const a = (i / 24) * Math.PI * 2; return /** @type {[number, number]} */ ([Math.cos(a) * 44, Math.sin(a) * 34]); };
  const inner = (/** @type {number} */ i) => /** @type {[number, number]} */ ([-30 + (i % 8) * 8, -24 + Math.floor(i / 8) * 16]);
  return [...scatter(0xd5, 24, edge), ...scatter(0x51, 12, inner)];
}
/** The small rocks of our own: hop-able, never buttes, never the sacred spire (the spec's "buttes are not toys"). */
export function smallRocks() {
  return scatter(0x72, 8, (i) => [-20 + i * 6, 14 - (i % 3) * 10]);
}
/** The juniper of the shade: one tree, at its spot. */
export function juniper() {
  return freeze({ x: SHADE.x, z: SHADE.z, s: 1.4 });
}

// ---- everything solid: the two near buttes, Sunset Rock, the shelter knoll, the juniper's trunk, the small rocks ---------------------------------------------------------------------
export function desertColliders() {
  return [
    { x: BUTTE_1.x, z: BUTTE_1.z, r: BUTTE_1.r }, // the first near butte: a wall with no ledges
    { x: BUTTE_2.x, z: BUTTE_2.z, r: BUTTE_2.r }, // the second near butte: the Gap between them stays open
    { x: SUNSET_ROCK.x, z: SUNSET_ROCK.z, r: SUNSET_ROCK.r }, // Sunset Rock: the knoll itself is solid; she sits on top (a later slice)
    { x: SHELTER_KNOLL.x, z: SHELTER_KNOLL.z, r: 1.6 }, // the shelter knoll: a small rise of our own
    { x: juniper().x, z: juniper().z, r: 0.5 }, // the juniper's trunk: solid; its shade is the rest
    ...smallRocks().map((r) => ({ x: r.x, z: r.z, r: Math.round(0.4 * r.s * 100) / 100 })), // the small rocks: hop-able, solid
  ];
}

// ---- the look: red ground, a huge sky, the wash's pale bed ---------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x7ab8e0, horizon: 0xf0e0c0, // a very big sky over a pale haze
  ground: 0xc08a5a, wash: 0xd8c8a8, path: 0xc9a878, // flat red ground, the wash's pale bed, the tracks
  water: 0x9fb8c4, // the Rock Pool: ankle deep, silver in the sun
  rock: 0x8a5a3a, // the buttes and the knolls: red-brown rock
});
export const DESERTSOUTHWEST_POIS = freeze([
  [0, 36], // the spawn: on the road at the mile post
  [0, 38], // the mile post: the arrival
  [-38, 6], // Sunset Rock: the knoll's foot, where she sits and looks
  [-32, 26], // the Rock Pool: its north bank, beside the water
  [0, -33], // the Gap: between the two buttes, in the long shadows
  [30, 30], // the juniper shade: Mosey's home
].map(([x, z]) => freeze({ x, z })));
