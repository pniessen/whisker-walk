// What the Lantern Walk wants of her, for the cue marks (placestory/cuestory.js): the goal is the next dark lantern, Brine is who calls. No arrows in the world: the shared marks only (the camera's look at the next goal,
// the light pillar after a wait, the call rings, the paw trail), used the way the Hollow uses them (docs/superpowers/specs/2026-12-08-cue-language-design.md).
import { BEAT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/** Where the next dark lantern stands, in plain words (the plan's places: the Landing's sand, the Long Walk, the Heron Bend, the Fork and its low or high path, the Stilt Hut at the far end). */
export function lanternWords(/** @type {number} */ beat, /** @type {{ x: number, z: number }} */ goal) {
  if (beat === BEAT.DARK) return goal.x < -45 ? 'The dark lantern on the sand at the Landing, where you began' : 'The dark lantern on the first planks of the Long Walk';
  if (beat === BEAT.HOP) return 'The dark lantern on the Heron Bend platform, past the broken planks';
  if (beat === BEAT.FORK) return 'The dark lantern at the Fork, where the planks split in two';
  if (beat === BEAT.LOW) return goal.x > 30 ? 'The dark lantern at the end of the little low path, beside the Fork' : 'The dark lantern on the high path of planks, beside the Fork';
  if (beat === BEAT.HUT) return 'The last dark lantern, at the Stilt Hut at the far end of the walk';
  return 'A dark lantern';
}

/**
 * @param {{ beat: number, brine: { x: number, z: number }, goal: { x: number, z: number } | null, lit: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function mangroveCue(n) {
  if (n.beat >= BEAT.TOLD || !n.goal) return null; // (the finale: she only watches)
  const text = lanternWords(n.beat, n.goal);
  return { key: `${n.beat}.${n.lit}`, goal: { x: n.goal.x, z: n.goal.z }, caller: { x: n.brine.x, z: n.brine.z }, n: n.lit, cueText: text };
}
