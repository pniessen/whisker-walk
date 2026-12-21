// What the Arches story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Rusk is who calls. No arrows in the world: the shared marks only.
import { BEAT, RAMP, FAR_SIDE, WINDOW_LOOK, ROCK_SHADE, POOLS, FRAME_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, rusk: { x: number, z: number }, sat: number[] }} n what the story is doing now (`sat`: the pools she has sat by, by index)
 * @returns {Cue | null}
 */
export function archesCue(n) {
  const caller = { x: n.rusk.x, z: n.rusk.z };
  if (n.beat === BEAT.LAND) return { key: '1.ramp', goal: RAMP, caller, cueText: 'The first fin\'s ramp, where the bighorn lamb waits' };
  if (n.beat === BEAT.FINS) return { key: '2.fins', goal: FAR_SIDE, caller, cueText: 'The far side of the fins, up and over or through the slots' };
  if (n.beat === BEAT.WINDOW) return { key: '3.window', goal: WINDOW_LOOK, caller, cueText: 'The little stone window at the west end of the fins, where the wren sings' };
  if (n.beat === BEAT.WAIT) return { key: '4.rock', goal: ROCK_SHADE, caller, cueText: 'The shade at the foot of the Balanced Rock' };
  if (n.beat === BEAT.POOLS) {
    const i = POOLS.findIndex((_, k) => !n.sat.includes(k));
    if (i >= 0) return { key: `5.pool${i}`, goal: POOLS[i], caller, cueText: 'A pool in the flats that the rain has filled' };
  }
  if (n.beat === BEAT.FRAME) return { key: '6.frame', goal: FRAME_AT, caller, cueText: 'The worn frame stone on the bowl\'s east rim, facing the arch' };
  return null; // (the sun frames the arch: she only watches)
}
