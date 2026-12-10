// What the day's stage of the Blackbirds' Tree wants of her, for the cue marks (?cues=1; placestory/cuestory.js). The oak is who calls.
import { OAK, BRANCH_Y, FAMILY } from './spots.js';
import { aimFor, HINT } from './help.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ targets?(): Pt[], index?: number, position?: Pt, chased?: number, flying?: boolean } | null} StageNow */

const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z });
const oak = at(OAK);

// Day 1: the three soft things, then the oak's foot with the one in her mouth.
/** @returns {Cue} */
function buildCue(/** @type {StageNow} */ stage, /** @type {string | null} */ held, /** @type {Pt} */ cat) {
  const marks = (stage?.targets?.() ?? []).map(at);
  if (held) return { key: `carry-${held}`, goal: oak, caller: oak };
  const sorted = [...marks].sort((a, b) => d2(a, cat) - d2(b, cat));
  return { key: `soft-${marks.length}`, goal: sorted[0] ?? oak, take: marks, caller: oak };
}

/**
 * @param {{ no: number, stage: StageNow, held: string | null, magpie: Pt | null }} n @param {Pt} cat
 * @param {(text: string) => void} card  puts one line on the story card
 * @returns {Cue | null}
 */
export function parkCue({ no, stage, held, magpie }, cat, card) {
  if (no < 0 || !stage) return null;
  const line = HINT[no] ? () => card(HINT[no]) : null;
  const sit = at(aimFor(no, [], cat));
  if (no === 0) return { key: 'notice', goal: sit, caller: oak, line };
  if (no === 1) return { ...buildCue(stage, held, cat), line };
  if (no === 2) return { key: `magpie-${stage.chased ?? 0}`, goal: magpie ? at(magpie) : sit, caller: oak, line, beat: false };
  if (no === 3) return { key: 'chicks', goal: oak, take: [{ ...oak, level: BRANCH_Y }], line };
  if (no === 4) return stage.position ? { key: `herd-${stage.index}`, goal: at(stage.position), line } : null;
  return stage.flying ? null : { key: 'family', goal: at(FAMILY[0]), caller: at(FAMILY[0]), line };
}
