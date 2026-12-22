// =============================================================================
// ALPINE VILLAGE: THE PLAN (slice 1: the place). A high mountain-meadow village on one green slope (96 x 84 m, north = the snowy peaks
// behind a 3 m rock wall): the village core with six chalets and window boxes, the spring-fed fountain in the middle, the little dairy
// and the home pasture beside it, four hay huts scattered on the slope, three far meadows (west, mid-north, east), the path loop
// village -> west -> mid -> east -> village with a spur up to the viewing hut, and the cable car's valley station at the village edge
// with its wire running up to the top station and viewing hut in the north-east. Pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). North is -z, east is +x, metres. "Alpine Village" is a placeholder name (the spec's
// owner decision); no real place, street, building or person is named. Nothing real is sacred here and nothing is a toy of anything:
// the hay huts have colliders only on their feet, never a ledge; the deck is the one perch; the peaks are a backdrop behind the wall,
// never walkable. The herd, the bells, the cheesemakers and the ride are later slices.
//
//   N: THE SNOWY PEAKS (a backdrop band along the north edge, behind the 3 m rock wall; not walkable)
//   =================================================================== THE ROCK WALL (y top 3) =====
//        MID MEADOW (-4, -30)                                  ~ THE VIEWING HUT (26, -32), the cable car's top station
//   the cable wire from the valley station (-24, 18) up to the top station, climbing the slope
//        WEST MEADOW (-38, -4)            the path loop:      /       \        EAST MEADOW (36, -14)
//            \                village -> west -> mid -> east -> village, the spur up to the hut
//             \               the hay huts on the slope (four, each walkable-beside, never a perch)
//   ============ THE VILLAGE CORE (about 40 x 16 m, south-centre) =================
//   [chalet] [chalet]        THE FOUNTAIN (3 m basin, the middle)        [chalet] [chalet]
//   [chalet]                 the HOME PASTURE (14 x 8, a low fence with an open gate)   [DAIRY 6 x 4]
//   the valley station (-24, 18) at the village edge
//   SPAWN (0, 38), on the village lane at the south edge, the whole village in view, north
//   ~ hedge and rail all round the walk's rim; bright clear sky, never snow on the ground ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const ALPINEVILLAGE_NAME = 'Alpine Village'; // a placeholder (the spec's owner decision, section 10)
export const ALPINEVILLAGE_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
export const ALPINEVILLAGE_SPAWN = Object.freeze({ x: 0, z: 38 }); // on the village lane at the south edge, the whole village in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the slope and the rim -------------------------------------------------------------------------------------------------------------------------------------------------------
export const SLOPE = freeze({ rise: 10, maxDeg: 28, southY: 0, northY: 10 }); // the height range is about 10 m south to north; never more than 28 degrees anywhere walkable
export const ROCK_WALL = freeze({ minX: -48, maxX: 48, z: -40.5, h: 3 }); // the 3 m rock wall along the north edge: the peaks behind it are a backdrop, the wall is solid ground, not a perch
export const PEAKS = freeze({ band: freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: -40.5 }), cones: 6, behind: true }); // a few cheap low-poly cones, drawn behind the wall; never walkable
export const RIM = freeze({ hedge: true, rail: true }); // the walk's rim is a hedge and rail all round: every edge is blocked, no ledge, no open water anywhere

/** The ground's height at (x, z): a steady climb from the south (y 0) to the north (y 10). */
export function slopeY(/** @type {number} */ _x, /** @type {number} */ z) {
  const t = (ALPINEVILLAGE_BOUNDS.maxZ - z) / (ALPINEVILLAGE_BOUNDS.maxZ - ALPINEVILLAGE_BOUNDS.minZ);
  return round2(SLOPE.rise * Math.min(1, Math.max(0, t)));
}

