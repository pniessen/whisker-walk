// What the Star Observatory's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js; docs/superpowers/specs/2026-12-08-cue-language-design.md): the goal is where she goes next and the owl is who calls
// (Call rings on the hut's roof). The shared marks only: the camera's look at the goal when a step opens, the head turn, the Pillar, the paw trail and a Twinkle on the thing to use. No arrows in the world.
import { BEAT, STONES, SIGHTS, MOON_SIGHT } from './beats.js';
import { LAMP_STONES } from '../../world/starobservatoryplan.js';
import { QUILL } from '../../world/starobservatorylifeplan.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const OWL = Object.freeze({ x: QUILL.x, z: QUILL.z, level: QUILL.y });

/**
 * @param {{ beat: number, lit: number, next: number, stars: number }} n what the story is doing now (stones lit, the lowest unlit stone, stars shining)
 * @returns {Cue | null}
 */
export function starobservatoryCue(n) {
  if (n.beat === BEAT.LAMPS) {
    const s = LAMP_STONES[Math.max(0, n.next)], at = { x: s.x, z: s.z };
    return { key: `1.lamps.${n.lit}`, goal: at, caller: OWL, take: [at], n: n.lit, cueText: `The next lamp stone on the path (${n.lit} of ${STONES} lit)` };
  }
  if (n.beat === BEAT.STARS) { const at = { x: SIGHTS[Math.min(n.stars, SIGHTS.length - 1)].x, z: SIGHTS[Math.min(n.stars, SIGHTS.length - 1)].z }; return { key: `2.star.${n.stars}`, goal: at, caller: OWL, take: [at], n: n.stars, cueText: `The sight stone under the next star (${n.stars} of ${SIGHTS.length})` }; }
  if (n.beat === BEAT.MOON) { const at = { x: MOON_SIGHT.x, z: MOON_SIGHT.z }; return { key: '3.moon', goal: at, caller: OWL, take: [at], cueText: 'The sight stone under the Moon' }; }
  return null; // (the Moon has answered: she only rests)
}
