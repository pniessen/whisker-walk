// What the Himalayan Trail story wants of her, for the cue marks (placestory/cuestory.js; docs/superpowers/specs/2026-12-08-cue-language-design.md): the goal is where she goes next, Tufty is who calls, a thing to
// pick up gets a twinkle. No arrows in the world: the shared marks only.
import { BEAT, HELLO_VIA, FAR_END, STOVE, WOOL_LINE, ACROSS_X, trailVia, roundHouse } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ x: number, z: number }} Pt */

/**
 * @param {{ beat: number, tufty: Pt, holding: string | null, flask: Pt | null, hanks: (Pt & { id: string })[], hung: number, across: boolean, at?: Pt | null }} n what the story is doing now (flask: where it lies, null in her mouth or served; hanks: the ones lying; at: where she is)
 * @returns {Cue | null}
 */
export function himalayantrailCue(n) {
  const caller = { x: n.tufty.x, z: n.tufty.z };
  const flaskTake = n.flask ? [{ x: n.flask.x, z: n.flask.z, id: 'flask' }] : undefined;
  const way = (/** @type {Pt | null | undefined} */ to) => { if (!n.at || !to) return {}; const t = isAcross(n.at) && isAcross(to) ? [] : trailVia(n.at, to); return { via: [...t, ...roundHouse(t[t.length - 1] ?? n.at, to)], viaLive: true }; }; // (play-test 2026-12-23: the marks lead turn by turn along the trail, not across the drops; over the bridge, with no drops, straight across the yard; and round the tea house, not through it)
  if (n.beat === BEAT.FLASK) return { key: '1.flask', goal: n.flask, caller, take: flaskTake, cueText: 'The flask of tea, by the gateway' };
  if (n.beat === BEAT.HELLO) return { key: '2.tufty', goal: caller, caller, via: HELLO_VIA, ...way(caller), cueText: 'Follow the stone trail up to Tufty, at the rope bridge' };
  if (n.beat === BEAT.CROSS) return { key: `3.cross.${n.across ? 1 : 0}`, goal: n.across ? caller : FAR_END, caller, ...(n.across ? {} : way(FAR_END)), cueText: n.across ? 'Meow (or press E) to call Tufty across' : 'Walk over the rope bridge to the far side' };
  if (n.beat === BEAT.STOVE) {
    if (n.holding === 'flask') return { key: '4.stove', goal: STOVE, caller, ...way(STOVE), cueText: 'The little stove at the front of the tea house, in the ring' };
    if (n.flask) return { key: '4.flask', goal: n.flask, caller, take: flaskTake, ...way(n.flask), cueText: 'The flask of tea, where you left it' };
    return { key: '4.wait', goal: STOVE, caller, cueText: 'Tea is on the stove. Wait: Tufty is coming' }; // (a wait says that it waits: play-test 2026-12-23)
  }
  if (n.beat === BEAT.WOOL) {
    if (n.holding?.startsWith('hank')) return { key: `5.line.${n.hung}`, goal: WOOL_LINE, caller, n: n.hung, ...way(WOOL_LINE), cueText: 'The wool line by the tea house' };
    if (!n.hanks.length) return { key: `5.air.${n.hung}`, goal: WOOL_LINE, caller, n: n.hung, cueText: 'The wind took the wool! Wait and watch where it lands' }; // (in the air: a wait says that it waits)
    const at = n.at, next = at ? n.hanks.reduce((a, h) => (Math.hypot(h.x - at.x, h.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? h : a)) : n.hanks[0]; // the nearest one, not the list's first: a newcomer took the near hank and was sent over the bridge for the far one (play-test 2026-12-23)
    return { key: `5.wool.${n.hung}`, goal: next, caller, take: n.hanks, n: n.hung, ...way(next), cueText: `The blown-away wool (${n.hung} of 3 on the line)` };
  }
  return null; // (told: she only listens)
}

/** East of the bridge: she is across. */
export const isAcross = (/** @type {Pt} */ p) => p.x >= ACROSS_X;
