// =============================================================================
// STEPPE: THE GROUND (pure: no THREE, no clock, no Math.random). The height the cat walks on, the ground in the shape the walk reads (src/ground.js's), the river's water
// footprints and the ford's deck, all made from the plan's exports (steppeplan.js). The only relief is the broad rise: the plan says "a walk to the top, no climb, no leap",
// so its height (RISE.h) falls off over twice RISE.r (half the height is left at RISE.r) and never climbs steeper than 1 in 3. Past the bounds the ground lifts
// into a long soft slope, so the world is turned back by the ground and never by a fence.
// =============================================================================

import { STEP_MAX, MAX_GRADE, SUBSTEP, LEVEL_TOL, groundTilt } from '../ground.js';
import * as P from './steppeplan.js';

/** The rise's foot: it is nothing at twice the plan's radius, so a quarter of the way up is at RISE.r. */
export const RISE_FOOT = P.RISE.r * 2;
export const EDGE_SLOPE = 36; // metres past the bounds over which the world's edge lifts
export const EDGE_LIFT = 4; // and how high it gets
export const GROUND_MARGIN = 60; // the drawn ground reaches this far past the bounds

const smooth = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** How far (x, z) is outside the bounds' box (0 inside). */
export function outside(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.STEPPE_BOUNDS;
  return Math.hypot(Math.max(B.minX - x, 0, x - B.maxX), Math.max(B.minZ - z, 0, z - B.maxZ));
}

/** The rise's own height at (x, z). */
export function riseY(/** @type {number} */ x, /** @type {number} */ z) {
  return P.RISE.h * smooth(1 - Math.hypot(x - P.RISE.x, z - P.RISE.z) / RISE_FOOT);
}

/** The grass's height at (x, z): flat, but for the rise and the edge's slope. Defined everywhere (the drawn ground goes past the bounds). */
export function steppeY(/** @type {number} */ x, /** @type {number} */ z) {
  return riseY(x, z) + EDGE_LIFT * smooth(outside(x, z) / EDGE_SLOPE);
}

const EPS = 0.25;
/** The ground in the shape the walk reads: a step is legal under the same rule as every raised ground. */
export function createSteppeGround() {
  const y = steppeY;
  const canStep = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len === 0) return true;
    const n = Math.max(1, Math.ceil(len / SUBSTEP - 1e-9));
    const seg = len / n;
    const tol = STEP_MAX + MAX_GRADE * seg;
    let prev = y(ax, az);
    for (let i = 1; i <= n; i++) {
      const cur = y(ax + (dx * i) / n, az + (dz * i) / n);
      if (Math.abs(cur - prev) > tol) return false;
      prev = cur;
    }
    return true;
  };
  const slide = (/** @type {number} */ px, /** @type {number} */ pz, /** @type {{ x: number, z: number }} */ pos) => {
    if (canStep(px, pz, pos.x, pos.z)) return false;
    if (canStep(px, pz, pos.x, pz)) pos.z = pz;
    else if (canStep(px, pz, px, pos.z)) pos.x = px;
    else { pos.x = px; pos.z = pz; }
    return true;
  };
  const self = Object.freeze({
    flat: false,
    y,
    ceil: () => Infinity, // open sky
    canStep,
    slide,
    sameLevel: (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.abs(y(ax, az) - y(bx, bz)) <= LEVEL_TOL,
    gradient(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ out) {
      out.x = (y(x + EPS, z) - y(x - EPS, z)) / (2 * EPS);
      out.z = (y(x, z + EPS) - y(x, z - EPS)) / (2 * EPS);
      return out;
    },
    tilt: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {{ pitch: number, roll: number }} */ out) => groundTilt(self, x, z, yaw, out),
  });
  return self;
}

// ---- the river's water, as the walk reads water: round footprints laid along the plan's S-bend ----------------------------------------------
/** Distance from (x, z) to the river's middle line, and the nearest point on it. */
export function riverNearest(/** @type {number} */ x, /** @type {number} */ z) {
  let best = { d: Infinity, x: 0, z: 0 };
  const pts = P.RIVER.pts;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    const px = ax + (bx - ax) * t;
    const pz = az + (bz - az) * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz };
  }
  return best;
}

/** Points along the river's middle line, about `gap` metres apart (pure; the corners are kept). */
export function riverSpine(gap = 3) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  const pts = P.RIVER.pts;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / gap));
    for (let k = 0; k < n; k += 1) out.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n });
  }
  const last = pts[pts.length - 1];
  out.push({ x: last[0], z: last[1] });
  return out;
}

/** The ford's deck: the plan's ford path (flat stones across the river), as a strip of dry ground over the water. */
export function fordDeck() {
  const g = P.PATHS[P.PATHS.length - 1]; // the plan's last path is the ford
  return { x1: g.segs[0][0], z1: g.segs[0][1], x2: g.segs[1][0], z2: g.segs[1][1], halfW: g.w / 2 };
}

/** The river and the two springs as `waters`: circles of the river's half width along its middle, the ford's deck on each that it crosses. The cat wades the shallow edge and swims the middle. */
export function steppeWaters() {
  const r = P.RIVER.w / 2 + 0.25; // a little over, so the scalloped edge of the chain stays inside the drawn ribbon
  const deck = fordDeck();
  const dx = deck.x2 - deck.x1;
  const dz = deck.z2 - deck.z1;
  const len = Math.hypot(dx, dz);
  const near = (/** @type {{ x: number, z: number }} */ c) => { // is the deck within this circle?
    const t = Math.max(0, Math.min(1, ((c.x - deck.x1) * dx + (c.z - deck.z1) * dz) / (len * len)));
    return Math.hypot(c.x - (deck.x1 + dx * t), c.z - (deck.z1 + dz * t)) < r + deck.halfW;
  };
  const river = riverSpine().map((c, i) => ({ id: `river${i}`, kind: /** @type {const} */ ('circle'), x: Math.round(c.x * 100) / 100, z: Math.round(c.z * 100) / 100, r, shallow: 1.4, ...(near(c) ? { decks: [deck] } : {}) }));
  const springs = P.SPRINGS.map((s) => ({ id: s.id, kind: /** @type {const} */ ('rect'), minX: s.minX, maxX: s.maxX, minZ: s.minZ, maxZ: s.maxZ, shallow: 1 }));
  return [...river, ...springs];
}
