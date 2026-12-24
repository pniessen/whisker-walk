// What the Highlands story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Bramble
// is who calls (the bothy's hook before she is heard of). No arrows in the world: the shared marks only.
import { phrase } from '../../clanphrases.js';
import { BEAT, HOOK, GLOW, PORCH, outward, homeward } from './beats.js';

/** @typedef {{ x: number, z: number }} Pt */

/** The turns still ahead of her from `cat`, one leg at a time (`next` gives the next turn; null or `end` when none is left). */
export function waysAhead(/** @type {Pt} */ cat, /** @type {(p: Pt) => Pt | null} */ next, /** @type {Pt | null} */ end = null) {
  /** @type {Pt[]} */
  const out = [];
  let p = cat;
  for (let i = 0; i < 4; i++) {
    const w = next(p);
    if (!w || (end && w.x === end.x && w.z === end.z) || out.some((o) => o.x === w.x && o.z === w.z)) break;
    out.push(w);
    p = { x: w.x + Math.sign(w.x - p.x) * 0.4, z: w.z }; // (just past the turn, the way she was going: the next leg's rule)
  }
  return out;
}

/**
 * @param {{ beat: number, cat: Pt, lamb: Pt }} n what the story is doing now
 * @returns {import('../cuestory.js').Cue | null}
 */
export function highlandsCue(n) {
  const caller = { x: n.lamb.x, z: n.lamb.z };
  if (n.beat === BEAT.TAKE) return { key: '1.take', goal: HOOK, caller, cueText: phrase('highlands.cue.take') };
  if (n.beat === BEAT.LIGHT) return { key: '2.light', goal: GLOW, caller, cueText: phrase('highlands.cue.light') };
  // (play-test 2026-12-23: newcomers swam the loch after the marks; now they go turn by turn up the shore and over the stones, then to Bramble)
  if (n.beat === BEAT.CROSS) return { key: '3.cross', goal: caller, via: waysAhead(n.cat, outward), viaLive: true, caller, cueText: phrase('highlands.cue.cross') };
  if (n.beat === BEAT.LEAD) return { key: '4.lead', goal: PORCH, via: waysAhead(n.cat, homeward, PORCH), viaLive: true, caller: null, cueText: phrase('highlands.cue.lead') };
  if (n.beat === BEAT.HANG) return { key: '5.hang', goal: HOOK, caller, cueText: phrase('highlands.cue.hang') };
  return null; // (she is home)
}
