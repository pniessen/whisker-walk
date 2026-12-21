// THE SPLOOT (cat motion round 8, 2026-12-11). Look only.
// After she has stood still about 10 s on open ground, now and then she lowers her whole body flat onto her belly: the hind
// legs stretched back and out behind her with the soles up, the forelegs forward, the chin down, the tail loose. She holds it
// 3 to 4 s with the idle's slow breath, then rises. About 5 s in all, at most once per 3 minutes.
//
// WHEN. One shared "rest" event (salt SALTS.rest, 190: round 7's slot, built here first; a back wriggle and a sunny roll will
// take their shares of it, SPLOOT.share): a 30 s window in each 200 s, 6 in 10 of them armed. The sploot starts on the first moment
// in an armed window that she has been still for SPLOOT.still seconds in `follow`, with no person or other cat within 3 m, no
// glance, nothing busy (headlife.js busy), and not on a perch. Her own cat only (userData.walkOf), never Hagrid (no folds),
// never in a pack (a backpack's straps would lie under the belly). SALTS.sploot picks how far the legs go out and how long
// she holds; SALTS.splootDrift moves the hind legs a hair while she lies.
//
// HOW. A layer after the pose, written over it each frame from what the pose has just put there (cat/catlife.js bodyLook),
// like sitdown.js. Nothing is kept between frames but one record (userData.sploot), made once, never saved. The group's
// place, turn and scale, and where the hips stand on the ground, are never written. The body goes down by D, measured the
// moment she starts: every part is posed fully lying, the lowest point of the body (each part's box)
// is found, and D is the drop that leaves it on the ground, so nothing is ever under it (a cape or a long leg gives a smaller
// drop; under SPLOOT.least she does not lie down at all). The legs' angles are the ones that keep each foot on the ground at
// the hips' height now, so a leg draws in as the body comes up. The hind paws turn over, soles up, as the legs go back.
//
// Anything but a still stand (a walk, any other pose, a clock jump) drops it in that frame; a glance, a person coming near or
// something busy lets her up in SPLOOT.out. userData.drawnShift lets the soft bumps (playermove.js) read the body as the pose
// has it. Reduced motion keeps it, the lowering slower. Nothing is allocated per frame.

import * as THREE from 'three';
import { placePaw } from './limbs.js';
import { slotEvent, eventValues, seedOf, rnd, drift, IDLE } from './idlelife.js';
import { busy, around } from './headlife.js';
import { SALTS } from './salts.js';

export const SPLOOT = Object.freeze({
  still: 10, near: 3, apart: 180, // s still before it; m to a person or cat; s between two (from start to start)
  rest: Object.freeze({ every: 200, p: 0.6, win: 30 }), // the shared rest event's slots
  share: 1, // the part of the rest event's picks that are the sploot (the roll and the wriggle take theirs when they are built)
  down: 1, downSoft: 1.6, hold: Object.freeze([3, 4]), up: 0.8, out: 0.3, // s
  flat: 0.18, headDrop: 0.11, headTip: -0.15, tail: 0.7, // the body's squash; the head's drop (m) and tip (rad, nose down); the tail root's drop (rad)
  hind: 1.35, splay: 0.55, spread: Object.freeze([0.85, 1.15]), reach: 1.45, hip: 0.145, // rad back and out; her own spread; the foreleg's most; m the lowest the hind hips go (the thigh is as thick as that)
  floor: 0.006, least: 0.1, gap: 0.25, drift: 0.05, // m the lowest point is left over the ground; the least drop worth it; s a frame gap; rad
});
const REST_WIN = [SPLOOT.rest.win, SPLOOT.rest.win];
const BENDS = [SPLOOT.tail, 0.45, 0.2, 0];
const PACKS = new Set(['backpack', 'jetpack', 'haybalepack', 'flowerbasket']);
const B_HIPS = 6, B_RX = 10, B_RZ = 14, B_ITEMS = 18; // where in the base the legs' hips, turns and the items begin

/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ t: number, still: number, on: boolean, spent: boolean, last: number, el: number, w: number, easing: number, wFrom: number, len: number, hold: number, out: number, D: number, bend: number,
 *   seed: number, b: Float64Array, d: Float64Array, len4: Float64Array, gap: number, zp: number, pawBox: Float64Array, items: Obj[], low: Obj[], tailLow: Obj[], shift: (k: number) => void }} SplootRecord */

/** @param {number} x */ const clamp01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
/** @param {number} x */ const smooth = (x) => x * x * (3 - 2 * x);
/** @param {number} x @param {number} lo @param {number} hi */ const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

