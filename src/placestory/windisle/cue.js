// What Four Floats wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Pumice is who calls. No arrows in the world: the shared marks only.
import { BEAT, FLOAT_COUNT } from './rules.js';
import { FLOATS, BASKET } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, pumice: { x: number, z: number }, holding: string | null, lying: { id: string, x: number, z: number }[], floats: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function windisleCue(n) {
  const caller = { x: n.pumice.x, z: n.pumice.z };
  if (n.beat === BEAT.ASK) return { key: '1.pumice', goal: caller, caller, cueText: 'Pumice, at the end of the jetty' };
  if (n.beat >= BEAT.HILL && n.beat <= BEAT.COVE) {
    if (n.holding?.startsWith('float')) return { key: `${n.beat}.basket.${n.floats}`, goal: { x: BASKET.x, z: BASKET.z }, caller, n: n.floats, cueText: 'Take the cork float to the net basket by the jetty and press E' };
    const take = n.lying.length ? n.lying : [FLOATS[n.beat - BEAT.HILL]];
    return { key: `${n.beat}.float.${n.floats}`, goal: take[0], caller, take: n.lying, n: n.floats, cueText: `Pick up a cork float (E) and take it to the net basket by the jetty (${n.floats} of ${FLOAT_COUNT} there)` };
  }
  if (n.beat === BEAT.NET) return { key: '5.sit', goal: caller, caller, cueText: 'Sit beside Pumice' };
  return null; // (the end: she only watches)
}
