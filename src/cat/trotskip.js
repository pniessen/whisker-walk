// THE HAPPY TROT-SKIP (cat motion, round 2 design section 2; 2026-12-11). Look only.
//
// She has been standing and looking at a friend (cat/headlife.js: userData.greeting) and sets off toward them: for the first
// strides the back rises and rocks, the ears lean forward and the tail goes up and curls; then the ordinary trot. The set-off
// is the one cat/startstop.js records (startAt); it is not detected again here. Her own cat only (userData.walkOf), cats with
// folds only. A seeded coin and a cool-down on the game clock keep it a treat. It writes only drawn parts the pose resets next
// frame (the body's height and pitch, the head, the tail's links) and the ears' one seam (userData.earShare, idlelife.js):
// never her place, heading or speed, never a leg. Reduced motion: no hop, pitch or head, only the still ears and tail.

import { START_STOP } from './startstop.js';
import { TAIL_LIFE } from './taillife.js';
import { GAIT } from './gait.js';
import { turnHeadInPlace } from './turn.js';
import { rnd } from './idlelife.js';
import { SALTS } from './salts.js';

export const SKIP = Object.freeze({
  in: 0.25, hold: 1.2, end: 3, // strides: eased in, full, faded out
  hop: 0.026, hopVary: 0.15, // m, and each cat's share either way (never past 3 cm)
  pitch: 0.05, // rad, rocking with the stride; no more than the start lean's, so the two summed never pass it
  head: 0.05, headIn: 0.12, // rad; s to come in once the start's head dip is over
  ears: 0.12, // rad, forward
  tail: 0.6, // of the greeting carriage's shape, added to the walking tail
  p: 0.6, cool: 150, // the coin per set-off, and s of game time between two skips
  latch: 1, // s after she last looked at a friend that a set-off is still toward them
  facing: 0.8, // rad off the bearing to the friend
});

const TAU = 2 * Math.PI;
const TOP = Math.max(...TAIL_LIFE.greet);
/** @param {number} x */
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// startstop.js's own bump: how much of the start lean is on, `u` of its way through
/** @param {number} u */
const bump = (u) => (u > 0 && u < 1 ? (27 / 4) * u * (1 - u) * (1 - u) : 0);

const _shape = { k: 0, hop: 0, pitch: 0 };
/**
 * The skip's shape `v` strides after the set-off at stride phase `ph`, for one cat's seed: a pure function. `k` is its weight
 * (ears, head and tail go by it), `hop` m up, `pitch` rad. One reused object: read it at once.
 * @param {number} v @param {number} ph @param {number} seed
 */
export function skipAt(v, ph, seed) {
  const k = smooth(v / SKIP.in) * (1 - smooth((v - SKIP.hold) / (SKIP.end - SKIP.hold)));
  const high = SKIP.hop * (1 + SKIP.hopVary * (2 * rnd(seed, SALTS.trotSkip, 1) - 1));
  _shape.k = k;
  _shape.hop = high * k * Math.abs(Math.sin(ph + 0.4)) ** 1.5;
  _shape.pitch = -SKIP.pitch * k * Math.sin(ph + 0.4);
  return _shape;
}

/**
 * @typedef {{ t: number, seen: number, who: { position: import('three').Vector3 } | null, setOff: number, last: number,
 *   on: boolean, at: number, v: number, ph: number, quit: number }} SkipRecord
 */

// A new set-off (startstop.js's startAt): does this one skip? Either way the friend she looked at is used up.
/** @param {import('three').Object3D} cat @param {SkipRecord} r @param {string} state @param {number} t @param {number} at @param {number} ph */
function setOff(cat, r, state, t, at, ph) {
  r.setOff = at;
  const who = r.who, fresh = t - r.seen <= SKIP.latch;
  r.who = null;
  r.seen = -1e9;
  if (!who || !fresh || at !== t || state !== 'follow' || t - r.last < SKIP.cool) return;
  const off = Math.atan2(cat.position.x - who.position.x, cat.position.z - who.position.z) - cat.rotation.y;
  if (!(Math.abs(off - TAU * Math.round(off / TAU)) <= SKIP.facing)) return;
  if (!(rnd(cat.userData.idleSeed ?? 0, SALTS.trotSkip, Math.floor(at)) < SKIP.p)) return;
  r.on = true; r.at = at; r.last = at; r.v = 0; r.ph = ph; r.quit = Infinity;
}

// The skip is over: the ears go back to their one writer's rest.
/** @param {import('three').Object3D} cat @param {SkipRecord} r */
function end(cat, r) {
  if (!r.on) return;
  r.on = false;
  cat.userData.earShare.x = 0;
}

/** After pose(), the stride's bob, the head's and the tail's life. @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function trotSkip(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (!ud.walkOf?.() || ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds) return; // her own cat only, not Hagrid
  let r = /** @type {SkipRecord | undefined} */ (ud.trotSkip);
  if (!r) r = ud.trotSkip = { t, seen: -1e9, who: null, setOff: -1e9, last: -1e9, on: false, at: 0, v: 0, ph: 0, quit: Infinity };
  const dt = t - r.t;
  if (!(dt >= 0 && dt <= 0.25)) { end(cat, r); r.who = null; r.seen = -1e9; if (dt < 0) r.last = -1e9; } // a clock jump: nothing carries over
  r.t = t;
  if (ud.greeting && ud.headLife?.target) { r.seen = t; r.who = ud.headLife.target; }
  const ph = ud.gaitClock?.ph ?? 0, at = ud.startStop?.startAt ?? -1e9;
  if (at > -1e8 && at !== r.setOff) setOff(cat, r, state, t, at, ph);
  if (!r.on) return;
  // she stops (or does something else) inside it: it fades over the legs' own settle, and does not come back
  const going = state === 'follow' && moveSpeed > 0.1 && !ud.rideDo;
  if (!going && r.quit === Infinity) r.quit = t - dt;
  const left = 1 - smooth((t - r.quit) / GAIT.settle);
  const step = ph - r.ph; // strides are counted from the stride's own clock (gait.js), so the skip keeps pace with the legs
  if (going && step > 0 && step < Math.PI) r.v += step / TAU;
  r.ph = ph;
  if (r.v >= SKIP.end || !(left > 0)) { end(cat, r); return; }
  const s = skipAt(r.v, ph, ud.idleSeed ?? 0), k = s.k * left;
  (ud.earShare ??= { x: 0, y: 0 }).x = -SKIP.ears * k;
  const pivots = parts.tailPivots;
  for (let i = 0; i < pivots.length; i++) pivots[i].rotation.x -= SKIP.tail * k * ((TAIL_LIFE.greet[i] ?? 0) / TOP);
  if (reducedMotion || state !== 'follow') return;
  const since = t - r.at, go = bump(since / START_STOP.START.dur); // the start lean has the first 0.3 s
  parts.body.position.y += s.hop * left;
  parts.body.rotation.x += s.pitch * left * (1 - go);
  const tilt = SKIP.head * k * smooth((since - START_STOP.START.dur) / SKIP.headIn);
  if (tilt) turnHeadInPlace(cat, parts.head, -tilt, 0, 0);
}
