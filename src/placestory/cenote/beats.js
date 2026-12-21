// THE BELL HAS NO ROPE (Cenote Pueblo's story, design section 5; the beats and where each thing stands, as plain data and pure functions: no THREE, no clock, no saved field: the story lives for one walk).
// Nobody speaks and nobody chases: Miel, the old honey-coloured village cat, points (her bubble: a cord, a hook, a handle, a bell), hums and nods. The beats, in order, any pace, always ending well:
//   1 MEET   say hello to Miel at the bell post      2 CORD   the sleeping dog's cord lies by the blue door: carry it up and hang it on the post      3 HOOK   the iron hook by the iguana wall: carry it up and hang it
//   4 HANDLE the wooden handle floats in the wade band of the pool: carry it up the lane      5 RING   hang it on the cord: the bell rings once, plain and clear      6 TOLD   the bell keeps its cord and rings again whenever she presses
import { CENOTE_SPAWN, DOORWAY_WALL, IGUANA_WALL, PLAZA, CENOTE_WATER } from '../../world/cenoteplan.js';

export const BEAT = Object.freeze({ MEET: 1, CORD: 2, HOOK: 3, HANDLE: 4, RING: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (a walk can never stall)
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place
export const RING_S = 2.6; // seconds the sound rings take to fade (reduced motion: one still ring for as long)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const POST = pt(PLAZA.x + 3, PLAZA.z - 2); // the bell post (cenotestageb.js drawPlaza): a solid post of 0.4 m, the bell hangs from its arm
export const MIEL = pt(PLAZA.x + 1.4, PLAZA.z - 0.9); // Miel sits on the paving a few steps from the post, on the lane side
export const GREET_REACH = 2.6;
export const POST_REACH = 3.2; // a thing is hung from within this of the post (the post itself is solid)
export const DOG_NEAR = 5; // metres: the dog lifts her head and the cord is free (the life's own dog, cenotelifeplan.js, never moves)
export const CORD_AT = pt(DOORWAY_WALL.x + 2.9, DOORWAY_WALL.z + 1.9); // the coil of cord beside the step the dog sleeps on, on the lane side
export const HOOK_AT = pt(IGUANA_WALL.x + IGUANA_WALL.len / 2 + 1.9, IGUANA_WALL.z + 0.8); // the iron hook at the iguana wall's far (east) end, on the ground by its foot
export const HANDLE_AT = pt(CENOTE_WATER.x + 4.3, CENOTE_WATER.z - 4.4); // the handle floats in the wade band (r 6.2, the band is r 5 to 8), never in the deep
export const OUT_AT = pt(POST.x - 2.4, POST.z + 3.4); // where a nudge sets a thing down if no walk fetched it: just below the post
export const SPOTS = Object.freeze({ SPAWN: CENOTE_SPAWN, POST, MIEL, CORD: CORD_AT, HOOK: HOOK_AT, HANDLE: HANDLE_AT, OUT: OUT_AT });

/** The item she must carry in this beat (the host's id), or null. */
export const ITEM_OF = Object.freeze({ [BEAT.CORD]: 'cord', [BEAT.HOOK]: 'hook', [BEAT.HANDLE]: 'handle', [BEAT.RING]: 'handle' });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, corded: boolean, hooked: boolean, taken: boolean, rung: boolean }} */ d) {
  if (beat === BEAT.MEET && d.met) return BEAT.CORD;
  if (beat === BEAT.CORD && d.corded) return BEAT.HOOK;
  if (beat === BEAT.HOOK && d.hooked) return BEAT.HANDLE;
  if (beat === BEAT.HANDLE && d.taken) return BEAT.RING;
  if (beat === BEAT.RING && d.rung) return BEAT.TOLD;
  return beat;
}
