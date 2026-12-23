// Where Did the Herd Go? (spec section 5): the beats, the reaches and the spots, pure. Four stages, taken in one walk because nothing is stored; each may be taken at any pace and nothing times out.
import { FAR, FELT_AT } from './farplaces.js';

export const BEAT = Object.freeze({
  HELLO: 0, // Felt at the tent
  DUST: 1, // walk to the dust, and the herd
  CRANES: 2, // follow the cranes to the spring
  SIT: 3, // sit by the spring: the cranes land, a foal drinks
  RISE: 4, // up the broad rise beside the cairn
  TOP: 5, // look around, then sit until Felt's call
  HOME: 6, // home with the sun on the right
  DONE: 7,
});

export const HELLO_REACH = 3.8, SIT_REACH = 5;
export const LAND_S = 4, FOAL_S = 9, CALL_WAIT_S = 5;
/** The top is a place to stand, not one stone. */
export const TOP_REACH = FAR.rise.r;
export const CRANE_FROM = Object.freeze({ x: 186, z: 122 }), CRANE_LEAD = 16, CRANE_MPS = 9, CRANE_H = 4; // (low enough to stay in the frame on a phone while she follows)
/** Where the three cranes stand once they are down: round the spring's edge. */
export const CRANE_STANDS = Object.freeze([{ x: 250.6, z: 191.4 }, { x: 257.6, z: 193.6 }, { x: 253.6, z: 196.6 }]);
export const FOAL_PATH = Object.freeze({ from: { x: 266, z: 185 }, water: { x: 257.3, z: 190.6 } });

const forward = (() => { const dx = FELT_AT.x - FAR.rise.x, dz = FELT_AT.z - FAR.rise.z, l = Math.hypot(dx, dz); return { x: dx / l, z: dz / l }; })();
/** The low sun: ahead and to the right of the way home from the rise. */
export const SUN_DIR = Object.freeze((() => { const x = forward.x - forward.z * 0.27, z = forward.z + forward.x * 0.27, l = Math.hypot(x, z); return { x: x / l, z: z / l }; })());
export const SUN_M = 130, SUN_H = 17;

/**
 * The beat that follows, given what has happened.
 * @param {number} beat
 * @param {{ hello: boolean, atHerd: boolean, atSpring: boolean, drank: boolean, atTop: boolean, called: boolean, home: boolean }} f
 */
export function beatAfter(beat, f) {
  const done = [f.hello, f.atHerd, f.atSpring, f.drank, f.atTop, f.called, f.home, false];
  return done[beat] ? beat + 1 : beat;
}

/** The story's three jobs, as far as this beat has them. */
export const jobsDone = (/** @type {number} */ beat) => ({ dust: beat >= BEAT.CRANES, cranes: beat >= BEAT.RISE, home: beat >= BEAT.DONE });
