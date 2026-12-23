// What the beat of Sahar and the Cracked Jar wants of her, for the cue marks (?cues=1; placestory/cuestory.js) and for a nudge: the goal is where she goes next, and Sahar is who calls.
import { SAHAR, SPRINGS, STONE, MOUND_AT, TRAIL } from './spots.js';
import { BEAT } from './rules.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const RUNS = ['west', 'mid', 'east'];
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/**
 * @param {{ beat: number, held: number, given: number, mounds: readonly string[] }} f `held`: pieces dug and not yet given; `mounds`: the dig mounds not yet searched, by run id
 * @returns {Cue | null}
 */
export function dunesCue({ beat, held, given, mounds }) {
  if (beat === BEAT.CRACK) return { key: 'dunes-prints', goal: at(SPRINGS[0]), caller: at(SAHAR), via: TRAIL.slice(0, -1).map(at), beat: false, cueText: 'Follow the small paw prints west from the tents to the water in the hollow' };
  if (beat === BEAT.SHADOW) return { key: 'dunes-shadow', goal: at(SPRINGS[1]), caller: at(SAHAR), take: [at(STONE)], via: at(STONE), beat: false, cueText: 'Walk to the tall stone on the small dune north-east of the tents, then north where its long shadow points' };
  if (beat === BEAT.STAR) return { key: 'dunes-star', goal: at(SPRINGS[2]), caller: at(SAHAR), beat: false, cueText: 'Walk towards the bright star in the sky' };
  if (beat === BEAT.MEND && given < 3) {
    if (held > 0) return { key: `dunes-give${given}`, goal: at(SAHAR), caller: at(SAHAR), n: given, cueText: 'Take the jar pieces to Sahar, by the fire' };
    const left = mounds.map((id) => at(MOUND_AT[RUNS.indexOf(id)]));
    return left.length ? { key: `dunes-dig${given}`, goal: left[0], take: left, n: given, cueText: 'Slide down a dune, then dig at the bottom for a jar piece' } : null;
  }
  return null;
}
