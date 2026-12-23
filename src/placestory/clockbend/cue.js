// What Clockbend's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, the caller is who wants her, the things to take get a Twinkle. Shared marks only.
import { BEAT } from './beats.js';
import { TUPPENCE_AT, RAVEN_AT, PERCH, FINDS, HOOK } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, tuppence: { x: number, z: number }, holding: string | null, lying: string[] }} n what the story is doing now (lying: the finds still on the pebbles)
 * @returns {Cue | null}
 */
export function clockbendCue(n) {
  if (n.beat === BEAT.HELLO) return { key: '1.hello', goal: TUPPENCE_AT, caller: n.tuppence, cueText: 'Say hello to Tuppence at the bus stop' };
  if (n.beat === BEAT.RAVEN) return { key: '2.raven', goal: RAVEN_AT, caller: RAVEN_AT, cueText: 'Ask the oldest raven at the keep to help' };
  if (n.beat === BEAT.KEY) {
    if (n.holding === 'key' || !n.lying.includes('key')) return { key: '3.carry', goal: HOOK, caller: PERCH, cueText: 'Carry the key over the footbridge, and hang it on the hook under the tower' };
    return { key: '3.finds', goal: FINDS.key, caller: PERCH, take: [{ x: FINDS.key.x, z: FINDS.key.z, id: 'key' }], cueText: 'Pick up the brass key, on the pebbles by the river wall, just below the raven: walk up to it and press E' };
  }
  if (n.beat === BEAT.HOOK) return { key: '4.hook', goal: HOOK, caller: n.tuppence, cueText: 'Hang the key on the hook under the tower' };
  return null; // (the chime, the rainbow and the end: she only watches)
}
