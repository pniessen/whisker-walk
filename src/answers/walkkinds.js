// The walk's own E presses (src/game/interacthandle.js) and what each one answers with (docs/superpowers/specs/2026-12-12-every-press-answers-design.md,
// section 2.1). A row is [family, line id, not-yet line id or null, own]: `own` is true when the press already makes its own sound (the purr, the
// trill, the cat's voice), so the answer adds the world reaction and the line but no second sound. A row with sub-rows picks one by the prompt's data:
// farm by its kind, fair by its kind, lift by `ans` (the job's own tag: src/jobs/lift.js, src/jobs/notice.js). Part of the answers chunk (lazy).

/** @typedef {[string, string, string | null, boolean]} Row */
/** @typedef {Record<string, Row>} Sub */

const NOT_YET = 'answer.notyet.else';
const DONE = /** @type {Record<string, Row | Sub>} */ ({
  'bday-candles': ['success', 'answer.success.candles', null, false],
  carry: ['take', 'answer.take.thing', null, false],
  'yarn-pick': ['take', 'answer.take.yarn', null, false],
  drop: ['give', 'answer.give.down', null, false],
  collect: ['take', 'answer.take.find', 'answer.notyet.full', false],
  knock: ['success', 'answer.success.knock', 'answer.notyet.tip', false],
  farm: /** @type {Sub | Row} */ ({ milk: ['use', 'answer.use.milk', null, false], deliver: ['give', 'answer.give.hat', null, false], _: ['use', 'answer.use.farm', null, false] }),
  fair: /** @type {Sub | Row} */ ({ bat: ['use', 'answer.use.bat', 'answer.notyet.fair', false], duck: ['take', 'answer.take.duck', 'answer.notyet.fair', false], _: ['use', 'answer.use.fair', 'answer.notyet.fair', false] }),
  market: ['take', 'answer.take.treat', 'answer.notyet.market', false],
  stray: ['accept', 'answer.accept.greet', null, false],
  'stray-feed': ['give', 'answer.give.feed', null, true],
  'den-little-feed': ['give', 'answer.give.feed', null, true],
  'stray-gift': ['success', 'answer.success.forgive', 'answer.notyet.treat', false],
  'clan-greet': ['accept', 'answer.accept.nose', null, true],
  'clan-boop': ['success', 'answer.success.boop', null, true],
  ghost: ['accept', 'answer.accept.visitor', null, false],
  'area-life': ['use', 'answer.use.area', null, false],
  'den-cat': ['look', 'answer.look.purr', null, false],
  'gift-leave': ['give', 'answer.give.gift', 'answer.notyet.gifts', false],
  lift: /** @type {Sub | Row} */ ({
    catch: ['success', 'answer.success.catch', null, false],
    climb: ['use', 'answer.use.climb', null, false],
    hop: ['use', 'answer.use.hop', null, false],
    help: ['accept', 'answer.accept.help', null, false],
    _: ['use', 'answer.use.lift', null, false],
  }),
  move: ['use', 'answer.use.move', null, false],
  race: ['accept', 'answer.accept.race', NOT_YET, false],
  dig: ['take', 'answer.take.dig', 'answer.notyet.dig', false],
  mark: ['use', 'answer.use.mark', 'answer.notyet.mark', false],
  'border-mark': ['use', 'answer.use.bordermark', 'answer.notyet.mark', false],
  border: ['look', 'answer.look.border', null, false],
  'border-info': ['look', 'answer.look.borderinfo', null, false],
  gate: ['look', 'answer.look.gate', null, false],
  'gate-buy': ['look', 'answer.look.gatebuy', null, false],
  'gate-info': ['look', 'answer.look.gateinfo', null, false],
  rest: ['use', 'answer.use.rest', 'answer.notyet.rest', false],
  scratch: ['use', 'answer.use.scratch', null, true],
});

export const WALK_KINDS = DONE;

/**
 * The row for one press: the family, the line id and whether the press has its own sound. `ok` false is a press that could not work: the
 * not-yet line (or the generic one) and the cool ring. -> null when the kind has no row (nothing is answered).
 * @param {string} kind @param {Record<string, unknown> | null | undefined} data @param {boolean} ok
 * @returns {{ family: string, lineId: string, own: boolean } | null}
 */
export function walkRow(kind, data, ok) {
  let row = /** @type {Row | Sub | undefined} */ (WALK_KINDS[kind]);
  if (!row) return null;
  if (!Array.isArray(row)) row = /** @type {Row} */ (row[String(data?.ans ?? data?.kind ?? '')] ?? row._);
  if (!Array.isArray(row)) return null;
  const [family, lineId, notYet, own] = row;
  if (ok) return { family, lineId, own };
  return { family: 'notyet', lineId: notYet ?? NOT_YET, own };
}
