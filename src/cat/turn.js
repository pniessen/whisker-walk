// HOW A CAT TURNS (cat turning, round 1; 2026-12-07). Look only.
//
// A real cat steered round leads with its head, then its shoulders, then its
// hips; its tail swings out as a counterweight; on a tight turn at speed it
// leans in and its inside legs shorten; and a turn on the spot is a few small
// paw steps, not a spin on a pivot. Here the cat's heading (the group's own
// rotation.y, which collision and people-bumping read) is never written: each
// frame this only reads how far it moved, and bends the DRAWN parts on top of
// the pose animateCat just wrote (pose() resets every one of them next frame).
//
// The turn rate. r is the heading's change over the frame's time, held to
// RATE rad/s: a crowd cat that snaps its heading round at a waypoint (strays,
// clan cats) owes the rest (`debt`) and pays it over the next frames at RATE,
// so a snap reads as a short, quick turn instead of one frame's jolt.
// Three lags of r, quickest first, are the head, the shoulders and the hips
// (TURN.lag, seconds): the head goes first, the hips last.
//   head    head.rotation.y gains head x the head's rate (into the turn)
//   body    the torso, one rigid mesh, yaws by shoulders x the shoulders' rate
//           less hips x the hips' (into the turn as it starts; easing straight
//           as the hips come round); the legs' hips and the tail's root ride it
//   tail    a damped spring toward tail x the hips' rate, outward (the
//           counterweight; it overshoots a little as the turn ends), shared
//           down the chain by tailShare
//   lean    walking only, never with reduced motion: speed x the shoulders'
//           rate past leanFrom, x lean, into the turn; the body and head roll,
//           the inside legs shorten (turnLegs) so their paws stay down
//   steps   standing (follow, not walking) while the hips still turn: a step
//           clock walks the paws round in turn (FL, BR, FR, BL), each lifting
//           (stride.js's bend) and stepping a little sideways
// Reduced motion: no lean, the bend and the tail at `soft` of their size.
//
// Cheap: a dozen numbers per cat (cat.userData.turn), no allocation after the
// first frame, nothing random (the step clock starts at the cat's own
// blinkSeed). A cat that has not turned is posed exactly as before: nothing
// is written while the record is idle.
//
// Her head's spot on the ground stays where the pose put it. The soft bumps
// (playermove.js) and the head scratch (people/reach.js) read her head's box
// (cat/headbox.js) where the pose has it, so the head turns and rolls about
// that box's middle, not its own pivot (test/fairshow.people.test.js: the
// frame's animation never moves her head on the ground).

import * as THREE from 'three';
import { headBoxIn } from './headbox.js';

export const TURN = Object.freeze({
  RATE: 5, // rad/s
  lag: Object.freeze({ head: 0.05, shoulders: 0.13, hips: 0.28 }),
  head: 0.3, headMax: 0.48,
  shoulders: 0.2, hips: 0.1, bodyMax: 0.26,
  tail: 0.3, tailMax: 0.8, tailFreq: 7, tailDamp: 0.45,
  tailShare: Object.freeze([0.45, 0.35, 0.25, 0.2, 0.15]),
  lean: 0.035, leanFrom: 1.2, leanMax: 0.14, leanLag: 0.12, leanHead: -0.5, inside: 1.6,
  stepFrom: 0.5, stepRate: 1.6, stepEase: 8, stepBend: 0.6, stepSide: 0.14, stepSwing: 0.1,
  soft: 0.6,
  idle: 1e-4,
});
// The states it bends: the walk and the stand (follow) and the stalk.
const STATES = new Set(['follow', 'stalk']);
// The order the paws step round: front left, back right, front right, back left (legs[] is FL, FR, BL, BR).
const STEP_ORDER = [0, 3, 1, 2];

const TAU = 2 * Math.PI;
const wrap = (/** @type {number} */ a) => a - TAU * Math.round(a / TAU);
const clamp = (/** @type {number} */ v, /** @type {number} */ m) => (v < -m ? -m : v > m ? m : v);
const ease = (/** @type {number} */ dt, /** @type {number} */ tau) => 1 - Math.exp(-dt / tau);

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _c = new THREE.Vector3(), _box = new THREE.Box3();
const HEAD_MID = new WeakMap(); // head part -> its box's middle (head frame), as the bumps measure it
/** @param {import('three').Object3D} cat @param {import('three').Object3D} head */ export const primeHeadMid = (cat, head) => { if (!HEAD_MID.has(head)) headMid(cat, head); }; // askpet.js: measured at first sight of her, in the pose she walks in

