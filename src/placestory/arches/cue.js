// What the Arches story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Rusk is who calls. No arrows in the world: the shared marks only.
import { BEAT, RAMP, FAR_SIDE, WINDOW_LOOK, ROCK_SHADE, POOLS, FRAME_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

// way-points on the bare slickrock path (no rock stands on it): the flats' bend, the fin maze's west side and north end, the bowl's rim
const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
const FLATS = at(-22, 12), MAZE_W = at(0, 16), MAZE_N = at(0, -12), BOWL_RIM = at(26, -24);

/**
 * @param {{ beat: number, rusk: { x: number, z: number }, sat: number[] }} n what the story is doing now (`sat`: the pools she has sat by, by index)
 * @returns {Cue | null}
 */
export function archesCue(n) {
  const caller = { x: n.rusk.x, z: n.rusk.z };
  if (n.beat === BEAT.LAND) return { key: '1.ramp', goal: RAMP, caller, via: [FLATS, MAZE_W, MAZE_N], cueText: 'Follow the pin along the bare red path to the first fin\'s ramp, where the bighorn lamb waits' };
  if (n.beat === BEAT.FINS) return { key: '2.fins', goal: FAR_SIDE, caller, cueText: 'Cross the fins to their far side, up and over or through the slots, and follow the pin' };
  if (n.beat === BEAT.WINDOW) return { key: '3.window', goal: WINDOW_LOOK, caller, cueText: 'Walk to the little stone window at the west end of the fins, where the wren sings, and press E to look in' };
  if (n.beat === BEAT.WAIT) return { key: '4.rock', goal: ROCK_SHADE, caller, cueText: 'Walk to the shade at the foot of the Balanced Rock, and press E to sit and wait for rain' };
  if (n.beat === BEAT.POOLS) {
    const i = POOLS.findIndex((_, k) => !n.sat.includes(k));
    if (i >= 0) return { key: `5.pool${i}`, goal: POOLS[i], caller, via: FLATS, cueText: 'Go round the rocks by the bare path to a pool in the flats, and press E to sit by it' };
  }
  if (n.beat === BEAT.FRAME) return { key: '6.frame', goal: FRAME_AT, caller, via: BOWL_RIM, cueText: 'Follow the pin to the worn stone on the bowl\'s east rim, facing the arch, and press E to sit on it' };
  return null; // (the sun frames the arch: she only watches)
}