// ---- the village core and its things ------------------------------------------------------------------------------------------------------------------------------------------------
export const VILLAGE = freeze({ minX: -20, maxX: 20, minZ: 14, maxZ: 30 }); // about 40 x 16 m in the south-centre
export const CHALETS = freeze((/** @type {[number, number][]} */ ([[-18, 14], [-18, 25], [18, 15], [18, 22], [-6, 15], [6, 15]])).map(([x, z]) => freeze({ x, z, w: 8, d: 6, y: 0 }))); // six wooden chalets with window boxes, about 8 x 6 m each
export const FOUNTAIN = freeze({ x: 0, z: 24, r: 1.5 }); // the spring-fed fountain, a 3 m basin in the middle of the village
export const DAIRY = freeze({ x: -12, z: 20, w: 6, d: 4, y: 0 }); // the little dairy, one cheesemaker beside it (a later slice)
export const PASTURE = freeze({ minX: -20, maxX: -6, minZ: 24, maxZ: 32, fenceH: 0.9, gate: freeze({ run: 'z', at: -12, w: 2.4 }) }); // the home pasture beside the dairy: a low wooden fence with a gate that never closes on her
export const HAY_HUTS = freeze((/** @type {[number, number][]} */ ([[-38, 10], [-24, -18], [6, -30], [30, 8]])).map(([x, z]) => freeze({ x, z, s: 4, collidersOnFeet: true }))); // four hay huts scattered on the slope, each a small shelter she can walk beside; colliders on their feet only, never a perch
export const WEST_MEADOW = freeze({ x: -38, z: -4, across: 18, fromVillage: 32 }); // the west far meadow, about 18 m across, 25 to 40 m from the village by a path
export const MID_MEADOW = freeze({ x: -4, z: -30, across: 18, fromVillage: 52 }); // the mid-north far meadow
export const EAST_MEADOW = freeze({ x: 36, z: -14, across: 18, fromVillage: 48 }); // the east far meadow
export const VALLEY_STATION = freeze({ x: -24, z: 18, w: 6, d: 4 }); // the cable car's valley station at the village edge
export const TOP_STATION = freeze({ x: 26, z: -32, w: 5, d: 5 }); // the top station in the north-east, beside the viewing hut
export const VIEW_HUT = freeze({ x: 26, z: -32, deck: freeze({ w: 5, d: 5, rail: true }), step: true }); // the viewing hut: a flat deck with a rail (the one perch in the place), the peaks framed for the view
export const WIRE = freeze({ from: [-24, 18], to: [26, -32], lengthM: 70.7, climbM: 6 }); // the cable wire up the slope; the spec's "about 55 m" does not fit the stations at the village edge and the north-east, so this is the true run (an unsure number, noted in the result)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 38, 0, 28]]), // the village lane: in from the south edge to the village core
  group(3, [[-4, 28, 20, 28]]), // the village crossing: east and west through the core
  group(3, [[-4, 28, -4, 34], [-4, 34, -24, 36], [-24, 36, -38, -4]]), // out of the village, round the pasture's south, up to the west meadow
  group(3, [[-3.2, 28, -3.2, 22], [-3.2, 22, 0, 17], [0, 17, -2, -30]]), // north from the crossing to the mid meadow: round the fountain's west side, then between the two middle chalets (a straight line at x -2 ran over the fountain and the west chalet)
  group(3, [[-2, -30, 6, -22], [6, -22, 36, -14]]), // on across the slope to the east meadow
  group(3, [[11, 28, 12, 13], [12, 13, 36, -14]]), // the east exit to the east meadow (a metre east of its first line, which ran under the middle-east chalet)
  group(3, [[36, -14, 40, 14], [40, 14, 16, 34], [16, 34, 11, 28]]), // and back along the east and south to the village: the loop closes
  group(2, [[22, -18, 23.6, -29.7]]), // the short spur up to the viewing hut, ending at its door (it used to end inside the station's circle)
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

