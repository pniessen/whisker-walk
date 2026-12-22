// What Castle Hill's story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, the caller is who wants her, the things to take get a Twinkle. Shared marks only.
import { BEAT } from './beats.js';
import { MERLON_AT, GATE_AT, LOOKOUT_AT, TWINE_AT, NEST_AT, ROPE_AT, BELL_AT } from './spots.js';
import { NOOK_GATE, NOOK_LOOKOUT, BROKEN_CORNER, BELL_TOWER } from '../../world/castlehillplan.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, merlon: { x: number, z: number }, holding: string | null, lying: string[] }} n what the story is doing now (lying: the things still on the ground)
 * @returns {Cue | null}
 */
export function castlehillCue(n) {
  const gate = { ...GATE_AT, level: NOOK_GATE.floorY }, lookout = { ...LOOKOUT_AT, level: NOOK_LOOKOUT.floorY }, nest = { ...NEST_AT, level: BROKEN_CORNER.stumpY }, bell = { ...BELL_AT, level: BELL_TOWER.floorY };
  if (n.beat === BEAT.HELLO) return { key: '1.hello', goal: MERLON_AT, caller: n.merlon, cueText: 'Merlon, by the well' };
  if (n.beat === BEAT.GATE) return { key: '1.gate', goal: gate, caller: n.merlon, cueText: 'The Gate seat, up on the wall' };
  if (n.beat === BEAT.LOOKOUT) return { key: '2.lookout', goal: lookout, caller: n.merlon, cueText: 'The Lookout seat, up on the wall' };
  if (n.beat === BEAT.TWINE) return { key: '2.twine', goal: TWINE_AT, caller: n.merlon, take: [{ x: TWINE_AT.x, z: TWINE_AT.z, id: 'twine' }], cueText: 'The gardener’s ball of string, in the yard' };
  if (n.beat === BEAT.SWAP) {
    if (n.holding !== 'twine' && n.lying.includes('twine')) return { key: '2.twine', goal: TWINE_AT, caller: n.merlon, take: [{ x: TWINE_AT.x, z: TWINE_AT.z, id: 'twine' }], cueText: 'The gardener’s ball of string, in the yard' };
    return { key: '2.swap', goal: nest, caller: nest, take: [{ x: NEST_AT.x, z: NEST_AT.z, up: 0.6 }], cueText: 'The black birds’ nest, in the crumbled corner' };
  }
  if (n.beat === BEAT.BELL) {
    if (n.holding !== 'rope' && n.lying.includes('rope')) return { key: '3.rope', goal: nest, caller: n.merlon, take: [{ x: ROPE_AT.x, z: ROPE_AT.z, id: 'rope' }], cueText: 'The bell rope, in the crumbled corner' };
    return { key: '3.bell', goal: bell, caller: n.merlon, cueText: 'The bell, at the top of the Bell Tower' };
  }
  return null; // (the ring, the wheel and the end: she only watches)
}
