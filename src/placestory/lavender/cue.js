// What the Lavender story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the apprentice or the lead bee is who calls. No arrows in the world: the shared marks only.
import { BEAT, BASKET, RACK, ROW, VIEW, HOLLOW } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, apprentice: { x: number, z: number }, bee: { x: number, z: number, i: number }, holding: string | null, bunchAt: { x: number, z: number } | null, sitting: boolean, stops: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function lavenderCue(n) {
  const apprentice = { x: n.apprentice.x, z: n.apprentice.z };
  if (n.beat === BEAT.BUNCH) {
    if (n.holding === 'bunch') return { key: '1.rack', goal: RACK, caller: apprentice, cueText: 'Carry the bunch to the drying racks in the barn' };
    const at = n.bunchAt ?? BASKET;
    return { key: '1.bunch', goal: at, caller: apprentice, take: [{ x: at.x, z: at.z, id: 'bunch' }], cueText: 'Pick up a cut bunch from the picker\'s basket' };
  }
  const bee = { x: n.bee.x, z: n.bee.z };
  if (n.beat === BEAT.BEES) return n.bee.i >= n.stops - 1 ? { key: '2.hollow', goal: HOLLOW, caller: bee, cueText: 'Walk on to the hollow olive tree by the hive, far in the west' } : { key: `2.bee.${n.bee.i}`, goal: bee, caller: bee, cueText: 'Follow the lead bee west along the rows, and wait at each bend' };
  if (n.beat === BEAT.SIT) return { key: n.sitting ? '3.sitting' : '3.row', goal: ROW, caller: bee, cueText: 'Go to the marked row and sit still on it' };
  if (n.beat === BEAT.BENCH) return { key: '4.bench', goal: VIEW, via: { x: 8, z: -12 }, caller: apprentice, cueText: 'Climb the ramp by the cart track to the top terrace, and sit on the view bench' };
  return null; // (the afternoon is told: she only watches)
}
