// What the polder story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Wiek is who calls. No arrows in the world: the shared marks only.
import { BEAT, ROPE, WHEEL, TWIGS, NEST_FOOT, BENCH } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, wiek: { x: number, z: number }, holding: string | null, twigsOut: boolean, sat: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function polderCue(n) {
  const caller = { x: n.wiek.x, z: n.wiek.z };
  if (n.beat === BEAT.ROPE) return { key: '1.rope', goal: ROPE, caller, cueText: 'The brake rope by the mill door' };
  if (n.beat === BEAT.WIND) return { key: '2.wheel', goal: WHEEL, caller, cueText: 'The winch wheel by the mill' };
  if (n.beat === BEAT.NEST) {
    if (n.holding === 'twigs') return { key: '3.pole', goal: NEST_FOOT, caller, cueText: 'The stork pole by the barn' };
    return { key: '3.twigs', goal: TWIGS, caller, take: n.twigsOut ? [{ x: TWIGS.x, z: TWIGS.z, id: 'twigs' }] : null, cueText: 'A wheel of twigs at the north landing' };
  }
  if (n.beat === BEAT.STORKS && !n.sat) return { key: '4.bench', goal: BENCH, caller, cueText: 'The bench on the dyke, beside Wiek' };
  return null; // (the storks are coming: she only watches)
}
