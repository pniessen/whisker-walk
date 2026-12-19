// SUNNY ROLL (cat motion round 1, 2026-12-18). Look only.
// On a clear, sunny day, a cat that has stood or sat still for a good while tips onto her side
// and half-rolls, about 40 degrees, paws loose and a little in the air; stays there for about
// 1.5 s with the idle's slow breath, then rights herself. A sunny-day treat, never in rain,
// at sunset or dusk, indoors, near people or other cats, while busy, in a pack, or for Hagrid.
//
// WHEN. Shares the rest event with the sploot (salt SALTS.rest, 190: slot 200 s, p 0.6, window
// 30 s), armed when she has been still for 10 s in `follow`, with no person or other cat
// within 3 m, no glance, nothing busy (headlife.js busy), and not on a perch. The flag
// userData.sunny must be true. Her own cat only (userData.walkOf), never Hagrid, never in a
// pack (a backpack's straps would lie under the belly). At most once per 3 minutes per cat.
//
// HOW. A layer after the pose, written over it each frame like sploot.js. Nothing is kept
// between frames but one record (userData.sunnyRoll), made once, never saved. The group's
// place, turn and scale are never written. The body is blended to 0.5 of poseRoll's scale,
// head, ears, and tail. The legs are loose with plain rotations. The whole cat tips 40 degrees
// about the torso centre. Anything but a still stand drops it; a glance or busy lets her up.

import * as THREE from 'three';
import { slotEvent, eventValues, seedOf, IDLE } from './idlelife.js';
import { busy, around } from './headlife.js';
import { SALTS } from './salts.js';
import { catPivot } from './model.js';

export const SUNNY_ROLL = Object.freeze({
  still: 10, near: 3, apart: 180, // s still before it; m to a person or cat; s between two
  rest: Object.freeze({ every: 200, p: 0.6, win: 30 }), // shared rest event's slots
  share: 0.5, // the part of the armed windows that are hers: the rest event's second coin below 0.5 (the sploot takes every armed window on its own coin)
  down: 0.80, hold: 1.5, up: 0.70, // s: tip down, hold, right up (3.0 total)
  bodyScale: [0.525, 0.525, 0.45], // half of poseRoll's [1.05, 1.05, 0.9]
  headPos: [0, -0.05, 0.02], // half of poseRoll's [0, -0.1, 0.04]
  headTip: 0.2, // half of poseRoll's 0.4
  earPin: 0.45, // half of poseRoll's 0.9
  tailWrap: 0.25, // half of poseRoll's 0.5
  rollAngle: 0.7, // rad, the tip from level
  frontLegX: -0.3, hindLegX: 0.25, // rad, loose leg rotations
});
const REST_WIN = [SUNNY_ROLL.rest.win, SUNNY_ROLL.rest.win];
const PACKS = new Set(['backpack', 'jetpack', 'haybalepack', 'flowerbasket']);

/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ t: number, still: number, on: boolean, spent: boolean, last: number, el: number, w: number, seed: number, roll: { hindZ: number, pivotY: number } | null }} SunnyRollRecord */

/** @param {number} x */ const smooth = (x) => x * x * (3 - 2 * x);

let _cat = /** @type {Obj | null} */ (null), _near = false;
/** @param {import('./headlife.js').Seen} o */
function seen(o) {
  const c = /** @type {Obj} */ (_cat);
  if (o === c || !o.visible || !o.position) return;
  const d = Math.hypot(o.position.x - c.position.x, o.position.z - c.position.z);
  if (d < SUNNY_ROLL.near) _near = true;
}

/** @param {Obj} cat @param {import('./headlife.js').Walk} s */
function free(cat, s) {
  if (s.perched || busy(s) || cat.userData.headLife?.target || cat.userData.headLife?.w > 0.01) return false;
  _cat = cat; _near = false;
  around(s, seen);
  _cat = null;
  return !_near;
}

/** A pack's straps would lie under the belly: true if she wears one. @param {Obj} cat */
function wearsPack(cat) {
  let pack = false;
  cat.traverse((o) => { if (PACKS.has(o.userData.backItem)) pack = true; });
  return pack;
}

