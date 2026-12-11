// THE IMPATIENT TAIL TAP (cat motion round 9, build 1, 2026-12-10). Look only: no game state, no mesh.
// Her own cat has stood waiting a few seconds. Her tail eases down until the tip rests on the ground, the tip lifts and
// taps it two or three times at an even beat (two a second), lies still, and the tail comes back to its carriage.
// About 2.5 s. Standing only ('follow'): a sitting cat's tail is under her haunch.
//
// A layer after tailLife (cat/catlife.js bodyLook): it writes the tail's root and its links over what the mood wrote.
// The idle life's tail (curl, root lift, tip twitch) is eased out by userData.tailTap.w while it runs (idlelife.js).
// Per event the root is solved so the tail's lowest vertex touches the ground, whatever the breed's tail: no tail
// goes through it (test/cattailhead.test.js); a tail too short to reach it from its root (Digit's) is lengthened as
// little as will do, up to 1.3 times, for the tap; one that still cannot reach gets none. No tap in reduced motion, for Hagrid, in a cape, coat or back item, while
// she looks at something or greets, or while anything is on (cat/headlife.js busy: it holds headLife.still at 0).
// The event is a seeded slot (salts.js tailTap); the only state is a record per cat (userData.tailTap), never saved.
// Nothing is allocated per frame (the solve's scratch is module-level or made once per cat).

import * as THREE from 'three';
import { slotEvent, eventValues } from './idlelife.js';
import { SALTS } from './salts.js';
import { stretchTail } from './taillay.js';

export const TAIL_TAP = Object.freeze({
  still: 6, // s she has stood free (headLife.still) before it may start
  every: 120, p: 0.75, win: 25, // the seeded slot: at most one per 2 minutes, armed for 25 s
  ease: 0.5, beat: 0.5, // s: the tail lowers and returns over `ease`; one tap per `beat`
  rise: Object.freeze([0.1, 0.3]), // s into a beat: the tip lifts (smoothstep)
  fall: 0.05, // s: the instant fall that follows the lift
  bounce: 0.02, // rad: the tip's small rebound after it lands
  lifts: Object.freeze([1.3, 0.7]), // rad: the last two links' lift
  link: 0.05, // rad: every link while lowered, nearly straight
  out: 0.2, // s: the weight eases out when something comes up
  clear: 0.002, // m: the lowest vertex rests this far over the ground
  rootMax: 1.45, // rad: the root never goes lower than this
  stretchMax: 1.3, // a tail that cannot reach the ground from its root is lengthened by this much at most (Digit's)
});

const N = 5;
/** @typedef {{ t: number, on: boolean, fired: boolean, t0: number, taps: number, root: number, stretch: number, a: number, w: number, meshes: THREE.Mesh[], keep: Float64Array }} TapRecord */

const _v = new THREE.Vector3();
/** @param {number} x */
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** A cape, a coat or a back item hangs where the lowered tail would pass: no tap then. @param {THREE.Object3D} cat */
function dressed(cat) {
  let on = false;
  cat.traverse((o) => { if (o.userData.cape || o.userData.drape || o.userData.backItem) on = true; });
  return on;
}

/** The tail's lowest vertex over the cat's ground. @param {THREE.Object3D} tail @param {TapRecord} r @param {number} ground */
function lowest(tail, r, ground) {
  tail.updateMatrixWorld(true);
  let low = Infinity;
  for (const m of r.meshes) {
    const p = m.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = _v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).y; if (y < low) low = y; }
  }
  return low - ground;
}

/** The root angle that rests the lowered tail on the ground, by bisection. A tail too short to reach it from its root (Digit's) is lengthened
 * as little as will do (r.stretch); NaN if that is not enough. The tail is put back as it was. @param {THREE.Object3D} cat @param {TapRecord} r */
function solve(cat, r) {
  const { tail, tailPivots } = cat.userData.parts;
  const T = TAIL_TAP, keep = r.keep, was = tail.userData.stretch || 1;
  keep[0] = tail.rotation.x;
  for (let i = 0; i < N; i++) { keep[1 + i] = tailPivots[i].rotation.x; keep[1 + N + i] = tailPivots[i].rotation.y; tailPivots[i].rotation.set(T.link, 0, tailPivots[i].rotation.z); }
  cat.updateMatrixWorld(true);
  const ground = cat.matrixWorld.elements[13];
  r.stretch = 1;
  stretchTail(tail, tailPivots, 1);
  let lo = 0, hi = /** @type {number} */ (T.rootMax);
  tail.rotation.x = hi;
  if (lowest(tail, r, ground) > T.clear) { // out of reach even pointing down: lengthen it
    lo = 1; hi = T.stretchMax;
    stretchTail(tail, tailPivots, hi);
    if (lowest(tail, r, ground) > T.clear) lo = NaN;
    for (let i = 0; i < 12 && lo === lo; i++) {
      const mid = (lo + hi) / 2;
      stretchTail(tail, tailPivots, mid);
      if (lowest(tail, r, ground) > T.clear) lo = mid; else hi = mid;
    }
    r.stretch = hi;
    lo = lo === lo ? T.rootMax : NaN;
    hi = T.rootMax;
  } else {
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      tail.rotation.x = mid;
      if (lowest(tail, r, ground) > T.clear) lo = mid; else hi = mid;
    }
  }
  stretchTail(tail, tailPivots, was);
  tail.rotation.x = keep[0];
  for (let i = 0; i < N; i++) { tailPivots[i].rotation.x = keep[1 + i]; tailPivots[i].rotation.y = keep[1 + N + i]; }
  return (lo + hi) / 2;
}

