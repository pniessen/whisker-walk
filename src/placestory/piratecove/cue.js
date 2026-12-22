// What Old Marrow's Map wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the crew gull who is looking at it is who calls. No arrows in the world: the shared marks only.
import { BEAT, TABLE, X_SPOTS, CALLERS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function pirateCoveCue(n) {
  const caller = CALLERS[/** @type {keyof typeof CALLERS} */ (n.beat)] ?? null;
  if (n.beat === BEAT.MAP) return { key: '1.map', goal: { x: TABLE.x, z: TABLE.z }, caller, cueText: 'The old map, on the table on the ship\'s deck' };
  if (n.beat === BEAT.X1) return { key: '2.x1', goal: X_SPOTS[0], caller, cueText: 'Red cross number one, in the sand by the biggest tide pool' };
  if (n.beat === BEAT.X2) return { key: '3.x2', goal: X_SPOTS[1], caller, cueText: 'Red cross number two, on the ship\'s deck by the glowing hatch' };
  if (n.beat === BEAT.X3) return { key: '4.x3', goal: X_SPOTS[2], caller, cueText: 'Red cross number three, on the far rock, over the rope bridge' };
  return null; // (the hunt is done: she only looks)
}
