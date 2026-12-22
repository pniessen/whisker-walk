// =============================================================================
// THE SCENT MEADOW: THE THREE TRAILS (slice 2): pure data and pure functions. Each trail is a hand-written list of points, the same every walk: no THREE, no clock, no random number, no
// pathfinding (docs/superpowers/specs/2026-12-10-scent-meadow-design.md section 3.2). They leave the gate side by side, wander across the grass and cross within a few metres of the log.
//   hedgehog  (west)  leaf curl, a dry rustle   ~66 m  ends at the hawthorn's nest gap
//   mouse     (east)  three seeds, two squeaks  ~56 m  ends at the haycock's doorway
//   basket    (north-east) a little loaf, a creak ~59 m ends beside the picnic rug and basket
// North is -z, east is +x, metres.
// =============================================================================

import * as P from './scentmeadowplan.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ id: 'hedgehog' | 'mouse' | 'basket', mote: 'leaf' | 'seeds' | 'loaf', pts: readonly Pt[], end: Pt }} Trail */

const pts = (/** @type {number[][]} */ list) => Object.freeze(list.map(([x, z]) => Object.freeze({ x, z })));
export const TRAILS = /** @type {readonly Trail[]} */ (Object.freeze([
  Object.freeze({ id: 'hedgehog', mote: 'leaf', end: Object.freeze({ x: -27.2, z: -22 }), pts: pts([
    [-0.9, 25.4], [-9, 22], [-7, 15], [-3.5, 8.5], [-3.5, 3.5], [-5.6, -1.6], [-12, -4.5], [-15, -9], [-14, -13], [-19, -15], [-23, -19.5], [-27.2, -22],
  ]) }),
  Object.freeze({ id: 'mouse', mote: 'seeds', end: Object.freeze({ x: 26.6, z: 19.6 }), pts: pts([
    [0.9, 25.4], [2.5, 19], [1, 11], [0.6, 3.6], [4.5, 6.5], [10, 10.5], [16, 13.5], [21.5, 16.5], [26.6, 19.6],
  ]) }),
  Object.freeze({ id: 'basket', mote: 'loaf', end: Object.freeze({ x: 23.4, z: -16.9 }), pts: pts([
    [0, 23.6], [5, 18.5], [3.5, 12], [2.5, 5.5], [1.2, -0.5], [5, -5.5], [10, -8.5], [14, -13.5], [17.5, -17.5], [20.5, -17.6], [23.4, -16.9],
  ]) }),
]));
export const TRAIL_IDS = Object.freeze(TRAILS.map((t) => t.id));

export const PRINT_GAP = 1.15; // metres between two prints (left and right in turn)
export const PRINT_SIDE = 0.2; // metres either side of the line
export const MEET_R = 4.5; // metres: a smell is "met" this near a trail (the nose goes down once, and the prints ripple on)
export const ON_R = 2.4; // metres: "on" a trail (the one she is on shows brightest)
export const TRAMPLE_R = 1.15; // metres either side of a trail's line where the long grass is trampled low (grassOk, the ground's strip)

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The length of a trail's line, metres. */
export const trailLength = (/** @type {Trail} */ t) => t.pts.slice(1).reduce((n, p, i) => n + dist(t.pts[i], p), 0);

/** The point `s` metres along a trail, and the way it leads there (yaw = atan2(dx, dz)). */
export function pointAt(/** @type {Trail} */ t, /** @type {number} */ s) {
  let left = Math.max(0, s);
  for (let i = 1; i < t.pts.length; i++) {
    const a = t.pts[i - 1], b = t.pts[i], d = dist(a, b);
    if (left <= d || i === t.pts.length - 1) { const k = d ? Math.min(1, left / d) : 0; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; }
    left -= d;
  }
  return { x: t.pts[0].x, z: t.pts[0].z, yaw: 0 };
}

/** The prints of a trail: PRINT_GAP apart along the line, left and right in turn, toes toward the way on. Fixed: no draw from any stream. */
export function printsOf(/** @type {Trail} */ t) {
  const len = trailLength(t), out = /** @type {{ x: number, z: number, yaw: number, s: number }[]} */ ([]);
  for (let i = 0, s = PRINT_GAP * 0.5; s < len; i++, s += PRINT_GAP) {
    const p = pointAt(t, s), side = i % 2 ? 1 : -1;
    out.push({ x: +(p.x + Math.cos(p.yaw) * PRINT_SIDE * side).toFixed(2), z: +(p.z - Math.sin(p.yaw) * PRINT_SIDE * side).toFixed(2), yaw: p.yaw, s });
  }
  return out;
}

/** How far (x, z) is from a trail's line, which end-wise metre it is nearest (`s`), and the nearest point. */
export function nearestOn(/** @type {Trail} */ t, /** @type {number} */ x, /** @type {number} */ z) {
  let best = { d: Infinity, s: 0, x: t.pts[0].x, z: t.pts[0].z }, run = 0;
  for (let i = 1; i < t.pts.length; i++) {
    const a = t.pts[i - 1], b = t.pts[i], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez, L = Math.sqrt(L2);
    const k = L2 ? Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2)) : 0, px = a.x + ex * k, pz = a.z + ez * k, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: run + L * k, x: px, z: pz };
    run += L;
  }
  return best;
}

const BOX = (() => { // the trails' bounding box, so the grass and the ground ask the cheap question first
  const all = TRAILS.flatMap((t) => t.pts);
  return { minX: Math.min(...all.map((p) => p.x)) - 4, maxX: Math.max(...all.map((p) => p.x)) + 4, minZ: Math.min(...all.map((p) => p.z)) - 4, maxZ: Math.max(...all.map((p) => p.z)) + 4 };
})();
/** The distance from (x, z) to the nearest trail's line (a big number far from every trail). */
export function trailGap(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < BOX.minX || x > BOX.maxX || z < BOX.minZ || z > BOX.maxZ) return 99;
  let best = 99;
  for (const t of TRAILS) best = Math.min(best, nearestOn(t, x, z).d);
  return best;
}

// ---- the three endings' places ----------------------------------------------------------------------------------------------------------------
export const END_SPOTS = Object.freeze({
  hedgehog: Object.freeze({ nest: Object.freeze({ x: P.HAWTHORN.x + 0.2, z: P.HAWTHORN.z }), cat: TRAILS[0].end, need: 3 }), // the mother sits in the leaf bed; sit still `need` s
  mouse: Object.freeze({ door: P.MOUSE_NEST, cat: TRAILS[1].end, need: 2.2 }),
  basket: Object.freeze({ at: P.BASKET, cat: TRAILS[2].end, reach: 3.3 }), // nose the lid from within `reach` (generous: she need not stand at the basket's rim, and the camera behind her sees the lid better from a couple of metres)
});
export const HOLD_R = 3.8; // metres: within this of an end spot, "sit quietly" counts (generous: she need not stand on the exact spot)
/** Where the family sits once all three are found: round the rug in the late light, clear of the basket and the oak. */
export const GATHER = Object.freeze({
  mother: Object.freeze({ x: P.RUG.x - 1.1, z: P.RUG.z + 0.6 }), hoglet1: Object.freeze({ x: P.RUG.x - 0.6, z: P.RUG.z + 1.1 }), hoglet2: Object.freeze({ x: P.RUG.x - 1.5, z: P.RUG.z + 1.15 }),
  mouse: Object.freeze({ x: P.RUG.x + 0.5, z: P.RUG.z + 1.1 }), cat: Object.freeze({ x: P.RUG.x - 0.1, z: P.RUG.z + 2.1 }),
});
