// What the Canal Lock story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Tansy is who calls. No arrows in the world: the shared marks only.
import { BEAT, CRANK, WINDLASS, BEAM, TOP, LANTERNS, BOWL } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, tansy: { x: number, z: number }, holding: string | null, crankOut: boolean, wound: boolean, beamed: boolean, lit: readonly boolean[] }} n what the story is doing now
 * @returns {Cue | null}
 */
export function canallockCue(n) {
  const caller = { x: n.tansy.x, z: n.tansy.z };
  if (n.beat === BEAT.CRANK) {
    if (n.holding === 'crank') return { key: '1.windlass', goal: WINDLASS, caller, cueText: 'The windlass post by the lock' };
    return { key: '1.crank', goal: CRANK, caller, take: n.crankOut ? [{ x: CRANK.x, z: CRANK.z, id: 'crank' }] : null, cueText: 'A red crank in the reeds by the boat' };
  }
  if (n.beat === BEAT.TURN) return n.wound ? { key: '2.beam', goal: BEAM, caller, cueText: 'The beam post at the lower gate' } : { key: '2.windlass', goal: WINDLASS, caller, cueText: 'The windlass post' };
  if (n.beat === BEAT.UP) return { key: '3.top', goal: TOP, caller, cueText: 'Up the stone steps, to the top of the lock' };
  if (n.beat === BEAT.TOP) {
    const left = LANTERNS.filter((_, i) => !n.lit[i]);
    return left.length ? { key: `4.lanterns.${left.length}`, goal: left[0], caller, take: left, n: n.lit.filter(Boolean).length, cueText: 'The lanterns along the towpath' } : { key: '4.bowl', goal: BOWL, caller, cueText: 'Tansy\'s supper bowl by the cottage' };
  }
  return null; // (the lanterns glow: she only watches)
}