// ---- the lowest point of her body and tail (a part's box, which is never higher than its lowest vertex), in her own frame ----
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _p = new THREE.Vector3();
/** @param {THREE.Mesh} mesh */
function lowest(mesh) {
  _m.multiplyMatrices(_inv, mesh.matrixWorld);
  const geo = mesh.geometry;
  let low = Infinity;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (geo.boundingBox);
  for (let k = 0; k < 8; k++) low = Math.min(low, _p.set(k & 1 ? max.x : min.x, k & 2 ? max.y : min.y, k & 4 ? max.z : min.z).applyMatrix4(_m).y);
  return low;
}
/** @param {Obj} cat @param {Obj[]} list */
function lowestOf(cat, list) {
  cat.updateMatrixWorld(true);
  _inv.copy(cat.matrixWorld).invert();
  let low = Infinity;
  for (let i = 0; i < list.length; i++) low = Math.min(low, lowest(/** @type {THREE.Mesh} */ (list[i])));
  return low;
}

// Every drawn mesh of the cat by what it hangs on (the tail's, or the rest); false if she wears a pack.
/** @param {Obj} cat @param {SplootRecord} r */
function gather(cat, r) {
  const { tail, legs } = cat.userData.parts;
  r.low.length = 0; r.tailLow.length = 0;
  let pack = false;
  cat.traverse((o) => {
    if (!(/** @type {THREE.Mesh} */ (o)).isMesh) return;
    if (PACKS.has(o.userData.backItem)) pack = true;
    let tails = false, leg = false;
    for (let q = /** @type {Obj | null} */ (o); q && q !== cat; q = q.parent) {
      if (!q.visible || q.userData.float) return;
      if (q === tail) tails = true;
      if (legs.includes(q)) leg = true;
    }
    if (!leg) (tails ? r.tailLow : r.low).push(o); // the legs keep their own feet on the ground (apply)
  });
  return !pack;
}

// ---- the pose, at weight w, a drop D and a tail bend ----
const ZERO = new THREE.Vector3(), _mv = new THREE.Vector3();
/** How high the paw's centre must stand for the paw turned by T about it to lie on the ground. @param {SplootRecord} r @param {number} T */
function footLift(r, T) {
  const c = Math.cos(T), s = Math.sin(T), p = r.pawBox;
  return -Math.min(p[0] * c - p[2] * s, p[0] * c - p[3] * s, p[1] * c - p[2] * s, p[1] * c - p[3] * s);
}
/** @param {Obj} cat @param {SplootRecord} r @param {number} w @param {number} t */
function apply(cat, r, w, t) {
  const { body, head, tail, legs } = cat.userData.parts, b = r.b, d = r.d, D = r.D;
  body.position.y = b[0] - D * w;
  body.scale.y = b[1] * (1 - SPLOOT.flat * w);
  head.position.y = b[2] - (D + SPLOOT.headDrop) * w;
  head.rotation.x = b[3] + SPLOOT.headTip * w;
  tail.position.y = b[4] - D * w;
  tail.rotation.x = b[5] + r.bend * w;
  d[0] = body.position.y - b[0]; d[1] = body.scale.y - b[1]; d[2] = head.position.y - b[2]; d[3] = head.rotation.x - b[3];
  for (let i = 0; i < r.items.length; i++) r.items[i].position.y = b[B_ITEMS + i] - D * w;
  const wig = SPLOOT.drift * w * drift(r.seed, SALTS.splootDrift, 2.3, t);
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], L = r.len4[i], hip = b[B_HIPS + i];
    if (i < 2) { // forelegs: forward to where the paw is on the ground, the paw flat
      const th = Math.min(SPLOOT.reach, Math.acos(clamp((hip - D * w - footLift(r, 0) - r.gap) / L, -1, 1)));
      leg.position.y = hip - D * w;
      leg.rotation.x = b[B_RX + i] + th;
      placePaw(leg, ZERO, -th, false);
      continue;
    }
    // hind legs: out and back, the hips lower than the body's so they lie nearly flat; the paw turns over, sole up, once the leg has swung back
    const side = leg.position.x < 0 ? -1 : 1, spread = r.out;
    const psi = side * SPLOOT.splay * spread * w + wig * side;
    const dh = Math.max(D, hip - Math.max(SPLOOT.hip, footLift(r, -Math.PI) + L * Math.cos(SPLOOT.hind))) * w;
    const flip = -Math.PI * smooth(clamp01((w - 0.5) / 0.5));
    const lift = footLift(r, flip); // the paw's height as it turns
    const K = hip - dh - lift - r.gap; // the leg's end is to stand this high; the paw sits r.zp ahead of it, which lowers the foot as the leg swings back
    const th = -Math.acos(clamp((K - r.zp * Math.sin(Math.acos(clamp(K / L, -1, 1)))) / L, -1, 1));
    leg.position.y = hip - dh;
    leg.rotation.x = b[B_RX + i] + th;
    leg.rotation.order = 'YXZ'; // laid back first, then swung about the upright: the legs fan out along the ground
    leg.rotation.y = psi;
    placePaw(leg, ZERO, flip - th, false);
  }
}

