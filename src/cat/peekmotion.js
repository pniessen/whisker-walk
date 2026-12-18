// MEERKAT PEEK (cat motion, round 1; look only; installed with the cat's life, catlife.js).
// A still cat with a glance target (moving critter or cat within 1.5-4.5m, in front) rises briefly on her hind legs,
// forepaws at her chest, ears forward. Form (b): no pitch wrapper — the body lifts, the forelegs fold up, the head lifts
// and tips back, hind legs extend. The group stays level. About 60% of full rear-up height. Fires once per 2-3 minutes.
// Never while busy, for Hagrid, or in reduced motion. The peek drops if the target changes.
//
// A pure function of (seed, glance state): two evaluations alike, two seeds differ. One record per cat (userData.peekMove).

import * as THREE from 'three';
import { slotEvent, rnd } from './idlelife.js';
import { SALTS } from './salts.js';
import { busy } from './headlife.js';

const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);

export const PEEK = Object.freeze({
  every: 150, p: 0.7, // s, probability
  dur: 2.4, rise: 0.5, hold: 1.2, // s: rise 0-0.5, hold 0.5-1.7, lower 1.7-2.4
  range: [1.5, 4.5], // m: target range
  frontCone: 0.5, // rad: |yaw| < this
  bodyLift: 0.12, headLift: 0.08, // m
  headTip: 0.5, // rad
  frontFold: 0.9, hindExtend: 0.4, // rad
});

/** @typedef {{ targetId: string | number | null, startTime: number, peekTime: number }} PeekRec */

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function peekMotion(cat, state, t, reducedMotion) {
  const ud = cat.userData;
  if (reducedMotion || ud.breed === 'hagrid' || !ud.parts?.head || !ud.parts.legs?.[0]?.userData.folds) return;

  const glance = ud.headLife;
  if (!glance?.on || !glance.target || !(glance.friend || glance.target.userData?.type === 'critter')) return;
  if (Math.abs(glance.yaw) >= PEEK.frontCone) return;

  const dist = glance.target.position ? Math.hypot(glance.target.position.x, glance.target.position.z) : Infinity;
  if (dist < PEEK.range[0] || dist > PEEK.range[1]) return;

  const s = ud.walkOf?.();
  if (!s || busy(s)) return;

  const r = /** @type {PeekRec} */ (ud.peekMove ??= { targetId: null, startTime: 0, peekTime: 0 });
  const targetId = glance.target.id;
  const seed = ud.idleSeed ??= seedOf(cat);

  // Start peek on a new target, or continue if same target
  if (r.targetId !== targetId) {
    // Different target: check if we should start a new peek
    r.targetId = targetId;
    r.startTime = t;
    r.peekTime = 0;
    // Check armed window
    const slot = slotEvent(seed, SALTS.headTilt + 1, PEEK.every, PEEK.p, [PEEK.dur, PEEK.dur], t);
    if (slot < 0) return; // not armed
  } else {
    r.peekTime = t - r.startTime;
  }

  if (r.peekTime < 0 || r.peekTime > PEEK.dur) return;

  // Draw the peek
  const { body, head, legs } = ud.parts;
  let w = 0;
  if (r.peekTime < PEEK.rise) {
    w = smooth(r.peekTime / PEEK.rise);
  } else if (r.peekTime < PEEK.rise + PEEK.hold) {
    w = 1;
  } else {
    const lowerDur = PEEK.dur - (PEEK.rise + PEEK.hold);
    w = 1 - smooth((r.peekTime - PEEK.rise - PEEK.hold) / lowerDur);
  }

  if (w > 0) {
    body.position.y += PEEK.bodyLift * w;
    head.position.y += PEEK.headLift * w;
    head.rotation.x = PEEK.headTip * w;
    legs[0].rotation.x += PEEK.frontFold * w;
    legs[1].rotation.x += PEEK.frontFold * w;
    legs[2].rotation.x -= PEEK.hindExtend * w;
    legs[3].rotation.x -= PEEK.hindExtend * w;
  }
}

/** @param {import('three').Object3D} cat */
function seedOf(cat) {
  const ud = cat.userData;
  let h = cat.id ^ (ud.blinkSeed ?? 0);
  for (const ch of String(ud.breed ?? '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h | 0;
}
