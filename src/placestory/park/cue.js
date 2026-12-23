// What the day's stage of the Blackbirds' Tree wants of her, for the cue marks (?cues=1; placestory/cuestory.js). The oak is who calls.
import { OAK, BRANCH_Y, FAMILY } from './spots.js';
import { aimFor, HINT } from './help.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {{ targets?(): Pt[], index?: number, position?: Pt, chased?: number, flying?: boolean } | null} StageNow */
/** @typedef {(() => void) | null} Line */

// Asked every frame, so nothing is built while the story stands still: one reused cue per kind of step. The engine keeps a step's goal, caller and
// line, never the cue or its take list. A goal that moves (the magpie, a fledgling) takes turns between two points, so the point a step's closing
// burst is read from is not the one the next step writes.
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z });
const oak = at(OAK);
const sit = at(aimFor(0, [], OAK)); // (where she is to be still, stages 0 and 2: the same wherever she is)
const familyAt = at(FAMILY[0]);

const moving = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
let side = 0, movingKey = '';
function follow(/** @type {string} */ key, /** @type {Pt} */ p) {
  if (key !== movingKey) { movingKey = key; side = 1 - side; }
  const m = moving[side];
  m.x = p.x; m.z = p.z;
  return m;
}

const NONE = /** @type {Pt[]} */ ([]);
const NOTICE = { key: 'notice', goal: sit, caller: oak, line: /** @type {Line} */ (null), cueText: 'The oak tree' };
const CARRY = { key: '', goal: oak, caller: oak, line: /** @type {Line} */ (null), cueText: '' };
const SOFT = { key: '', goal: oak, take: NONE, caller: oak, line: /** @type {Line} */ (null), cueText: 'Soft things in the grass' };
const MAGPIE = { key: '', cueText: 'Chase the magpie away from the oak', goal: sit, caller: oak, line: /** @type {Line} */ (null), beat: false };
const CHICKS = { key: 'chicks', goal: oak, take: [{ ...oak, level: BRANCH_Y }], line: /** @type {Line} */ (null), cueText: 'The chicks in the oak' };
const HERD = { key: '', goal: oak, line: /** @type {Line} */ (null), cueText: 'The oak' };
const HOME = { key: 'family', goal: familyAt, caller: familyAt, line: /** @type {Line} */ (null), cueText: 'The family' };

let carried = '', softCount = -1, chases = -1, herded = /** @type {number | undefined} */ (-1);
let lineNo = -1, lineCard = /** @type {((text: string) => void) | null} */ (null), line = /** @type {Line} */ (null);

// the stage's marks as take points: a new list only when one of them is somewhere else
function takeOf(/** @type {readonly Pt[]} */ marks) {
  let same = marks.length === SOFT.take.length;
  for (let i = 0; same && i < marks.length; i++) same = marks[i].x === SOFT.take[i].x && marks[i].z === SOFT.take[i].z;
  return same ? SOFT.take : marks.map(at);
}

// Day 1: the three soft things, then the oak's foot with the one in her mouth.
/** @returns {Cue} */
function buildCue(/** @type {StageNow} */ stage, /** @type {string | null} */ held, /** @type {Pt} */ cat) {
  if (held) {
    if (held !== carried) { carried = held; CARRY.key = `carry-${held}`; CARRY.cueText = 'The oak'; }
    CARRY.line = line;
    return CARRY;
  }
  const take = takeOf(stage?.targets?.() ?? NONE);
  if (take.length !== softCount) { softCount = take.length; SOFT.key = `soft-${softCount}`; }
  let goal = take[0] ?? oak;
  for (let i = 1; i < take.length; i++) if (d2(take[i], cat) < d2(goal, cat)) goal = take[i];
  SOFT.take = take; SOFT.goal = goal; SOFT.line = line;
  return SOFT;
}

/**
 * @param {{ no: number, stage: StageNow, held: string | null, magpie: Pt | null }} n @param {Pt} cat
 * @param {(text: string) => void} card  puts one line on the story card
 * @returns {Cue | null}
 */
export function parkCue({ no, stage, held, magpie }, cat, card) {
  if (no < 0 || !stage) return null;
  if (no !== lineNo || card !== lineCard) { lineNo = no; lineCard = card; line = HINT[no] ? () => card(HINT[no]) : null; }
  if (no === 0) { NOTICE.line = line; return NOTICE; }
  if (no === 1) return buildCue(stage, held, cat);
  if (no === 2) {
    const chased = stage.chased ?? 0;
    if (chased !== chases) { chases = chased; MAGPIE.key = `magpie-${chased}`; }
    MAGPIE.goal = magpie ? follow(MAGPIE.key, magpie) : sit; MAGPIE.line = line;
    return MAGPIE;
  }
  if (no === 3) { CHICKS.line = line; return CHICKS; }
  if (no === 4) {
    if (!stage.position) return null;
    if (stage.index !== herded || !HERD.key) { herded = stage.index; HERD.key = `herd-${herded}`; }
    HERD.goal = follow(HERD.key, stage.position); HERD.line = line;
    return HERD;
  }
  if (stage.flying) return null;
  HOME.line = line;
  return HOME;
}