// The pose as the frame had it, and the legs' paws as the walk leaves them.
/** @param {Obj} cat @param {SplootRecord} r */
function capture(cat, r) {
  const { body, head, tail, legs } = cat.userData.parts, b = r.b;
  b[0] = body.position.y; b[1] = body.scale.y; b[2] = head.position.y; b[3] = head.rotation.x; b[4] = tail.position.y; b[5] = tail.rotation.x;
  for (let i = 0; i < 4; i++) { b[B_HIPS + i] = legs[i].position.y; b[B_RX + i] = legs[i].rotation.x; b[B_RZ + i] = legs[i].rotation.z; }
  for (let i = 0; i < r.items.length; i++) b[B_ITEMS + i] = r.items[i].position.y;
}
/** The paws as the walk leaves them: the stride does not rewrite a paw it thinks it has placed. @param {Obj} cat @param {SplootRecord} r */
function settlePaws(cat, r) {
  const { legs } = cat.userData.parts;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i];
    leg.rotation.order = 'XYZ';
    const ud = leg.userData, st = ud.folds.stand, s = ud.stride;
    if (ud.fold !== 'stand') continue; // another pose has placed the paw itself
    const w = s && s.w > 0 ? s.w : 0;
    placePaw(leg, s ? _mv.subVectors(s.paw, st.paw).multiplyScalar(w) : ZERO, s ? s.pawRotX * w : 0, false);
  }
}
/** Everything back as the pose has it. @param {Obj} cat @param {SplootRecord} r */
function putBack(cat, r) {
  const { legs } = cat.userData.parts;
  r.D = 0; r.bend = 0;
  apply(cat, r, 0, 0);
  for (let i = 0; i < 4; i++) { legs[i].position.y = r.b[B_HIPS + i]; legs[i].rotation.x = r.b[B_RX + i]; legs[i].rotation.y = 0; legs[i].rotation.z = r.b[B_RZ + i]; }
  settlePaws(cat, r);
}

// Pose her fully lying and find the drop that leaves her lowest point on the ground, and the tail's bend that does the same.
/** @param {Obj} cat @param {SplootRecord} r @param {number} t @returns {boolean} */
function plan(cat, r, t) {
  if (!gather(cat, r)) return false;
  r.bend = 0;
  r.D = r.b[0] * 0.45;
  for (let k = 0; k < 8; k++) {
    apply(cat, r, 1, t);
    const m = lowestOf(cat, r.low) - SPLOOT.floor;
    r.D += m;
    if (Math.abs(m) < 5e-4) break;
  }
  r.D -= 1e-3; // never a hair under
  
  if (!(r.D >= SPLOOT.least)) return false;
  for (const bend of BENDS) {
    r.bend = bend;
    apply(cat, r, 1, t);
    if (!(r.tailLow.length) || lowestOf(cat, r.tailLow) >= SPLOOT.floor) break;
  }
  return true;
}

// What the soft bumps read: the body and head as the pose has them (k -1), and as drawn (1).
/** @param {Obj} cat @param {SplootRecord} r @param {number} k */
function shift(cat, r, k) {
  const { body, head } = cat.userData.parts, d = r.d;
  body.position.y += k * d[0]; body.scale.y += k * d[1]; head.position.y += k * d[2]; head.rotation.x += k * d[3];
}

/** @param {Obj} cat @param {number} t @returns {SplootRecord} */
function record(cat, t) {
  const { body, head, tail, legs } = cat.userData.parts;
  const items = cat.children.filter((c) => c !== body && c !== head && c !== tail && !legs.includes(c) && c.userData.liftY !== undefined && !c.userData.float);
  const paw = /** @type {THREE.Mesh} */ (legs[2].children[legs[2].userData.rest.paw]);
  if (!paw.geometry.boundingBox) paw.geometry.computeBoundingBox();
  const box = /** @type {THREE.Box3} */ (paw.geometry.boundingBox);
  const r = /** @type {SplootRecord} */ ({
    t, still: 0, on: false, spent: false, last: -Infinity, el: 0, w: 0, easing: 0, wFrom: 0, len: 0, hold: 3, out: 1, D: 0, bend: 0,
    seed: (cat.userData.idleSeed ??= seedOf(cat)), b: new Float64Array(B_ITEMS + items.length), d: new Float64Array(4),
    len4: Float64Array.from(legs, (/** @type {Obj} */ l) => -l.userData.rest.pos[l.userData.rest.paw].y),
    gap: 0, zp: Math.abs(legs[2].userData.rest.pos[legs[2].userData.rest.paw].z), pawBox: Float64Array.of(box.min.y * paw.scale.y, box.max.y * paw.scale.y, box.min.z * paw.scale.z, box.max.z * paw.scale.z), items, low: /** @type {Obj[]} */ ([]), tailLow: /** @type {Obj[]} */ ([]),
  });
  r.gap = (legs[2].userData.hipY0 ?? legs[2].position.y) - r.len4[2] - footLift(r, 0); // the standing paw's clearance over the ground, which it keeps
  r.shift = (k) => shift(cat, r, k);
  return (cat.userData.sploot = r);
}

