// What the Chimney Valley story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Berrin (at the hut) is who calls. No arrows in the world: the shared marks only.
import { BEAT, KEEPER_AT } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

/**
 * @param {{ beat: number, ring: { x: number, z: number }, stake: { x: number, z: number } | null, stool: { x: number, z: number }, holding: string | null, lines: readonly { id: string, x: number, z: number }[], ready: boolean }} n
 * @returns {Cue | null}
 */
export function chimneyvaleCue(n) {
  const caller = { x: KEEPER_AT.x, z: KEEPER_AT.z };
  if (n.beat === BEAT.QUIET) return { key: '1.field', goal: { x: n.ring.x, z: n.ring.z }, caller, cueText: 'The launch field, in the north-east: the waiting basket' };
  if (n.beat === BEAT.KNOTS) {
    if (n.holding?.startsWith('line') && n.stake) return { key: '2.stake', goal: n.stake, caller, cueText: 'The glowing stake by the basket' };
    const first = n.lines[0];
    return first ? { key: `2.${first.id}`, goal: { x: first.x, z: first.z }, caller, take: n.lines.map((l) => ({ x: l.x, z: l.z, id: l.id })), cueText: 'A loose red line by the basket' } : null;
  }
  if (n.beat === BEAT.VALLEY) return n.ready ? { key: '3.step', goal: n.stool, caller, cueText: 'Press E at the step by the basket' } : { key: '3.wait', goal: { x: n.ring.x, z: n.ring.z }, caller, cueText: 'Stay by the basket: it is filling' };
  return null;
}
