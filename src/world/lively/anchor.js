// LIVELY WORLDS: THE ANCHORS (docs/lively.md). Small things never stand in a loose row on open grass: a cluster leans on something, a trunk, a rock, a wall
// or a stack, and is made the way a real heap is, one large piece against the anchor, two middle ones beside it and a few small ones in front, each turned
// its own way. These helpers are pure and seeded by the spot (hash01), so scripts/livelyplace.mjs bakes the same clusters every run; the plans keep the
// result as plain data. Nothing here draws anything.
import { hash01 } from '../hashmath.js';

/** @typedef {{ x: number, z: number, r: number }} Anchor */
/** @typedef {import('./plan.js').Piece} Piece */
/** @typedef {import('./families.js').Palette} Palette */

/** Where the pieces of a cluster stand, in the cluster's own frame: -z is toward its anchor. The large one is first, the leaner last. */
export const LAYOUT = Object.freeze({
  large: Object.freeze([-0.3, -0.05]),
  middle: Object.freeze([Object.freeze([0.55, 0.05]), Object.freeze([-0.9, 0.45])]),
  small: Object.freeze([Object.freeze([0.2, 0.75]), Object.freeze([0.9, 0.6]), Object.freeze([-0.3, 1.0])]),
  leaner: Object.freeze([0.6, -0.35]),
});

/** How far a cluster's centre stands out from its anchor's edge (m). */
export const STANDOFF = 0.75;

/** The spots round one anchor a cluster may take, each facing the anchor: `ways` directions, its centre STANDOFF past the anchor's edge. */
export function anchorSpots(/** @type {Anchor} */ a, ways = 16) {
  return Array.from({ length: ways }, (_, i) => {
    const t = (i / ways) * Math.PI * 2 + hash01(a.x, a.z, 21) * 0.4;
    const dx = Math.sin(t), dz = Math.cos(t), d = a.r + STANDOFF;
    return { x: a.x + dx * d, z: a.z + dz * d, yaw: Math.atan2(dx, dz) };
  });
}

/** A cluster's pieces from a palette, seeded by its spot: one large, two middle, `smalls` small ones and a leaner when the palette has one (3 to 7 in all). */
export function composeCluster(/** @type {Palette} */ pal, /** @type {number} */ x, /** @type {number} */ z, smalls = 3) {
  const pick = (/** @type {string[]} */ list, /** @type {number} */ k) => list[Math.floor(hash01(x, z, 30 + k) * list.length) % list.length];
  const turn = (/** @type {number} */ k) => Math.round((hash01(x, z, 50 + k) - 0.5) * 1.6 * 100) / 100;
  const size = (/** @type {number} */ k, /** @type {number} */ lo, /** @type {number} */ hi) => Math.round((lo + (hi - lo) * hash01(x, z, 70 + k)) * 100) / 100;
  /** @type {Piece[]} */
  const out = [[pick(pal.large, 0), LAYOUT.large[0], LAYOUT.large[1], { s: size(0, 0.9, 1.1), yaw: turn(0) }]];
  const mids = /** @type {string[]} */ ([]);
  for (const [i, [dx, dz]] of LAYOUT.middle.entries()) {
    let k = pick(pal.middle, 1 + i);
    for (let n = 1; n < pal.middle.length && (mids.includes(k) || k === out[0][0]); n++) k = pal.middle[(pal.middle.indexOf(k) + 1) % pal.middle.length]; // two different middle ones, neither the large one
    mids.push(k);
    out.push([k, dx, dz, { s: size(1 + i, 0.75, 0.95), yaw: turn(1 + i) }]);
  }
  for (const [i, [dx, dz]] of LAYOUT.small.slice(0, smalls).entries()) {
    let k = pick(pal.small, 3 + i);
    for (let n = 1; n < pal.small.length && k !== 'stone' && out.some((p) => p[0] === k); n++) k = pal.small[(pal.small.indexOf(k) + 1) % pal.small.length]; // stones may pair, nothing else repeats
    if (k === 'stone' || !out.some((p) => p[0] === k)) out.push([k, dx, dz, { s: size(3 + i, 0.7, 1), yaw: turn(3 + i) }]); // all used: one small fewer
  }
  if (pal.leaner.length) out.push([pick(pal.leaner, 6), LAYOUT.leaner[0], LAYOUT.leaner[1], { yaw: turn(6) }]);
  return out;
}

/** The anchor a cluster leans on: the nearest of `anchors` whose edge is within `reach` of the cluster's centre, or null (then it stands on open grass). */
export function anchorOf(/** @type {{ x: number, z: number }} */ cl, /** @type {Anchor[]} */ anchors, reach = STANDOFF + 0.6) {
  let best = /** @type {Anchor | null} */ (null), bd = Infinity;
  for (const a of anchors) {
    const d = Math.hypot(cl.x - a.x, cl.z - a.z) - a.r;
    if (d <= reach && d < bd) { best = a; bd = d; }
  }
  return best;
}
