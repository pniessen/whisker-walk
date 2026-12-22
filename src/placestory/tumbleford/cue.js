// What the Jammed Windmill wants of her, for the cue marks (placestory/cuestory.js): the goal is where she goes next, the one who calls is the animal who points. No arrows in the world: the shared marks only (the
// camera's look at the next goal, the light pillar after a wait, the call rings, the paw trail), used the way the Hollow uses them (docs/superpowers/specs/2026-12-08-cue-language-design.md).
import { BEAT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/** What each step's mark says (a few plain words under the camera's look). */
const TEXT = Object.freeze(/** @type {Record<number, string>} */ ({
  [BEAT.MEET]: 'Saffron, on the Milk Bar porch', [BEAT.CORRAL]: 'Chaparral, at the corral gate', [BEAT.TRAIL]: 'The windmill, with Chaparral',
  [BEAT.JAM]: 'The stuck tumbleweed', [BEAT.HOME]: 'Saffron’s porch', [BEAT.WATCH]: 'The porch, beside Saffron',
}));

/**
 * @param {{ beat: number, goal: { x: number, z: number } | null, caller: { x: number, z: number } | null, n: number }} s what the story is doing now
 * @returns {Cue | null}
 */
export function tumblefordCue(s) {
  if (s.beat >= BEAT.TOLD || !s.goal) return null; // (the end: she only watches)
  return { key: String(s.beat), goal: { x: s.goal.x, z: s.goal.z }, caller: s.caller ? { x: s.caller.x, z: s.caller.z } : null, n: s.n, cueText: TEXT[s.beat] ?? null };
}
