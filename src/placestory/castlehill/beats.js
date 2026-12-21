// CASTLE HILL's story "The Supper Bell" (design docs/superpowers/specs/2026-12-10-castle-hill-design.md section 6): the beats and their numbers. Pure: no THREE, no clock, no random number.
// Three steps of the spec, each cut into small presses; no waiting and no danger; nothing is saved (walk-scoped: the reserved id's record stays empty), so the story plays again on every walk.
//   Step 1  Over the Bridge   1 say hello to Merlon, who points at the tall tower   2 sit in the Gate nook and look back the way she came
//   Step 2  A Fair Swap       3 sit in the Lookout nook and spot the jackdaws' corner   4 take the gardener's old ball of twine   5 swap it at the nest for the end of the rope
//   Step 3  Supper            6 carry the rope up the Bell Tower and ring   (the end: jackdaws wheel, saucers by the well)

export const BEAT = Object.freeze({ HELLO: 1, GATE: 2, LOOKOUT: 3, TWINE: 4, SWAP: 5, BELL: 6, TOLD: 7 });
export const NUDGE_S = 90; // seconds with no step forward: the story takes the next one itself, so no walk can stall
export const WHEEL_S = 8; // the jackdaws' one ring round the castle
export const CHIME_GAP = 0.7; // seconds between the three notes of the bell's ring
export const SAUCER_S = 3; // the saucers by the well fade in
export const HELLO_REACH = 3.6;
export const NOOK_REACH = 1.6; // metres from a nook's middle, and no more than NOOK_BELOW under its floor
export const NOOK_BELOW = 1.2;
export const NEST_REACH = 3.2;
export const BELL_REACH = 2.4;
export const TWINE_REACH = 2;

/** @param {number} beat @param {{ greeted: boolean, gate: boolean, lookout: boolean, twine: boolean, swapped: boolean, rung: boolean }} done */
export function beatAfter(beat, done) {
  if (beat === BEAT.HELLO && done.greeted) return BEAT.GATE;
  if (beat === BEAT.GATE && done.gate) return BEAT.LOOKOUT;
  if (beat === BEAT.LOOKOUT && done.lookout) return BEAT.TWINE;
  if (beat === BEAT.TWINE && done.twine) return BEAT.SWAP;
  if (beat === BEAT.SWAP && done.swapped) return BEAT.BELL;
  if (beat === BEAT.BELL && done.rung) return BEAT.TOLD;
  return beat;
}

/** 0..1 after `t` of `s` seconds (reduced motion: straight to the end once begun). */
export const ramp = (/** @type {number} */ t, /** @type {number} */ s, /** @type {boolean} */ reduced) => (reduced ? (t > 0 ? 1 : 0) : Math.min(1, Math.max(0, t / s)));

/** True when she stands in a nook: within NOOK_REACH of its middle, at its height (not on the yard far below it). */
export function inNook(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {{ x: number, z: number, floorY: number }} */ nook) {
  return Math.hypot(cat.x - nook.x, cat.z - nook.z) <= NOOK_REACH && cat.y >= nook.floorY - NOOK_BELOW;
}

/** Jackdaw `i` of `n` on its one ring round `c` (radius r, height h), k of the way (0..1): start spread round the ring, an even lap, a small bob. */
export function wheelAt(/** @type {{ x: number, z: number }} */ c, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ i, /** @type {number} */ n, /** @type {number} */ k) {
  const a = (i / n + k) * Math.PI * 2;
  return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, y: h + Math.sin(a * 3 + i) * 0.5, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
}
