// =============================================================================
// TULIP POLDER (slice 1: the place). THE PLAN: the flat polder under a big spring sky: the dyke and its two ramps and top path, the river
// it holds back (seen only from the top, out of bounds), the canal and its bank path, the four tulip fields with their ditches and plank
// bridges, the windmill's position, the lifting bridge, the bulb barn with its quay and the stork's pole, the lambs' meadow and the seeded
// tree rows: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. Nothing real is named: no real place, street or building. The mill's inside, the rides, the animals and the story are later
// slices; slice 1 is the place, walkable, nothing alive.
//
//   the river (out of bounds)   THE DYKE (top path, two ramps)
//   ~~~~~~~~~~~~~~~~~~~~~~~~~~~ =====[ramp z -30]=======================================
//   (seen from the top only)    |   F1 (red-yellow)        F2 (pink-white)             |
//                               |   [ditch + plank bridges]  [ditch + plank bridges]    |
//   ===== farm track (z -15, the main street, over the LIFTING BRIDGE) =====[canal path]=====
//                               |   F3 (purple-orange)      F4 (white-red)      |barge|
//                               |   [ditch + plank bridges]  [ditch + plank bridges]    |
//                               ================== SPAWN here (SE corner, on the entry track) =====
//                                    south edge: pollard willows along the ditch; north + east: poplar rows
// =============================================================================

import { mulberry32 } from '../rng.js';

export const TULIPPOLDER_NAME = 'Tulip Polder';
export const TULIPPOLDER_BOUNDS = Object.freeze({ minX: -60, maxX: 60, minZ: -50, maxZ: 50 });
export const TULIPPOLDER_SPAWN = Object.freeze({ x: 50, z: 44 }); // SE corner, on the entry track, looking north-west across the fields at the mill

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the dyke: the west edge, base 10 m, top path 2.5 m wide at y 3.5, 100 m straight; two ramps up (1 in 5, about 18 m) ----------------
export const DYKE = freeze({
  minX: -60, maxX: -50, minZ: -50, maxZ: 50, topY: 3.5, topPathW: 2.5, topX: -55,
  ramps: freeze([freeze({ z: -30, fromX: -36.25, toX: -53.75, w: 2.5, rise: 3.5 }), freeze({ z: 35, fromX: -36.25, toX: -53.75, w: 2.5, rise: 3.5 })]), // 17.5 m long, meeting the top path at its east edge (a ramp that ended at the path's middle left a 0.25 m step at the edge)
  rail: freeze([-60, -50, -60, 50]), // the white rail on the river side: no gap (the ramps meet the top from the east, never the rail)
});
/** The river the dyke holds back: a water plane beyond the west edge, seen only from the dyke top and the gallery; out of bounds, never entered. */
export const RIVER = freeze({ id: 'river', kind: /** @type {const} */ ('rect'), minX: -95, maxX: -60, minZ: -60, maxZ: 60, decks: freeze([]) });

// ---- the canal (the vaart): 4 m wide north to south, swimmable; shallow steps out every 10 m ------------------------------------------
export const CANAL = freeze({ id: 'canal', kind: /** @type {const} */ ('rect'), minX: 5, maxX: 9, minZ: -50, maxZ: 50, decks: freeze([deck(4.5, 9.5, -16.5, -13.5), deck(6.2, 9.4, -46.2, -44.2)]) });
export const BANK_STEPS = freeze(Array.from({ length: 9 }, (_, i) => freeze({ x: 9, z: -40 + i * 10 }))); // the east bank's shallow steps out, every 10 m
export const BARGE = freeze({ x: 7, z: 10, yaw: 0 }); // moored on the canal (a ridden barge is a later slice)

