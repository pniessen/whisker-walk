// HOW A CAT STARTS AND STOPS A WALK (cat gait, round 2 item 5; 2026-12-09). Look only.
//
// A real cat pushes off with its weight forward: the shoulders drop and the head dips for the
// first step. On the last step it rocks back on its haunches and braces on the fore legs, then
// stands level. Here that is one short, damped pose layer on top of the pose animateCat wrote
// (pose() resets every drawn part next frame), the way turn.js bends the body: the group's own
// rotation.y and position (collision and people-bumping read them) and the cached body box are
// never written.
//   start  after standing at least HOLD s, the first frame of a walk: the body pitches nose-down
//          (up to START.pitch rad) and the head dips (START.head), over START.dur s, then level
//   stop   when a walk of at least HOLD s drops below BRAKE of its peak speed (or ends at once):
//          the body rocks back, nose-up (up to STOP.pitch rad), and the fore legs brace forward
//          (STOP.brace rad) over STOP.dur s, then level
// Each is one smooth bump (zero at both ends), a pure function of the event's time, so a cat
// that starts and stops every frame (a crowd cat jittering near 0.1 m/s) fires none (HOLD) and
// never builds up or flutters; the two never overlap (each is shorter than HOLD).
// Reduced motion: nothing. Crowd cats (strays, clan cats: built { simple: true }, no whiskers)
// start and stop all the time, so they get CROWD (half) of it. Cats with folds only (not Hagrid).
// A dozen numbers per cat (cat.userData.startStop), no allocation, nothing random.

import { turnHeadInPlace } from './turn.js';

export const START_STOP = Object.freeze({
  START: Object.freeze({ pitch: 0.05, head: 0.03, dur: 0.3 }), // nose-down, rad
  STOP: Object.freeze({ pitch: 0.04, brace: 0.08, dur: 0.25 }), // nose-up, rad
  HOLD: 0.3, // s a cat must have stood (or walked) before it counts as a start (or a stop)
  BRAKE: 0.5, // a stop is a drop below this share of the walk's peak speed
  MIN_PEAK: 0.6, // m/s: a walk slower than this has nothing to brake from
  CROWD: 0.5,
});

/** @typedef {{ t: number, moving: boolean, since: number, peak: number, braked: boolean, startAt: number, stopAt: number }} StartStopRecord */

// One smooth bump over u in 0..1 (peak 1 at u = 1/3: a quick push, a slower ease out), 0 outside.
const bump = (/** @type {number} */ u) => (u > 0 && u < 1 ? (27 / 4) * u * (1 - u) * (1 - u) : 0);

/**
 * Step the cat's start/stop record from its speed, then bend its drawn parts. After pose() and turnCat.
 * @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion
 */
export function startStopCat(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (!parts?.legs?.[0]?.userData.folds) return; // cats only (not Hagrid)
  const { START, STOP, HOLD, BRAKE, MIN_PEAK, CROWD } = START_STOP;
  const walking = moveSpeed > 0.1;
  /** @type {StartStopRecord} */
  let r = ud.startStop;
  const dt = r ? t - r.t : 0;
  if (!r || dt < 0 || dt > 0.25) { // new, or a clock jump (a new place, a test pose): no event
    r = ud.startStop = { t, moving: walking, since: walking ? t : t - 1, peak: walking ? moveSpeed : 0, braked: false, startAt: -1e9, stopAt: -1e9 };
  } else if (walking !== r.moving) {
    const held = t - r.since;
    if (walking && held >= HOLD) r.startAt = t;
    else if (!walking && !r.braked && r.peak >= MIN_PEAK && held >= HOLD && t - r.stopAt >= HOLD) r.stopAt = t;
    r.moving = walking; r.since = t; r.peak = walking ? moveSpeed : 0; r.braked = false;
  } else if (walking) {
    if (moveSpeed > r.peak) r.peak = moveSpeed;
    if (!r.braked && r.peak >= MIN_PEAK && moveSpeed < BRAKE * r.peak && t - r.since >= HOLD && t - r.stopAt >= HOLD) { r.stopAt = t; r.braked = true; }
  }
  r.t = t;
  if (reducedMotion || state !== 'follow') return;
  const go = bump((t - r.startAt) / START.dur), stop = bump((t - r.stopAt) / STOP.dur);
  if (go === 0 && stop === 0) return;
  const k = parts.whiskers?.length ? 1 : CROWD;
  parts.body.rotation.x += (START.pitch * go - STOP.pitch * stop) * k; // + is nose-down
  if (go) turnHeadInPlace(cat, parts.head, START.head * go * k, 0, 0);
  if (stop) { parts.legs[0].rotation.x += STOP.brace * stop * k; parts.legs[1].rotation.x += STOP.brace * stop * k; }
}
