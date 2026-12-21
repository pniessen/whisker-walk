// What the Night Market story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Kumquat is who calls. No arrows in the world: the shared marks only.
import { BEAT, CRATE, BASKET, BELL_HID, GRATE } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, kumquat: { x: number, z: number }, holding: string | null, bellOut: boolean }} n what the story is doing now
 * @returns {Cue | null}
 */
export function nightmarketCue(n) {
  const caller = { x: n.kumquat.x, z: n.kumquat.z };
  if (n.beat === BEAT.CRATE) return { key: '1.crate', goal: CRATE, caller, cueText: 'The crate under the noodle stall' };
  if (n.beat === BEAT.ROOF) return { key: '2.roof', goal: BASKET, caller, cueText: 'The washing basket up on the roof, by the iron stairs' };
  if (n.beat === BEAT.TANK) return { key: '3.tank', goal: BELL_HID, caller, cueText: 'Behind the middle water tank on the roof' };
  if (n.beat === BEAT.HOME) {
    if (n.holding === 'bell') return { key: '4.kumquat', goal: { x: n.kumquat.x, z: n.kumquat.z }, caller, cueText: 'Kumquat, by the lantern tree' };
    return { key: '4.grate', goal: GRATE, caller, take: n.bellOut ? [{ x: GRATE.x, z: GRATE.z, id: 'bell' }] : null, cueText: 'The gutter grate in the Lantern Square' };
  }
  return null; // (the market glows: she only watches)
}
