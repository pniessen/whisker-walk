// What the day's stage of Pocket and the Snow wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Pocket's own prints are
// the trail, so no paw trail is asked for; the goal is where she hides today, and Pocket is who calls (a thump on the snow, when asked).
import { BURROW, EARS_POND, EARS_SNOWMAN, DRIFT, HIDE_CUB, FIR } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/**
 * @param {{ no: number, stage: { found?: boolean, met?: boolean, state?: string } | null }} n
 * @returns {Cue | null}
 */
export function pocketCue({ no, stage }) {
  if (no < 0 || !stage) return null;
  if (no === 0) return { key: 'burrow', cueText: 'Go to Pocket’s burrow and say hello', goal: at(BURROW), caller: at(BURROW) };
  if (no === 1) return { key: stage.found ? 'pond-found' : 'pond', cueText: 'Look for Pocket hiding by the pond', goal: at(EARS_POND), caller: at(EARS_POND) };
  if (no === 2) return { key: 'snowman', cueText: 'Hop up the snowdrift by the snowman to look for Pocket', goal: at(DRIFT), caller: at(EARS_SNOWMAN) };
  if (no === 3) return { key: stage.met ? 'cub-met' : 'cub', cueText: 'Find the little fox cub where it hides', goal: at(HIDE_CUB), caller: at(HIDE_CUB) };
  return { key: stage.found ? 'fir-found' : 'fir', cueText: 'Look for Pocket at the foot of the Great Fir', goal: at(FIR) };
}
