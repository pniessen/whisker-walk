// THE CURIOUS HEAD TILT (cat motion, look only; part of the head's glance, headlife.js).
// Now and then, as she takes up a glance, her head tips about 15 degrees to one side, holds, and 4 times in 10 swings over
// to the other side before she looks back. It rides the glance: its weight, its end and its interruptions are the
// glance's, and only the head's roll is touched (no ears, body, legs or tail).
// Rare: a seeded slot of 150 s (p 0.8) arms a 12 s window; the first glance taken up in it carries the tilt. The slot is
// latched, so a second glance in the same window does not tilt, and two tilts are never nearer than TILT.gap.
// Reduced motion: one held tilt, no swing to the other side, slower eases (and the glance's own smaller share of it).
// A function of (seed, t, the record's few numbers); allocates nothing.
import { slotEvent, slotIndex, eventValues } from './idlelife.js';
import { SALTS } from './salts.js';

export const TILT = Object.freeze({
  every: 150, p: 0.8, window: 12, // s: the slot, its chance, the armed window in it
  gap: 120, // s at the least between two tilts (windows of neighbouring slots can nearly touch)
  roll: 0.26, // rad (15 degrees) at the peak, never more
  flip: 0.4, // the share that swings over to the other side
  ease: 0.3, easeSoft: 0.5, // s: in and out; with reduced motion
  hold: 1.2, other: 2.2, // s from the start: the first side is left; the second side is left
});
const WINDOW = [TILT.window, TILT.window];

/**
 * @typedef {{ tiltAt: number, tiltSide: number, tiltFlip: boolean, firedSlot: number, firedAt: number }} TiltRecord
 * tiltAt -Infinity: no tilt.
 */

/** A glance has just taken up its target at t: tilt with it, if this slot's window is open and unused. @param {TiltRecord} r @param {number} seed @param {number} t */
export function armTilt(r, seed, t) {
  if (slotEvent(seed, SALTS.headTilt, TILT.every, TILT.p, WINDOW, t) < 0) return;
  const slot = slotIndex(seed, SALTS.headTilt, TILT.every, t);
  if (slot === r.firedSlot || Math.abs(t - r.firedAt) < TILT.gap) return;
  const v = eventValues();
  r.firedSlot = slot;
  r.firedAt = r.tiltAt = t;
  r.tiltFlip = v[0] < TILT.flip;
  r.tiltSide = v[1] < 0.5 ? -1 : 1;
}

/** @param {number} u */
const smooth = (u) => u * u * (3 - 2 * u);

/** The head's roll (rad, + or -) the tilt adds at t, before the glance's weight. @param {TiltRecord} r @param {number} t @param {boolean} reducedMotion */
export function tiltRoll(r, t, reducedMotion) {
  const a = t - r.tiltAt, ease = reducedMotion ? TILT.easeSoft : TILT.ease;
  const flip = r.tiltFlip && !reducedMotion;
  const last = flip ? TILT.other : TILT.hold; // where the final ease back to level begins
  if (!(a > 0 && a < last + ease)) return 0;
  let k = 1;
  if (a < ease) k = smooth(a / ease);
  else if (a > last) k = smooth((last + ease - a) / ease);
  if (flip && a > TILT.hold) k *= a < TILT.hold + ease ? 1 - 2 * smooth((a - TILT.hold) / ease) : -1;
  return r.tiltSide * TILT.roll * k;
}
