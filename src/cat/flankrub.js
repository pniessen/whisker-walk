// THE FLANK RUB (cat motion, round 7, 2026-12-10). Look only.
//
// Standing still beside a friend that stands still too (a cat or a person: headlife.js's own list of friends), a hand's width away and
// to her side, now and then she turns her head to them and rubs her cheek along, leans her shoulder and flank in, swings her hips round
// and curls her tail up round them, then eases back (4 s). Her feet, the group and the friend never move: the lean is the body inside
// the group, written into userData.drawnShift (as cat/sitdown.js does) so a person's soft bump reads the drawn place. The tail's curl is
// one more term in taillife.js's own record (userData.flankRub.tail, .side), not a second writer. The lean leaves 3 cm to the friend's box.
// Reduced motion keeps it at the glance's 0.6 share. A record per cat (userData.flankRub); nothing is allocated per frame.

import * as THREE from 'three';
import { turnHeadInPlace } from './turn.js';
import { slotEvent, drift, IDLE } from './idlelife.js';
import { around, busy, GLANCE } from './headlife.js';

/** @typedef {import('./headlife.js').Seen} Seen */
import { SALTS } from './salts.js';

export const RUB = Object.freeze({
  every: 90, p: 0.6, win: Object.freeze([25, 25]), gap: 60, // an armed window of 25 s; two rubs are at least 60 s apart
  still: 1.5, calm: 0.5, // s she has stood still, and s the friend has
  near: 0.25, far: 0.6, beside: Object.freeze([1.047, 2.094]), // m from her centre, and rad off her nose (60 to 120 degrees)
  dur: 4, release: 0.5, off: 0.3, closer: 0.05, safe: 0.03, // s; the friend moved off this much further or this much nearer: let go; m left to the friend's box
  headYaw: 0.995, headTip: 0.42, headSlide: 0.04, slideTo: 0.456, // the head: 57 degrees, a 24 degree tip, 4 cm toward the friend, and the yaw's share after the slide back
  lean: 0.05, roll: 0.16, hips: Object.freeze([0.22, -0.28]), // the body: m toward the friend, rad, and the hips' yaw before and after the swing
  tail: Object.freeze({ lift: 0.35, curl: Object.freeze([0.1, 0.17, 0.24, 0.31, 0.38]) }), // rad: the root's lift and each link's sideways bend
});

const PROBES = [0.2, 0.35, 0.5, 0.9, 1.4, 1.8, 2.2, 2.6]; // s into the rub, to measure the room at (a turned head's box is widest part-way round)
const sm = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b) => sm((t - a) / (b - a));

/** @typedef {{ t: number, still: number, on: boolean, used: boolean, last: number, el: number, rel: number, side: number, d0: number, size: number, fb: number, fh: number, fk: number, tail: number,
 *   target: Seen | null, fo: unknown, fx: number, fz: number, ft: number, calm: number, b: Float64Array, d: Float64Array, shift: (k: number) => void }} RubRecord */

// The scan's scratch (one cat at a time; no closure is made per scan).
let _cat = /** @type {THREE.Object3D | null} */ (null), _best = /** @type {Seen | null} */ (null), _score = 0, _bear = 0;
const _a = new THREE.Box3(), _f = new THREE.Box3();
/** @param {Seen} o @param {number} _up @param {boolean} friend */
function weigh(o, _up, friend) {
  const cat = /** @type {THREE.Object3D} */ (_cat);
  if (!friend || o === cat || o.visible === false || Math.abs(o.position.y - cat.position.y) > 0.5) return;
  const dx = o.position.x - cat.position.x, dz = o.position.z - cat.position.z, d = Math.hypot(dx, dz);
  if (!(d >= RUB.near && d <= RUB.far && d < _score)) return;
  const a = Math.atan2(-dx, -dz) - cat.rotation.y, b = Math.atan2(Math.sin(a), Math.cos(a)), m = Math.abs(b);
  if (m < RUB.beside[0] || m > RUB.beside[1]) return;
  _score = d; _best = o; _bear = b;
}

// How far a part is from the friend's box on the ground (0: touching).
/** @param {THREE.Object3D} part */
function gap(part) {
  _a.setFromObject(part);
  return Math.hypot(Math.max(_a.min.x - _f.max.x, _f.min.x - _a.max.x, 0), Math.max(_a.min.z - _f.max.z, _f.min.z - _a.max.z, 0));
}
// A part's smaller share of its pose when the pose at share f left it only g1 from the friend (g0 at rest): short of the 3 cm, by the line from rest to g1.
/** @param {number} f @param {number} g0 @param {number} g1 */
const shrink = (f, g0, g1) => (g1 >= RUB.safe ? f : g0 > RUB.safe ? (0.95 * f * (g0 - RUB.safe)) / (g0 - g1) : 0);

