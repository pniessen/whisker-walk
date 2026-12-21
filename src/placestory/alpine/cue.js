// What the Alpine story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the dairy's cheesemaker is who calls. No arrows in the world: the shared marks only.
// Where the bell rings (the animal) while she looks for it; the pasture gate once the animal follows her. Nothing once the village bell has rung.
import { BEAT } from './rules.js';
import { HOME } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, animal: { x: number, z: number } | null, following: boolean, caller: { x: number, z: number } }} n what the story is doing now: the beat, the animal's spot, whether it follows her, the cheesemaker who calls
 * @returns {Cue | null}
 */
export function alpineCue(n) {
  if (n.beat === BEAT.TOLD || !n.animal) return null;
  if (n.following) return { key: `${n.beat}.home`, goal: HOME, caller: n.caller, cueText: 'The pasture gate' };
  return { key: `${n.beat}.bell`, goal: n.animal, caller: n.caller, cueText: 'The bell in the meadow' };
}
