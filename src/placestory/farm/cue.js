// What the day's stage of Gaffer's Round-up wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Gaffer, at his kennel, is
// who calls (his bark's rings); the hen on the stack is the caller on day 3 until she is down.
import { GAP, GATE, GAFFER, STACK } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ targets?(): Pt[], perched?: boolean, remaining?: number } | null} StageNow */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Asked every frame, so one cue of each kind is made once and filled in. A goal or caller is a point that does not move (the engine
// keeps it past this frame); a `take` list is the stage's own, read at once.
const CARRY = { key: 'carry-straw', goal: GAP, caller: GAFFER, cueText: '' };
const STRAW = { key: '', goal: /** @type {Pt} */ (GAP), take: /** @type {Pt[]} */ ([]), caller: GAFFER, cueText: '' };
const CLUCK = { key: 'cluck', goal: STACK, caller: STACK, cueText: '' };
const HENS = { key: '', goal: GATE, caller: GAFFER, cueText: '' };
/** @type {Pt[]} */
const NONE = [];

/**
 * @param {{ no: number, stage: StageNow, held: string | null }} n @param {Pt} cat
 * @returns {Cue | null} the same object for the same kind of step: read it at once
 */
export function roundupCue({ no, stage, held }, cat) {
  if (no < 0 || !stage) return null;
  if (no === 0) {
    if (held) { CARRY.cueText = 'Gaffer at his kennel'; return CARRY; }
    const marks = stage.targets?.() ?? NONE;
    let near = /** @type {Pt | null} */ (null);
    for (const m of marks) if (!near || d2(m, cat) < d2(near, cat)) near = m;
    STRAW.key = `straw-${marks.length}`; STRAW.goal = near ?? GAP; STRAW.take = marks; STRAW.cueText = 'Straw in the gap';
    return STRAW;
  }
  if (no === 2 && stage.perched) { CLUCK.cueText = 'The hen on the stack'; return CLUCK; }
  HENS.key = `hens-${no}-${stage.remaining ?? 0}`; HENS.cueText = 'The hen pen by the gate';
  return HENS;
}
