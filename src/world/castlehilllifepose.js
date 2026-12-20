// =============================================================================
// CASTLE HILL (slice 2: life). THE LIFE'S POSES: where each creature is at any moment, a pure function of one clock T and the cat's spot. Plain numbers: no THREE, no clock, no Math.random.
// The places and routes are castlehilllifeplan.js alone. castlehilllife.js draws from these. Nothing chases, frightens or blocks the cat; the jackdaws are never caught or harmed (they lift
// away as she comes near and settle as she goes). North is -z; a creature faces +z at yaw 0. Under reduced motion the drawing holds the clock at STILL_T.
// =============================================================================

import * as P from './castlehillplan.js';
import * as L from './castlehilllifeplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame). */
export const STILL_T = 37.7;
/** How near the cat must be (metres) for each reaction. */
export const NEAR = Object.freeze({ merlon: 6, stray: 5, greet: 2.5, jackdaw: 2.6, gardener: 8, pile: 1.0 });
/** The height each thing stands at (the courtyard is y 6; the wall's walk y 9; the nooks and the broken corner their own floors). */
export const Y = Object.freeze({ yard: P.HILL.y, wall: P.WALL.y, nookGate: P.NOOK_GATE.floorY, gap: P.CRUMBLED_GAP.ledgeY, corner: P.BROKEN_CORNER.stumpY });

/** @typedef {{ x: number, z: number, y?: number } | null | undefined} CatAt */
/** @typedef {Record<string, number | boolean>} Out */
const smooth = (/** @type {number} */ t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The cat's distance to a thing at height y; a cat more than 2 m above or below is far (the wall walk and the yard are different worlds). */
export function reach(/** @type {CatAt} */ cat, /** @type {{ x: number, z: number }} */ at, /** @type {number} */ y) {
  if (!cat) return Infinity;
  if (typeof cat.y === 'number' && Math.abs(cat.y - y) > 2) return Infinity;
  return dist(cat, at);
}
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);

/** A closed walk through points; u in [0,1) -> a spot on it (and the way it is going). */
export function loopAt(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ u, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const n = pts.length, lens = pts.map((p, i) => dist(p, pts[(i + 1) % n])), total = lens.reduce((a, b) => a + b, 0);
  let d = (u - Math.floor(u)) * total, i = 0;
  while (i < n - 1 && d > lens[i]) { d -= lens[i]; i++; }
  const a = pts[i], b = pts[(i + 1) % n], k = lens[i] > 0 ? d / lens[i] : 0;
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; out.yaw = yawTo(a, b);
  return out;
}
const walkLen = (/** @type {readonly { x: number, z: number }[]} */ pts) => pts.reduce((s, p, i) => s + dist(p, pts[(i + 1) % pts.length]), 0);
const scratch = { x: 0, z: 0, yaw: 0 };

// ---- Merlon: naps by the well, then walks a little loop about the courtyard's edge and comes back ---------------------------------
const MERLON_LOOP = Object.freeze([L.MERLON.spot, ...L.MERLON.route]);
const MERLON_NAP = 26, MERLON_WALK = walkLen(MERLON_LOOP) / 0.55; // 0.55 m/s: an old cat's amble
/** Merlon at T: { x, y, z, yaw, asleep, walking, look (0..1, how much she turns to the cat), near, greet }. */
export function merlonPose(/** @type {number} */ T, /** @type {CatAt} */ cat, /** @type {Out} */ o) {
  const cyc = MERLON_NAP + MERLON_WALK, t = ((T % cyc) + cyc) % cyc;
  o.y = Y.yard;
  const d = reach(cat, L.MERLON.spot, Y.yard);
  o.near = d <= NEAR.merlon; o.greet = d <= NEAR.greet;
  if (t < MERLON_NAP) {
    o.x = L.MERLON.spot.x; o.z = L.MERLON.spot.z; o.walking = false;
    o.asleep = !o.near; // she wakes, sits up and looks when the cat comes
    o.yaw = o.near && cat ? yawTo(L.MERLON.spot, cat) : Math.PI * 0.8;
  } else {
    loopAt(MERLON_LOOP, (t - MERLON_NAP) / MERLON_WALK, scratch);
    o.x = scratch.x; o.z = scratch.z; o.yaw = scratch.yaw; o.walking = true; o.asleep = false;
  }
  o.look = o.near ? smooth(1 - (d - NEAR.greet) / (NEAR.merlon - NEAR.greet)) : 0;
  return o;
}

