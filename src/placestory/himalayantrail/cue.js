// What the Himalayan Trail story wants of her, for the cue marks (placestory/cuestory.js; docs/superpowers/specs/2026-12-08-cue-language-design.md): the goal is where she goes next, Tufty is who calls, a thing to
// pick up gets a twinkle. No arrows in the world: the shared marks only.
import { BEAT, HELLO_VIA, FAR_END, STOVE, WOOL_LINE, ACROSS_X } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ x: number, z: number }} Pt */

/**
 * @param {{ beat: number, tufty: Pt, holding: string | null, flask: Pt | null, hanks: (Pt & { id: string })[], hung: number, across: boolean }} n what the story is doing now (flask: where it lies, null in her mouth or served; hanks: the ones lying)
 * @returns {Cue | null}
 */
export function himalayantrailCue(n) {
  const caller = { x: n.tufty.x, z: n.tufty.z };
  const flaskTake = n.flask ? [{ x: n.flask.x, z: n.flask.z, id: 'flask' }] : undefined;
  if (n.beat === BEAT.FLASK) return { key: '1.flask', goal: n.flask, caller, take: flaskTake, cueText: 'The flask of tea, by the gateway' };
  if (n.beat === BEAT.HELLO) return { key: '2.tufty', goal: caller, caller, via: HELLO_VIA, cueText: 'Follow the stone trail up to Tufty, at the rope bridge' };
  if (n.beat === BEAT.CROSS) return { key: `3.cross.${n.across ? 1 : 0}`, goal: n.across ? caller : FAR_END, caller, cueText: n.across ? 'Call Tufty across' : 'Cross the bridge first' };
  if (n.beat === BEAT.STOVE) {
    if (n.holding === 'flask') return { key: '4.stove', goal: STOVE, caller, cueText: 'The little stove by the tea house' };
    if (n.flask) return { key: '4.flask', goal: n.flask, caller, take: flaskTake, cueText: 'The flask of tea, where you left it' };
    return null; // (the flask is on the stove: she only watches him come)
  }
  if (n.beat === BEAT.WOOL) {
    if (n.holding?.startsWith('hank')) return { key: `5.line.${n.hung}`, goal: WOOL_LINE, caller, n: n.hung, cueText: 'The wool line by the tea house' };
    if (!n.hanks.length) return null; // (in the air)
    return { key: `5.wool.${n.hung}`, goal: n.hanks[0], caller, take: n.hanks, n: n.hung, cueText: `The blown-away wool (${n.hung} of 3 on the line)` };
  }
  return null; // (told: she only listens)
}

/** East of the bridge: she is across. */
export const isAcross = (/** @type {Pt} */ p) => p.x >= ACROSS_X;
