// What the day's stage of the Moonflower wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Nobody calls: Teasel is in view
// or the thing is, and her walking is the signal.
import { BUD, BY_BUD, CAN_AT } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * @param {{ no: number, teasel: Pt, ahead: Pt, held: boolean, high: { x: number, z: number, y: number }[], trips: number }} n @param {Pt} cat
 * @returns {Cue | null}
 */
export function moonflowerCue({ no, teasel, ahead, held, high, trips }, cat) {
  if (no === 0) return { key: 'follow', goal: { x: ahead.x, z: ahead.z }, n: Math.round(d2(ahead, BY_BUD)) };
  if (no === 1) return held ? { key: `water-${trips}`, goal: { x: BUD.x, z: BUD.z }, n: trips } : { key: `can-${trips}`, goal: { x: CAN_AT.x, z: CAN_AT.z }, take: [{ x: CAN_AT.x, z: CAN_AT.z }], n: trips };
  if (no === 2) {
    const sorted = [...high].sort((a, b) => d2(a, cat) - d2(b, cat));
    return { key: `fluffs-${high.length}`, goal: sorted[0] ? { x: sorted[0].x, z: sorted[0].z } : { x: teasel.x, z: teasel.z }, take: high.map((f) => ({ x: f.x, z: f.z, up: f.y })), n: 3 - high.length };
  }
  if (no === 3) return { key: 'sit', goal: { x: BY_BUD.x, z: BY_BUD.z }, beat: false };
  return null;
}
