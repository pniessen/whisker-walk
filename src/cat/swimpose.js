// THE SWIM AT THE SURFACE (cat motion, 2026-12-09). Look only: it turns drawn parts on top of the pose animateCat
// just wrote (pose() resets them next frame). Place, speed, the waterline and the sink (cat/waterlook.js) are not read
// or written.
//
//   head     held high, nose up; paddling, it rises on each pull and dips on the recovery (cat/swimbob.js), the chin
//            kept over the water. Only once her water fit is measured (cat/waterlook.js), which says where the water is
//   paddle   each leg pulls back quickly (STROKE.power of the cycle) and comes forward slowly with its knee bent;
//            left and right alternate, and the hind pair runs offset from the front pair
//   body     a slight roll toward the front paw that is pulling, and a small lift with each pull
//   tail     trails flat with a wave running down it, and bends into a turn (cat/turn.js's hips rate)
//   still    a slower, smaller treading paddle
//   blend    wade <-> swim: the difference from the pose last drawn is let go over STROKE.blend seconds
//
// Reduced motion: smaller legs, tail, steering and head bob; no roll and no lift.
//
// Cats with folds only: Hagrid keeps the plain pose. So does the Reef (cat/reefswim.js builds its underwater swim on
// the plain pose, marked by userData.swimDo). Installed with the rest of the cat's life (cat/catlife.js), so the
// start-up bundle never carries it. A record per cat (userData.swimLook), made once; nothing is allocated after that.

import * as THREE from 'three';
import { applyStride } from './stride.js';
import { idleClock, rnd, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { SWIM_BOB, bobAt, bobSize } from './swimbob.js';
import { headBoxIn } from './headbox.js';
import { WATER_FIT, BOB } from './waterlook.js';

export const STROKE = Object.freeze({
  power: 0.36, // of a leg's cycle spent pulling back; the rest is the recovery
  swim: Object.freeze({ rate: 1.25, front: 0.68, hind: 0.52, bend: 0.95, roll: 0.09, lift: 0.01, tail: 0.1 }), // rate: strokes a second
  tread: Object.freeze({ rate: 0.65, front: 0.34, hind: 0.26, bend: 0.55, roll: 0.03, lift: 0.004, tail: 0.12 }),
  // where each leg's swing is centred (rad, + forward): the front paws reach ahead, the hind legs trail
  mid: Object.freeze([0.16, 0.16, -0.18, -0.18]),
  // where each leg is in the cycle: front left, front right, back left, back right
  phase: Object.freeze([0, 0.5, 0.68, 0.18]),
  noseUp: 0.2, // head.rotation.x, + is nose up
  steer: 0.32, steerMax: 0.8, // rad of tail bend per rad/s of turn, shared down the links
  steerShare: Object.freeze([0.3, 0.25, 0.2, 0.15, 0.1]),
  ease: 0.25, // s: treading <-> paddling
  blend: 0.4, // s: wade <-> swim
  soft: Object.freeze({ legs: 0.6, tail: 0.45 }), // reduced motion
});

const TAU = 2 * Math.PI;
const LINKS = 5;
// the blended channels: body y, body roll, head x/y/z and pitch, body pitch, tail root, then per leg swing,
// length and bend, then per tail link bend and turn
const LEG0 = 8, TAIL0 = LEG0 + 12, LEN = TAIL0 + 2 * LINKS;

const CHIN = 0.01; // m the head stays over the highest water, the float's own bob (waterlook.js BOB) counted

/** @typedef {{ fit?: number, t: number, key: string, ph: number, m: number, since: number, last: Float64Array, off: Float64Array, cur: Float64Array }} SwimRecord */

const _leg = { swing: 0, bend: 0 };
/**
 * One leg at u (0..1) of its cycle: swing -1 (paw back) .. 1 (paw forward), and how bent (0..1). Shared result.
 * @param {number} u
 */
export function strokeAt(u) {
  const P = STROKE.power, v = u - Math.floor(u);
  if (v < P) { _leg.swing = Math.cos((Math.PI * v) / P); _leg.bend = 0; } // the pull: straight, quick
  else {
    const r = (v - P) / (1 - P);
    _leg.swing = -Math.cos(Math.PI * r); // the recovery: slow, knee bent
    _leg.bend = Math.sin(Math.PI * r);
  }
  return _leg;
}

/** @param {import('three').Object3D} cat @param {Float64Array} out */
function read(cat, out) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  out[0] = body.position.y; out[1] = body.rotation.z; out[2] = head.position.x; out[3] = head.position.y;
  out[4] = head.position.z; out[5] = head.rotation.x; out[6] = body.rotation.x; out[7] = tail.rotation.x;
  for (let i = 0; i < 4; i++) {
    const k = LEG0 + 3 * i;
    out[k] = legs[i].rotation.x; out[k + 1] = legs[i].scale.y; out[k + 2] = legs[i].userData.stride?.w ?? 0;
  }
  for (let i = 0; i < LINKS; i++) { out[TAIL0 + 2 * i] = tailPivots[i].rotation.x; out[TAIL0 + 2 * i + 1] = tailPivots[i].rotation.y; }
}

