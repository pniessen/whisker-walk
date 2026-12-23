// What the beat of Glim's Light wants of her, for the cue marks (?cues=1; placestory/cuestory.js) and for a nudge: the goal is where she goes next, and Glim is who calls.
import { LANTERN, GLIM_AT, REED_SPARK, SMALL_LANTERNS, PAD_RING } from './spots.js';
import { BEAT } from './rules.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ beat: number, held: boolean, lit: number, left: readonly number[] }} Facts `left`: the pads that still hold a spark */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/** @param {Facts} f @returns {Cue | null} */
export function lakefenCue({ beat, held, lit, left }) {
  if (beat === BEAT.CALL) return { key: 'lakefen-call', goal: at(LANTERN), caller: at(GLIM_AT), beat: false, cueText: 'Meow softly by Glim’s big lantern, at the end of the boardwalk' };
  if (beat === BEAT.ANSWER) return { key: 'lakefen-answer', goal: at(REED_SPARK), beat: false, cueText: 'Watch for the little spark winking out in the reeds' };
  if (beat === BEAT.FETCH) return held ? { key: 'lakefen-bring', goal: at(LANTERN), caller: at(GLIM_AT), cueText: 'Carry the spark to Glim’s big lantern, at the end of the boardwalk' } : { key: 'lakefen-reed', goal: at(REED_SPARK), take: [at(REED_SPARK)], cueText: 'Pick up the little spark glowing on a reed, near the boardwalk' };
  if (beat === BEAT.PADS && lit < SMALL_LANTERNS.length) {
    if (held) return { key: `lakefen-lantern${lit}`, goal: at(SMALL_LANTERNS[lit]), n: lit, cueText: 'Take the spark to the next little lantern along the boardwalk' };
    const pads = left.map((i) => at(PAD_RING[i]));
    return pads.length ? { key: `lakefen-pad${lit}`, goal: pads[0], take: pads, n: lit, cueText: 'Fetch a spark from a lily pad in the east pool' } : null;
  }
  return null;
}