/** @typedef {{ t: number, yaw: number, debt: number, h: number, s: number, p: number, tail: number, tailV: number, lean: number, ph: number, w: number, tx: number, on: boolean }} TurnRecord */

/**
 * Step the cat's turn record from its heading, then bend its drawn parts. Right after pose().
 * @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion
 */
export function turnCat(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (!parts?.legs?.[0]?.userData.folds) return; // cats only (not Hagrid)
  /** @type {TurnRecord} */
  let r = ud.turn;
  if (!r) r = ud.turn = { t, yaw: cat.rotation.y, debt: 0, h: 0, s: 0, p: 0, tail: 0, tailV: 0, lean: 0, ph: ud.blinkSeed ?? 0, w: 0, tx: 0, on: false };
  const dt = t - r.t;
  const walking = moveSpeed > 0.1;
  if (dt > 0 && dt <= 0.25) step(r, wrap(cat.rotation.y - r.yaw), dt, walking ? moveSpeed : 0, !walking && state === 'follow', reducedMotion);
  else if (dt !== 0) { r.debt = 0; } // a clock jump (a new place, a test pose): no pulse
  r.t = t;
  r.yaw = cat.rotation.y;
  const live = Math.abs(r.h) + Math.abs(r.s) + Math.abs(r.p) + Math.abs(r.tail) + Math.abs(r.tailV) + Math.abs(r.lean) + r.w + Math.abs(r.debt) > TURN.idle;
  r.on = live && STATES.has(state);
  if (!r.on) {
    if (!live) { r.h = r.s = r.p = r.tail = r.tailV = r.lean = r.w = r.debt = 0; }
    if (r.tx !== 0) { parts.tail.position.x = 0; r.tx = 0; }
    return;
  }
  bend(cat, r, reducedMotion ? TURN.soft : 1);
}

/** @param {TurnRecord} r @param {number} turned @param {number} dt @param {number} speed @param {boolean} standing @param {boolean} reducedMotion */
function step(r, turned, dt, speed, standing, reducedMotion) {
  r.debt = clamp(r.debt + turned, Math.PI);
  const rate = clamp(r.debt / dt, TURN.RATE);
  r.debt -= rate * dt;
  if (Math.abs(r.debt) < 1e-9) r.debt = 0;
  r.h += (rate - r.h) * ease(dt, TURN.lag.head);
  r.s += (rate - r.s) * ease(dt, TURN.lag.shoulders);
  r.p += (rate - r.p) * ease(dt, TURN.lag.hips);
  // the tail's spring (semi-implicit Euler: steady at the frame rates the game runs)
  const w0 = TURN.tailFreq, target = TURN.tail * r.p;
  r.tailV += (w0 * w0 * (target - r.tail) - 2 * TURN.tailDamp * w0 * r.tailV) * dt;
  r.tail += r.tailV * dt;
  const a = speed * Math.abs(r.s);
  const lean = reducedMotion || a <= TURN.leanFrom ? 0 : Math.sign(r.s) * Math.min(TURN.leanMax, (a - TURN.leanFrom) * TURN.lean);
  r.lean += (lean - r.lean) * ease(dt, TURN.leanLag);
  const stepping = standing && Math.abs(r.p) > TURN.stepFrom;
  r.w = stepping ? Math.min(1, r.w + TURN.stepEase * dt) : Math.max(0, r.w - TURN.stepEase * dt);
  if (r.w > 0) r.ph = (r.ph + dt * TURN.stepRate * r.w) % 1;
}

