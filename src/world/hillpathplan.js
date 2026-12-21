// =============================================================================
// THE LONG HILL: THE PLAN (slice 1: the place). A long thin hill walk (60 x 130 m, north = the top of the hill): one S-shaped packed-earth
// path of about 195 m that climbs 24 m at about 7 degrees, red post-and-beam gates the neighbours put up along the path to say thank you
// (plain matte red, nothing written on any post, no rope, no paper), a tea house with its yard and the village work bell at the foot, a
// rest bench at about two thirds' height, a lookout at the top, a side track to the hidden bamboo grove, a visible bamboo grove beside
// the path, cedars and mossy rocks; pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. The name is a placeholder chosen with a native reader; no real place, street, building or person is
// named, and nothing here is a shrine, a rite or a perch: the cat only walks, and the posts have colliders only on their two feet. The
// life, the story and the jobs are later slices.
//
//        N (the top of the hill, y 24)
//        HIDDEN GROVE (-25, 12)  the side track from the path's bend C
//                (rocks and cedars all around)
//                                        * LOOKOUT (6, -58), the top stop
//                              F (0, -44)
//                       /          \
//            E (-14, -22)          D (20, 4)      * the rest bench (7.3, -8.7), a step off the path
//                       \          /                (about two thirds' height, y 15.8)
//                   C (-20, 26) -- the side track -- the hidden grove
//                          the visible bamboo grove (12..22, 32..44), beside the path
//                    B (16, 46)
//                     \
//   TEA HOUSE (-12, 52), the yard and the work bell (-6, 52)
//        A (0, 64)      SPAWN (2.7, 61), the whole climb in view, north
// ============================================================ S (the foot, y 0) ~~~~~~~~~~~~
// The gates stand about every 2.8 m along the whole path, each a little different in height, width and fade.
// =============================================================================

import { mulberry32 } from '../rng.js';

export const HILLPATH_NAME = 'The Long Hill'; // a placeholder, chosen with a native reader (the spec's D7)
export const HILLPATH_BOUNDS = Object.freeze({ minX: -30, maxX: 30, minZ: -65, maxZ: 65 });
export const HILLPATH_SPAWN = Object.freeze({ x: 2.7, z: 61 }); // on the path at the foot, by the tea house, the whole climb in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the hill: one climb, kept gentle ----------------------------------------------------------------------------------------------------------------------------------------------------
export const HILL = freeze({ rise: 24, maxDeg: 12, pathM: 195.03 }); // the path climbs 24 m over about 195 m: about 7 degrees everywhere, never more than the spec's 12
export const TEAHOUSE = freeze({ x: -12, z: 52, w: 6, d: 5, y: 0 }); // the small timber building at the foot, its veranda toward the path; the yard holds the work bell
export const WORKBELL = freeze({ x: -6, z: 52, r: 0.25 }); // the village work bell on its own post in the tea-house yard, under its own small roof: not at a gate, and never a rite
export const BENCH = freeze({ x: 7.3, z: -8.7, at: 0.66 }); // the rest bench at about two thirds' height, a step off the path (its own flat stop)
export const LOOKOUT = freeze({ x: 6, z: -58, r: 4 }); // the top stop: a flat open spot with the whole valley in view
export const SIDE_TRACK = freeze({ from: [-20, 26], to: [-25, 12], w: 1.6 }); // the side track to the hidden bamboo grove, found by a trail of fallen leaves (a later slice)
export const VISIBLE_GROVE = freeze({ minX: 12, maxX: 22, minZ: 32, maxZ: 44 }); // the bamboo beside the path, in the open
export const HIDDEN_GROVE = freeze({ x: -25, z: 12, r: 4 }); // the hidden bamboo grove at the side track's end

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 64, 16, 46], [16, 46, -20, 26], [-20, 26, 20, 4], [20, 4, -14, -22], [-14, -22, 0, -44], [0, -44, 6, -58]]), // the S-shaped climb: six legs, about 195 m, A B C D E F then the lookout
  group(1.6, [[-20, 26, -25, 12]]), // the side track from the path's bend C down to the hidden grove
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

