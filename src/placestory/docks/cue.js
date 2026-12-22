// What "Where Does the Supper Go?" wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the plate, the crate to hide behind at each
// corner, the spot to sit, the punt, the thing adrift, the old cat. No camera beat while the tail or the punt is timed.
import { PLATE, CRATES, deckY, OLD, SIT, MOORINGS, DRIFT } from './layout.js';
import { coverFor, FLAG } from './rules.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */

const at = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z });

// Chapter 1: the plate, then a hiding place at each corner (a new step each corner passed, so the world answers when hiding worked).
/** @returns {Cue} */
function tailCue(/** @type {import('./rules.js').Follow} */ f) {
  if (f.mode === 'plate') return { key: 'plate', goal: PLATE, take: [PLATE], caller: at(f), cueText: 'The plate by the market stall' };
  if (f.mode === 'there') return { key: 'there', cueText: 'Stay close and see where the supper goes', goal: at(f), caller: at(OLD), beat: false };
  const c = CRATES[coverFor(f)];
  return { key: `hide${f.passed}`, cueText: 'Hide behind the crate at the next corner', goal: c ? { x: c.x, z: c.z, level: deckY(c.x, c.z) } : at(f), beat: false };
}

// Chapter 3: the punt, then each thing adrift.
/** @param {{ aboard: boolean, punt: Pt, drift: Pt | null, flags: number }} n @returns {Cue} */
function fishCue({ aboard, punt, drift, flags }) {
  if (!aboard) return { key: 'punt', goal: at(punt), take: [at(punt)], caller: at(OLD), cueText: 'The rowboat by the water' };
  const thing = drift && drift.x < DRIFT.to ? drift : null;
  return { key: flags & FLAG.BLANKET ? 'fish-supper' : 'fish-blanket', cueText: flags & FLAG.BLANKET ? 'Row to the supper floating on the water and fish it out' : 'Row to the blanket floating on the water and fish it out', goal: at(thing ?? punt), take: thing ? [{ x: thing.x, z: thing.z, level: 0, id: 'drift' }] : null, beat: false };
}

/** @param {{ step: number, follow: import('./rules.js').Follow | null, tipping: boolean, aboard: boolean, punt: Pt, drift: Pt | null, flags: number }} n @returns {Cue | null} */
export function dockCue(n) {
  if (n.step < 1) return n.follow ? tailCue(n.follow) : null;
  if (n.step === 1) return { key: 'sit', goal: SIT, caller: at(OLD), cueText: 'The rug by the old cat' };
  if (n.step === 2) return n.tipping ? null : fishCue(n);
  if (n.step !== 3) return null;
  if (n.aboard) return { key: 'ashore', cueText: 'Row back to the north mooring and hop ashore', goal: MOORINGS.north.land, beat: false };
  return { key: 'give', goal: at(OLD), caller: at(OLD), cueText: 'The old cat' };
}
