// The Steppe story's cue (docs/superpowers/specs/2026-12-08-cue-language-design.md): one open step, where it is, and the one line that says what to do. Pure.
import { BEAT } from './beats.js';
import { FAR, FELT_AT, wayTo } from './farplaces.js';

/** @typedef {{ x: number, z: number }} Pt */
const FORD_LINE = 'Cross the river on the stepping stones';

/** @param {{ beat: number, cat: Pt, sat: boolean, looked: boolean, listening: boolean }} s */
export function steppeCue(s) {
  const to = (/** @type {Pt} */ goal, /** @type {string} */ key, /** @type {string} */ text, extra = {}) => {
    const w = wayTo(s.cat, goal);
    return { key, goal: { x: w.x, z: w.z }, cueText: w.ford ? FORD_LINE : text, ...extra };
  };
  switch (s.beat) {
    case BEAT.HELLO: return to(FELT_AT, 'hello', 'Go to Felt, by the tent', { caller: FELT_AT });
    case BEAT.DUST: return to(FAR.herd, 'dust', 'Walk to the dust and find the herd');
    case BEAT.CRANES: return to(FAR.spring, 'cranes', 'Follow the cranes');
    case BEAT.SIT: return to(FAR.spring, 'sit', s.sat ? 'Stay and watch the spring' : 'Sit on the flat stone by the spring');
    case BEAT.RISE: return to(FAR.rise, 'rise', 'Climb the wide rise by the stacked stones');
    case BEAT.TOP: return to(FAR.rise, s.looked ? 'listen' : 'look', s.listening ? 'Listen for Felt' : s.looked ? 'Sit and listen' : 'Look all around');
    case BEAT.HOME: return to(FELT_AT, 'home', 'Walk home to the lit tent, the sun on your right', { caller: FELT_AT });
    default: return null;
  }
}