/** There is no water here (the fountain is a basin, the peaks are a backdrop): true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('village', 0, 22, 14, 'The Village'),
  Z('pasture', -13, 28, 8, 'The Home Pasture'),
  Z('west', WEST_MEADOW.x, WEST_MEADOW.z, 9, 'The West Meadow'),
  Z('mid', MID_MEADOW.x, MID_MEADOW.z, 9, 'The Mid Meadow'),
  Z('east', EAST_MEADOW.x, EAST_MEADOW.z, 9, 'The East Meadow'),
  Z('huts', -24, -18, 12, 'The Hay Huts'),
  Z('view', VIEW_HUT.x, VIEW_HUT.z, 8, 'The Viewing Hut'),
  Z('peaks', 0, -41, 20, 'The Snowy Peaks'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded trees, flowers and rocks ----------------------------------------------------------------------------------------------------------------------------------------------
const PINES = freeze([0x3f5d43, 0x4a6b4e, 0x375239]); // the dark green of the slope's pines
const FLOWERS = freeze([0xd8b7d8, 0xe8d070, 0xc8d8f0, 0xf0e0a0]); // wild flowers as vertex colour: a few soft colours on the green
/** Where a tree or rock may stand: inside the bounds and clear of the rim, clear of the paths, the village core, the huts, the meadows' centres, the stations and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = ALPINEVILLAGE_BOUNDS;
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 3.5 + r || z > B.maxZ - 2 - r) return false; // the rim's hedge and rail, and the rock wall's strip
  if (pathGap(x, z) < 0.6 + r) return false; // nothing solid crowds a path's edge: no rock can wall her in along the rim
  if (pathGap(x, z) < 1 + r) return false;
  if (x > VILLAGE.minX - 2 - r && x < VILLAGE.maxX + 2 + r && z > VILLAGE.minZ - 2 - r && z < VILLAGE.maxZ + 2 + r) return false; // the village core
  if (x > PASTURE.minX - 1.5 - r && x < PASTURE.maxX + 1.5 + r && z > PASTURE.minZ - 1.5 - r && z < PASTURE.maxZ + 1.5 + r) return false;
  if (HAY_HUTS.some((h) => Math.hypot(x - h.x, z - h.z) < 4 + r)) return false;
  if ([WEST_MEADOW, MID_MEADOW, EAST_MEADOW].some((mm) => Math.hypot(x - mm.x, z - mm.z) < 8 + r)) return false; // the meadows stay open
  if (Math.hypot(x - VALLEY_STATION.x, z - VALLEY_STATION.z) < 5 + r) return false;
  if (Math.hypot(x - TOP_STATION.x, z - TOP_STATION.z) < 6 + r) return false;
  if (Math.hypot(x - ALPINEVILLAGE_SPAWN.x, z - ALPINEVILLAGE_SPAWN.z) < 4) return false;
  return true;
}
function pineSpots() {
  const rnd = mulberry32(0xa19e);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 200 && out.length < 40; i++) {
    const side = Math.floor(rnd() * 4);
    const x = side === 0 ? -44 + rnd() * 88 : side === 1 ? 44 - rnd() * 2 : side === 2 ? -44 + rnd() * 2 : -45 + rnd() * 3;
    const z = side === 0 ? (rnd() < 0.5 ? -36 : 38) : -36 + rnd() * 74;
    const s = 1.4 + rnd() * 0.8;
    if (!room(x, z, 0.45 * s)) continue;
    if (x > ALPINEVILLAGE_BOUNDS.maxX - 3 || z < ALPINEVILLAGE_BOUNDS.minZ + 5.5) continue; // none crowds a rim strip: a trunk can never wall a pocket off
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: PINES[Math.floor(rnd() * PINES.length)] }));
  }
  return out;
}
export function flowers() {
  const rnd = mulberry32(0xf10e);
  /** @type {{ x: number, z: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 500 && out.length < 120; i++) {
    const x = -44 + rnd() * 88, z = -36 + rnd() * 74;
    if (!room(x, z, 0.3)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), colour: FLOWERS[Math.floor(rnd() * FLOWERS.length)] }));
  }
  return out;
}
function rockSpots() {
  const rnd = mulberry32(0x30c1);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let i = 0; i < 90 && out.length < 14; i++) {
    const x = -44 + rnd() * 88, z = -36 + rnd() * 74;
    const r = 0.4 + rnd() * 0.45;
    if (!room(x, z, r)) continue;
    if (x > ALPINEVILLAGE_BOUNDS.maxX - 3 || x < ALPINEVILLAGE_BOUNDS.minX + 3 || z < ALPINEVILLAGE_BOUNDS.minZ + 5.5) continue; // none crowds a rim strip: a boulder can never wall a pocket off
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r) }));
  }
  return out;
}
// The pines and the rocks never crowd each other or the rim: a trunk or a boulder can never wall a pocket off the walk.
export function slopeTrees() {
  const rocks = rockSpots();
  return pineSpots().filter((t) => !rocks.some((k) => Math.hypot(t.x - k.x, t.z - k.z) < 0.45 * t.s + k.r + 1.2) && !(t.x > ALPINEVILLAGE_BOUNDS.maxX - 3) && !(t.z < ALPINEVILLAGE_BOUNDS.minZ + 7.5));
}

export function slopeRocks() {
  const trees = slopeTrees();
  return rockSpots().filter((k) => !trees.some((t) => Math.hypot(k.x - t.x, k.z - t.z) < k.r + 0.45 * t.s + 1.2) && !(k.x > ALPINEVILLAGE_BOUNDS.maxX - 3) && !(k.x < ALPINEVILLAGE_BOUNDS.minX + 3) && !(k.z < ALPINEVILLAGE_BOUNDS.minZ + 7.5));
}

// ---- the pasture fence: a low wooden fence with a gate that never closes on her; the posts are the only colliders -------------------------------------------------------------------
export function pastureFencePosts() {
  const P = PASTURE, posts = /** @type {{x: number, z: number, r: number}[]} */ ([]);
  const add = (/** @type {number} */ x, /** @type {number} */ z) => posts.push(freeze({ x: round2(x), z: round2(z), r: 0.12, h: P.fenceH }));
  const inGate = (/** @type {number} */ v) => P.gate.run === 'z' && Math.abs(v - P.gate.at) < P.gate.w / 2 + 0.5;
  for (let x = P.minX; x <= P.maxX + 0.01; x += 2.4) { if (!inGate(x)) add(x, P.minZ); if (!inGate(x)) add(x, P.maxZ); } // the north and south runs keep the gate's gap open
  for (let z = P.minZ; z <= P.maxZ + 0.01; z += 2) { add(P.minX, z); add(P.maxX, z); } // the east and west runs
  return posts;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------------------------------------------------