// ---- the four tulip fields: rows run east-west, each block with its own stripe order; the ditches lie just inside each block's edge --------
export const FIELDS = freeze([
  freeze({ id: 'F1', minX: -25, maxX: 2, minZ: -46, maxZ: -22, stripes: freeze(['red', 'yellow']) }),
  freeze({ id: 'F2', minX: 11, maxX: 46, minZ: -46, maxZ: -22, stripes: freeze(['pink', 'white']) }),
  freeze({ id: 'F3', minX: -25, maxX: 2, minZ: -8, maxZ: 16, stripes: freeze(['purple', 'orange']) }),
  freeze({ id: 'F4', minX: 11, maxX: 46, minZ: -8, maxZ: 16, stripes: freeze(['white', 'red']) }),
]);
export const DITCH_W = 1.5; // the field ditches: shallow (wade), lily pads and duck pairs (a later slice)
/** The four ditch rings, one per field, each just inside the block's edge: north, south, west, east. */
export function ditches() {
  /** @type {{ id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number, decks: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[] }[]} */
  const out = [];
  for (const f of FIELDS) {
    const cx = (f.minX + f.maxX) / 2, cz = (f.minZ + f.maxZ) / 2;
    const sides = [
      deck(cx - 0.9, cx + 0.9, f.minZ - 0.5, f.minZ + DITCH_W + 0.5), // the north side's plank bridge
      deck(cx - 0.9, cx + 0.9, f.maxZ - DITCH_W - 0.5, f.maxZ + 0.5), // the south side's
      deck(f.minX - 0.5, f.minX + DITCH_W + 0.5, cz - 0.9, cz + 0.9), // the west side's
      deck(f.maxX - DITCH_W - 0.5, f.maxX + 0.5, cz - 0.9, cz + 0.9), // the east side's
    ];
    out.push(freeze({ id: `${f.id}-n`, kind: /** @type {const} */ ('rect'), minX: f.minX, maxX: f.maxX, minZ: f.minZ, maxZ: f.minZ + DITCH_W, decks: freeze([sides[0]]) }));
    out.push(freeze({ id: `${f.id}-s`, kind: /** @type {const} */ ('rect'), minX: f.minX, maxX: f.maxX, minZ: f.maxZ - DITCH_W, maxZ: f.maxZ, decks: freeze([sides[1]]) }));
    out.push(freeze({ id: `${f.id}-w`, kind: /** @type {const} */ ('rect'), minX: f.minX, maxX: f.minX + DITCH_W, minZ: f.minZ + DITCH_W, maxZ: f.maxZ - DITCH_W, decks: freeze([sides[2]]) }));
    out.push(freeze({ id: `${f.id}-e`, kind: /** @type {const} */ ('rect'), minX: f.maxX - DITCH_W, maxX: f.maxX, minZ: f.minZ + DITCH_W, maxZ: f.maxZ - DITCH_W, decks: freeze([sides[3]]) }));
  }
  return out;
}

// ---- the water records: the canal, the river and the sixteen ditch rings; each crossed only by its bridge or deck --------------------------
export const WATERS = freeze([CANAL, RIVER, ...ditches()]);
export const LIFT_BRIDGE = freeze({ x: 7, z: -15, deck: deck(4.5, 9.5, -16.5, -13.5) }); // the white lifting bridge on the farm track; the winch post stands on the west bank
export const WINCH_POST = freeze({ x: 4, z: -12.5 });
export const NORTH_LANDING = freeze({ x: 7, z: -46, jetty: deck(6.2, 9.4, -46.2, -44.2) }); // the barge's far end: a jetty and crates
export const QUAY = freeze({ x: 10, z: 36, deck: deck(8.2, 11, 34.6, 37.4) }); // the bulb barn's quay on the canal's east bank

/** True where the cat would be in the water: inside a water rect, but not on any bridge, deck or jetty. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ && !w.decks.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ));
}

// ---- the landmarks (positions only in slice 1): the mill, the barn and stork pole, the lookout, the meadow --------------------------------
export const MILL = freeze({ x: -38, z: -18, r: 3.5, moundR: 4.5, galleryR: 6.5 }); // the windmill on its 1 m mound: body 7 m across at the foot, 15 m tall (the inside is a later slice)
export const BARN = freeze({ x: 28, z: 36, w: 18, d: 10 }); // the bulb barn: a shell with open drying racks seen from outside; not climbable inside
export const STORK_POLE = freeze({ x: 34, z: 26, h: 7 }); // the stork's nest on its pole beside the barn
export const LOOKOUT = freeze({ x: -55, z: 5 }); // the dyke-top lookout: the bench on the top path, where the long straight walk ends
export const MEADOW = freeze({ minX: -48, maxX: -12, minZ: 22, maxZ: 48 }); // the lambs' meadow and the dyke's east slope (the lambs are a later slice)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) --------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-50, -15, -46, -15], [-46, -15, -46, -9], [-46, -9, -30, -9], [-30, -9, -30, -15], [-30, -15, 56, -15]]), // the farm track: the main street, from the dyke's foot to the east edge, over the lifting bridge; it bends north of the mill's mound so the two do not touch
  group(3, [[50, 46, 50, -13.5]]), // the entry track: in from the SE corner (the spawn), up to the farm track
  group(2.4, [[10, -44, 10, 36]]), // the canal's east bank path: from the north landing's end to the barn quay
  group(2.4, [[10, -44, 9.2, -44]]), // the spur to the north landing's jetty
  group(2.4, [[10, 36, 17.8, 36]]), // the spur from the bank path to the barn's door, stopping short of its shell
  group(2.4, [[-36.25, -30, -45, -30], [-45, -30, -45, 35], [-36.25, 35, -45, 35]]), // the dyke-foot path: joins both ramp feet and crosses the farm track, so both ramps are walkable
  group(2.5, [[-55, -48, -55, 48]]), // the dyke-top path: the long straight promenade, 100 m, raised 3.5 m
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

// ---- the seeded trees: a double row of poplars on the north and east edges, pollard willows along the south ditch ---------------------------
const GREENS = freeze([0x7fa35e, 0x8fb46a, 0x74975a]);
/** Where a tree may stand: inside the bounds, clear of the paths, the water, the mill, the barn and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = TULIPPOLDER_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - MILL.x, z - MILL.z) < MILL.moundR + 1.5 + r) return false;
  if (x > BARN.x - BARN.w / 2 - 1.5 - r && x < BARN.x + BARN.w / 2 + 1.5 + r && z > BARN.z - BARN.d / 2 - 1.5 - r && z < BARN.z + BARN.d / 2 + 1.5 + r) return false;
  if (Math.hypot(x - TULIPPOLDER_SPAWN.x, z - TULIPPOLDER_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ count, /** @type {(i: number) => [number, number]} */ spot, jitter = 1.6) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    const [bx, bz] = spot(i);
    const x = bx + (rnd() - 0.5) * jitter, z = bz + (rnd() - 0.5) * jitter;
    const s = 1.6 + rnd() * 0.8;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}