/** There is no water here: true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

/** The ground's height at (x, z): the climb, measured along the main path from the tea house (y 0 at the foot to y 24 at the lookout). */
export function hillY(/** @type {number} */ x, /** @type {number} */ z) {
  const segs = PATHS[0].segs;
  let s = 0, walk = 0, best = Infinity;
  for (const [ax, az, bx, bz] of segs) {
    const len = Math.hypot(bx - ax, bz - az);
    const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    const d = Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
    if (d < best) { best = d; s = walk + len * t; }
    walk += len;
  }
  return round2(HILL.rise * Math.min(1, s / HILL.pathM));
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('foot', -9, 55, 12, 'The Tea House Yard'),
  Z('climb', 0, 15, 22, 'The Climb'),
  Z('bench', BENCH.x, BENCH.z, 6, 'The Rest Bench'),
  Z('lookout', LOOKOUT.x, LOOKOUT.z, 8, 'The Lookout'),
  Z('grove', HIDDEN_GROVE.x, HIDDEN_GROVE.z, 7, 'The Hidden Grove'),
  Z('bamboo', 17, 38, 9, 'The Bamboo by the Path'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the gates: about 70, one every ~2.8 m along the climb, each a little different ----------------------------------------------------------------------------------------------
export const POSTS = freeze({ off: 1.5, r: 0.15 }); // the posts stand at the path's edges: a 2.7 m clear opening, and colliders only on the two feet (never a perch)
export function gates() {
  const rnd = mulberry32(0xb111);
  const segs = PATHS[0].segs;
  const lens = segs.map(([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az));
  const total = lens.reduce((a, b) => a + b, 0);
  const n = 70, step = total / n;
  /** @type {{ x: number, z: number, dx: number, dz: number, h: number, w: number, fade: number }[]} */
  const out = [];
  let s = step * 0.5, si = 0, used = 0;
  for (let i = 0; i < n; i++, s += step) {
    while (si < segs.length - 1 && used + lens[si] < s) { used += lens[si]; si++; }
    const [ax, az, bx, bz] = segs[si];
    const t = (s - used) / lens[si];
    const len = lens[si];
    const gx = round2(ax + (bx - ax) * t), gz = round2(az + (bz - az) * t);
    const dx = round2((bz - az) / len), dz = round2(-(bx - ax) / len); // the unit cross-path direction: the two feet stand along it
    // a gate stands only where both feet are clear of every path line (at a bend the inside foot would stand on the next leg)
    let clear = true;
    for (const g2 of PATHS) for (const [cx, cz, ex, ez] of g2.segs) {
      for (const sgn of [1, -1]) {
        const fx = gx + dx * POSTS.off * sgn, fz = gz + dz * POSTS.off * sgn;
        const tt = clamp01(((fx - cx) * (ex - cx) + (fz - cz) * (ez - cz)) / ((ex - cx) ** 2 + (ez - cz) ** 2));
        const dd = Math.hypot(fx - (cx + (ex - cx) * tt), fz - (cz + (ez - cz) * tt)) - g2.w / 2; // 0: the foot's base is exactly at the path's edge
        if (dd < -0.05) clear = false;
      }
    }
    if (!clear) continue;
    out.push(freeze({ x: gx, z: gz, dx, dz, h: round2(2.6 + rnd() * 0.5), w: round2(2.6 + rnd() * 0.4), fade: round2(rnd() * 0.35) })); // a little different each: villagers' gifts over time, not a factory row
  }
  return out;
}

// ---- the seeded trees, rocks and bamboo ----------------------------------------------------------------------------------------------------------------------------------------------
const CEDARS = freeze([0x4e6b4f, 0x587a55, 0x476249]); // cedar greens
const BAMBOO = 0x7fae62; // bamboo green
/** Where a tree or rock may stand: inside the bounds, clear of the paths, the tea house and yard, the groves, the bench, the bell and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = HILLPATH_BOUNDS;
  if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (Math.hypot(x - TEAHOUSE.x, z - TEAHOUSE.z) < 4.5 + r) return false;
  if (Math.hypot(x - WORKBELL.x, z - WORKBELL.z) < 2.5 + r) return false;
  if (x > VISIBLE_GROVE.minX - 1.5 - r && x < VISIBLE_GROVE.maxX + 1.5 + r && z > VISIBLE_GROVE.minZ - 1.5 - r && z < VISIBLE_GROVE.maxZ + 1.5 + r) return false;
  if (Math.hypot(x - HIDDEN_GROVE.x, z - HIDDEN_GROVE.z) < HIDDEN_GROVE.r + 1.5 + r) return false;
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 2.5 + r) return false;
  if (Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 5 + r) return false;
  if (Math.hypot(x - HILLPATH_SPAWN.x, z - HILLPATH_SPAWN.z) < 4) return false;
  return true;
}
export function hillTrees() {
  const rnd = mulberry32(0xc3d7);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 220 && out.length < 50; i++) {
    const side = Math.floor(rnd() * 4);
    const x = side === 0 ? -27 + rnd() * 54 : side === 1 ? 27 - rnd() * 2 : side === 2 ? -27 + rnd() * 2 : -28 + rnd() * 3;
    const z = side === 0 ? (rnd() < 0.5 ? -62 : 62) : -62 + rnd() * 124;
    const s = 1.5 + rnd() * 0.9;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: CEDARS[Math.floor(rnd() * CEDARS.length)] }));
  }
  return out;
}
export function hillRocks() {
  const rnd = mulberry32(0x30c1);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let i = 0; i < 120 && out.length < 20; i++) {
    const x = -27 + rnd() * 54, z = -62 + rnd() * 124;
    const r = 0.45 + rnd() * 0.5;
    if (!room(x, z, r)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r) }));
  }
  return out;
}
export function bambooStalks() {
  const rnd = mulberry32(0x6a3b);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < 160; i++) { // the visible grove beside the path
    const x = VISIBLE_GROVE.minX + rnd() * (VISIBLE_GROVE.maxX - VISIBLE_GROVE.minX);
    const z = VISIBLE_GROVE.minZ + rnd() * (VISIBLE_GROVE.maxZ - VISIBLE_GROVE.minZ);
    if (pathGap(x, z) < 0.8) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(0.8 + rnd() * 0.5), colour: BAMBOO }));
  }
  for (let i = 0; i < 900 && out.length < 320; i++) { // the hidden grove at the side track's end
    const a = rnd() * Math.PI * 2, d = rnd() * (HIDDEN_GROVE.r - 0.6);
    const x = HIDDEN_GROVE.x + Math.cos(a) * d, z = HIDDEN_GROVE.z + Math.sin(a) * d;
    if (pathGap(x, z) < 0.8) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(0.8 + rnd() * 0.5), colour: BAMBOO }));
  }
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------------------------------------------------
/** The tea house's 6 x 5 m plan as a grid of circles: one circle of r 3 left a corner 0.9 m outside it, which the cat could walk into (the layout slice's fix). */
export function teahouseColliders() {
  const r = 1.5, out = [];
  for (const dx of [-2.25, -0.75, 0.75, 2.25]) for (const dz of [-1, 1]) out.push({ x: round2(TEAHOUSE.x + dx), z: round2(TEAHOUSE.z + dz), r });
  return out;
}
/** Tree trunks, the mossy rocks, the tea house, the work bell's post and the bench, as { x, z, r } circles. The ground itself and the drawn path are not colliders here; the gate feet are, and only the feet (never a perch). */
export function hillPathColliders() {
  return [
    ...hillTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...hillRocks().map((k) => ({ x: k.x, z: k.z, r: k.r })),
    ...teahouseColliders(),
    { x: WORKBELL.x, z: WORKBELL.z, r: WORKBELL.r },
    { x: BENCH.x, z: BENCH.z, r: 0.6 },
    ...gates().flatMap((g) => [
      { x: round2(g.x + g.dx * POSTS.off), z: round2(g.z + g.dz * POSTS.off), r: POSTS.r },
      { x: round2(g.x - g.dx * POSTS.off), z: round2(g.z - g.dz * POSTS.off), r: POSTS.r },
    ]),
  ];
}

// ---- the look (start: daylight only, never dark; kept apart from any night place) ------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xc8d4c4, horizon: 0xe4e8dc, // a pale green-grey sky over a pale haze
  earth: 0xb59a72, cedar: 0x4e6b4f, bamboo: 0x7fae62,
  red: 0xb6402b, redPale: 0xc4705e, stone: 0xa8a294,
});
export const HILLPATH_POIS = freeze([
  [2.7, 61], // the spawn, on the path at the foot
  [-8, 52], // the tea house's yard, by its veranda
  [-6, 53], // the work bell, a step off it
  [7.3, -7.7], // the rest bench, a step off the path
  [6, -58], // the lookout, the top stop
  [-20, 26], // the side track's foot, on the path
  [-25, 12], // the hidden bamboo grove
  [17, 38], // the visible bamboo grove, beside the path
].map(([x, z]) => freeze({ x, z })));
