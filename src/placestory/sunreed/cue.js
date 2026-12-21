// What Sunreed's story wants of her (pure; cuestory.js asks, docs/superpowers/specs/2026-12-08-cue-language-design.md). Shared marks only: Call rings from Mishmish or the mice, a Twinkle on the reed bundle,
// the Pillar and the paw trail through the help ladder. The spilled grain is the story's own scenery, not a mark of the help.
import { stageOf } from './rules.js';
import { MAT, MISHMISH, NEST, REEDS_AT, HOME, LOOKOUT, NEST_MICE } from './layout.js';

/**
 * @param {import('./rules.js').SunreedState} st
 * @param {{ holding: string | null, leading: boolean }} now what the walk is doing: the thing in her mouth, the mice following her
 * @returns {import('../cuestory.js').Cue | null}
 */
export function sunreedCue(st, now) {
  const stage = stageOf(st.step);
  if (!stage) return null;
  if (stage === 1) return { key: '1.sit', goal: MAT, caller: MISHMISH, cueText: 'Mishmish keeps the watch on the mat' };
  if (stage === 2) return { key: '2.grain', goal: NEST, caller: NEST_MICE[0], cueText: 'The trail of grain leads to a wet nest' };
  if (stage === 3) {
    if (now.holding === 'reeds') return { key: '3.corner', goal: HOME, caller: NEST_MICE[0], cueText: 'A dry corner in the grain yard' };
    return { key: '3.reeds', goal: REEDS_AT, caller: NEST_MICE[0], take: [{ x: REEDS_AT.x, z: REEDS_AT.z, id: 'reeds' }], cueText: 'Dry reeds on the jetty' };
  }
  if (!st.home) return now.leading ? { key: '4.home', goal: HOME, caller: HOME, cueText: 'The mice follow you to the dry corner' } : { key: '4.call', goal: NEST, caller: NEST_MICE[0], cueText: 'The mice are waiting by the nest' };
  return { key: '4.lookout', goal: LOOKOUT, caller: MISHMISH, cueText: 'Mishmish waits at the lookout' };
}