/** Tree trunks, the mossy rocks, the chalets, the dairy, the fountain's basin, the hay huts' feet, the pasture fence posts and the stations, as { x, z, r } circles. The rock wall and the rim are drawn ground and hedge, not colliders here (the flood test blocks the edges); the hay huts have colliders on their feet only, never a ledge; the viewing hut's deck is the one perch. */
export function alpineVillageColliders() {
  return [
    ...slopeTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...slopeRocks().map((k) => ({ x: k.x, z: k.z, r: k.r })),
    ...CHALETS.map((c) => ({ x: c.x, z: c.z, r: 3.6 })), // a circle that holds each 8 x 6 m chalet
    { x: DAIRY.x, z: DAIRY.z, r: 2.6 }, // the little dairy: a circle that holds its 6 x 4 m plan
    { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r },
    ...HAY_HUTS.flatMap((h) => [{ x: h.x - 1.5, z: h.z, r: 0.35 }, { x: h.x + 1.5, z: h.z, r: 0.35 }]), // the huts' feet only: never a perch
    { x: VALLEY_STATION.x, z: VALLEY_STATION.z, r: 2.4 },
    { x: TOP_STATION.x, z: TOP_STATION.z, r: 2.2 },
    ...pastureFencePosts(),
    ...CORNER_COLLIDERS,
  ];
}
/** The nature corners' three big things (alpinecorners.js CORNERS, kept in step by a test): the fallen log as four circles along it, the cut stump and the mossy boulder. Small, so the cat cannot walk through them. */
export const CORNER_COLLIDERS = freeze([
  [2.77, 34.04], [2.83, 33.34], [2.87, 32.66], [2.93, 31.96], // the log, lying from (2.75, 34.3) to (2.95, 31.7)
  [3.3, 30.8], // the stump
  [-32.8, 20.5], // the boulder (the only big one, r 0.7)
].map(([x, z]) => freeze({ x, z, r: x < 0 ? 0.7 : 0.26 }))); // the log and stump circles are small: they are the real log's own width

// ---- the look (start: a bright clear day; the sky may ease into a warm gold late afternoon, never into darkness) ---------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x9fc4e8, horizon: 0xf0ead8, // a bright clear sky over a warm haze
  grass: 0x7fa35e, pine: 0x3f5d43, hay: 0xd8c478, stone: 0xc9bda6,
  wood: 0x8a6242, red: 0xb6402b, // the chalets' shutters and the cabin: one matte red
  snow: 0xe8eef2, // the peaks' snow, far off and colour-only
});
export const ALPINEVILLAGE_POIS = freeze([
  [0, 38], // the spawn, on the village lane
  [0, 22], // the fountain, a step off it
  [-12, 24], // the pasture's open gate
  [-38, -4], // the west meadow
  [-4, -30], // the mid meadow
  [36, -14], // the east meadow
  [-21, 18], // the valley station
  [24, -30], // the top station and the viewing hut's deck
  [-36, 12], // a hay hut, walked beside
].map(([x, z]) => freeze({ x, z })));
