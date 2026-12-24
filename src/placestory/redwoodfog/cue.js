// What Redwood Fog's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the jay is who calls. No arrows in the world: the shared marks only
// (the camera's look at the goal, the Pillar, the paw trail, a Twinkle on the lantern), used as in src/placestory/hollow/cue.js.
import { BEAT, SLUGS, LANTERN_AT, HOOK_STAND, DOOR_STAND } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, holding: string | null, jay: { x: number, z: number }, wp: number, slugs: number, lastHeld: { x: number, z: number }, next?: { x: number, z: number } | null }} n what the story is doing now
 * @returns {Cue | null}
 */
export function redwoodfogCue(n) {
  const caller = { x: n.jay.x, z: n.jay.z };
  // (the goal is where the jay waits next on the trail, a fixed spot the pin can lead to; the moving bird is only the caller: play-fix 17)
  if (n.beat === BEAT.JAY) return { key: `1.jay.${n.wp}`, goal: n.next ? { x: n.next.x, z: n.next.z } : caller, caller, n: n.wp, cueText: 'Walk close behind the little blue jay: it flies on along the trail' };
  if (n.beat === BEAT.SLUGS) { const s = SLUGS[Math.min(n.slugs, SLUGS.length - 1)]; return { key: `2.slug.${n.slugs}`, goal: { x: s.x, z: s.z }, caller, n: n.slugs, cueText: `A banana slug in the ferns of the meadow where the trail forks, under the tall light (${n.slugs} of ${SLUGS.length} found)` }; }
  if (n.beat === BEAT.LANTERN) return { key: '3.lantern', goal: { x: LANTERN_AT.x, z: LANTERN_AT.z }, caller, take: [{ x: LANTERN_AT.x, z: LANTERN_AT.z, id: 'lantern' }], cueText: 'A lantern in the roots by the slug meadow, under the tall light' };
  if (n.beat === BEAT.CARRY) {
    if (n.holding === 'lantern') return { key: '4.hook', goal: { x: HOOK_STAND.x, z: HOOK_STAND.z }, caller, cueText: 'Carry the lantern along the trail, this side of the creek, to the glowing hook by the cabin door' };
    return { key: '4.again', goal: { x: n.lastHeld.x, z: n.lastHeld.z }, caller, take: [{ x: n.lastHeld.x, z: n.lastHeld.z, id: 'lantern' }], cueText: 'The lantern, where you set it down' };
  }
  if (n.beat === BEAT.DOOR) return { key: '5.door', goal: { x: DOOR_STAND.x, z: DOOR_STAND.z }, caller, cueText: 'The tree with a little green door, at the end of the side path' };
  return null; // (the end: she only watches)
}
