// What the First Water wants of her, for the cue marks (placestory/cuestory.js): the goal is the next place, the one who calls is the animal who points. No arrows in the world: the shared marks only (the camera's look
// at the next goal, the light pillar after a wait, the call rings, the paw trail), used the way the Hollow uses them (docs/superpowers/specs/2026-12-08-cue-language-design.md).
import { BEAT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/** What each step's mark says (a few plain words under the camera's look). */
const TEXT = Object.freeze(/** @type {Record<number, string>} */ ({
  [BEAT.MEET]: 'Mosey, in the juniper shade', [BEAT.TO_POOL]: 'The rock pool, with Mosey', [BEAT.EMPTY]: 'The dry rock pool', [BEAT.SKITTER]: 'Skitter, running up the road', [BEAT.SHELTER]: 'The juniper shade',
  [BEAT.RAIN]: 'The juniper shade', [BEAT.BOW]: 'The rainbow', [BEAT.RUN]: 'The top of the wash', [BEAT.SPLASH]: 'The full pool', [BEAT.GAP]: 'The Gap, through the long shadows', [BEAT.RUSK]: 'Rusk, by the cairn',
  [BEAT.WREN]: 'The singing wren', [BEAT.PEEK]: 'The little stone window', [BEAT.POTHOLE]: 'The full potholes', [BEAT.FRAME]: 'The worn stone by the big arch', [BEAT.SUN]: 'The worn stone by the big arch',
}));

const NAME = Object.freeze(/** @type {Record<string, string>} */ ({ mosey: 'Mosey', skitter: 'Skitter', rusk: 'Rusk' }));

/**
 * @param {{ beat: number, waiting?: boolean, guide?: string, goal: { x: number, z: number } | null, caller: { x: number, z: number } | null, n: number }} s what the story is doing now
 * @returns {Cue | null}
 */
export function redrockCue(s) {
  if (s.beat >= BEAT.TOLD || !s.goal) return null; // (the end: she only watches the stars)
  return { key: String(s.beat), goal: { x: s.goal.x, z: s.goal.z }, caller: s.caller ? { x: s.caller.x, z: s.caller.z } : null, n: s.n, cueText: s.waiting ? `${NAME[s.guide ?? ''] ?? 'Your guide'} is waiting for you` : (TEXT[s.beat] ?? null) };
}
