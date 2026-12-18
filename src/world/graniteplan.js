// =============================================================================
// GRANITE VALLEY: THE PLAN (slice 1: the place). Every coordinate of the walkable valley: the meadow, the river and the falls pool, the paths, the overlook terrace, the camp, the
// grove of giant trees, the great wall with its three ramps up to the lookout, and the far dome: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use
// seeded streams). granite.js, granitewall.js and granitestageb.js draw from these; test/granite.contract.test.js reads them. North is -z, east is +x, metres.
// 110 x 76 m. Where things are (the wall is the north edge, the dome stands past the east edge):
//     THE LONG FACE (a sheer wall, about 36 m drawn)                         ~ the falls (x 18) over the pool
//        lookout (7 m up) <== gallery <== ramp 3 / ramp 2 / ramp 1 (a zig-zag from the talus)
//                                  river ~~~~~ bridge ~~~~~~~~~~~~~~~~~~~~~~~
//        CAMP (nap rock, locker, parcels) ---- east path ---- the grove (six giants)
//     OVERLOOK terrace (3 m up, a rock tunnel behind it): she arrives here and sees the valley
// Numbers marked "start" are tuned from pictures. Life, story and jobs come in later slices (the big-wall world's design doc in docs/superpowers/specs/, 2026-12-10).
// Names: our own. No name, mark or gag of any real park or show is used here.
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const GRANITE_NAME = 'Granite Valley';
export const GRANITE_BOUNDS = Object.freeze({ minX: -55, maxX: 55, minZ: -38, maxZ: 38 });
export const GRANITE_SPAWN = Object.freeze({ x: -47, z: 29 }); // on the overlook terrace, 3 m up, the whole valley in front of her
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const CAT_R = 0.35; // src/player.js CAT_RADIUS (copied: this file imports no player code)

// ---- the overlook: a terrace 3 m up with a ramp down to the meadow --------------------------------------------------------------------
export const OVERLOOK = Object.freeze({ x: -49, z: 29, r: 6, y: 3 });
export const OVERLOOK_RAMP = Object.freeze({ x0: -43, z0: 29, y0: 3, x1: -32, z1: 29, y1: 0, w: 3.2 }); // 11 m for 3 m: under 1 in 3

// ---- the wall and the ramps up it ----------------------------------------------------------------------------------------------------
export const WALL = Object.freeze({ face: -37.6, minX: -78, maxX: 78, h: 36, depth: 14 }); // the face's plane; the rock goes back (north) out of the bounds
export const FALLS = Object.freeze({ x: 18, z: -39.3, w: 4.2, top: 34, recess: 1.8, pool: Object.freeze({ x: 18, z: -32, r: 6.2 }) }); // the falls drop down a notch 1.8 m back in the face, into the pool
/** One ramp or landing of the climb: a strip of the walk's ground; `kind` says which. Each ends exactly at the next one's start and none is steeper than 1 in 3. */
const S = (/** @type {string} */ id, /** @type {string} */ kind, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y1, w = 2.4) => Object.freeze({ id, kind, x0, z0, y0, x1, z1, y1, w });
export const CLIMB = Object.freeze([
  S('ramp1', 'ramp', -32, -27, 0, -22, -27, 2.4), // from the talus path, east along the wall's foot
  S('rest1', 'rest', -22, -27, 2.4, -22, -31, 2.4), // a rest ledge: round the corner
  S('ramp2', 'ramp', -22, -31, 2.4, -31, -31, 4.7), // back west, higher
  S('rest2', 'rest', -31, -31, 4.7, -31, -35, 4.7),
  S('ramp3', 'ramp', -31, -35, 4.7, -22, -35, 7.0), // east again, to the gallery
  S('gallery', 'rest', -22, -35, 7, -3, -35, 7, 3.2), // a long ledge along the face, facing the falls
]);
export const LOOKOUT = Object.freeze({ x: -3, z: -34.5, r: 3.2, y: 7 }); // a round ledge at the gallery's east end
export const climbGrade = (/** @type {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number }} */ k) => Math.abs(k.y1 - k.y0) / Math.hypot(k.x1 - k.x0, k.z1 - k.z0);