/** How far the tip is lifted, 0..1, and the rebound, at `s` seconds into a beat. @param {number} s */
export function tapLift(s) {
  const T = TAIL_TAP;
  if (s < T.rise[0] || s >= T.rise[1] + T.fall) return 0;
  return s < T.rise[1] ? smooth((s - T.rise[0]) / (T.rise[1] - T.rise[0])) : 1 - (s - T.rise[1]) / T.fall;
}
/** @param {number} s */
const rebound = (s) => { const T = TAIL_TAP, q = (s - T.rise[1] - T.fall) / 0.1; return q > 0 && q < 1 ? T.bounce * Math.sin(Math.PI * q) : 0; };

/** How far down the tail is, 0..1, `tau` seconds into an event of `taps` taps. @param {number} tau @param {number} taps */
export function tapLow(tau, taps) {
  const T = TAIL_TAP;
  return Math.min(smooth(tau / T.ease), smooth((T.ease * 2 + taps * T.beat - tau) / T.ease));
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function tailTap(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts, hl = ud.headLife, T = TAIL_TAP;
  if (!hl || ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= N)) return;
  let r = /** @type {TapRecord | undefined} */ (ud.tailTap);
  if (!r) {
    const meshes = /** @type {THREE.Mesh[]} */ ([]);
    parts.tail.traverse((/** @type {THREE.Mesh} */ o) => { if (o.isMesh) meshes.push(o); });
    r = ud.tailTap = { t, on: false, fired: false, t0: 0, taps: 3, root: 0, stretch: 1, a: 1, w: 0, meshes, keep: new Float64Array(1 + 2 * N) };
  }
  const dt = t - r.t;
  r.t = t;
  r.w = 0;
  if (!(dt >= 0 && dt <= 0.25)) r.on = false; // a clock jump: nothing to carry over
  const stand = state === 'follow';
  const calm = stand && moveSpeed <= 0.1 && !reducedMotion && !(hl.w > 0.01) && !ud.greeting && hl.still > 0;
  if (!r.on) {
    if (slotEvent(ud.idleSeed ?? 0, SALTS.tailTap, T.every, T.p, /** @type {number[]} */ ([T.win, T.win]), t) < 0) r.fired = false;
    else if (!r.fired && calm && hl.still >= T.still && !dressed(cat)) {
      r.fired = true;
      r.taps = eventValues()[0] < 1 / 3 ? 2 : 3;
      r.t0 = t;
      r.a = 1;
      r.root = solve(cat, r);
      r.on = r.root === r.root; // NaN: its tail cannot reach, no tap
    }
    if (!r.on) return;
  }
  const tau = t - r.t0;
  if (!stand || tau >= T.ease * 2 + r.taps * T.beat) { r.on = false; return; }
  r.a = calm ? 1 : Math.max(0, r.a - dt / T.out); // gives way at once: the weight eases out over the last frames
  if (r.a <= 0) { r.on = false; return; }
  const w = r.w = tapLow(tau, r.taps) * r.a;
  const { tail, tailPivots } = parts;
  tail.rotation.x += (r.root - tail.rotation.x) * w;
  stretchTail(tail, tailPivots, 1 + (r.stretch - 1) * w);
  for (let i = 0; i < N; i++) {
    tailPivots[i].rotation.x += (T.link - tailPivots[i].rotation.x) * w;
    tailPivots[i].rotation.y -= tailPivots[i].rotation.y * w;
  }
  const s = (tau - T.ease) % T.beat;
  if (tau >= T.ease && tau < T.ease + r.taps * T.beat) {
    const up = tapLift(s);
    tailPivots[N - 2].rotation.x -= T.lifts[0] * up * w;
    tailPivots[N - 1].rotation.x -= (T.lifts[1] * up + rebound(s)) * w;
  }
}
