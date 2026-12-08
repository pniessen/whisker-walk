// The monthly errand's hidden things (src/monthly.js; behind ?monthly=1). A small part of the holiday finds' lazy chunk: holidayfinds.js
// plans these beside its own, draws them with the same finds object (twinkle, chime, pick-up at the golden mouse's distance) and hands
// each pick-up to handleMonthly. The things stand at hand-placed spots (the holiday errand's own proven open ground, holidayspots.js),
// the same on every device and every walk: no random draw, so no other stream moves. What was picked up is kept between walks (save key
// `monthly`, format 6, src/monthlysave.js) and is not on the ground next time; the last one gives the month's piece, once (unlocked.accessories).
import './monthlywords.js';
import { phrase } from '../clanphrases.js';
import { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } from './holidayspots.js';
import { monthlyFindId } from '../monthlysave.js';
import { monthlyEvent, monthlyOn, MONTHLY_CATALOG, MONTHLY_EVENTS } from '../monthly.js';

export const MONTHLY_KIND = 'monthly';

// The spots of a place, in a fixed order: its four find spots, then its three snow-star spots (each place has at least five of them).
const spotsOf = (/** @type {string} */ area) => [...(Object.hasOwn(HOLIDAY_FIND_SPOTS, area) ? HOLIDAY_FIND_SPOTS[/** @type {keyof typeof HOLIDAY_FIND_SPOTS} */ (area)] : []), ...(Object.hasOwn(HOLIDAY_STAR_SPOTS, area) ? HOLIDAY_STAR_SPOTS[/** @type {keyof typeof HOLIDAY_STAR_SPOTS} */ (area)] : [])];

// planMonthlyFinds({ areaId, owned, monthly, isDen, lessonKind, now }) -> [{ id, kind: 'monthly', look, monthly, holiday: null, x, z }]: the event's things
// still to find in its own place (`monthly` is the save's hunt: the ones already kept are left out), or none (flag off, outside the event, another
// place, the den, the guided first walk, the piece already hers).
export function planMonthlyFinds({ areaId, owned = [], monthly = null, isDen = false, lessonKind = null, now = new Date() } = /** @type {{ areaId?: string, owned?: string[], monthly?: { month: string, found: string[] } | null, isDen?: boolean, lessonKind?: string | null, now?: Date }} */ ({})) {
  const e = monthlyOn() ? monthlyEvent(now) : null;
  if (!e || isDen || lessonKind === 'first' || areaId !== e.area || owned.includes(e.piece)) return [];
  const kept = monthly && monthly.month === e.month ? monthly.found : [];
  return spotsOf(e.area).slice(0, e.count).map(([x, z], n) => ({ id: monthlyFindId(e.month, n), kind: MONTHLY_KIND, look: e.look, monthly: e.month, holiday: null, x, z, n })).filter((f) => !kept.includes(f.id));
}

// The words (literal ids, so the phrase-table test sees each one).
/** @type {Record<string, (n: number) => string>} */ const INTRO = { mitten: (n) => phrase('monthly.intro.mitten', n), note: (n) => phrase('monthly.intro.note', n), clover: (n) => phrase('monthly.intro.clover', n) };
/** @type {Record<string, (k: number, n: number) => string>} */ const FOUND = { mitten: (k, n) => phrase('monthly.find.mitten', k, n), note: (k, n) => phrase('monthly.find.note', k, n), clover: (k, n) => phrase('monthly.find.clover', k, n) };
// The event a hidden thing belongs to (its plan entry names the month).
const eventOf = (/** @type {{ monthly?: string } | null | undefined} */ f) => (f ? MONTHLY_EVENTS.find((e) => e.month === f.monthly) ?? null : null);
// The card the walk shows once on arrival (it rides session.arrivalLine): the hunt (the toast is short on a phone: the prize's name comes with the last find). '' when there is nothing to hunt.
/** @param {Array<{ kind: string, monthly?: string }>} plan */
export function monthlyIntro(plan) { // plan: the things still to find
  const things = plan.filter((f) => f.kind === MONTHLY_KIND);
  const e = eventOf(things[0]);
  return e && Object.hasOwn(INTRO, e.look) ? INTRO[e.look](things.length) : '';
}

// The hidden things' shapes, each a few primitives in the holiday kit (F.box, F.ball, F.cyl): about 100 triangles at most, 0.4 across.
/** @typedef {Record<string, Function>} Kit */
/** @type {Readonly<Record<string, (F: Kit) => void>>} */
export const LOOKS = Object.freeze({
  // a red mitten with a white cuff and a thumb
  mitten: (F) => { F.box(0.2, 0.26, 0.07, 0, 0.14, 0, 0xd8403c); F.box(0.12, 0.1, 0.07, -0.12, 0.12, 0, 0xd8403c, { tilt: 0.7 }); F.box(0.22, 0.07, 0.08, 0, 0, 0, 0xf4f1ea); },
  // an envelope with a rose seal
  note: (F) => { F.box(0.34, 0.24, 0.04, 0, 0.14, 0, 0xfaf3e0); F.box(0.2, 0.03, 0.045, 0, 0.2, 0, 0xe3d6b8, { tilt: 0.5 }); F.ball(0.04, 0, 0.14, 0.03, 0xe0506a, { d: 0 }); },
  // three round leaves on a stem
  clover: (F) => { F.cyl(0.015, 0.015, 0.2, 5, 0, 0.1, 0, 0x2f8a46); for (const [x, y] of [[-0.09, 0.26], [0.09, 0.26], [0, 0.35]]) F.ball(0.075, x, y, 0, 0x3fae5e, { d: 0, soft: true }); },
});

// One pick-up (`f` is one of the plan's monthly things, already off the ground and marked in the walk's log). The find is kept in the save
// (keepMonthlyFind), so it counts on every later walk; the last one gives the piece. Returns true (the walk's note is written).
/** @typedef {{ progression: ReturnType<typeof import('../progression.js').createProgression>, log?: unknown, hud: { toast: (s: string) => void }, audio?: { fanfare?: () => void } | null, by?: string, petName?: string | null }} MonthlyCtx */
/** @param {{ n: number, look: string, monthly?: string }} f @param {unknown} _things @param {MonthlyCtx} ctx */
export function handleMonthly(f, _things, { progression, log, hud, audio, by = 'me', petName = null }) {
  void log;
  const e = eventOf(f);
  const r = e && progression.keepMonthlyFind ? progression.keepMonthlyFind(e.month, f.n) : null;
  let line;
  if (e && r?.done) {
    if (progression.earnMonthlyPiece(e.piece)) audio?.fanfare?.();
    line = phrase('monthly.done', MONTHLY_CATALOG[e.piece].name);
  } else line = r && Object.hasOwn(FOUND, f.look) ? FOUND[f.look](r.found, r.total) : '';
  if (line) hud.toast(by === 'partner' && petName ? `${phrase('monthly.partner', petName)} ${line}` : line);
  return true;
}
