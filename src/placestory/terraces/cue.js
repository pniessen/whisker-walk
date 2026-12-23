// What the beat of Quilla and the hiding cloud wants of her, for the cue marks (?cues=1; placestory/cuestory.js) and for a nudge: the goal is where she goes next, and Quilla is who calls.
import { BRIDGE_MID, LEDGE, HOME_GATE } from './spots.js';
import { BEAT } from './rules.js';
import { STAIRS } from '../../world/terracesplan.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
// way-points at the foot (and head) of the flights, where the stairs stand: walls and rails stand between the terraces everywhere else
const [F1, F2, F3, F4] = STAIRS;
const foot = (/** @type {{ x0: number, z0: number }} */ f) => ({ x: f.x0, z: f.z0 });
const head = (/** @type {{ x1: number, z1: number }} */ f) => ({ x: f.x1, z: f.z1 });

/** @param {{ beat: number }} n @returns {Cue | null} */
export function terracesCue({ beat }) {
  if (beat === BEAT.CALL) return { key: 'terraces-bridge', goal: at(BRIDGE_MID), caller: at(LEDGE), beat: false, via: [foot(F1), foot(F2)], cueText: 'Climb the stairs to the plank bridge on the third terrace, and stand on it' };
  if (beat === BEAT.CLIMB) return { key: 'terraces-ledge', goal: at(LEDGE), caller: at(LEDGE), beat: false, via: [foot(F3), foot(F4)], cueText: 'Cross the bridge, climb the stairs to the high terrace, and walk to the little bleat at the far end' };
  if (beat === BEAT.FOLLOW) return { key: 'terraces-pen', goal: at(HOME_GATE), via: [head(F4), foot(F4)], cueText: 'Walk Quilla down the stairs to the gate of the llama pen on the fourth terrace' };
  return null;
}