// ---- the river: shallow all the way (no swimming in slice 1, no water colliders), from the falls pool out under the west rocks ----------------------------
export const RIVER = Object.freeze({
  half: 2.2,
  points: Object.freeze([[17, -27], [12, -19], [4, -12], [-6, -8], [-16, -5], [-28, -4], [-42, -6], [-58, -4]].map((p) => Object.freeze(p))),
});
export const BRIDGE = Object.freeze({ x: -21, z0: -1.4, z1: -7.6, w: 2.4, y: 0.1 }); // a low log deck across the river on the main path (a step of 0.1 m: ground.js STEP_MAX 0.12)

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is from the segment a-b. */
export function segDistance(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
  const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
}
/** How far (x, z) is past the river's edge; negative: in the water. */
export function riverGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (let i = 1; i < RIVER.points.length; i++) best = Math.min(best, segDistance(x, z, RIVER.points[i - 1][0], RIVER.points[i - 1][1], RIVER.points[i][0], RIVER.points[i][1]));
  return best - RIVER.half;
}

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const CAMP = Object.freeze({ x: -24, z: 13, r: 6 });
export const PATHS = Object.freeze([
  group(2.6, [[-32, 29, -30, 22], [-30, 22, -24, 13]]), // from the overlook's ramp to the camp
  group(2.4, [[-24, 13, -22, 3], [-22, 3, -21, -1.4], [-21, -7.6, -27, -18], [-27, -18, -32, -27]]), // the main path: camp, the bridge, the wall's foot and the first ramp
  group(2.4, [[-24, 13, -8, 17], [-8, 17, 10, 20], [10, 20, 30, 20], [30, 20, 37, 25]]), // the east path to the grove
  group(2, [[30, 20, 28, 5], [28, 5, 24, -10], [24, -10, 21, -25]]), // north to the falls pool
]);
/** How far (x, z) is past the nearest path's edge; negative: on a path. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) for (const [ax, az, bx, bz] of g.segs) best = Math.min(best, segDistance(x, z, ax, az, bx, bz) - g.w / 2);
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the camp and the grove -------------------------------------------------------------------------------------------------------
export const NAP_ROCK = Object.freeze({ x: -27.5, z: 10.5, r: 2.0, h: 1.3 });
export const LOCKER = Object.freeze({ x: -20.5, z: 9.5, w: 1.5, d: 0.9, h: 1.3 }); // the brown food locker
export const PARCELS = Object.freeze([[-22, 16.5], [-21, 17.6], [-22.9, 17.4]].map(([x, z]) => Object.freeze({ x, z, r: 0.5 })));
export const HAY = Object.freeze({ x: -28.5, z: 16.5, r: 1.3 });
export const GROVE = Object.freeze([[33, 28, 2.1, 30], [41, 21, 2.3, 34], [47, 30, 2.2, 32], [38, 33, 1.9, 28], [47, 12, 2.0, 31], [27, 34, 1.8, 27]].map(([x, z, r, h]) => Object.freeze({ x, z, r, h }))); // six giants: trunk radius, height
export const POOL = Object.freeze({ ...FALLS.pool }); // 12 m across

// ---- the ground: strips the walk reads (src/ground.js) -------------------------------------------------------------------------------------------
export function graniteGroundSpec() {
  const strips = [
    { x0: OVERLOOK_RAMP.x0, z0: OVERLOOK_RAMP.z0, y0: OVERLOOK_RAMP.y0, x1: OVERLOOK_RAMP.x1, z1: OVERLOOK_RAMP.z1, y1: OVERLOOK_RAMP.y1, width: OVERLOOK_RAMP.w },
    ...CLIMB.map((k) => ({ x0: k.x0, z0: k.z0, y0: k.y0, x1: k.x1, z1: k.z1, y1: k.y1, width: k.w })),
    { x0: BRIDGE.x, z0: BRIDGE.z0, y: BRIDGE.y, x1: BRIDGE.x, z1: BRIDGE.z1, width: BRIDGE.w },
  ];
  const discs = [{ x: OVERLOOK.x, z: OVERLOOK.z, r: OVERLOOK.r, y: OVERLOOK.y }, { x: LOOKOUT.x, z: LOOKOUT.z, r: LOOKOUT.r, y: LOOKOUT.y }];
  return { base: 0, strips, discs, ceilings: [] };
}
export const GRANITE_GROUND = createGround(graniteGroundSpec());

// ---- the trees: pines in a ring and in the meadow's edges; a clear zone round every walked thing ----------------------------------------------
/** Where a tree or a boulder may stand: inside the bounds, off the paths, the river, the pool, the camp, the climb, the overlook and the grove. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = GRANITE_BOUNDS;
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < B.minZ + 1.2 || z > B.maxZ - 1.2) return false;
  if (pathGap(x, z) < 2 + r) return false;
  if (riverGap(x, z) < 2 + r) return false;
  if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 2.5 + r) return false;
  if (Math.hypot(x - CAMP.x, z - CAMP.z) < CAMP.r + r) return false;
  if (Math.hypot(x - GRANITE_SPAWN.x, z - GRANITE_SPAWN.z) < 8) return false;
  if (x > -56 && x < -29 && z > 21 && z < 37) return false; // the overlook and its ramp
  if (x > -36 && x < 9 && z < -23) return false; // the climb's foot, its ledges and the lookout (and the camera behind her there)
  for (const g of GROVE) if (Math.hypot(x - g.x, z - g.z) < g.r + 3 + r) return false;
  return true;
}
/** The pines, as { x, z, s } (s is 1 for about 8 m): an edge ring, thicker to the south and east, and a meadow scatter. */
export function pines() {
  const rnd = mulberry32(0x9a17);
  /** @type {{ x: number, z: number, s: number, tone: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => { if (room(x, z, 0.5 * s)) out.push(Object.freeze({ x: round2(x), z: round2(z), s: round2(s), tone: round2(rnd()) })); };
  for (let i = 0; i < 70; i++) { // the south edge, then the east and west edges
    add(-54 + rnd() * 108, 31 + rnd() * 6.5, 0.85 + rnd() * 0.5);
    if (i % 2) add(rnd() < 0.5 ? -54 + rnd() * 3.5 : 50 + rnd() * 4.5, -34 + rnd() * 66, 0.8 + rnd() * 0.5);
  }
  for (let i = 0; i < 34; i++) add(-54 + rnd() * 108, -37 + rnd() * 3.5, 0.8 + rnd() * 0.6); // at the wall's foot: a pine beside the face, for scale
  for (let i = 0; i < 26; i++) add(-30 + rnd() * 78, -24 + rnd() * 50, 0.6 + rnd() * 0.45); // a scatter in the meadow
  return out;
}
/** Boulders: the talus under the wall and along the river, as { x, z, r }. */
export function boulders() {
  const rnd = mulberry32(0x6b0d);
  /** @type {{ x: number, z: number, r: number, tone: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => { if (room(x, z, r)) out.push(Object.freeze({ x: round2(x), z: round2(z), r: round2(r), tone: round2(rnd()) })); };
  for (let i = 0; i < 40; i++) add(-54 + rnd() * 108, -36.5 + rnd() * 7, 0.5 + rnd() * 1.1); // the talus along the wall's foot
  for (let i = 0; i < 18; i++) add(-54 + rnd() * 108, -22 + rnd() * 52, 0.14 + rnd() * 0.12); // loose stones in the meadow (under paw height: walked over)
  return out;
}
/** The wall, column by column (6.4 m wide, from the west edge to the east, one centred on the falls): { x, w, front, h, ledge, cracks, streaks, pines }. The face steps in and out a little column to column
 *  so it reads as broken rock, and every crack, streak, ledge and tiny pine is placed on its own column's front, so nothing floats. */
export function wallColumns() {
  const rnd = mulberry32(0x3a11);
  const W = 6.4;
  /** @type {{ x: number, w: number, front: number, h: number, tone: number, ledge: { x: number, y: number, w: number } | null, cracks: { x: number, y: number, h: number, roll: number }[], streaks: { x: number, y: number, h: number, w: number, pale: boolean }[], pines: { x: number, y: number, z: number, s: number }[] }[] } */
  const out = [];
  for (let i = -15; i <= 9; i++) {
    const x = round2(FALLS.x + i * W), notch = i === 0;
    const front = round2(WALL.face + (rnd() - 0.5) * 1.8 - (notch ? FALLS.recess : 0));
    const h = round2(notch ? WALL.h + 2 : WALL.h - 4 + rnd() * 10 + (Math.abs(x + 12) < 30 ? 2 : 0));
    const cracks = Array.from({ length: 1 + Math.floor(rnd() * 2.2) }, () => ({ x: round2(x + (rnd() - 0.5) * (W - 1.4)), y: round2(1 + rnd() * h * 0.45), h: round2(8 + rnd() * 16), roll: round2((rnd() - 0.5) * 0.14) }));
    const streaks = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => { const sh = 8 + rnd() * 20; return { x: round2(x + (rnd() - 0.5) * (W - 1)), y: round2(h - sh - rnd() * 3), h: round2(sh), w: round2(0.35 + rnd() * 0.8), pale: rnd() < 0.35 }; });
    const ledge = !notch && rnd() < 0.7 ? { x: round2(x + (rnd() - 0.5) * 1.4), y: round2(5 + rnd() * (h - 12)), w: round2(2.6 + rnd() * 3) } : null;
    const tiny = ledge ? Array.from({ length: 2 + Math.floor(rnd() * 3) }, (_, k) => ({ x: round2(ledge.x - ledge.w / 2 + 0.4 + k * (ledge.w - 0.8) / 3 + rnd() * 0.3), y: round2(ledge.y + 0.17), z: round2(front + 0.65), s: round2(0.1 + rnd() * 0.1) })) : [];
    out.push({ x, w: W, front, h, tone: round2(rnd()), ledge, cracks, streaks, pines: tiny });
  }
  return out;
}

/** Flowers and grass tufts in the meadow (drawn, never solid): { x, z, kind, tone }. Seeded; off the water, the paths' middles and the climb. */
export function meadowFlora() {
  const rnd = mulberry32(0xf10a);
  /** @type {{ x: number, z: number, kind: 'flower' | 'tuft', tone: number }[]} */ const out = [];
  for (let i = 0; i < 420 && out.length < 260; i++) {
    const x = -52 + rnd() * 104, z = -33 + rnd() * 62, kind = rnd() < 0.45 ? 'flower' : 'tuft', tone = round2(rnd());
    if (riverGap(x, z) < 0.6 || Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 0.6 || pathGap(x, z) < -0.3) continue;
    if (x > -56 && x < -29 && z > 21) continue;
    if (x > -36 && x < 0 && z < -23) continue;
    out.push({ x: round2(x), z: round2(z), kind, tone });
  }
  return out;
}

// ---- slice 2's solid things (drawn by the life stage, solid here so the walk's flood and the contract see them): the four gadgets' posts, the hay box, the marmot's warm rock and the three hop stones ----
export const GADGET_SOLIDS = Object.freeze([
  { id: 'lifter', x: -19, z: 12.6, r: 0.35 }, // the Latch Lifter's post
  { id: 'hbox', x: -17.2, z: 15.2, r: 0.55 }, // the pikas' hay box
  { id: 'pitcher', x: 25, z: -27, r: 0.55 }, // the Pinecone Pitcher
  { id: 'pulley', x: -6, z: -29.5, r: 0.55 }, // the Pulley Pantry's crank
  { id: 'marmot', x: 14, z: -6, r: 0.8 }, // the marmot's warm rock
].map((g) => Object.freeze(g)));
/** The three hop stones at the wall's foot (the climb's "hops": a low stone to hop up on, then down; the ramps stay the only way up). x, z, trunk-like radius, height. */
export const HOP_STONES = Object.freeze([[-36, -30, 0.9, 1.0], [-12, -32.5, 0.9, 1.2], [6, -31.5, 0.9, 1.4]].map(([x, z, r, h]) => Object.freeze({ x, z, r, h })));
/** The perches for the walk's jump (src/climbing.js, 'stone': 1.6 m a hop): the hop stones and the marmot's rock. */
export const granitePerches = () => [...HOP_STONES.map((s) => ({ x: s.x, z: s.z, y: s.h, kind: 'stone' })), { x: 14, z: -6, y: 0.5, kind: 'stone' }];

// ---- everything solid ---------------------------------------------------------------------------------------------------------------------
/** Trunks, the giants, the nap rock, the locker, the parcels, the hay and the boulders, as { x, z, r } circles (the walk's colliders). The flowers and the low stones are not solid. */
export function graniteColliders() {
  return [
    ...GROVE.map((g) => ({ x: g.x, z: g.z, r: round2(g.r * 1.3) })), // the trunk and its root flare (1.45 r at the foot)
    { x: HAY.x, z: HAY.z, r: 1.2 },
    ...pines().map((t) => ({ x: t.x, z: t.z, r: round2(0.3 * t.s + 0.1) })),
    ...boulders().filter((b) => b.r >= 0.3).map((b) => ({ x: b.x, z: b.z, r: round2(b.r * 0.9) })),
    { x: NAP_ROCK.x, z: NAP_ROCK.z, r: NAP_ROCK.r },
    { x: LOCKER.x, z: LOCKER.z, r: round2(Math.hypot(LOCKER.w, LOCKER.d) / 2) },
    ...PARCELS.map((p) => ({ x: p.x, z: p.z, r: p.r })),
    ...GADGET_SOLIDS.map((g) => ({ x: g.x, z: g.z, r: g.r })),
    ...HOP_STONES.map((s) => ({ x: s.x, z: s.z, r: s.r })),
  ];
}

// ---- the places of interest ---------------------------------------------------------------------------------------------------------------
export const GRANITE_POIS = Object.freeze([[-47, 29], [-24, 13], [18, -22], [-3, -34.5], [38, 25]].map(([x, z]) => Object.freeze({ x, z })));

// ---- "Hop off" spots (the float and the lookout's basket in slice 2 put her down at one): free ground, never in a collider or water ----------------------------------------
export const HOP_OFF = Object.freeze([[17, -21], [22, -22], [12, -13], [-16, 0], [-24, 7], [-29, 25], [-3, -29], [-26, -23], [7, -8.5], [-4, -3.5], [14, -17]].map(([x, z]) => Object.freeze({ x, z })));

// ---- the proof: where can she walk? -----------------------------------------------------------------------------------------------------------
/** The cells a cat WALKING can stand on from `spawn`: 0.25 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders. [{ x, z, y }]. */
/** @typedef {{ x: number, z: number, r: number }} Circle */
export function walkFlood({ colliders = /** @type {Circle[]} */ (graniteColliders()), bounds = GRANITE_BOUNDS, spawn = /** @type {{ x: number, z: number }} */ (GRANITE_SPAWN), ground = GRANITE_GROUND, step = 0.25 } = {}) {
  const nx = Math.round((bounds.maxX - bounds.minX) / step) + 1;
  const nz = Math.round((bounds.maxZ - bounds.minZ) / step) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [bounds.minX + i * step, bounds.minZ + j * step];
  const ok = (/** @type {number} */ i, /** @type {number} */ j) => { const [x, z] = at(i, j); return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const si = Math.round((spawn.x - bounds.minX) / step);
  const sj = Math.round((spawn.z - bounds.minZ) / step);
  if (!ok(si, sj)) return [];
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  /** @type {{ x: number, z: number, y: number }[]} */ const out = [];
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    out.push({ x, z, y: ground.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di; const q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!ground.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return out;
}
/** Every open cell (standing on the ground the plan gives it, off every collider) of the bounds, whether or not she can walk to it: the flood must equal this. */
export function openCells({ colliders = /** @type {Circle[]} */ (graniteColliders()), bounds = GRANITE_BOUNDS, step = 0.25 } = {}) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let x = bounds.minX; x <= bounds.maxX + 1e-9; x += step) {
    for (let z = bounds.minZ; z <= bounds.maxZ + 1e-9; z += step) if (colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R)) out.push({ x, z });
  }
  return out;
}

// ---- the look (start: tuned from pictures) ------------------------------------------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x7fb6e6, horizon: 0xd9ecf2, // a clear blue over a pale haze
  grass: 0x6aa84c, path: 0xc9b48a, water: 0x6fb8d6,
  rock: Object.freeze([0x6a5d52, 0x887868, 0xa39384, 0xbbaf9d, 0xd0c7b4]), // the wall's five bands: damp foot to sunlit top
  haze: 0xcfe0ea,
});
