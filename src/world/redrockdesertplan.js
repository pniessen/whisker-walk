// =============================================================================
// LONG SHADOW FLATS: THE PLAN (slice 1: the place). A wide red desert under a
// huge sky in two zones: the Flats (the road, the sagebrush, two buttes, the
// dry wash and the rock pool) and the Stone Windows behind the rock rim (the
// landing shelf, the potholes, the fin walk and its slots, the freestanding
// arch, the frame stone and the Long Span): pure data and pure functions (no
// THREE, no clock, no Math.random; the scatters use seeded streams). North is
// -z, east is +x, metres. A made-up land: no real park, mountain or arch name
// anywhere; the far skyline is flat-topped mesas only (no spire, no pinnacle);
// no rock art of any kind; no people, animals come in later slices. The
// weather, the cast, the story and the jobs are later slices.
//
//        z=-120  . . . the Long Span (a thin arch, the path runs under) . . .
//        freestanding arch (west rim)      THE BOWL       frame stone
//        z=-84: the living crust, ringed by its cairns        fin walk + slots
//        z=-66: the nine potholes (dry until rain)     Balanced Rock, Double Arch
//        z=-50: the landing shelf, with its cairn
//  z=-40 ================= the low rock rim, the GAP the one way through =====
//        the buttes at the Gap        the dry wash (dry for now)
//        Mosey's juniper shade (SE)          Sunset Rock knoll (W)
//        the rock pool (ankle deep)          the road, the mile post
//        z=+40: SPAWN at the south end of the road
// =============================================================================

import { mulberry32 } from '../rng.js';

