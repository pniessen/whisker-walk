// What the Lantern Walk wants of her, for the cue marks (placestory/cuestory.js): the goal is the next dark lantern, Brine is who calls. No arrows in the world: the shared marks only (the camera's look at the next goal,
// the light pillar after a wait, the call rings, the paw trail), used the way the Hollow uses them (docs/superpowers/specs/2026-12-08-cue-language-design.md).
import { BEAT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, brine: { x: number, z: number }, goal: { x: number, z: number } | null, lit: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function mangroveCue(n) {
  if (n.beat >= BEAT.TOLD || !n.goal) return null; // (the finale: she only watches)
  const text = n.beat === BEAT.HOP ? 'The next dark lantern, past the broken planks' : n.beat === BEAT.LOW ? 'The low lantern' : n.beat === BEAT.HUT ? 'The lantern at the hut' : 'A dark lantern';
  return { key: `${n.beat}.${n.lit}`, goal: { x: n.goal.x, z: n.goal.z }, caller: { x: n.brine.x, z: n.brine.z }, n: n.lit, cueText: text };
}
