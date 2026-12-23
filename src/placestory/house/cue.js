// What the Old House's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js): Old Thimble while a drawing waits on her cushion,
// the drawn corner while she has one in hand, the attic's little door at the end. No camera beat indoors: it would look through floors and walls.
import { CAT_AT, DOORS, TORN, NAP_SLOT, spotOfSlot } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

const door = { x: DOORS.attic.step.x, z: DOORS.attic.step.z, level: DOORS.attic.y };
const thimble = { x: CAT_AT.x, z: CAT_AT.z, level: CAT_AT.y };

/** @param {{ slot: number, waiting: number, torn: boolean, heard: boolean, done: boolean }} n @returns {Cue | null} */
export function houseCue({ slot, waiting, torn, heard, done }) {
  if (done && slot < NAP_SLOT) return null; // told: a dream she has not looked at is hers to find
  if (torn && (slot === TORN || heard)) return { key: heard ? 'latch' : 'door', cueText: heard ? 'Lift the latch of the little door in the attic' : 'Go up to the little door in the attic', goal: door, take: heard ? [door] : null, beat: false };
  const target = spotOfSlot(slot);
  if (target) return { key: `corner${slot}`, cueText: `Find the spot in the drawing, in the ${target.floor}`, goal: { x: target.spot.x, z: target.spot.z, level: target.spot.y }, beat: false };
  return waiting ? { key: `ask${waiting}`, cueText: 'Go to Old Thimble on her cushion, a drawing waits', goal: thimble, caller: thimble, beat: false } : null;
}