export const REDROCKDESERT_NAME = 'Long Shadow Flats';
export const REDROCKDESERT_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -120, maxZ: 40 }); // the spec's 100 x 160 m, two zones of 100 x 80
export const REDROCKDESERT_SPAWN = Object.freeze({ x: 0, z: 34 }); // on the road at the south end, looking north up the flats

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the rock pool at the dry wash's south-west end (ankle deep, never swimming; the wash itself is dry in slice 1) ----
export const ROCK_POOL = freeze({ minX: -30, maxX: -23, minZ: 14, maxZ: 21 });
export const WATERS = freeze(/** @type {{ id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number }[]} */ ([
  freeze({ id: 'pool', kind: /** @type {const} */ ('rect'), minX: ROCK_POOL.minX, maxX: ROCK_POOL.maxX, minZ: ROCK_POOL.minZ, maxZ: ROCK_POOL.maxZ }),
]));
/** True where the cat would be in the rock pool: inside its rect (no deck; the paths never cross it; it stays ankle deep). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const ROAD = freeze({ x: 0, minZ: -28, maxZ: 36, milePost: freeze({ x: 1.9, z: 20 }) }); // the straight road, running north, ending near the Gap
export const SUNSET_ROCK = freeze({ x: -36, z: 10, r: 1.5, h: 1.2 }); // the knoll to sit and look: the mesas, the sky (a mound the cat stands beside, not on)
export const DRY_WASH = freeze({ from: freeze({ x: 30, z: -30 }), to: freeze({ x: -26, z: 18 }) }); // a 70 m diagonal, dry until the storm (slice 2); ground data only
export const BUTTES = freeze(/** @type {{ x: number, z: number, r: number, h: number }[]} */ ([
  freeze({ x: 22, z: -37, r: 2.5, h: 11 }), // the two buttes that frame the Gap (the spec's 11 and 13 m, est.)
  freeze({ x: 34, z: -37, r: 2.5, h: 13 }),
]));
export const THE_GAP = freeze({ x: 28, z: -40, w: 5 }); // the one way through the rock rim, always open
export const JUNIPER_SHADE = freeze({ x: 20.5, z: 26.5, r: 1.0 }); // Mosey's juniper and the shelter knoll beside it (the knoll's shape is slice-1 greybox data)
export const RIM = freeze({ z: -40, r: 0.5, step: 0.9, gapMinX: 25.4, gapMaxX: 30.6 }); // the low rock rim splitting the two zones, its gap only at the Gap
export const LANDING_SHELF = freeze({ x: 26, z: -50, cairn: freeze({ x: 27.5, z: -51.5 }) }); // the landing shelf just north of the Gap: flat slickrock and a cairn
export const POTHOLES = freeze({ x: 36, z: -66, r: 4.5, count: 9 }); // nine shallow dishes, 0.8 to 2.5 m across, dry until rain (dry ground data; the rain fills them in slice 2)
export const FINS = freeze({ cols: freeze([-12, -9.6, -7.2, -4.8, -2.4, 0]), minZ: -62, maxZ: -80, w: 1.2, h: 2.4 }); // six fins, 18 m long, the slots 1.2 m wide; the fin tops are cat-sized ground (the hop gaps are slice-2 code)
export const CRUST = freeze({ x: 38, z: -84, r: 3.0, cairnR: 0.25, ringStep: 0.99 }); // the living crust, each patch ringed by cairns that act as a soft wall; no route within 0.5 m of it
export const FREESTANDING_ARCH = freeze({ legs: freeze([freeze({ x: -47.5, z: -103, r: 0.75 }), freeze({ x: -42, z: -103, r: 0.75 })]), span: 6.5 }); // the 6.5 m arch on the west rim; no ledge, perch or collider on top
export const FRAME_STONE = freeze({ x: -40.5, z: -97 }); // the worn stone to sit on at the east rim of the bowl
export const LONG_SPAN = freeze({ legs: freeze([freeze({ x: -19, z: -114, r: 1.0 }), freeze({ x: 19, z: -114, r: 1.0 })]), span: 38 }); // the thin arch about 38 m wide; the path runs under it
export const BALANCED_ROCK = freeze({ x: 33, z: -55, r: 1.2 }); // scenery to walk past, near the landing
export const DOUBLE_ARCH = freeze({ legs: freeze([freeze({ x: 14, z: -52, r: 0.6 }), freeze({ x: 17, z: -52, r: 0.6 })]) }); // scenery near the landing (the first draft stood on the fin walk's path at z=-58; moved 6 m south of it, to z=-52)

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('flats', 0, 0, 42, 'The Flats'),
  Z('road', 0, 22, 14, 'The Road'),
  Z('sunset', -34, 10, 8, 'Sunset Rock'),
  Z('wash', 2, -6, 34, 'The Dry Wash'),
  Z('gap', 28, -38.5, 8, 'The Gap'),
  Z('windows', 0, -80, 40, 'The Stone Windows'),
  Z('landing', 26, -50, 6, 'The Landing Shelf'),
  Z('potholes', 36, -66, 7, 'The Potholes'),
  Z('finwalk', -6, -71, 14, 'The Fin Walk'),
  Z('bowl', -42, -100, 10, 'The Bowl'),
  Z('longspan', 0, -114, 21, 'The Long Span'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 36, 0, -28]]), // the road: in from the south, running north to the wash and the buttes
  group(2.4, [[0, -28, 28, -33], [28, -33, 28, -40], [28, -40, 26, -50]]), // the way through the Gap to the landing shelf (it comes up to the Gap from the south, between the two buttes: the first draft ran through the western butte)
  group(2, [[0, 10, -33, 10]]), // the west path: from the road to Sunset Rock and toward the pool
  group(2, [[0, 24, 18, 26]]), // the shade path: from the road to Mosey's juniper
  group(1.8, [[26, -52, 33, -63]]), // the potholes' path: from the landing shelf out to the dishes
  group(2, [[24, -56, -1, -60]]), // the fin walk's path: from the landing shelf west to the fins' south end
  group(2, [[-2, -82, -40, -96]]), // the bowl's path: from the fins' north end across to the frame stone
  group(1.6, [[-43, -98, -44.7, -102]]), // the spur: from the bowl's path to the freestanding arch
  group(2.4, [[0, -100, 0, -117]]), // the Long Span's path: north across the windows, under the thin arch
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

