// What the Night Market story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Kumquat is who calls. No arrows in the world: the shared marks only.
import { STAIRS } from '../../world/nightmarketplan.js';
import { BEAT, CRATE, BASKET, BELL_HID, GRATE } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, kumquat: { x: number, z: number }, holding: string | null, bellOut: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function nightmarketCue(n) {
  const caller = { x: n.kumquat.x, z: n.kumquat.z };
  if (n.beat === BEAT.CRATE) return { key: '1.crate', goal: CRATE, caller, cueText: 'Look in the crate under the first noodle stall' };
  if (n.beat === BEAT.ROOF) return { key: '2.roof', goal: BASKET, via: { x: STAIRS.x, z: STAIRS.z }, caller, cueText: 'Walk up the iron stairs to the roof. The washing basket is at the top' };
  if (n.beat === BEAT.TANK) return { key: '3.tank', goal: BELL_HID, caller, cueText: 'Find the bell behind the middle water tank, up on the roof' };
  if (n.beat === BEAT.HOME) {
    if (n.holding === 'bell') return { key: '4.kumquat', goal: { x: n.kumquat.x, z: n.kumquat.z }, caller, cueText: 'Carry the bell to Kumquat, by the lantern tree' };
    return { key: '4.grate', goal: GRATE, caller, take: n.bellOut ? [{ x: GRATE.x, z: GRATE.z, id: 'bell' }] : null, cueText: 'Pick up the bell at the gutter grate in the Lantern Square' };
  }
  return null; // (the market glows: she only watches)
}