/** @param {number} seed @param {number} t */
function rollOpen(seed, t) {
  return slotEvent(seed, SALTS.rest, SUNNY_ROLL.rest.every, SUNNY_ROLL.rest.p, REST_WIN, t) >= 0 &&
    eventValues()[1] < SUNNY_ROLL.share;
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function sunnyRollMotion(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData;
  if (ud.sunnyPivot) return; // catPivot is animating her at t = 0 to measure the roll: not a frame of hers
  if (reducedMotion || ud.breed === 'hagrid' || !ud.parts?.head || !ud.parts.legs?.[0]?.userData.folds || !ud.sunny) return;

  const s = ud.walkOf?.();
  let r = /** @type {SunnyRollRecord | undefined} */ (ud.sunnyRoll);
  if (!s || ud.breed === 'hagrid' || !ud.parts?.legs?.[0]?.userData.folds) {
    if (r?.on) r.on = false;
    return;
  }

  r ??= {
    t, still: 0, on: false, spent: false, last: -Infinity, el: 0, w: 0,
    seed: ud.idleSeed ??= seedOf(cat), roll: null,
  };
  ud.sunnyRoll = r;

  const dt = t - r.t;
  r.t = t;

  if (!(dt >= 0 && dt <= 0.25) || state !== 'follow' || moveSpeed > IDLE.still || (s.speed ?? 0) > IDLE.still) {
    if (r.on) r.on = false;
    r.still = 0;
    return;
  }

  const calm = free(cat, s);
  r.still = calm ? r.still + dt : 0;

  if (!r.on) {
    const open = rollOpen(r.seed, t);
    if (!open) r.spent = false;
    if (!open || r.spent || !calm || r.still < SUNNY_ROLL.still || t - r.last < SUNNY_ROLL.apart) return;
    if (wearsPack(cat)) return;

    r.spent = true;
    if (!r.roll) {
      ud.sunnyPivot = true; // the pivot's own animate calls come back here: let them pass
      try { r.roll = catPivot(cat); } finally { ud.sunnyPivot = false; }
    }
    r.on = true;
    r.el = 0;
    r.last = t;
  }

  if (!calm) {
    r.on = false;
    return;
  }

  r.el += dt;
  const totalDur = SUNNY_ROLL.down + SUNNY_ROLL.hold + SUNNY_ROLL.up;

  if (r.el > totalDur) {
    r.on = false;
    r.spent = false;
    r.w = 0;
    return;
  }

  // Compute weight through the motion phases
  if (r.el < SUNNY_ROLL.down) {
    r.w = smooth(r.el / SUNNY_ROLL.down);
  } else if (r.el < SUNNY_ROLL.down + SUNNY_ROLL.hold) {
    r.w = 1;
  } else {
    const upPhase = (r.el - SUNNY_ROLL.down - SUNNY_ROLL.hold) / SUNNY_ROLL.up;
    r.w = 1 - smooth(upPhase);
  }

  if (r.w <= 0) return;

  // Apply the pose at weight w
  const { body, head, legs, earL, earR, tailPivots, bsx, bsy, bsz, hx, hy, hz } = ud.parts;

  // Blend body scale toward the roll pose (at 0.5 weight)
  const bodyScaleW = r.w * 0.5;
  body.scale.x = bsx * (1 + (SUNNY_ROLL.bodyScale[0] - 1) * bodyScaleW);
  body.scale.y = bsy * (1 + (SUNNY_ROLL.bodyScale[1] - 1) * bodyScaleW);
  body.scale.z = bsz * (1 + (SUNNY_ROLL.bodyScale[2] - 1) * bodyScaleW);

  // Head position and rotation
  head.position.x = hx + SUNNY_ROLL.headPos[0] * r.w;
  head.position.y = hy + SUNNY_ROLL.headPos[1] * r.w;
  head.position.z = hz + SUNNY_ROLL.headPos[2] * r.w;
  head.rotation.x = SUNNY_ROLL.headTip * r.w;

  // Ears
  earL.rotation.z = SUNNY_ROLL.earPin * r.w;
  earR.rotation.z = -SUNNY_ROLL.earPin * r.w;

  // Tail wrap
  if (tailPivots) {
    for (const p of tailPivots) {
      p.rotation.y = SUNNY_ROLL.tailWrap * r.w;
    }
  }

  // Legs loose
  legs[0].rotation.x = SUNNY_ROLL.frontLegX * r.w;
  legs[1].rotation.x = SUNNY_ROLL.frontLegX * r.w;
  legs[2].rotation.x = SUNNY_ROLL.hindLegX * r.w;
  legs[3].rotation.x = SUNNY_ROLL.hindLegX * r.w;

  // Roll the group about the torso centre
  if (r.roll) {
    const pivotY = r.roll.pivotY * cat.scale.y;
    const rollAngleNow = SUNNY_ROLL.rollAngle * r.w;
    cat.rotation.z = rollAngleNow;
    cat.position.y -= pivotY * (1 - Math.cos(rollAngleNow));
  }
}
