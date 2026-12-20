// What Dottie Finds Her Herd wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Digby (or, at the end, Dottie) is who calls. No arrows in the world: the shared marks only.
import { BEAT, PRINTS_NEEDED } from './rules.js';
import { DIG_SPOT, BONE_SPOT, GLINT } from './spots.js';
import { FRAME, TENT } from '../../world/bonebrookplan.js';
import { PRINTS, TREE, HIDE } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, holding: string | null, boneLying: boolean, prints: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function bonebrookCue(n) {
  const digby = { x: TENT.x - 2.7, z: TENT.z + 1.6 };
  if (n.beat === BEAT.SNIFF) return { key: '1.sniff', goal: { x: DIG_SPOT.x, z: DIG_SPOT.z }, caller: digby, cueText: 'The glint in the dig cliff' };
  if (n.beat === BEAT.DIG) return { key: '1.dig', goal: { x: DIG_SPOT.x, z: DIG_SPOT.z }, caller: digby, take: [{ x: GLINT.x, z: DIG_SPOT.z }], cueText: 'The heap of dust under the glint' };
  if (n.beat === BEAT.CARRY) {
    if (n.holding === 'toebone' || !n.boneLying) return { key: '1.frame', goal: { x: FRAME.x, z: FRAME.z }, caller: digby, cueText: 'The museum frame' };
    return { key: '1.bone', goal: { x: BONE_SPOT.x, z: BONE_SPOT.z }, caller: digby, take: [{ x: BONE_SPOT.x, z: BONE_SPOT.z, id: 'toebone' }], cueText: 'The toe bone' };
  }
  if (n.beat === BEAT.PRINTS) {
    const next = PRINTS[Math.min(n.prints, PRINTS_NEEDED - 1)];
    return { key: `2.prints.${n.prints}`, goal: { x: next.x, z: next.z }, caller: digby, n: n.prints, cueText: 'The big footprints' };
  }
  if (n.beat === BEAT.WAIT) return { key: '2.wait', goal: { x: TREE.x - 3.2, z: TREE.z }, caller: { x: HIDE.x, z: HIDE.z }, cueText: 'Sit still by the tree' };
  return null; // (the shadow, the step out and the end: she only watches)
}
