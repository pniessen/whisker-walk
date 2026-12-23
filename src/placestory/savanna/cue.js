// What the beat of Zuri and the Dust Storm wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Zuri (or the glow over home) is who calls.
import { ZURI_HIDES, RAMP_FOOT, HOME } from './spots.js';
import { KOPJE_TOP } from '../../world/savannaplan.js';
import { BEAT } from './rules.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

/**
 * @param {{ beat: number, stage: { state?: string, waiting?: { x: number, z: number } | null, hide?: { x: number, z: number }, atFoot?: boolean, phase?: string } }} n
 * @returns {Cue | null}
 */
export function savannaCue({ beat, stage }) {
  if (beat === BEAT.SNEAK) { const h = stage.hide ?? ZURI_HIDES[0]; return { key: 'savanna-sneak', goal: at(h), caller: at(h), beat: stage.state !== 'tumble', cueText: 'Creep up slowly on the little golden thing hiding in the grass' }; }
  if (beat === BEAT.CLIMB) return stage.atFoot ? { key: 'savanna-top', goal: at(KOPJE_TOP), cueText: 'Hop up to the top of the tall rock, and Zuri will follow' } : { key: 'savanna-foot', goal: at(RAMP_FOOT), cueText: 'Walk with Zuri to the foot of the tall rock' };
  if (beat === BEAT.STORM && stage.phase === 'storm' && stage.waiting) return { key: 'savanna-herd', goal: at(stage.waiting), beat: false, cueText: 'Walk down to the herd resting by the tall rock, so they follow you' };
  if (beat === BEAT.STORM && stage.phase === 'storm') return { key: 'savanna-home', goal: at(HOME), beat: false, cueText: 'Walk home to the herd’s bank by the watering hole, and the herd follows you' };
  return null;
}
