// What the beat of Momo and the Cold Beacons wants of her, for the cue marks (?cues=1; placestory/cuestory.js) and for a nudge: the goal is where she goes next, and Momo (or the magpie) is who calls.
import * as L from '../../world/greatwalllifeplan.js';
import { MOMO_HOME, RIDGE_END, MAGPIE_SPOTS } from './spots.js';
import { BEAT } from './rules.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/** The first beacon not yet lit (its platform is the goal), or null. @param {boolean[]} lit */
export const nextBeacon = (lit) => { const i = lit.findIndex((on) => !on); return i < 0 ? null : { i, ...L.beaconAt(i) }; };

/** @param {{ beat: number, lit?: boolean[], perch?: number }} n @returns {Cue | null} */
export function greatwallCue({ beat, lit = [false, false, false], perch = 0 }) {
  if (beat === BEAT.MEET) return { key: 'greatwall-momo', cueText: 'Walk to Momo, the cat by the Gate at the foot of the wall, and say hello', goal: at(MOMO_HOME), caller: at(MOMO_HOME), beat: false };
  if (beat === BEAT.LIGHT) { const b = nextBeacon(lit); return b ? { key: `greatwall-beacon-${b.i}`, cueText: 'Walk to the next cold beacon, climb the stair of its tower and light it on top', goal: { x: b.x, z: b.z, level: b.y }, caller: at(MOMO_HOME), beat: false } : null; }
  if (beat === BEAT.FOLLOW) { const s = MAGPIE_SPOTS[Math.min(perch, MAGPIE_SPOTS.length - 1)]; return { key: 'greatwall-magpie', cueText: 'Follow the magpie, hop by hop, along the shoulder to the end of the ridge', goal: at(perch >= MAGPIE_SPOTS.length - 1 ? RIDGE_END : s), caller: at(s), beat: false }; }
  return null;
}