/** @param {import('three').Object3D} cat @param {TurnRecord} r @param {number} k */
function bend(cat, r, k) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  turnHeadInPlace(cat, head, 0, clamp(TURN.head * r.h, TURN.headMax) * k, r.lean * TURN.leanHead);
  const B = clamp(TURN.shoulders * r.s - TURN.hips * r.p, TURN.bodyMax) * k;
  body.rotation.y += B;
  body.rotation.z += r.lean; // + rolls the cat's left side down: into a left turn (+ heading rate)
  // The legs' hips and the tail's root ride the torso's yaw about its centre.
  const c = Math.cos(B), n = Math.sin(B), z0 = body.position.z;
  for (const leg of legs) {
    const x = leg.position.x, z = leg.position.z - z0;
    leg.position.x = x * c + z * n;
    leg.position.z = z0 - x * n + z * c;
  }
  r.tx = (tail.position.z - z0) * n;
  tail.position.x = r.tx;
  const ta = clamp(r.tail, TURN.tailMax) * k;
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y += ta * (TURN.tailShare[i] ?? 0);
  if (r.w > 0 && !cat.userData.plant?.on) stepPaws(legs, r); // planted.js steps a standing cat's paws itself
}

// Turn her head about the middle of its box, not its own pivot, so it stays where it was on the ground.
/** @param {import('three').Object3D} cat @param {import('three').Object3D} head @param {number} rx @param {number} ry @param {number} rz */
export function turnHeadInPlace(cat, head, rx, ry, rz) {
  const x0 = headMid(cat, head), z0 = _c.z;
  head.rotation.x += rx;
  head.rotation.y += ry;
  head.rotation.z += rz;
  headMid(cat, head);
  head.position.x += x0 - _c.x;
  head.position.z += z0 - _c.z;
}

// Her head box's middle in the cat's frame (into _c; answers its x), as the head stands now.
/** @param {import('three').Object3D} cat @param {import('three').Object3D} head */
function headMid(cat, head) {
  let m = HEAD_MID.get(head);
  if (!m) {
    head.updateWorldMatrix(true, true);
    headBoxIn(cat.userData.parts, _box);
    const rLoc = Math.max(_box.max.x - _box.min.x, _box.max.y - _box.min.y, _box.max.z - _box.min.z) / 2;
    m = [(_box.min.x + _box.max.x) / 2, _box.max.y - rLoc, (_box.min.z + _box.max.z) / 2];
    HEAD_MID.set(head, m);
  }
  _c.set(m[0], m[1], m[2]).multiply(head.scale).applyQuaternion(_q.setFromEuler(_e.copy(head.rotation))).add(head.position);
  return _c.x;
}

// On the spot: the paw whose quarter of the step clock it is lifts (its stride bend) and steps
// sideways, the front paws into the turn and the hind paws out, so the cat walks itself round.
/** @param {import('three').Object3D[]} legs @param {TurnRecord} r */
function stepPaws(legs, r) {
  const side = Math.sign(r.p), q = r.ph * 4, at = Math.floor(q), u = q - at;
  const leg = legs[STEP_ORDER[at]];
  if (!leg) return;
  const lift = Math.sin(Math.PI * u) * r.w;
  const front = STEP_ORDER[at] < 2;
  leg.userData.bend = Math.max(leg.userData.bend ?? 0, TURN.stepBend * lift);
  leg.rotation.x += TURN.stepSwing * lift;
  // Rz(+) swings the paw toward +x (the cat's right); a left turn (+) steps the front paws left
  leg.rotation.z += (front ? -1 : 1) * side * TURN.stepSide * lift;
}

/**
 * The lean's inside legs: after the long-leg fit (it reads a shortened leg as a crouch and drops
 * the body), each inside leg's hip comes down and the leg shortens by as much, so its paw stays on
 * the ground under the rolled body. Nothing while the record is idle or not leaning.
 * @param {import('three').Object3D} cat
 */
export function turnLegs(cat) {
  /** @type {TurnRecord | undefined} */
  const r = cat.userData.turn;
  if (!r?.on || !r.lean) return;
  for (const leg of cat.userData.parts.legs) {
    const x = leg.position.x, y = leg.position.y;
    if (x * r.lean >= 0 || !(y > 0)) continue; // + lean: the left (-x) legs are inside
    const d = Math.abs(x) * Math.sin(Math.abs(r.lean)) * TURN.inside;
    leg.position.y = y - d;
    leg.scale.y *= (y - d) / y;
  }
}