export function poplars() {
  // the rows stand inside room()'s edge margin (a row on the edge itself lost 21 of its 24 trees): the north row between the fields' ditches and the edge, the east a double row
  const north = scatter(0xb0a, 18, (i) => [-44 + i * 6, -47.2], 0.5);
  const east = scatter(0xe5, 15, (i) => [57, -44 + i * 6], 0.5);
  const east2 = scatter(0xe6, 15, (i) => [53.5, -41 + i * 6], 0.5);
  return [...north, ...east, ...east2];
}
export function willows() {
  return scatter(0x7c1, 14, (i) => [-44 + i * 7, 46.8], 0.5);
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** A box footprint as a ring of circle colliders round its edge (the walk knows circles only). */
function boxColliders(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) {
  const r = 0.9, ax = Math.max(0, w / 2 - r), az = Math.max(0, d / 2 - r);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const nx = Math.max(1, Math.ceil((2 * ax) / 1.2)), nz = Math.max(1, Math.ceil((2 * az) / 1.2));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) out.push({ x: round2(x - ax + (2 * ax * i) / nx), z: round2(z + s * az), r });
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) out.push({ x: round2(x + s * ax), z: round2(z - az + (2 * az * i) / nz), r });
  for (let ix = 1; ix < nx; ix++) for (let iz = 1; iz < nz; iz++) out.push({ x: round2(x - ax + (2 * ax * ix) / nx), z: round2(z - az + (2 * az * iz) / nz), r }); // the fill's the shell's inside, so no phantom free cells hide in it
  return out;
}
/** Tree trunks, the mill's mound, the barn's shell, the stork pole and the winch post, as { x, z, r } circles. The dyke's rail and the fences are drawn lines, not colliders here. */
export function polderColliders() {
  return [
    ...poplars().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...willows().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: MILL.x, z: MILL.z, r: round2(MILL.r + 0.3) },
    ...boxColliders(BARN.x, BARN.z, BARN.w, BARN.d),
    { x: STORK_POLE.x, z: STORK_POLE.z, r: 0.3 },
    { x: WINCH_POST.x, z: WINCH_POST.z, r: 0.25 },
  ];
}

// ---- the look (start: a bright April morning: green land, silver water, tulip colour) --------------------------------------------------
export const LOOK = freeze({
  top: 0xa8c8e8, horizon: 0xe8eed8, // a big spring sky over a pale haze
  grass: 0x8fb46a, dyke: 0x9aa86a, path: 0xc9b98a,
  water: 0x9fb8c4, // the canal and ditches: soft blue-grey
  tulips: freeze({ red: 0xc0392b, yellow: 0xe8c33a, pink: 0xe58aa5, white: 0xf2ede0, purple: 0x8e6bb5, orange: 0xdd8a3a }),
});
export const TULIPPOLDER_POIS = freeze([
  [50, 44], // the spawn, at the SE corner
  [-38, -13], // the mill's door: just outside the mound, at the farm track
  [7, -15], // the lifting bridge, on the track's deck over the canal
  [10, 36], // the barn quay
  [34, 24.6], // the stork pole: a metre south of its post
  [-55, 5], // the dyke-top lookout
  [8, -45], // the north landing: on the jetty, not in the canal
].map(([x, z]) => freeze({ x, z })));
