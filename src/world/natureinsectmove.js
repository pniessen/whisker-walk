// =============================================================================
// THE NATURE KIT, INSECTS (movement): where an insect is, which way it faces, and how its wings stand, as a pure function of the walk's clock. No THREE, no Math.random,
// no Date.now; plain state objects written into each frame (no allocation per frame).
//
//  BUTTERFLIES visit flowers: a round of four of the placement's sites; on each it perches (the wings slowly open and close, held up over the back), then flies to the next
//  on an uneven path: a rising arc, a sideways weave of two unrelated rhythms, a bob with each wing beat, and now and then a glide with the wings held in a V.
//  DRAGONFLIES hover (nose up, a tiny jitter), turn on the spot, then dart to the next hover point in a third of a second, and hover again.
//  BEES loop round their flower, dip to it, work it a moment (almost still, wings blurring), and loop on.
//  Nothing notices the cat and nothing can be touched: they are scenery that moves, drawn only near her (natureinsects.js).
// =============================================================================
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
/** @typedef {import('./natureinsectshape.js').InsectKind} InsectKind */
/** @typedef {{ i: number, seed: number, kind: InsectKind, hx: number, hy: number, hz: number, n: number, sx: number[], sy: number[], sz: number[], stay: number[], fly: number[], total: number, off: number, ph: number, ph2: number, still: boolean, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, fa: number, fb: number, perch: number }} Insect */

const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hh = (/** @type {number} */ seed, /** @type {number} */ a, /** @type {number} */ b) => hash01(a * 1.9 + seed * 0.011, b * 2.7 + seed, 23);
const turnTo = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; d -= Math.round(d / TAU) * TAU; return a + d * k; };
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;

/**
 * A new insect. `place`: x, y, z (where it lives: the height of the flowers), `sites`: [x, y, z] of the flowers it may visit (the nearest four are its round).
 * @param {InsectKind} kind @param {{ x: number, y?: number, z: number }} place @param {number[][]} sites @param {number} seed @param {number} i @param {boolean} still
 * @returns {Insect}
 */
export function newInsect(kind, place, sites, seed, i, still) {
  const s = seed + i * 97, hy = place.y ?? 0;
  const near = sites.map((p) => ({ p, d: Math.hypot(p[0] - place.x, p[2] - place.z) + hh(s, p[0], p[2]) * 0.5 })).sort((a, b) => a.d - b.d).slice(0, kind === 'bee' ? 1 : 4).map((q) => q.p);
  const want = kind === 'bee' ? 1 : 4;
  for (let k = near.length; k < want; k++) { // no flowers given: its own four spots round its home
    const a = hh(s, k, 1) * TAU, r = 1.2 + 1.8 * hh(s, k, 2);
    near.push([place.x + Math.cos(a) * r, hy, place.z + Math.sin(a) * r]);
  }
  const n = near.length, stay = [], fly = [];
  let total = 0;
  for (let k = 0; k < n; k++) {
    const a = near[k], b = near[(k + 1) % n], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (kind === 'butterfly') { stay.push(1.6 + 3 * hh(s, k, 3)); fly.push(Math.min(7, Math.max(1.8, d / 0.8))); } else if (kind === 'dragonfly') { stay.push(1.3 + 2.4 * hh(s, k, 3)); fly.push(Math.min(0.9, Math.max(0.25, d / 3.4))); } else { stay.push(0); fly.push(0); }
    total += stay[k] + fly[k];
  }
  const ph = hh(s, 5, 5) * TAU, ph2 = hh(s, 6, 6) * TAU;
  return {
    i, seed: s, kind, hx: place.x, hy, hz: place.z, n, sx: near.map((p) => p[0]), sy: near.map((p) => p[1] ?? hy), sz: near.map((p) => p[2]), stay, fly, total,
    off: still ? 0.4 * stay[0] : hh(s, 7, 7) * total, ph, ph2, still,
    x: place.x, y: hy, z: place.z, yaw: hh(s, 8, 8) * TAU, pitch: 0, roll: 0, fa: 0.7, fb: 0.7, perch: 0,
  };
}