// ---- the two strays: they sit, watch the cat within 5 m and greet within 2.5 m; neither needs anything ------------------------
export const STRAYS = Object.freeze([
  Object.freeze({ id: 'ginger', at: L.STRAY_GINGER, y: Y.yard, facing: 2.2 }),
  Object.freeze({ id: 'bw', at: L.STRAY_BW, y: Y.nookGate, facing: 0.6 }),
]);
/** A stray at T: { x, y, z, yaw, tail (a slow sway), near, greet }. */
export function strayPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {CatAt} */ cat, /** @type {Out} */ o) {
  const s = STRAYS[i], d = reach(cat, s.at, s.y);
  o.x = s.at.x; o.y = s.y; o.z = s.at.z;
  o.near = d <= NEAR.stray; o.greet = d <= NEAR.greet;
  o.yaw = o.near && cat ? yawTo(s.at, cat) : s.facing;
  o.tail = Math.sin(T * (o.greet ? 3.2 : 1.1) + i * 2) * (o.greet ? 0.5 : 0.2);
  return o;
}

// ---- jackdaws: hop between their spot and two nearby perches, one carries twigs to the broken corner; lift away from the cat ------
export const JD_TWIG = 4; // the east wall's northern bird is the twig-carrier
const jdLoop = (/** @type {number} */ i) => (i === JD_TWIG
  ? [L.JACKDAWS[i].spot, ...L.TWIG_CARRY, ...[...L.TWIG_CARRY].reverse().slice(1, -1)]
  : [L.JACKDAWS[i].spot, ...L.JACKDAWS[i].route, L.JACKDAWS[i].spot, L.JACKDAWS[i].route[1], L.JACKDAWS[i].route[0]]);
const JD_LOOPS = L.JACKDAWS.map((_, i) => Object.freeze(jdLoop(i)));
/** The height of the wall under a jackdaw (the rubble ledge in the crumbled gap, the stump at the broken corner). */
export function wallY(/** @type {number} */ x, /** @type {number} */ z) {
  if (z < -27 && x >= P.CRUMBLED_GAP.minX && x <= P.CRUMBLED_GAP.maxX) return Y.gap;
  if (Math.hypot(x - P.BROKEN_CORNER.x, z - P.BROKEN_CORNER.z) < 2.2) return Y.corner;
  return Y.wall;
}
export const JD_PERIOD = Object.freeze(L.JACKDAWS.map((_, i) => 9 + i * 1.3));
/** Jackdaw i at T: { x, y, z, yaw, lift (0..1, how far up she has flapped away), hop (0..1 in a hop), twig }. Never touches the cat. */
export function jackdawPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {CatAt} */ cat, /** @type {Out} */ o) {
  const loop = JD_LOOPS[i], per = JD_PERIOD[i], steps = loop.length;
  const u = (((T / per + i * 0.173) % 1) + 1) % 1, slot = u * steps, k = Math.floor(slot), f = slot - k; // each step: sit most of the time, hop at its end
  const a = loop[k % steps], b = loop[(k + 1) % steps], h = smooth((f - 0.72) / 0.28);
  const x = a.x + (b.x - a.x) * h, z = a.z + (b.z - a.z) * h;
  o.x = x; o.z = z;
  o.hop = f > 0.72 ? Math.sin(h * Math.PI) : 0;
  let yaw = a.x === b.x && a.z === b.z ? (i % 2 ? 1.2 : -1.2) : yawTo(a, b);
  const base = wallY(x, z);
  const d = reach(cat, { x, z }, base);
  const lift = d < NEAR.jackdaw ? smooth(1 - (d - 1) / (NEAR.jackdaw - 1)) : 0; // up as she nears, settling as she leaves: no memory, nothing frightened
  if (lift > 0 && cat) yaw = yawTo({ x, z }, cat) + Math.PI * 0.5; // she watches from the side, never turns to flee
  o.lift = lift; o.yaw = yaw;
  o.y = base + /** @type {number} */ (o.hop) * 0.18 + lift * 1.1;
  o.twig = i === JD_TWIG && k >= 1 && k <= L.TWIG_CARRY.length - 1; // carrying while on the way out to the corner
  return o;
}

