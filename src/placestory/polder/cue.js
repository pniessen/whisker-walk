// What the polder story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Wiek is who calls. No arrows in the world: the shared marks only.
import { BEAT, ROPE, WHEEL, TWIGS, NEST_FOOT, BENCH, POLE_WAY } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, wiek: { x: number, z: number }, holding: string | null, twigsOut: boolean, sat: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function polderCue(n) {
  const caller = { x: n.wiek.x, z: n.wiek.z };
  if (n.beat === BEAT.ROPE) return { key: '1.rope', goal: ROPE, caller, cueText: 'Pull the brake rope by the mill door: press E beside it' };
  if (n.beat === BEAT.WIND) return { key: '2.wheel', goal: WHEEL, caller, cueText: 'Turn the winch wheel by the mill: press E beside it' };
  if (n.beat === BEAT.NEST) {
    if (n.holding === 'twigs') return { key: '3.pole', goal: NEST_FOOT, caller, via: POLE_WAY, cueText: 'Carry the twigs to the tall stork pole by the barn: follow the pin over the bridge, and press E at its foot' };
    return { key: '3.twigs', goal: TWIGS, caller, take: n.twigsOut ? [{ x: TWIGS.x, z: TWIGS.z, id: 'twigs' }] : null, cueText: 'Pick up the wheel of twigs under the spinning windvane: walk to it and press E' };
  }
  if (n.beat === BEAT.STORKS && !n.sat) return { key: '4.bench', goal: BENCH, caller, cueText: 'Sit on the bench by the stork pole, beside Wiek: press E there' };
  return null; // (the storks are coming: she only watches)
}
