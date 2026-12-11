// THE PURR YOU CAN SEE (cat motion, look only; installed with the cat's life, catlife.js).
// A purring cat's chest, belly and throat (parts.underside, which wraps all three) carry a fine, fast, very small
// vibration on top of the slow breath: PURR.freq Hz (each cat its own, from the idle life's seed, so two purring cats never
// hum in step), PURR.amp of scale (a shimmer, not a shake). Her own cat is told how much (cat.userData.purr, 0..1, set by
// game/avatar.js from rests.js purrStep: 0.4 s in, 0.8 s out). It is one scale term on the underside, multiplied into what
// the pose left, so the body, head, ears, whiskers, legs and tail are untouched. No amount (a remote, a test), reduced
// motion and Hagrid (no underside) keep today's pose. Runs in the animator's ease hook, before the chest is fitted under the head.
import { seedOf } from './idlelife.js';

export const PURR = Object.freeze({ freq: [22, 28], amp: 0.0015 });

/** The cat's own purr frequency in Hz, from its seed (22..28). @param {number} seed */
export const purrFreq = (seed) => PURR.freq[0] + (PURR.freq[1] - PURR.freq[0]) * (Math.imul(seed ^ 0x5bd1e995, 0x2545f491) >>> 0) / 4294967296;

/** @param {import('three').Object3D} cat @param {number} bt the cat's own clock @param {boolean} reducedMotion */
export function purrFlutter(cat, bt, reducedMotion) {
  const ud = cat.userData, a = ud.purr, u = ud.parts?.underside;
  if (!(a > 0) || reducedMotion || !u || ud.breed === 'hagrid') return;
  const k = 1 + PURR.amp * a * Math.sin(2 * Math.PI * purrFreq(ud.idleSeed ??= seedOf(cat)) * bt);
  u.scale.multiplyScalar(k);
}