// ---- swallows: a loop over the courtyard (or under the arch), a smooth closed curve through the plan's points ---------------------
const SW_LOOPS = L.SWALLOWS.map((s) => Object.freeze([s.spot, ...s.route]));
const catmull = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d, /** @type {number} */ t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
function swallowXZ(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number }} */ o) {
  const pts = SW_LOOPS[i], n = pts.length, per = 6.5 + i * 1.1, s = ((((T / per + i * 0.25) % 1) + 1) % 1) * n, k = Math.floor(s), t = s - k;
  const p = (/** @type {number} */ j) => pts[((j % n) + n) % n];
  o.x = catmull(p(k - 1).x, p(k).x, p(k + 1).x, p(k + 2).x, t); o.z = catmull(p(k - 1).z, p(k).z, p(k + 1).z, p(k + 2).z, t);
}
const sa = { x: 0, z: 0 }, sb = { x: 0, z: 0 }, sc = { x: 0, z: 0 };
/** Swallow i at T: { x, y, z, yaw, bank, flap }. The fourth dips under the gatehouse arch. */
export function swallowPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {Out} */ o) {
  const at = { x: 0, z: 0 };
  swallowXZ(i, T, at); o.x = at.x; o.z = at.z;
  swallowXZ(i, T + 0.05, sa);
  o.yaw = Math.atan2(sa.x - at.x, sa.z - at.z);
  swallowXZ(i, T - 0.3, sb); swallowXZ(i, T + 0.3, sc);
  const turn = Math.atan2(sc.x - at.x, sc.z - at.z) - Math.atan2(at.x - sb.x, at.z - sb.z);
  o.bank = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.4));
  o.y = i === 3 ? 7.4 + Math.abs(Math.sin(T * 0.5)) * 0.7 : 8.4 + Math.sin(T * 0.9 + i) * 0.6;
  o.flap = Math.sin(T * 14 + i * 1.7);
  return o;
}

// ---- the gardener: sweeps at each leaf pile in turn; looks up and waves when the cat is near ---------------------------------------
const G_LOOP = Object.freeze([...L.LEAF_PILES]);
const G_SWEEP = 6, G_WALK = 3.2; // seconds at each pile, seconds between them
/** The gardener at T: { x, y, z, yaw, sweep (-1..1, the broom's swing), waving (0..1), near, atPile (index or -1), walking }. */
export function gardenerPose(/** @type {number} */ T, /** @type {CatAt} */ cat, /** @type {Out} */ o) {
  const n = G_LOOP.length, per = G_SWEEP + G_WALK, cyc = per * n, t = ((T % cyc) + cyc) % cyc, k = Math.floor(t / per), f = t - k * per;
  const a = G_LOOP[k], b = G_LOOP[(k + 1) % n];
  o.y = Y.yard;
  let yaw;
  if (f < G_SWEEP) { o.x = a.x; o.z = a.z - 0.9; yaw = Math.PI; o.sweep = Math.sin(f * 2.6); o.atPile = k; o.walking = false; }
  else { const h = smooth((f - G_SWEEP) / G_WALK); o.x = a.x + (b.x - a.x) * h; o.z = a.z - 0.9 + (b.z - a.z) * h; yaw = yawTo(a, b); o.sweep = 0; o.atPile = -1; o.walking = true; }
  const at = { x: /** @type {number} */ (o.x), z: /** @type {number} */ (o.z) }, d = reach(cat, at, Y.yard);
  o.near = d <= NEAR.gardener;
  o.waving = o.near ? smooth(1 - (d - 2) / (NEAR.gardener - 2)) : 0;
  o.yaw = o.near && cat ? yawTo(at, cat) : yaw;
  return o;
}

// ---- butterflies and bees at a distance, over the wallflowers ----------------------------------------------------------------------
/** The height of each distant critter's flower bank. */
export const CRITTER_Y = Object.freeze([Y.corner + 1.1, Y.corner + 1.1, Y.yard + 1.3]);
/** Critter i (0..2 butterflies, 3..5 bees on the same banks) at T: a loose figure of eight about its spot. */
export function critterPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number }} */ o) {
  const c = L.CRITTERS[i % 3], bee = i >= 3, w = bee ? 1.7 : 0.8, r = bee ? 0.7 : 1.3, ph = i * 1.9;
  o.x = c.x + Math.sin(T * w + ph) * r; o.z = c.z + Math.sin(T * w * 2 + ph) * r * 0.5;
  o.y = CRITTER_Y[i % 3] + Math.sin(T * 1.3 + ph) * 0.25 + (bee ? 0.2 : 0);
  return o;
}