/** @param {import('three').Object3D} cat @param {Float64Array} v */
function write(cat, v) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  body.position.y = v[0]; body.rotation.z = v[1]; head.position.set(v[2], v[3], v[4]);
  head.rotation.x = v[5]; body.rotation.x = v[6]; tail.rotation.x = v[7];
  for (let i = 0; i < 4; i++) {
    const k = LEG0 + 3 * i;
    legs[i].rotation.x = v[k]; legs[i].scale.y = v[k + 1]; applyStride(legs[i], v[k + 2]);
  }
  for (let i = 0; i < LINKS; i++) { tailPivots[i].rotation.x = v[TAIL0 + 2 * i]; tailPivots[i].rotation.y = v[TAIL0 + 2 * i + 1]; }
}

const _box = new THREE.Box3(), _low = new THREE.Box3(), _at = new THREE.Matrix4(), _pos = new THREE.Vector3(), _turn = new THREE.Quaternion(), _euler = new THREE.Euler();

/**
 * How much of the bob her chin has room for, 0..1: her measured head, afloat at the sink her water fit gives, at the
 * bottom of the largest dip. Measured once a cat.
 * @param {import('three').Object3D} cat @param {Float64Array} v the swim pose without the bob
 */
function chinFit(cat, v) {
  const { parts, waterFit: water } = cat.userData, head = parts.head;
  headBoxIn(parts, _box, { worn: false });
  const over = (/** @type {number} */ k) => { // the chin's height over the highest water, k of the bob (- is the dip)
    const bob = bobAt(SWIM_BOB.peak, k);
    _euler.set(STROKE.noseUp + bob.pitch, head.rotation.y, head.rotation.z, head.rotation.order);
    _at.compose(_pos.set(v[2], v[3] + bob.height / cat.scale.y, v[4]), _turn.setFromEuler(_euler), head.scale);
    return cat.scale.y * (_low.copy(_box).applyMatrix4(_at).min.y - water.torsoMin - WATER_FIT.cat.swim * water.torsoH) - BOB.amp;
  };
  const rest = over(0), drop = rest - over(-SWIM_BOB.size[1]);
  return drop > 0 ? Math.max(0, Math.min(1, (rest - CHIN) / drop)) : 1;
}

