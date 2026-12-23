// What the beat of Quilla and the hiding cloud wants of her, for the cue marks (?cues=1; placestory/cuestory.js) and for a nudge: the goal is where she goes next, and Quilla is who calls.
import { BRIDGE_MID, LEDGE, HOME_GATE } from './spots.js';
import { BEAT } from './rules.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/** @param {{ beat: number }} n @returns {Cue | null} */
export function terracesCue({ beat }) {
  if (beat === BEAT.CALL) return { key: 'terraces-bridge', goal: at(BRIDGE_MID), caller: at(LEDGE), beat: false, cueText: 'Climb the stairs to the plank bridge on the third terrace' };
  if (beat === BEAT.CLIMB) return { key: 'terraces-ledge', goal: at(LEDGE), caller: at(LEDGE), beat: false, cueText: 'Keep climbing to the little bleat on the high terrace, at the far end' };
  if (beat === BEAT.FOLLOW) return { key: 'terraces-pen', goal: at(HOME_GATE), cueText: 'Walk Quilla down to the llama pen on the fourth terrace' };
  return null;
}
