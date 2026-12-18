// KITTEN POUNCE TUMBLE (cat motion, kitten design). Look only.
//
// 1 in 4 of a kitten's pounces ends with her tumbling past the target. After the leap ends,
// she lands with her forelegs braced, body sliding over them, then tumbles over once in a tucked roll.
// She sits up pleased with a head tilt. About 3.2 s total, never two tumbles within 60 s per cat.
// No wrapper yet (round 1 spike pending): the roll is by the parts' own rotations.
//
// A pure function of (seed, t, state transition). One record per cat (userData.kitTumble).

import { rnd, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { busy } from './headlife.js';

const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s) => a + (b - a) * s;

export const TUMBLE = Object.freeze({
  every: 60, p: 0.25, // s, probability (1 in 4)
  dur: 3.2, // s total
  braceUntil: 0.7, // s: forelegs braced, body sliding
  tumbleUntil: 1.9, // s: the roll
  sitUntil: 2.6, // s: get up into sit
  holdUntil: 3.2, // s: head tilt, then let go
  //
  // Overshoot (0.3-0.7s): body slides +0.05 m, head +0.06 m, forelegs braced -0.55 rad
  bodySlide: 0.05,
  headSlide: 0.06,
  foreSlide: -0.55, // rad
  //
  // Tumble (0.7-1.9s): full 360° roll, 3 cm arc at middle of roll
  rollArc: 0.03, // m
  //
  // Head tilt (2.6-3.2s): ~10 degrees
  headTilt: 0.175, // rad
});

/** @typedef {{ tumbleStart: number, tumbleId: number, lastTumbleTime: number }} KitTumbleRec */

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function kitTumble(cat, state, t, reducedMotion) {
  const ud = cat.userData;
  if (reducedMotion || ud.breed === 'hagrid' || ud.kitten !== true) return;
  if (!ud.parts?.body || !ud.parts?.legs?.[0]) return;

  const s = ud.walkOf?.();
  if (!s || busy(s)) return;

  const r = /** @type {KitTumbleRec} */ (ud.kitTumble ??= { tumbleStart: 0, tumbleId: 0, lastTumbleTime: 0 });

  // Detect pounce end: state changed from pounce to something else (follow or land)
  const wasPounce = ud.kitTumblePrevState === 'pounce';
  ud.kitTumblePrevState = state;

  // If we just left pounce and entered follow or land, check if we should start a tumble
  if (wasPounce && (state === 'follow' || state === 'land')) {
    // Check if enough time has passed since the last tumble (60 s cooldown)
    if (t - r.lastTumbleTime >= 60) {
      const seed = ud.idleSeed ??= seedOf(cat);
      // Seeded 1 in 4 chance
      r.tumbleId = (r.tumbleId ?? 0) + 1;
      if (rnd(seed, SALTS.kitTumble, r.tumbleId * 2) < 0.25) {
        r.tumbleStart = t;
        r.lastTumbleTime = t;
      }
    }
  }

  // If we're not in a tumble, return
  if (!r.tumbleStart || r.tumbleStart <= 0) return;

  // Check if tumble should end (clock jump, person arrived, left follow/land state)
  const el = t - r.tumbleStart;
  if (el < 0 || el > TUMBLE.dur + 0.1) {
    r.tumbleStart = 0;
    return;
  }

  // Check if someone arrived within 1m - end tumble and right herself
  const checkDist = 1.0;
  const catPos = cat.position;
  for (const other of (s.world?.people ?? [])) {
    if (other.position.distanceTo(catPos) < checkDist) {
      r.tumbleStart = 0;
      return;
    }
  }

  // Apply the tumble animation
  applyTumble(cat, el, t, /** @type {KitTumbleUd} */ (ud));
}

/** @typedef {{ parts: { body: import('three').Object3D, head: import('three').Object3D, legs: import('three').Object3D[], tail?: import('three').Object3D }, base: { bodyY: number, bodyScale: number[], headPos: number[] } }} KitTumbleUd */

/** @param {import('three').Object3D} cat @param {number} el @param {number} t @param {KitTumbleUd} ud */
function applyTumble(cat, el, t, ud) {
  const { body, head, legs, tail } = ud.parts;
  const base = ud.base;
  const [bsx, bsy, bsz] = base.bodyScale;
  const [hx, hy, hz] = base.headPos;

  if (el < TUMBLE.braceUntil) {
    // 0.3-0.7s: Overshoot - forelegs braced, body low
    const u = smooth(el / TUMBLE.braceUntil);

    // Forelegs braced more forward (from pounce pose forward angle of 0.8)
    legs[0].rotation.x = lerp(0.8, TUMBLE.foreSlide, u);
    legs[1].rotation.x = lerp(0.8, TUMBLE.foreSlide, u);

    // Body lowers slightly to suggest it's sliding over the paws
    body.position.y = base.bodyY - 0.02 * u;

  } else if (el < TUMBLE.tumbleUntil) {
    // 0.7-1.9s: Tumble - head-over-heels roll by parts' own rotations
    const rollEl = el - TUMBLE.braceUntil;
    const rollDur = TUMBLE.tumbleUntil - TUMBLE.braceUntil;
    const rollU = smooth(rollEl / rollDur);
    const rollAngle = rollU * Math.PI * 2; // Full 360 degree roll

    // Body: pitch forward in a roll (tucked)
    body.rotation.x = rollAngle;
    body.scale.set(bsx * 0.95, bsy * 0.85, bsz); // tucked slightly
    body.position.y = base.bodyY - 0.02; // stay lowered

    // Legs tuck up during roll
    for (let i = 0; i < 4; i++) {
      legs[i].rotation.x = i < 2 ? -1.0 : 1.0; // tucked positions
    }

    // Head tips forward in roll
    head.rotation.x = rollAngle * 0.5;

    // Tail follows the roll
    if (tail) tail.rotation.x = rollAngle * 0.3;

  } else if (el < TUMBLE.sitUntil) {
    // 1.9-2.6s: Get up into requestPet sit pose - ease back to neutral
    const getupEl = el - TUMBLE.tumbleUntil;
    const getupDur = TUMBLE.sitUntil - TUMBLE.tumbleUntil;
    const getupU = smooth(getupEl / getupDur);

    // Ease out of roll back to sitting posture
    body.rotation.x = lerp(Math.PI * 2, 0, getupU);
    body.scale.set(bsx, bsy, bsz);
    body.position.y = base.bodyY - 0.02 * (1 - getupU);

    for (let i = 0; i < 4; i++) {
      legs[i].rotation.x = 0;
    }
    head.rotation.x = 0;
    if (tail) tail.rotation.x = 0;

  } else if (el < TUMBLE.holdUntil) {
    // 2.6-3.2s: Held with head tilt, pleased
    head.rotation.z = TUMBLE.headTilt;
  }
}