// ---- when ----
let _cat = /** @type {Obj | null} */ (null), _near = false;
/** @param {{ position: THREE.Vector3, visible?: boolean }} o @param {number} _up @param {boolean} friend */
function seen(o, _up, friend) {
  const c = /** @type {Obj} */ (_cat);
  if (!friend || _near || o === c || o.visible === false) return;
  const dx = o.position.x - c.position.x, dz = o.position.z - c.position.z;
  if (dx * dx + dz * dz < SPLOOT.near * SPLOOT.near) _near = true;
}
/** Is she free to lie: nothing going on, nobody near, no glance. @param {Obj} cat @param {import('./headlife.js').Walk} s */
function free(cat, s) {
  const ud = cat.userData;
  if (s.perched || busy(s) || ud.headLife?.target || ud.headLife?.w > 0.01 || ud.headAim?.w > 0 || ud.noticeAim?.w > 0) return false;
  _cat = cat; _near = false;
  around(s, seen);
  _cat = null;
  return !_near;
}
/** The shared rest event: is a sploot's window open at t (its pick is the sploot's)? @param {number} seed @param {number} t */
export function restOpen(seed, t) {
  return slotEvent(seed, SALTS.rest, SPLOOT.rest.every, SPLOOT.rest.p, REST_WIN, t) >= 0 && eventValues()[0] < SPLOOT.share;
}
/** The whole sploot: lowering, hold, rising, s. @param {SplootRecord} r */
const total = (r) => r.len + r.hold + SPLOOT.up;

/** The sploot, after pose(), its fits and the tail's mood. @param {Obj} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function sploot(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  const s = ud.walkOf?.(); // only her own cat is marked (game/avatar.js)
  let r = /** @type {SplootRecord | undefined} */ (ud.sploot);
  if (!s || ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds) { if (r?.on) { settlePaws(cat, r); r.on = false; ud.drawnShift = null; } return; }
  r ??= record(cat, t);
  const dt = t - r.t;
  r.t = t;
  if (!(dt >= 0 && dt <= SPLOOT.gap) || state !== 'follow' || moveSpeed > IDLE.still) { // gone: the pose is already the other's
    if (r.on) { settlePaws(cat, r); r.on = false; ud.drawnShift = null; }
    r.still = 0; r.easing = 0;
    return;
  }
  const calm = free(cat, s);
  r.still = calm ? r.still + dt : 0;
  if (!r.on) {
    const open = restOpen(r.seed, t);
    if (!open) r.spent = false;
    if (!open || r.spent || !calm || r.still < SPLOOT.still || t - r.last < SPLOOT.apart) return;
    r.spent = true;
    capture(cat, r);
    const n = Math.floor(t / SPLOOT.rest.every + rnd(r.seed, SALTS.rest, 0x7ffff)); // this window's own look (salt SALTS.sploot)
    r.out = SPLOOT.spread[0] + (SPLOOT.spread[1] - SPLOOT.spread[0]) * rnd(r.seed, SALTS.sploot, n * 2);
    r.hold = SPLOOT.hold[0] + (SPLOOT.hold[1] - SPLOOT.hold[0]) * rnd(r.seed, SALTS.sploot, n * 2 + 1);
    r.len = reducedMotion ? SPLOOT.downSoft : SPLOOT.down;
    const ok = plan(cat, r, t);
    if (!ok) { putBack(cat, r); return; }
    r.on = true; r.el = 0; r.easing = 0; r.last = t;
  } else capture(cat, r);
  if (r.easing === 0 && !calm) { r.easing = 1; r.wFrom = r.w; r.el = 0; } // something came up: let her up
  r.el += dt;
  if (r.easing) r.w = r.wFrom * smooth(clamp01(1 - r.el / SPLOOT.out));
  else {
    const e = r.el, up = (e - r.len - r.hold) / SPLOOT.up;
    r.w = e < r.len ? smooth(e / r.len) : up < 0 ? 1 : smooth(clamp01(1 - up));
  }
  if ((r.easing ? r.el >= SPLOOT.out : r.el >= total(r))) { putBack(cat, r); r.on = false; r.w = 0; ud.drawnShift = null; return; }
  apply(cat, r, r.w, t);
  ud.drawnShift = r.shift;
}
