// The board style's hop (board.js): walking a road, the cat hops from space to space like a game piece. Pure: no THREE.
// The roads' landing spots come from board.js (each road: its line, the running length along it, and the distances where
// she lands: the two plazas and every space between). Reduced motion: no hop, she slides.

export const HOP_H = 1.1; // how high a hop goes, halfway between two spaces
const NEAR = 2.6; // farther than this from every road she is on no road: no hop

/** @typedef {{ pts: number[][], cum: number[], ds: number[] }} HopRoad */

/**
 * How high the hop lifts her at (x, z): nothing on a space, HOP_H halfway between two (a parabola).
 * @param {HopRoad[]} roads @param {number} x @param {number} z @param {number} [amp]
 */
export function hopHeight(roads, x, z, amp = HOP_H) {
  /** @type {HopRoad | null} */ let best = null;
  let at = 0, bd = NEAR; // (how far along the nearest road she is, and how far off it)
  for (let r = 0; r < roads.length; r++) { // (indexed, no unpacking: this runs every frame and makes no garbage)
    const road = roads[r], { pts, cum } = road;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0], az = pts[i - 1][1], bx = pts[i][0], bz = pts[i][1];
      const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / l2));
      const dd = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
      if (dd < bd) { bd = dd; best = road; at = cum[i - 1] + t * (cum[i] - cum[i - 1]); }
    }
  }
  if (!best) return 0;
  const ds = best.ds;
  let j = 1;
  while (j < ds.length - 1 && ds[j] < at) j++;
  const a = ds[j - 1], b = ds[j];
  if (!(b > a)) return 0;
  const t = Math.min(1, Math.max(0, (at - a) / (b - a)));
  return amp * 4 * t * (1 - t);
}

/**
 * The hop over time: hopHeight while she moves, eased to nothing a moment after she stops (so a stop between two spaces
 * does not leave her in the air).
 * @param {{ reduced?: boolean }} [o]
 */
export function createHopper({ reduced = false } = {}) {
  /** @type {HopRoad[]} */ let roads = [];
  let lastX = NaN, lastZ = NaN; // where she stood the frame before (nowhere yet: NaN is never "moved")
  let still = 1, k = 0;
  return {
    /** @param {HopRoad[]} r */
    setRoads(r) { roads = r; },
    /** The lift at this spot (call each frame with where she stands). */
    lift(/** @type {number} */ x, /** @type {number} */ z) {
      if (Math.hypot(x - lastX, z - lastZ) > 1e-4) still = 0;
      lastX = x; lastZ = z;
      return reduced ? 0 : hopHeight(roads, x, z) * k;
    },
    /** Time passes; true while the hop is still easing in or out. */
    step(/** @type {number} */ dt) {
      still += dt;
      const want = still < 0.15 ? 1 : 0;
      const was = k;
      k += (want - k) * Math.min(1, dt * 12);
      if (Math.abs(want - k) < 0.01) k = want;
      return k !== was;
    },
  };
}
