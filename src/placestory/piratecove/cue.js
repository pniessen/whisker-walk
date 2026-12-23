// What Old Marrow's Map wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the crew gull who is looking at it is who calls. No arrows in the world: the shared marks only.
import { BEAT, TABLE, X_SPOTS, X3_VIA, CALLERS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number }} n what the story is doing now
 * @returns {Cue | null}
 */
export function pirateCoveCue(n) {
  const caller = CALLERS[/** @type {keyof typeof CALLERS} */ (n.beat)] ?? null;
  if (n.beat === BEAT.MAP) return { key: '1.map', goal: { x: TABLE.x, z: TABLE.z }, caller, cueText: 'Walk up the ramp onto the ship\'s deck, and press E at the old map on the table' };
  if (n.beat === BEAT.X1) return { key: '2.x1', goal: X_SPOTS[0], caller, cueText: 'Walk to the red cross in the sand by the biggest tide pool, and press E' };
  if (n.beat === BEAT.X2) return { key: '3.x2', goal: X_SPOTS[1], caller, cueText: 'Walk up the ramp onto the ship\'s deck to the red cross by the glowing hatch, and press E' };
  if (n.beat === BEAT.X3) return { key: '4.x3', goal: X_SPOTS[2], via: X3_VIA, caller, cueText: 'Walk to the tall red pole at the foot of the boardwalk, east of the ship. Climb it, cross the rope bridge to the far rock, and press E at red cross three' };
  return null; // (the hunt is done: she only looks)
}
