// What the Highlands story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Bramble
// is who calls (the bothy's hook before she is heard of). No arrows in the world: the shared marks only.
import { phrase } from '../../clanphrases.js';
import { BEAT, HOOK, GLOW, outward, homeward } from './beats.js';

/** @typedef {{ x: number, z: number }} Pt */

/**
 * @param {{ beat: number, cat: Pt, lamb: Pt }} n what the story is doing now
 * @returns {import('../cuestory.js').Cue | null}
 */
export function highlandsCue(n) {
  const caller = { x: n.lamb.x, z: n.lamb.z };
  if (n.beat === BEAT.TAKE) return { key: '1.take', goal: HOOK, caller, cueText: phrase('highlands.cue.take') };
  if (n.beat === BEAT.LIGHT) return { key: '2.light', goal: GLOW, caller, cueText: phrase('highlands.cue.light') };
  if (n.beat === BEAT.CROSS) return { key: '3.cross', goal: outward(n.cat) ?? caller, caller, cueText: phrase('highlands.cue.cross') };
  if (n.beat === BEAT.LEAD) return { key: '4.lead', goal: homeward(n.cat), caller, cueText: phrase('highlands.cue.lead') };
  if (n.beat === BEAT.HANG) return { key: '5.hang', goal: HOOK, caller, cueText: phrase('highlands.cue.hang') };
  return null; // (she is home)
}