// ---- the rock rim: one line of rock circles with the Gap as its only opening -------------------------------------------------------------------
/** The rim's rocks and the cairns of the landing shelf and the crust ring, as { x, z, r } circles (the walk's colliders). */
export function rimRocks() {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => out.push(freeze({ x: round2(x), z: round2(z), r }));
  for (let x = -50, lim = RIM.gapMinX; x <= lim; x += RIM.step) add(x, RIM.z, RIM.r); // the rim, west of the Gap
  for (let x = RIM.gapMaxX; x <= 50; x += RIM.step) add(x, RIM.z, RIM.r); // the rim, east of the Gap
  add(LANDING_SHELF.cairn.x, LANDING_SHELF.cairn.z, 0.4); // the landing shelf's cairn
  return out;
}
/** The cairns ringing the living crust: a soft wall of small stones, spaced so the cat cannot slip between them; the route never comes within 0.5 m of the crust. */
export function crustCairns() {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  const n = Math.max(8, Math.round((Math.PI * 2 * CRUST.r) / CRUST.ringStep));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(freeze({ x: round2(CRUST.x + Math.cos(a) * CRUST.r), z: round2(CRUST.z + Math.sin(a) * CRUST.r), r: CRUST.cairnR }));
  }
  return out;
}

// ---- the fins: rows of rock circles, the slots 1.2 m wide open between them (the tops are ground, but the hop gaps are slice-2 code) ----------
/** The six fins as solid rows of overlapping circles: the walk's colliders. */
export function finRows() {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (const x of FINS.cols) {
    for (let z = FINS.minZ; z >= FINS.maxZ - 0.01; z -= 0.6) {
      out.push(freeze({ x: round2(x), z: round2(z), r: FINS.w / 2 }));
    }
  }
  return out;
}

