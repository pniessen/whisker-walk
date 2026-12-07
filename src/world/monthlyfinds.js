// The monthly errand's hidden things (src/monthly.js; behind ?monthly=1). A small part of the holiday finds' lazy chunk: holidayfinds.js
// plans these beside its own, draws them with the same finds object (twinkle, chime, pick-up at the golden mouse's distance) and hands
// each pick-up to handleMonthly. The things stand at hand-placed spots (the holiday errand's own proven open ground, holidayspots.js),
// the same on every device and every walk: no random draw, so no other stream moves. Nothing is kept between walks (no save key): a walk
// that picks up all of them gives the month's piece, once (unlocked.accessories); a walk that picks up some starts afresh next time.
import './monthlywords.js';
import { phrase } from '../clanphrases.js';
import { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } from './holidayspots.js';
import { monthlyEvent, monthlyOn, MONTHLY_CATALOG, MONTHLY_EVENTS } from '../monthly.js';

export const MONTHLY_KIND = 'monthly';

// The spots of a place, in a fixed order: its four find spots, then its three snow-star spots (each place has at least five of them).
const spotsOf = (area) => [...(Object.hasOwn(HOLIDAY_FIND_SPOTS, area) ? HOLIDAY_FIND_SPOTS[area] : []), ...(Object.hasOwn(HOLIDAY_STAR_SPOTS, area) ? HOLIDAY_STAR_SPOTS[area] : [])];

// planMonthlyFinds({ areaId, owned, isDen, lessonKind, now }) -> [{ id, kind: 'monthly', look, monthly, holiday: null, x, z }]: the event's things in
// its own place, or none (flag off, outside the event, another place, the den, the guided first walk, the piece already hers).
export function planMonthlyFinds({ areaId, owned = [], isDen = false, lessonKind = null, now = new Date() } = /** @type {{ areaId?: string, owned?: string[], isDen?: boolean, lessonKind?: string | null, now?: Date }} */ ({})) {
  const e = monthlyOn() ? monthlyEvent(now) : null;
  if (!e || isDen || lessonKind === 'first' || areaId !== e.area || owned.includes(e.piece)) return [];
  return spotsOf(e.area).slice(0, e.count).map(([x, z], n) => ({ id: `mf-${e.month}-${n}`, kind: MONTHLY_KIND, look: e.look, monthly: e.month, holiday: null, x, z }));
}

// The words (literal ids, so the phrase-table test sees each one).
const INTRO = { mitten: (n, name) => phrase('monthly.intro.mitten', n, name), note: (n, name) => phrase('monthly.intro.note', n, name), clover: (n, name) => phrase('monthly.intro.clover', n, name) };
const FOUND = { mitten: (k, n) => phrase('monthly.find.mitten', k, n), note: (k, n) => phrase('monthly.find.note', k, n), clover: (k, n) => phrase('monthly.find.clover', k, n) };
// The event a hidden thing belongs to (its plan entry names the month).
const eventOf = (f) => (f ? MONTHLY_EVENTS.find((e) => e.month === f.monthly) ?? null : null);
// The card the walk shows once on arrival (it rides session.arrivalLine): the hunt and its prize. '' when there is nothing to hunt.
export function monthlyIntro(plan) {
  const things = plan.filter((f) => f.kind === MONTHLY_KIND);
  const e = eventOf(things[0]);
  return e && Object.hasOwn(INTRO, e.look) ? INTRO[e.look](things.length, MONTHLY_CATALOG[e.piece].name) : '';
}

// The hidden things' shapes, each a few primitives in the holiday kit (F.box, F.ball, F.cyl): about 100 triangles at most, 0.4 across.
export const LOOKS = Object.freeze({
  // a red mitten with a white cuff and a thumb
  mitten: (F) => { F.box(0.2, 0.26, 0.07, 0, 0.14, 0, 0xd8403c); F.box(0.12, 0.1, 0.07, -0.12, 0.12, 0, 0xd8403c, { tilt: 0.7 }); F.box(0.22, 0.07, 0.08, 0, 0, 0, 0xf4f1ea); },
  // an envelope with a rose seal
  note: (F) => { F.box(0.34, 0.24, 0.04, 0, 0.14, 0, 0xfaf3e0); F.box(0.2, 0.03, 0.045, 0, 0.2, 0, 0xe3d6b8, { tilt: 0.5 }); F.ball(0.04, 0, 0.14, 0.03, 0xe0506a, { d: 0 }); },
  // three round leaves on a stem
  clover: (F) => { F.cyl(0.015, 0.015, 0.2, 5, 0, 0.1, 0, 0x2f8a46); for (const [x, y] of [[-0.09, 0.26], [0.09, 0.26], [0, 0.35]]) F.ball(0.075, x, y, 0, 0x3fae5e, { d: 0, soft: true }); },
});

// One pick-up (`f` is one of the plan's monthly things, already off the ground and marked in the walk's log). `things` is the whole plan.
// Counts what this walk has kept; the last gives the piece. Returns true (the walk's note is written).
export function handleMonthly(f, things, { progression, log, hud, audio, by = 'me', petName = null }, takenKey) {
  const mine = things.filter((t) => t.kind === MONTHLY_KIND);
  const kept = mine.filter((t) => log.count(takenKey(t.id)) > 0).length;
  const e = eventOf(f);
  let line;
  if (e && kept >= mine.length) {
    if (progression.earnMonthlyPiece(e.piece)) audio?.fanfare?.();
    line = phrase('monthly.done', MONTHLY_CATALOG[e.piece].name);
  } else line = Object.hasOwn(FOUND, f.look) ? FOUND[f.look](kept, mine.length) : '';
  if (line) hud.toast(by === 'partner' && petName ? `${phrase('monthly.partner', petName)} ${line}` : line);
  return true;
}
