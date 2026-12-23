// What the Canal Lock story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Tansy is who calls. No arrows in the world: the shared marks only.
import { BEAT, CRANK, WINDLASS, BEAM, TOP, LANTERNS, BOWL } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const TOWPATH_FOOT = { x: -52, z: 6 }; // way-point: where the meadow path meets the towpath, so the pin leads north from the start and not over the water

/**
 * @param {{ beat: number, tansy: { x: number, z: number }, holding: string | null, crankOut: boolean, wound: boolean, beamed: boolean, lit: readonly boolean[] }} n what the story is doing now
 * @returns {Cue | null}
 */
export function canallockCue(n) {
  const caller = { x: n.tansy.x, z: n.tansy.z };
  if (n.beat === BEAT.CRANK) {
    if (n.holding === 'crank') return { key: '1.windlass', goal: WINDLASS, caller, cueText: 'Carry the crank east along the towpath to the windlass post by the lock, and press E' };
    return { key: '1.crank', goal: CRANK, via: TOWPATH_FOOT, caller, take: n.crankOut ? [{ x: CRANK.x, z: CRANK.z, id: 'crank' }] : null, cueText: 'Walk north up the path to the canal, then east along the towpath to the red crank in the reeds by the boat' };
  }
  if (n.beat === BEAT.TURN) return n.wound ? { key: '2.beam', goal: BEAM, caller, cueText: 'Walk to the beam post at the lower gate, just west of the lock, and press E' } : { key: '2.windlass', goal: WINDLASS, caller, cueText: 'Go back to the windlass post on the lawn by the lock, and press E to wind it' };
  if (n.beat === BEAT.UP) return { key: '3.top', goal: TOP, caller, cueText: 'Walk east along the towpath and climb the stone steps to the top of the lock' };
  if (n.beat === BEAT.TOP) {
    const left = LANTERNS.filter((_, i) => !n.lit[i]);
    return left.length ? { key: `4.lanterns.${left.length}`, goal: left[0], caller, take: left, n: n.lit.filter(Boolean).length, cueText: 'Walk east along the upper towpath, and press E at each unlit lantern' } : { key: '4.bowl', goal: BOWL, caller, cueText: 'Walk to the cottage on the east side, and press E at Tansy\'s supper bowl on its garden path' };
  }
  return null; // (the lanterns glow: she only watches)
}