// ---- the seeded sagebrush and junipers: scattered over the flats and the windows, clear of every path, landmark and water ------------------
const GREENS = freeze([0x8a9a5a, 0x7f9152, 0x94a464]);
/** Where a scatter may stand: inside the bounds, clear of the paths, the pool, every landmark's ground, the rim and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = REDROCKDESERT_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1.2 + r) return false;
  if (x > ROCK_POOL.minX - 1.5 - r && x < ROCK_POOL.maxX + 1.5 + r && z > ROCK_POOL.minZ - 1.5 - r && z < ROCK_POOL.maxZ + 1.5 + r) return false; // the pool
  if (Math.hypot(x - SUNSET_ROCK.x, z - SUNSET_ROCK.z) < SUNSET_ROCK.r + 1.5 + r) return false;
  if (Math.hypot(x - JUNIPER_SHADE.x, z - JUNIPER_SHADE.z) < 2.5 + r) return false;
  if (Math.hypot(x - CRUST.x, z - CRUST.z) < CRUST.r + 2 + r) return false; // the crust and its cairns
  if (x > FINS.cols[0] - 1.5 - r && x < FINS.cols[FINS.cols.length - 1] + 1.5 + r && z > FINS.maxZ - 1.5 - r && z < FINS.minZ + 1.5 + r) return false; // the fins
  if (Math.hypot(x - LANDING_SHELF.cairn.x, z - LANDING_SHELF.cairn.z) < 2 + r) return false;
  for (const b of BUTTES) if (Math.hypot(x - b.x, z - b.z) < b.r + 1.5 + r) return false;
  for (const g of LONG_SPAN.legs) if (Math.hypot(x - g.x, z - g.z) < 2.5 + r) return false;
  for (const g of FREESTANDING_ARCH.legs) if (Math.hypot(x - g.x, z - g.z) < 2.5 + r) return false;
  for (const g of DOUBLE_ARCH.legs) if (Math.hypot(x - g.x, z - g.z) < 2 + r) return false;
  if (Math.hypot(x - BALANCED_ROCK.x, z - BALANCED_ROCK.z) < BALANCED_ROCK.r + 1.5 + r) return false;
  if (Math.hypot(x - FRAME_STONE.x, z - FRAME_STONE.z) < 2 + r) return false;
  if (x > RIM.gapMinX - 2 && x < RIM.gapMaxX + 2 && Math.abs(z - RIM.z) < 2.5 + r) return false; // the Gap
  if (Math.hypot(x - REDROCKDESERT_SPAWN.x, z - REDROCKDESERT_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ want, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ sMin, /** @type {number} */ sMax) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number, yaw: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < want && tries < 600) {
    tries += 1;
    const s = sMin + rnd() * (sMax - sMin);
    const x = REDROCKDESERT_BOUNDS.minX + 2 + rnd() * (REDROCKDESERT_BOUNDS.maxX - REDROCKDESERT_BOUNDS.minX - 4);
    const z = minZ + rnd() * (maxZ - minZ);
    if (!room(x, z, 0.4 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)], yaw: round2(rnd() * Math.PI * 2) }));
    placed += 1;
  }
  return out;
}
export function flatsScatter() { return scatter(0x51de9a, 22, -38, 38, 0.5, 1.1); } // sagebrush and junipers on the Flats
export function windowsScatter() { return scatter(0x7a11, 16, -118, -42, 0.5, 1.2); } // junipers among the fins and the bowl

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** The rim's rocks, the cairns, the two buttes, the knoll, the juniper, the fins, the arch legs, the Long Span's legs, the frame stone, Balanced Rock, the sagebrush and juniper trunks and the mile post, as { x, z, r } circles (the walk's colliders). The wash bed and the dry potholes are ground data, not solid; the rock pool is water, not solid. */
export function redrockdesertColliders() {
  return [
    ...rimRocks(),
    ...crustCairns(),
    ...finRows(),
    ...BUTTES.map((b) => ({ x: b.x, z: b.z, r: b.r })),
    { x: SUNSET_ROCK.x, z: SUNSET_ROCK.z, r: SUNSET_ROCK.r },
    { x: JUNIPER_SHADE.x, z: JUNIPER_SHADE.z, r: JUNIPER_SHADE.r },
    ...FREESTANDING_ARCH.legs.map((g) => ({ x: g.x, z: g.z, r: g.r })),
    ...LONG_SPAN.legs.map((g) => ({ x: g.x, z: g.z, r: g.r })),
    ...DOUBLE_ARCH.legs.map((g) => ({ x: g.x, z: g.z, r: g.r })),
    { x: BALANCED_ROCK.x, z: BALANCED_ROCK.z, r: BALANCED_ROCK.r },
    { x: FRAME_STONE.x, z: FRAME_STONE.z, r: 0.6 },
    { x: ROAD.milePost.x, z: ROAD.milePost.z, r: 0.18 },
    ...flatsScatter().map((t) => ({ x: t.x, z: t.z, r: round2(0.35 * t.s) })),
    ...windowsScatter().map((t) => ({ x: t.x, z: t.z, r: round2(0.35 * t.s) })),
  ];
}

// ---- the look (start: a bright afternoon over red rock; soft, far-off weather only) --------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x7fa8d8, horizon: 0xf2ddba, // a huge sky over a warm haze
  rock: 0xb0563a, slickrock: 0xc06a44, sand: 0xd8b088, // the flats' red rock; the slickrock; the sand
  wash: 0xcfa87e, gravel: 0xc4a37c, // the dry wash bed; the road
  path: 0xd2b183, water: 0x6fa3b8, // the worn paths; the ankle-deep pool
  sage: 0x8a9a5a, juniper: 0x5f7a4a, // the sagebrush; the junipers
  arch: 0xa8503a, span: 0xb85c3e, // the freestanding arch; the Long Span (made-up shapes, no famous silhouette)
});
export const REDROCKDESERT_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [0, 34], // the spawn, on the road
  [1.2, 20], // beside the mile post (the first draft stood on the post's own collider at 1.9, 20; 0.7 m west of it, on the road's edge)
  [-33, 10], // Sunset Rock, at the knoll's east foot
  [-22, 17], // the rock pool's east bank
  [18, 26], // Mosey's juniper shade
  [28, -39], // the Gap, on the way through
  [26, -50], // the landing shelf
  [34, -64], // the pothole field
  [-10.8, -64], // a slot of the fin walk
  [-39.5, -96.5], // beside the frame stone (the first draft stood on the stone's own collider at -40.5, -97; 1.1 m east of it, at the path's end)
  [-44.7, -103], // the freestanding arch, between its legs
  [0, -114], // the Long Span, on the path under it
].map(([x, z]) => freeze({ x, z }))));
