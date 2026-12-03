// Small shared pieces of the trial courses' data (src/trials/longleap-*.js): the hoop's size and lift, and a deep
// freeze. Pure, no imports, so the course files stay plain data in the lazy trial chunk.

/** @typedef {import('../types/trials.js').Hoop} Hoop */

// A hoop's centre floats this far over the surface under it: the race ring's height (src/race.js RING_Y; a test holds
// the two equal), so a trial hoop drawn with the race's look sits where a race ring would.
export const HOOP_LIFT = 1.1;
// Generous: the runner checks a hoop once a frame, so a long frame mid-leap must not skip it; and with the centre
// HOOP_LIFT up, her feet are still inside it within about a metre of standing under it (sqrt(1.5^2 - 1.1^2)).
export const HOOP_R = 1.5;

/**
 * A hoop over the spot (x, z) whose surface (a roof, the plateau, a rail) is at `foot`.
 * @param {number} x
 * @param {number} foot
 * @param {number} z
 * @returns {Hoop}
 */
export function hoopOver(x, foot, z) {
  return { x, y: foot + HOOP_LIFT, z, r: HOOP_R };
}

/**
 * Freezes an object and everything in it.
 * @template T
 * @param {T} o
 * @returns {T}
 */
export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}