function butterflyAt(/** @type {Insect} */ s, /** @type {number} */ t) {
  let tt = mod(t + s.off, s.total), k = 0;
  while (k < s.n - 1 && tt >= s.stay[k] + s.fly[k]) { tt -= s.stay[k] + s.fly[k]; k++; }
  const j = (k + 1) % s.n, ax = s.sx[k], ay = s.sy[k], az = s.sz[k], bx = s.sx[j], by = s.sy[j], bz = s.sz[j];
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, head = Math.atan2(dx, dz), hold = s.still ? 0 : 1;
  const glide = ss(0.3, 0.6, Math.sin(t * 0.5 + s.ph2)), beat = t * 42 + s.ph;
  if (tt < s.stay[k]) { // perched on a flower, wings held up and slowly opening and closing
    s.x = ax; s.y = ay + 0.03; s.z = az; s.perch = 1;
    s.yaw = turnTo(s.yaw, head + 0.6 * Math.sin(k * 2.1 + s.ph), hold ? 0.12 : 1);
    s.pitch = 0.15 * Math.sin(t * 0.5 + s.ph); s.roll = 0;
    s.fa = s.fb = s.still ? 0.8 : 1.25 - 0.95 * ss(0.5, 0.9, Math.sin(t * 0.55 + s.ph + k));
    return;
  }
  const u = (tt - s.stay[k]) / s.fly[k], e = 0.6 * u * u * (3 - 2 * u) + 0.4 * u + 0.03 * Math.sin(u * Math.PI * 6), env = Math.sqrt(Math.sin(Math.PI * u));
  const w1 = 0.24 * Math.sin(t * 1.9 + s.ph) + 0.09 * Math.sin(t * 4.3 + s.ph2), dw = 0.456 * Math.cos(t * 1.9 + s.ph) + 0.387 * Math.cos(t * 4.3 + s.ph2);
  s.x = ax + dx * e - (dz / len) * w1 * env; s.z = az + dz * e + (dx / len) * w1 * env;
  s.y = ay + 0.03 + (by - ay) * e + env * (0.3 + 0.3 * hh(s.seed, k, 4)) + env * 0.1 * Math.sin(t * 2.7 + s.ph2) + 0.045 * Math.sin(beat) * (1 - 0.8 * glide);
  s.yaw = head + Math.atan2(dw * env, (len / s.fly[k]) + 0.01) * 0.8;
  s.pitch = -0.12 + 0.22 * Math.cos(beat) * (1 - 0.7 * glide) - 0.3 * Math.cos(Math.PI * u) * 0.3;
  s.roll = 0.3 * Math.sin(t * 1.9 + s.ph + 1) * env; s.perch = 0;
  s.fa = s.fb = 0.45 + 0.9 * Math.sin(beat) * (1 - 0.85 * glide) + 0.45 * glide;
}

function dragonflyAt(/** @type {Insect} */ s, /** @type {number} */ t) {
  let tt = mod(t + s.off, s.total), k = 0;
  while (k < s.n - 1 && tt >= s.stay[k] + s.fly[k]) { tt -= s.stay[k] + s.fly[k]; k++; }
  const j = (k + 1) % s.n, p = (k + s.n - 1) % s.n, lift = 0.55 + 0.7 * hh(s.seed, k, 4), liftB = 0.55 + 0.7 * hh(s.seed, j, 4);
  const ax = s.sx[k], az = s.sz[k], bx = s.sx[j], bz = s.sz[j], head = Math.atan2(bx - ax, bz - az), back = Math.atan2(ax - s.sx[p], az - s.sz[p]);
  const ph = t * 62 + s.ph;
  s.fa = 0.04 + 0.3 * Math.sin(ph); s.fb = 0.04 + 0.3 * Math.sin(ph + Math.PI);
  if (s.still) { s.fa = s.fb = 0.05; }
  s.roll = 0; s.perch = 0;
  if (tt < s.stay[k]) { // hovering: a tiny jitter, and a snap round to face where it will go
    const j9 = s.still ? 0 : 1;
    s.x = ax + 0.012 * Math.sin(t * 9 + s.ph) * j9; s.z = az + 0.012 * Math.sin(t * 7.3 + s.ph2) * j9; s.y = s.hy + lift + 0.025 * Math.sin(t * 6.1 + s.ph2) * j9;
    s.yaw = turnTo(back, head, ss(s.stay[k] - 0.45, s.stay[k] - 0.08, tt));
    s.pitch = -0.28;
    return;
  }
  const u = (tt - s.stay[k]) / s.fly[k], e = 1 - (1 - u) ** 3;
  s.x = ax + (bx - ax) * e; s.z = az + (bz - az) * e; s.y = s.hy + lift + (liftB - lift) * e + 0.08 * Math.sin(Math.PI * u);
  s.yaw = head; s.pitch = 0.2 * (1 - u) - 0.28 * u;
}

function beeAt(/** @type {Insect} */ s, /** @type {number} */ t) {
  const per = 9 + 3 * hh(s.seed, 1, 9), c = t / per + s.ph / TAU + (s.still ? 0.7 - s.ph / TAU : 0), u = c - Math.floor(c);
  const dir = hh(s.seed, 2, 9) < 0.5 ? -1 : 1, a = dir * t * 1.7 + s.ph, r = 0.36 + 0.1 * Math.sin(t * 1.3 + s.ph2), w = ss(0.5, 0.68, u) * (1 - ss(0.82, 0.95, u));
  const lx = s.sx[0] + Math.cos(a) * r, lz = s.sz[0] + Math.sin(a) * r, ly = s.sy[0] + 0.2 + 0.1 * Math.sin(t * 1.9 + s.ph2) + 0.04 * Math.sin(t * 17 + s.ph);
  const wig = s.still ? 0 : 0.012 * Math.sin(t * 5 + s.ph);
  s.x = lx + (s.sx[0] + wig - lx) * w; s.z = lz + (s.sz[0] - wig - lz) * w; s.y = ly + (s.sy[0] + 0.045 - ly) * w;
  s.yaw = turnTo(Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir), s.ph + 0.5 * Math.sin(t * 0.8), w);
  s.pitch = -0.3 * (1 - w); s.roll = 0.35 * dir * (1 - w); s.perch = w;
  const ph = t * 150 + s.ph;
  s.fa = 0.3 + 0.55 * Math.sin(ph); s.fb = 0.3 + 0.55 * Math.sin(ph + 1.2);
  if (s.still) s.fa = s.fb = 0.45;
}

/** Write the insect's spot, heading and wing angles at the walk's time `t`. */
export function stepInsect(/** @type {Insect} */ s, /** @type {number} */ t) {
  if (s.kind === 'dragonfly') dragonflyAt(s, t); else if (s.kind === 'bee') beeAt(s, t); else butterflyAt(s, t);
}