// The tail's curl round the friend at e s into the rub (0..1); taillife.js draws it (userData.flankRub.tail), and the room is measured with it here.
/** @param {number} e */
const tailAt = (e) => seg(e, 1.8, 2.6) - seg(e, 3.4, 4);
/** @param {THREE.Object3D} cat @param {number} side @param {number} c */
function curl(cat, side, c) {
  const { tail, tailPivots } = cat.userData.parts;
  tail.rotation.x -= RUB.tail.lift * c;
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y -= side * RUB.tail.curl[i] * c;
}

// The rub's pose e s into it, at shares hk (head) and bk (body); the change it makes to the pose into r.d (and r.shift takes it off).
/** @param {THREE.Object3D} cat @param {RubRecord} r @param {number} e @param {number} hk @param {number} bk */
function pose(cat, r, e, hk, bk) {
  const { body, head, tail } = cat.userData.parts, sd = r.side;
  const h = seg(e, 0, 0.5) - (1 - RUB.slideTo) * seg(e, 0.5, 1.4) - RUB.slideTo * seg(e, 3.2, 3.8); // the head's yaw and tip
  const a = seg(e, 1, 1.8) - seg(e, 3.2, 3.8); // the shoulder and flank leaning in
  const yaw = sd * a * (RUB.hips[0] + (RUB.hips[1] - RUB.hips[0]) * seg(e, 1.8, 2.6)) * bk; // the hips swing round
  body.position.x = 0; // the pose's own, before this frame's lean
  grab(body, head, r.b);
  turnHeadInPlace(cat, head, 0, sd * RUB.headYaw * h * hk, sd * RUB.headTip * h * hk);
  head.position.x -= sd * RUB.headSlide * h * hk;
  body.position.x = -sd * RUB.lean * a * bk; // the pose never sets x: it is 0 again when the rub is over (rest)
  body.rotation.z += sd * RUB.roll * a * bk;
  body.rotation.y += yaw;
  tail.position.x = (cat.userData.turn?.tx ?? 0) + body.position.x + (tail.position.z - body.position.z) * Math.sin(yaw); // its root rides the body
  grab(body, head, r.d);
  for (let i = 0; i < 12; i++) r.d[i] -= r.b[i];
}

/** Body and head, position then rotation, into out. @param {THREE.Object3D} body @param {THREE.Object3D} head @param {Float64Array} out */
function grab(body, head, out) {
  body.position.toArray(out, 0); out[3] = body.rotation.x; out[4] = body.rotation.y; out[5] = body.rotation.z;
  head.position.toArray(out, 6); out[9] = head.rotation.x; out[10] = head.rotation.y; out[11] = head.rotation.z;
}

/** @param {THREE.Object3D} cat @returns {RubRecord} */
function record(cat) {
  const r = /** @type {RubRecord} */ ({ t: 0, still: 0, on: false, used: false, last: -1e9, el: 0, rel: 0, side: 1, d0: 0, size: 1, fb: 0, fh: 0, fk: 0, tail: 0,
    target: null, fo: null, fx: 0, fz: 0, ft: 0, calm: 0, b: new Float64Array(12), d: new Float64Array(12), shift: () => {} });
  r.shift = (k) => {
    const { body, head } = cat.userData.parts, d = r.d;
    body.position.set(body.position.x + k * d[0], body.position.y + k * d[1], body.position.z + k * d[2]);
    body.rotation.set(body.rotation.x + k * d[3], body.rotation.y + k * d[4], body.rotation.z + k * d[5]);
    head.position.set(head.position.x + k * d[6], head.position.y + k * d[7], head.position.z + k * d[8]);
    head.rotation.set(head.rotation.x + k * d[9], head.rotation.y + k * d[10], head.rotation.z + k * d[11]);
  };
  return r;
}

/** @param {THREE.Object3D} cat @param {RubRecord} r */
function stop(cat, r) {
  if (r.on) { const { body, tail } = cat.userData.parts; body.position.x = 0; tail.position.x = cat.userData.turn?.tx ?? 0; }
  r.on = false; r.tail = 0; r.target = null; r.fo = null;
  if (cat.userData.drawnShift === r.shift) cat.userData.drawnShift = null;
}