/** The swimming stroke over the plain swim pose, into v. @param {import('three').Object3D} cat @param {SwimRecord} r @param {number} t @param {boolean} reducedMotion */
function paddle(cat, r, t, reducedMotion) {
  const v = r.cur, S = STROKE.swim, T = STROKE.tread, m = r.m;
  const mix = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * m;
  const kl = reducedMotion ? STROKE.soft.legs : 1, kt = reducedMotion ? STROKE.soft.tail : 1;
  const front = mix(T.front, S.front) * kl, hind = mix(T.hind, S.hind) * kl, bend = mix(T.bend, S.bend) * kl;
  v[5] = STROKE.noseUp;
  if (cat.userData.waterFit) {
    const own = bobSize(rnd((cat.userData.idleSeed ??= seedOf(cat)), SALTS.swimBob, 1));
    const bob = bobAt(r.ph, own * (r.fit ??= chinFit(cat, v)) * m * (reducedMotion ? SWIM_BOB.soft : 1)); // m: none treading
    v[3] += bob.height / cat.scale.y; // metres, whatever her size
    v[5] += bob.pitch;
  }
  for (let i = 0; i < 4; i++) {
    const k = LEG0 + 3 * i, s = strokeAt(r.ph + STROKE.phase[i]);
    v[k] = STROKE.mid[i] + s.swing * (i < 2 ? front : hind);
    v[k + 1] = 1;
    v[k + 2] = s.bend * bend;
  }
  if (!reducedMotion) {
    // + rolls the cat's left side down: toward the front left paw (phase 0) in the middle of its pull
    v[1] += mix(T.roll, S.roll) * Math.cos(TAU * (r.ph - STROKE.power / 2));
    v[0] += mix(T.lift, S.lift) * Math.cos(2 * TAU * (r.ph - STROKE.power / 2)); // twice a cycle: once a front pull
  }
  const turn = cat.userData.turn?.p ?? 0; // + turning left; a link's -rotation.y swings what follows to the left
  const steer = -Math.max(-STROKE.steerMax, Math.min(STROKE.steerMax, STROKE.steer * turn)) * (reducedMotion ? STROKE.soft.legs : 1);
  const drift = idleClock(cat, t) * 1.8;
  for (let i = 0; i < LINKS; i++) {
    const wave = T.tail * Math.sin(drift - i * 0.6) * (1 - m) + S.tail * Math.sin(TAU * r.ph - i * 0.8) * m;
    v[TAIL0 + 2 * i + 1] = wave * kt + steer * STROKE.steerShare[i];
  }
}

/**
 * The swim and its blend, after pose() and its fits, before the neck is fitted.
 * @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion
 */
export function swimLook(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  let r = /** @type {SwimRecord | undefined} */ (ud.swimLook);
  const swim = state === 'swim';
  if ((!swim && state !== 'wade') || ud.swimDo) { if (r) r.key = ''; return; }
  if (!parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= LINKS)) return; // Hagrid
  const to = moveSpeed > 0.1 ? 1 : 0;
  if (!r) r = ud.swimLook = { t, key: '', ph: 0, m: to, since: STROKE.blend, last: new Float64Array(LEN), off: new Float64Array(LEN), cur: new Float64Array(LEN) };
  const dt = t - r.t;
  // fresh: out of the water since the last frame, a clock jump, or the same instant posed anew: nothing to carry over
  const fresh = !r.key || !(dt >= 0 && dt <= 0.25) || (dt === 0 && r.key !== state);
  if (fresh) {
    r.m = to;
    r.ph = (t * (to ? STROKE.swim.rate : STROKE.tread.rate)) % 1;
    r.since = STROKE.blend;
  } else {
    r.m += (to - r.m) * (1 - Math.exp(-dt / STROKE.ease));
    r.ph = (r.ph + dt * (STROKE.tread.rate + (STROKE.swim.rate - STROKE.tread.rate) * r.m)) % 1; // summed, so a change of pace never jumps
    r.since += dt;
  }
  r.t = t;
  read(cat, r.cur);
  if (swim) paddle(cat, r, t, reducedMotion);
  if (!fresh && r.key !== state) {
    for (let i = 0; i < LEN; i++) r.off[i] = r.last[i] - r.cur[i];
    r.since = 0;
  }
  r.key = state;
  const blending = r.since < STROKE.blend;
  if (blending) {
    const x = r.since / STROKE.blend, f = 1 - x * x * (3 - 2 * x);
    for (let i = 0; i < LEN; i++) r.cur[i] += r.off[i] * f;
  }
  if (swim || blending) write(cat, r.cur); // a settled wade is the pose's own, untouched
  read(cat, r.last);
}
