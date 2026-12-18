// PAW-BAT AT A DANGLER (cat motion, round 8; look only; installed with the cat's life, catlife.js).
// When the cat sits in a requestPet sit within 1.2 m of a hanging thing (a dangler) with the dangler in
// front of her (|yaw| < 0.8), she bats at it. The paw lifts, reaches forward, bats once and sometimes
// a second time, then settles. Look only: a layer on top of the sit pose. Installed once at start-up;
// runs every frame if a dangler is in range. The dangler itself does not move (first build look-and-reach only).
//
// Reduced motion: reach at 0.6 s, one bat, no second bat. Hagrid: none.
// Not while napping (nodHush guard from sleepnod.js), or if another layer writes to the leg at this frame.

import { turnHeadInPlace, primeHeadMid } from './turn.js';
import { slotEvent, eventValues, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { nodHush } from './sleepnod.js';

export const PAW_BAT = Object.freeze({
  range: 1.2, // m: how close the cat must be to the dangler
  frontCone: 0.8, // rad: |yaw| to the dangler; < this is "in front"
  windowDur: 2, // s: within the first 2 s of the sit
  slot: Object.freeze({ every: 150, p: 0.7, dur: [2.5, 2.5] }), // event timing
  reachMin: 0.3, // rad: paw at rest (from askpet.js)
  reachMax: 1.25, // rad: paw fully forward
  headTurn: 0.3, // rad: head yaw toward the dangler
  earForward: 0.14, // rad: ears forward
  reduced: Object.freeze({
    reachStart: 0.6, // s: reach at this time (instead of 0.35)
    holdEnd: 1.5, // s: shorter overall motion (instead of 2.5)
  }),
});

const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s) => a + (b - a) * s;

/** Distance and direction to a dangler; returns angle relative to cat's facing.
 * @param {number} catX @param {number} catZ @param {number} danglerX @param {number} danglerZ @param {number} catYaw */
