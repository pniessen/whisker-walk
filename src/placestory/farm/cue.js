// What the day's stage of Gaffer's Round-up wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Gaffer, at his kennel, is
// who calls (his bark's rings); the hen on the stack is the caller on day 3 until she is down.
import { GAP, GATE, GAFFER, STACK } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ targets?(): Pt[], perched?: boolean, remaining?: number } | null} StageNow */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z });

/**
 * @param {{ no: number, stage: StageNow, held: string | null }} n @param {Pt} cat
 * @returns {Cue | null}
 */
export function roundupCue({ no, stage, held }, cat) {
  if (no < 0 || !stage) return null;
  const gaffer = at(GAFFER);
  if (no === 0) {
    if (held) return { key: 'carry-straw', goal: at(GAP), caller: gaffer };
    const marks = (stage.targets?.() ?? []).map(at).sort((a, b) => d2(a, cat) - d2(b, cat));
    return { key: `straw-${marks.length}`, goal: marks[0] ?? at(GAP), take: marks, caller: gaffer };
  }
  if (no === 2 && stage.perched) return { key: 'cluck', goal: at(STACK), caller: at(STACK) };
  return { key: `hens-${no}-${stage.remaining ?? 0}`, goal: at(GATE), caller: gaffer };
}
