// =============================================================================
// THE HIGHLAND LOCH: THE PLAN (slice 1: the place). A still loch in a narrow
// glen between two heather slopes: the trail from the south gate, the five
// stepping stones over the burn, the footbridge over the loch's narrow neck,
// the bothy on the east shore with its peat stack, the west shore path and the
// far deer ridge: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. Plain English names only (the spec's culture rules R1-R8 are
// binding): no people on screen, no tartan or flags, no drink, nothing of
// folklore in the loch (it is just water), no scary light, no real place
// names. The mist, the lantern, the animals and the story are later slices.
//
//        the far deer ridge (rocks keep the deer far; they never come close)
//        [FOOTBRIDGE over the loch's narrow neck]
//        ~~~~~ THE LOCH, 40 x 26 m, still and mirror-calm ~~~~~  THE BOTHY
//        ~~~~~~~~~~ (no swimming play; the decks are the way over)  (peat stack)
//        THE BURN (2-3 m, shallow)          the east shore trail
//        [FIVE STEPPING STONES] ----- the trail from the south gate
//        low dry-stone wall by the gate; the west shore path runs to the corner
// =============================================================================

import { mulberry32 } from '../rng.js';

export const SCOTTISHHIGHLANDS_NAME = 'The Highland Loch';
export const SCOTTISHHIGHLANDS_BOUNDS = Object.freeze({ minX: -35, maxX: 35, minZ: -37, maxZ: 37 }); // the spec's ~70 x 74 m glen
export const SCOTTISHHIGHLANDS_SPAWN = Object.freeze({ x: 0, z: 35 }); // at the south gate, on the trail, looking north up the glen

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the loch with its narrow neck, and the burn running south (ankle deep at the edge; no swimming play) --------------------------
// Each water is a rect with dry discs bitten out of its edges (`islands` that cross the rim): the discs round every corner and push headlands
// into the loch, so its shore curves in small bays, and they bite the burn from alternate sides, so it winds. No two discs of one water touch.
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number, islands: readonly { x: number, z: number, r: number }[] }} WaterRect */
const D = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => freeze({ x, z, r });
export const LOCH = freeze({ minX: -25, maxX: 19, minZ: -32, maxZ: -6, islands: freeze([D(-25, -6, 5), D(-25, -32, 6), D(-28.5, -18.5, 5), D(-8, -3, 4.2), D(-6, -35.5, 5), D(19.5, -32.5, 3), D(19, -6, 4), D(21.5, -19, 4), D(9, -3, 4)]) }); // the long still loch, about 44 x 26 m, its shore curving round headlands
export const NECK = freeze({ minX: 12, maxX: 16, minZ: -36, maxZ: -30, islands: freeze([D(11.6, -36.4, 1.3), D(16.4, -36.4, 1.3)]) }); // the loch's narrow north neck, where the footbridge crosses
export const BURN = freeze({ minX: -1, maxX: 4, minZ: -7, maxZ: 18, islands: freeze([D(7, 15.5, 4.2), D(-2, 18.5, 2), D(-3.4, 10.5, 3.6), D(5.8, 6, 2.2), D(-3.4, 1, 3.4), D(6.4, -1.5, 3.4)]) }); // the shallow burn, winding out of the loch to the south
/** Where two waters meet in an inside corner (the burn's mouth, the neck's): bank stones are heaped there. */
export const WATER_CORNERS = freeze([[-1, -6], [4, -6], [12, -32], [16.6, -32]].map((c) => freeze(c)));
export const STONE_DECKS = freeze(/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }[]} */ ([-3, -1.5, 0, 1.5, 3].map((cx) => freeze({ minX: cx - 0.8, maxX: cx + 0.8, minZ: 5.3, maxZ: 6.7 })))); // five broad flat stones, walk-over, each deck no wider than its visible stone
export const BRIDGE_DECK = freeze({ minX: 10, maxX: 18, minZ: -34.4, maxZ: -32.8 }); // the short plank footbridge: 1.6 m wide over the neck
const rectWater = (/** @type {string} */ id, /** @type {WaterRect} */ w) => freeze({ id, kind: /** @type {const} */ ('rect'), minX: w.minX, maxX: w.maxX, minZ: w.minZ, maxZ: w.maxZ, islands: w.islands });
export const WATERS = freeze([rectWater('loch', LOCH), rectWater('neck', NECK), rectWater('burn', BURN)]);
/** How far (x, z) is outside one water (negative: inside it): its rect, less its bitten discs. */
export const gapTo = (/** @type {WaterRect} */ w, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(w.minX - x, x - w.maxX), dz = Math.max(w.minZ - z, z - w.maxZ);
  let gap = dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
  for (const i of w.islands) gap = Math.max(gap, i.r - Math.hypot(x - i.x, z - i.z));
  return gap;
};
/** How far (x, z) is from the nearest water's edge (negative: in it). */
export const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(gapTo(LOCH, x, z), gapTo(NECK, x, z), gapTo(BURN, x, z));
/** The waters as the walk and the water drawing want them: each footprint carries the decks that stand over it (the stones over the burn, the footbridge over the neck). */
export function scottishhighlandsWaters() {
  const over = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ d, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ w) => d.maxX > w.minX && d.minX < w.maxX && d.maxZ > w.minZ && d.minZ < w.maxZ;
  return WATERS.map((w) => freeze({ ...w, decks: freeze([...STONE_DECKS, BRIDGE_DECK].filter((d) => over(d, w))) }));
}
/** True where the cat would be in the water: inside the loch, its neck or the burn, but not on a stepping stone or the bridge deck. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const onDeck = [...STONE_DECKS, BRIDGE_DECK].some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ);
  if (onDeck) return false;
  return waterGap(x, z) < 0;
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const BOTHY = freeze({ x: 26, z: -16, w: 5, d: 4, porch: freeze({ x: 23.8, z: -16 }), door: freeze({ yaw: -Math.PI / 2 }), lanternHook: freeze({ x: 24.6, z: -15.4 }), walls: freeze([25.3, 26.5, 27.8, 28.6].flatMap((x) => [-17, -16, -15].map((z) => freeze({ x, z, r: 0.85 })))), hut: freeze({ minX: 24.4, maxX: 29.2, minZ: -17.6, maxZ: -14.4 }) }); // the stone bothy: one room, a bench, a stove with a peat fire, a lamp hook; a kettle at most (R3: no drink of any kind)
export const PEAT_STACK = freeze({ x: 27.4, z: -13.5, r: 0.5 }); // the stacked peat and the swept floor: the "leave it ready for the next walker" cue, no writing needed
export const BENCH = freeze({ x: 24.5, z: -11.5, circles: freeze([freeze({ x: 24.5, z: -12, r: 0.4 }), freeze({ x: 24.5, z: -11, r: 0.4 })]) }); // a bench by the bothy, facing the loch
export const GATE_WALL = freeze({ postR: 0.2, step: 1, line: freeze({ from: [1.9, 26], to: [1.9, 36] }) }); // the low dry-stone wall beside the south gate (a fence, not a rail: posts 1 m apart)
export const FIELD_WALL = freeze({ z: 20, fromX: -33.4, toX: -4.4, step: 1, postR: 0.3, gaps: freeze([-24, -14]), stileX: -1.6 }); // the old field wall across the west lawn: two fallen gaps, and a squeeze stile where the trail runs through
export const DEER_RIDGE = freeze({ rocks: freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([22.5, 24, 25.5, 27, 28.5, 30, 31.5, 33, 34.5].map((x) => freeze({ x, z: -36, r: 1.1 })))), deer: freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 26, z: -39.4 }, { x: 29, z: -39.6 }, { x: 32, z: -39.3 },
])) }); // the far deer: silhouettes on the ridge beyond the bounds, behind the rocks; they never come close and never give a job (slice-2 life)
export const LAMB_SPOT = freeze({ x: -16, z: -5 }); // the lamb's spot at the west end of the shore path (here so the story needs only this file: scottishhighlandslifeplan.js re-exports it)
export const HERON_SPOT = freeze({ x: -14, z: -4.5 }); // one still heron at the loch's west corner (slice-2 life; it simply leaves if she comes near)

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('gate', 0, 33, 6, 'The South Gate'),
  Z('stones', 0, 6, 7, 'The Stepping Stones'),
  Z('loch', -1, -19, 24, 'The Loch'),
  Z('bothy', 25, -15, 8, 'The Bothy'),
  Z('bridge', 14, -33.6, 7, 'The Footbridge'),
  Z('westshore', -14, -3, 8, 'The West Shore'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[0, 36, 0, 24]]), // the trail in from the south gate
  group(2, [[0, 24, -3, 24], [-3, 24, -3, 7]]), // the trail bending west, then down to the stones
  group(1.6, [[-4.4, 6, 4.6, 6]]), // the five stepping stones: a walk-over across the burn (its decks cover the water)
  group(2, [[4.6, 6, 6, 3], [6, 3, 22, -1], [22, -1, 22, -28]]), // the trail along the east shore, past the bothy
  group(1.6, [[22, -28, 22, -33.6], [22, -33.6, 19.5, -33.6]]), // the spur up to the footbridge's east end
  group(1.6, [[8.5, -33.6, 19.5, -33.6]]), // the footbridge: over the loch's narrow neck (its deck covers the water)
  group(1.4, [[22, -16, 23.2, -16]]), // the bothy's doorstep (its end cap reaches the wall's solid)
  group(1.4, [[22, -13.5, 25.8, -13.5]]), // the spur to the peat stack (ends at its west side: the stack itself is solid)
  group(1.6, [[-4.4, 6, -7, 3], [-7, 3, -7, -2], [-7, -2, -16, -2], [-16, -2, -16, -5]]), // the west shore path: round to the loch's west corner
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

// ---- the seeded birches and boulders: scattered over the glen floor and the slopes, clear of every path, water and landmark ----------------
const GREENS = freeze([0x7a8a5a, 0x86966a, 0x6f7f52]); // birch leaf and heather-tinged greens
/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the bothy, the peat stack, the bench, the wall, the ridge and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = SCOTTISHHIGHLANDS_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (waterGap(x, z) < 1.2 + r) return false; // the water's banks
  for (const wl of BOTHY.walls) if (Math.hypot(x - wl.x, z - wl.z) < 2.5 + r) return false;
  if (Math.hypot(x - PEAT_STACK.x, z - PEAT_STACK.z) < 2 + r) return false;
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 1.5 + r) return false;
  if (x > GATE_WALL.line.from[0] - 1.2 - r && x < GATE_WALL.line.from[0] + 1.2 + r && z > GATE_WALL.line.from[1] - 1.2 - r && z < GATE_WALL.line.to[1] + 1.2 + r) return false; // the dry-stone wall
  if (Math.abs(z - FIELD_WALL.z) < 1.2 + r && x < FIELD_WALL.stileX + 1.2 + r) return false; // the field wall and its stile
  if (z < -33.5 + r * 0) return false; // the ridge strip north of the rocks stays clear (the deer stand behind their rocks)
  if (Math.hypot(x - SCOTTISHHIGHLANDS_SPAWN.x, z - SCOTTISHHIGHLANDS_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ want, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ sMin, /** @type {number} */ sMax) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number, yaw: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < want && tries < 600) {
    tries += 1;
    const s = sMin + rnd() * (sMax - sMin);
    const x = SCOTTISHHIGHLANDS_BOUNDS.minX + 2 + rnd() * (SCOTTISHHIGHLANDS_BOUNDS.maxX - SCOTTISHHIGHLANDS_BOUNDS.minX - 4);
    const z = minZ + rnd() * (maxZ - minZ);
    if (!room(x, z, 0.4 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)], yaw: round2(rnd() * Math.PI * 2) }));
    placed += 1;
  }
  return out;
}
/** The few birches of the glen: their trunks are colliders here; the heather ground tint and the reeds are builder work, not colliders. */
export function birches() { return scatter(0x7e11, 8, -34, 34, 1.0, 1.8); }
/** The glen's scattered boulders: round stones on the floor and the slopes, clear of every path and the water. */
export function boulders() { return scatter(0xb04d, 10, -34, 34, 0.45, 0.9); }
const PINE_GROVES = freeze([[-29, 0, 4, 4], [31, 4, 3.5, 3], [-29.5, -27, 3, 3], [30.5, -29, 3, 2], [-30, 31, 3, 2]].map((g) => freeze(g))); // [x, z, r, how many]: Scots pines stand in clumps on the slopes' feet
const ROWAN_GROVES = freeze([[10, 22, 2.5, 2], [-14, 6, 2.5, 2], [26.5, -6, 2, 1], [-20, 26, 2.5, 2], [27, 18, 2.5, 2]].map((g) => freeze(g))); // rowans in twos by the trail and the bothy
function grove(/** @type {number} */ seed, /** @type {readonly (readonly number[])[]} */ groves, /** @type {number} */ sMin, /** @type {number} */ sMax, /** @type {{ x: number, z: number, s: number }[]} */ taken) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, yaw: number }[]} */ const out = [];
  for (const [gx, gz, gr, n] of groves) for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * gr, s = sMin + rnd() * (sMax - sMin), x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d;
    if (!room(x, z, 0.4 * s) || taken.some((t) => Math.hypot(x - t.x, z - t.z) < 1.6 + 0.4 * (s + t.s))) continue;
    const t = freeze({ x: round2(x), z: round2(z), s: round2(s), yaw: round2(rnd() * Math.PI * 2) });
    out.push(t); taken.push(t); k += 1;
  }
  return out;
}
/** The Scots pines, in clumps on the slopes' feet (trunk colliders), clear of the birches, the boulders and each other. */
export function pines() { return grove(0x9e1e, PINE_GROVES, 1.15, 1.55, [...birches(), ...boulders()]); }
/** The rowans, in twos by the trail and the bothy (trunk colliders), clear of the birches, the boulders, the pines and each other. */
export function rowans() { return grove(0x60a1, ROWAN_GROVES, 0.85, 1.1, [...birches(), ...boulders(), ...pines()]); }
/** The field wall's posts: 1 m apart west of the trail, with two open gaps; the trail runs through a stile of two tall slabs (the last post and one on the far side). */
export function fieldWallPosts() {
  const W = FIELD_WALL, out = [];
  for (let x = W.fromX; x <= W.toX + 1e-6; x += W.step) if (!W.gaps.some((g) => Math.abs(x - g) < 1.3)) out.push(freeze({ x: round2(x), z: W.z, r: W.postR }));
  out.push(freeze({ x: W.stileX, z: W.z, r: W.postR }));
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** The bothy's two wall rows, the peat stack, the dry-stone wall's posts (1 m apart), the ridge rocks that keep the deer far, the birch trunks and the boulders, as { x, z, r } circles (the walk's colliders). The stones and the bridge deck are ground at water level (decks, not colliders); the reeds are not solid. */
export function scottishhighlandsColliders() {
  return [
    ...BOTHY.walls.map((w) => ({ x: w.x, z: w.z, r: w.r })),
    { x: PEAT_STACK.x, z: PEAT_STACK.z, r: PEAT_STACK.r },
    ...BENCH.circles.map((c) => ({ x: c.x, z: c.z, r: c.r })),
    ...gatePosts(),
    ...DEER_RIDGE.rocks.map((k) => ({ x: k.x, z: k.z, r: k.r })),
    ...birches().map((t) => ({ x: t.x, z: t.z, r: round2(0.38 * t.s) })),
    ...boulders().map((t) => ({ x: t.x, z: t.z, r: round2(0.55 * t.s) })),
    ...[...pines(), ...rowans()].map((t) => ({ x: t.x, z: t.z, r: round2(0.3 * t.s) })),
    ...fieldWallPosts(),
  ];
}
/** The low dry-stone wall's posts beside the south gate, spaced 1 m apart so the cat cannot slip between them. */
export function gatePosts() {
  const { from, to } = GATE_WALL.line;
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / GATE_WALL.step));
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (let i = 0; i <= n; i++) {
    out.push(freeze({ x: round2(from[0] + ((to[0] - from[0]) * i) / n), z: round2(from[1] + ((to[1] - from[1]) * i) / n), r: GATE_WALL.postR }));
  }
  return out;
}

// ---- the look (start: a soft sky over heather; rose and pearl) ----------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xbcc8d8, horizon: 0xe8dcd8, // a soft rose-tinged sky (R5: never scary light; no night version)
  heather: 0x8a7a92, grass: 0x8fa070, moss: 0x7f9468, // the slopes' heather; the floor
  stone: 0x9a968c, wall: 0x8f8b80, // the stones; the dry-stone wall
  water: 0xa8bcc4, // the still, mirror-calm loch
  path: 0xb3a684, birch: 0xd8d4c8, // the worn trail; the birch bark
  roof: 0x5a5f66, // the bothy's dark slabs
});
export const SCOTTISHHIGHLANDS_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [0, 35], // the spawn, at the south gate
  [-4, 6], [4.2, 6], // the stepping stones, at their two ends
  [8.6, -33.6], [19.6, -33.6], // the footbridge, at its two ends
  [-16, -5], // the loch's west corner, on the west shore path
  [-14, -4.5], // the heron's spot at the loch edge
  [23.8, -16], // the bothy's doorstep
  [25.8, -13.5], // the peat stack, on its west side (the stack is solid)
].map(([x, z]) => freeze({ x, z }))));