function yawToDangler(catX, catZ, danglerX, danglerZ, catYaw) {
  const dx = danglerX - catX, dz = danglerZ - catZ;
  const angle = Math.atan2(dx, -dz); // y-up rotation: 0 = +z, +/2 = +x, -/2 = -x
  let rel = angle - catYaw;
  while (rel > Math.PI) rel -= 2 * Math.PI;
  while (rel < -Math.PI) rel += 2 * Math.PI;
  return rel;
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function pawBat(cat, state, t, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (reducedMotion || !parts?.legs?.[0]?.userData.folds) return;
  if (state !== 'requestPet') return;

  const s = ud.walkOf?.();
  if (!s || !s.areaData?.danglers) return;

  const seed = (ud.idleSeed ??= seedOf(cat));
  const awake = 1 - nodHush(cat, state); // dozing: no bat
  if (awake <= 0) return;

  // Find the nearest dangler in range and in front.
  const danglers = /** @type {Array<{x: number, z: number, hangY: number, kind: string}>} */ (s.areaData?.danglers ?? []);
  if (danglers.length === 0) return;

  const catX = cat.position.x, catZ = cat.position.z, catYaw = cat.rotation.y;
  /** @type {typeof danglers[number] | null} */
  let nearestD = null;
  let nearestDist = PAW_BAT.range + 1;
  for (const d of danglers) {
    const dist = Math.hypot(d.x - catX, d.z - catZ);
    if (dist > PAW_BAT.range) continue;
    const yaw = yawToDangler(catX, catZ, d.x, d.z, catYaw);
    if (Math.abs(yaw) > PAW_BAT.frontCone) continue;
    if (dist < nearestDist) { nearestD = d; nearestDist = dist; }
  }
  if (!nearestD) return;

  // Prime the head's turn point once per sit.
  primeHeadMid(cat, parts.head);

  // Check if we are in the window (first 2 s of the sit).
  const timeSinceSit = (ud.sitStart ?? t) >= t ? 0 : t - ud.sitStart;
  if (timeSinceSit > PAW_BAT.windowDur) return;

  // Fire the bat event.
  const cfg = PAW_BAT.slot;
  const u = slotEvent(seed, SALTS.pawBat, cfg.every, cfg.p, /** @type {number[]} */ (cfg.dur), t);
  if (u < 0) return; // no event at this time

  // The bat animation: map u (0..1) to animation time in seconds.
  const animDur = reducedMotion ? PAW_BAT.reduced.holdEnd : 2.5;
  const batT = u * animDur;

  // Timing table from the design (full motion):
  // 0-0.35: head turns, ears forward, paw begins to lift
  // 0.35-0.85: reach and bat (paw 0.3 to 1.25 rad, back to 0.3 in 0.3 s = done by 1.15)
  // 0.85-1.1: head follows swing, paw held low
  // 1.1-1.6: (6 in 10) second, smaller bat
  // 1.6-2.5: paw down, head back, ears back

  let reachU = 0; // 0..1: paw forward progress (0 = rest, 1 = max forward)
  let headWeight = 0; // 0..1: how much head turns
  let earsWeight = 0; // 0..1: how much ears forward

  if (reducedMotion) {
    // Reduced motion: reach at 0.6 s, one bat, shorter motion
    const reachStart = PAW_BAT.reduced.reachStart;
    if (batT < reachStart) {
      // Before reach
      reachU = 0;
      headWeight = smooth(Math.max(0, batT / 0.3));
      earsWeight = smooth(Math.max(0, batT / 0.3));
    } else if (batT < reachStart + 0.4) {
      // Reach and bat (0.4 s duration)
      const reachPhase = (batT - reachStart) / 0.4;
      reachU = smooth(reachPhase);
      headWeight = 1;
      earsWeight = 1;
    } else if (batT < reachStart + 0.4 + 0.15) {
      // Retract (faster at 0.15 s)
      const retractPhase = (batT - reachStart - 0.4) / 0.15;
      reachU = 1 - smooth(retractPhase);
      headWeight = Math.max(0, 1 - (batT - reachStart - 0.55) / 0.3);
      earsWeight = headWeight;
    } else {
      // Done, paw and head back
      reachU = 0;
      headWeight = 0;
      earsWeight = 0;
    }
  } else {
    // Full motion timeline from design
    if (batT < 0.35) {
      // Phase 1: head/ears ready
      const p = batT / 0.35;
      headWeight = smooth(p);
      earsWeight = smooth(p);
    } else if (batT < 0.85) {
      // Phase 2: reach and first bat (0.5 s)
      const p = (batT - 0.35) / 0.5;
      reachU = smooth(p);
      headWeight = 1;
      earsWeight = 1;
    } else if (batT < 1.15) {
      // Phase 2b: retract (0.3 s)
      const p = (batT - 0.85) / 0.3;
      reachU = 1 - smooth(p);
      headWeight = 1;
      earsWeight = 1;
    } else if (batT < 1.6) {
      // Phase 3: possible second bat (0.5 s window, fires 6 in 10)
      const ev = eventValues()[1]; // event's second random value (0..1)
      if (ev < 0.6) {
        const p = (batT - 1.1) / 0.5;
        // Small second bat: reach briefly to 0.9 rad
        reachU = Math.sin(Math.PI * p) * 0.6;
      }
      headWeight = Math.max(0, 1 - (batT - 1.1) / 0.5);
      earsWeight = headWeight;
    } else {
      // Phase 4: settle
      reachU = 0;
      const p = Math.max(0, (2.5 - batT) / 0.9);
      headWeight = smooth(p);
      earsWeight = smooth(p);
    }
  }

  // Apply paw rotation: leg 0 forward (x-axis positive is forward).
  const leg = parts.legs[0];
  leg.rotation.x -= lerp(PAW_BAT.reachMin, PAW_BAT.reachMax, reachU) * awake;

  // Head turn toward dangler.
  const headYaw = yawToDangler(catX, catZ, nearestD.x, nearestD.z, catYaw);
  const headTurnAmount = Math.sign(headYaw) * Math.min(Math.abs(headYaw), PAW_BAT.headTurn);
  turnHeadInPlace(cat, parts.head, 0, headTurnAmount * headWeight * awake, 0);

  // Ears forward.
  const earForward = PAW_BAT.earForward * earsWeight * awake;
  if (earForward > 0 || ud.earShare?.forward) {
    if (!ud.earShare) ud.earShare = { x: 0, y: 0, forward: 0 };
    ud.earShare.forward = earForward;
  }
}