/** Is there a friend to rub, standing still? Starts the rub if so. @param {THREE.Object3D} cat @param {RubRecord} r @param {import('./headlife.js').Walk} s @param {number} t */
function find(cat, r, s, t) {
  _cat = cat; _best = null; _score = Infinity;
  around(s, weigh);
  _cat = null;
  const o = /** @type {Seen | null} */ (_best);
  if (o !== r.fo) { r.fo = o; r.calm = 0; r.ft = t; if (o) { r.fx = o.position.x; r.fz = o.position.z; } return; }
  if (!o) return;
  const w = t - r.ft;
  if (w >= 0.25) {
    r.calm = Math.hypot(o.position.x - r.fx, o.position.z - r.fz) < IDLE.still * w ? r.calm + w : 0;
    r.ft = t; r.fx = o.position.x; r.fz = o.position.z;
  }
  if (r.calm < RUB.calm) return;
  const { body, head, tail } = cat.userData.parts;
  cat.updateMatrixWorld(true);
  /** @type {THREE.Object3D} */ (o).updateMatrixWorld(true);
  _f.setFromObject(/** @type {THREE.Object3D} */ (o));
  r.side = _bear > 0 ? 1 : -1;
  const gb = gap(body), gh = gap(head), gk = gap(tail);
  let fb = 1, fh = 1, fk = 1;
  for (let k = 0; k < 6 && (fb || fh || fk); k++) { // the pose at its far points, measured and put back: shares that keep 3 cm all through
    let lb = gb, lh = gh, lk = gk;
    for (let i = 0; i < PROBES.length; i++) {
      const c = fk * tailAt(PROBES[i]);
      pose(cat, r, PROBES[i], fh, fb);
      curl(cat, r.side, c);
      lb = Math.min(lb, gap(body)); lh = Math.min(lh, gap(head)); lk = Math.min(lk, gap(tail));
      curl(cat, r.side, -c);
      r.shift(-1);
      tail.position.x = cat.userData.turn?.tx ?? 0;
    }
    const nb = shrink(fb, gb, lb), nh = shrink(fh, gh, lh), nk = shrink(fk, gk, lk);
    if (nb === fb && nh === fh && nk === fk) break;
    fb = nb; fh = nh; fk = nk;
    if (k === 5) fb = fh = fk = 0; // not settled: none
  }
  r.fb = fb; r.fh = fh; r.fk = fk;
  r.used = true; // this window's one try
  if (Math.max(fb, fh, fk) < 0.1) return; // no room to show it
  r.target = o;
  r.d0 = Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
  r.size = 0.85 + 0.15 * drift(cat.userData.idleSeed ?? 0, SALTS.flankRubSize, 7.7, t);
  r.on = true; r.el = 0; r.rel = 0; r.last = t;
}

/** The rub, after headLife and before the tail's mood (which reads userData.flankRub). Her own cat only. @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function flankRub(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  const s = ud.walkOf?.(); // only her own cat is marked
  if (!s || ud.breed === 'hagrid' || !parts?.head || !parts.legs?.[0]?.userData.folds) return;
  const r = /** @type {RubRecord} */ (ud.flankRub ??= record(cat));
  const dt = t - r.t;
  r.t = t;
  if (!(dt >= 0 && dt <= 0.25)) { stop(cat, r); r.still = 0; return; } // a clock jump
  const idle = (state === 'follow' || state === 'perch') && moveSpeed <= IDLE.still && !busy(s) && !ud.sitMove?.on;
  r.still = idle ? r.still + dt : 0;
  if (!r.on) {
    if (slotEvent(ud.idleSeed ?? 0, SALTS.flankRub, RUB.every, RUB.p, /** @type {number[]} */ (RUB.win), t) < 0) { r.used = false; r.fo = null; }
    else if (r.used || r.still < RUB.still || ud.headLife?.w > 0.01 || t - ud.sneezed <= 0.25 || t - r.last < RUB.gap) r.ft = t; // not yet (nor over a sneeze or its paw wipe): the friend is watched from the next try
    else find(cat, r, s, t);
    if (!r.on) return;
  }
  const o = /** @type {Seen} */ (r.target);
  const d = Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
  if (r.rel === 0 && (!idle || o.visible === false || d > r.d0 + RUB.off || d < r.d0 - RUB.closer)) r.rel = dt || 1e-6; // let go from where it is
  else if (r.rel > 0) r.rel += dt;
  else r.el += dt;
  if (r.el >= RUB.dur || r.rel >= RUB.release) { stop(cat, r); return; }
  const share = (reducedMotion ? GLANCE.soft : 1) * (1 - sm(r.rel / RUB.release)), e = r.el;
  pose(cat, r, e, share * r.fh, share * r.fb * r.size);
  r.tail = share * r.fk * tailAt(e);
  ud.drawnShift = r.shift;
}
