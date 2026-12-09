// The monthly errand's hidden things (src/monthly.js; behind ?monthly=1). A small part of the holiday finds' lazy chunk: holidayfinds.js
// plans these beside its own, draws them with the same finds object (twinkle, chime, pick-up at the golden mouse's distance) and hands
// each pick-up to handleMonthly. The things stand at hand-placed spots (the holiday errand's own proven open ground, holidayspots.js),
// the same on every device and every walk: no random draw, so no other stream moves. What was picked up is kept between walks (save key
// `monthly`, format 6, src/monthlysave.js) and is not on the ground next time; the last one gives the month's piece, once (unlocked.accessories).
import './monthlywords.js';
import { phrase } from '../clanphrases.js';
import { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } from './holidayspots.js';
import { FIND_SPOTS } from '../foundwear/spots/index.js';
import { monthlyFindId } from '../monthlysave.js';
import { monthlyEvent, monthlyOn, MONTHLY_CATALOG, MONTHLY_EVENTS } from '../monthly.js';

export const MONTHLY_KIND = 'monthly';

// The proven spots a place lends the errand. The holiday errand's own places (four find spots, then three snow-star spots) lend those; the
// other places lend ground spots the found outfits already proved (test/foundspots.test.js), picked and spread by id, and the Treehouse
// village (which hides only four) adds one of its own, proved in test/monthly.test.js.
export const MONTHLY_PICKS = Object.freeze({
  seaside: ['fw-seaside-1', 'fw-seaside-2', 'fw-seaside-5', 'fw-seaside-8', 'fw-seaside-12'],
  fair: ['fw-fair-2', 'fw-fair-4', 'fw-fair-5', 'fw-fair-9', 'fw-fair-12'],
  treehouse: ['fw-treehouse-1', 'fw-treehouse-2', 'fw-treehouse-3', 'fw-treehouse-4'],
});
export const MONTHLY_EXTRA_SPOTS = Object.freeze({ treehouse: Object.freeze([Object.freeze([14, -15])]) });
/** @typedef {Readonly<Record<string, readonly (readonly number[])[]>>} SpotTable */
/** @type {SpotTable} */ const HOLIDAY_FIND = HOLIDAY_FIND_SPOTS;
/** @type {SpotTable} */ const HOLIDAY_STAR = HOLIDAY_STAR_SPOTS;
/** @type {SpotTable} */ const EXTRA = MONTHLY_EXTRA_SPOTS;
/** @type {Readonly<Record<string, readonly string[]>>} */ const PICKS = MONTHLY_PICKS;
/** @type {Readonly<Record<string, readonly { id: string, x: number, z: number }[]>>} */ const OWN_SPOTS = FIND_SPOTS;
export const spotsOf = (/** @type {string} */ area) => {
  if (Object.hasOwn(HOLIDAY_FIND, area)) return [...HOLIDAY_FIND[area], ...(Object.hasOwn(HOLIDAY_STAR, area) ? HOLIDAY_STAR[area] : [])];
  if (!Object.hasOwn(PICKS, area)) return [];
  const own = OWN_SPOTS[area] ?? [];
  return [...PICKS[area].map((id) => own.find((s) => s.id === id)).filter((s) => !!s).map((s) => [s?.x ?? 0, s?.z ?? 0]), ...(Object.hasOwn(EXTRA, area) ? EXTRA[area] : [])];
};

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
/** @type {Record<string, (n: number) => string>} */ const INTRO = { mitten: (n) => phrase('monthly.intro.mitten', n), note: (n) => phrase('monthly.intro.note', n), clover: (n) => phrase('monthly.intro.clover', n), egg: (n) => phrase('monthly.intro.egg', n), petal: (n) => phrase('monthly.intro.petal', n), shell: (n) => phrase('monthly.intro.shell', n), firefly: (n) => phrase('monthly.intro.firefly', n), kite: (n) => phrase('monthly.intro.kite', n), acorn: (n) => phrase('monthly.intro.acorn', n), pumpkin: (n) => phrase('monthly.intro.pumpkin', n), leaf: (n) => phrase('monthly.intro.leaf', n) };
/** @type {Record<string, (k: number, n: number) => string>} */ const FOUND = { mitten: (k, n) => phrase('monthly.find.mitten', k, n), note: (k, n) => phrase('monthly.find.note', k, n), clover: (k, n) => phrase('monthly.find.clover', k, n), egg: (k, n) => phrase('monthly.find.egg', k, n), petal: (k, n) => phrase('monthly.find.petal', k, n), shell: (k, n) => phrase('monthly.find.shell', k, n), firefly: (k, n) => phrase('monthly.find.firefly', k, n), kite: (k, n) => phrase('monthly.find.kite', k, n), acorn: (k, n) => phrase('monthly.find.acorn', k, n), pumpkin: (k, n) => phrase('monthly.find.pumpkin', k, n), leaf: (k, n) => phrase('monthly.find.leaf', k, n) };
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
  // a speckled pastel egg with a stripe round it
  egg: (F) => { F.ball(0.1, 0, 0.13, 0, 0xf6d6e4, { d: 0, soft: true }); F.cyl(0.103, 0.103, 0.035, 8, 0, 0.13, 0, 0x8fc8e8); F.ball(0.05, 0, 0.21, 0, 0xf6d6e4, { d: 0, soft: true }); },
  // a pink flower: five petals round a gold middle
  petal: (F) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; F.ball(0.07, Math.cos(a) * 0.1, 0.12 + Math.sin(a) * 0.1, 0, 0xf4a6c4, { d: 0, soft: true }); } F.ball(0.055, 0, 0.12, 0.02, 0xf2c14e, { d: 0, soft: true }); },
  // a pale scallop shell: a fan of three ridges on a flat base
  shell: (F) => { F.ball(0.12, 0, 0.1, 0, 0xf6e4d4, { d: 0, soft: true }); for (const x of [-0.07, 0, 0.07]) F.box(0.025, 0.2, 0.05, x, 0.15, 0.03, 0xe8b8a0, { tilt: x * 4 }); },
  // a glowing firefly: a tiny dark body with a warm yellow glow and two pale wings
  firefly: (F) => { F.ball(0.06, 0, 0.22, 0, 0x3a3a2a, { d: 0 }); F.ball(0.075, 0, 0.17, 0, 0xfff09a, { glow: true, d: 0 }); for (const s of [-1, 1]) F.box(0.1, 0.012, 0.06, s * 0.08, 0.27, 0, 0xe8f2f8, { tilt: s * 0.5 }); },
  // a small diamond kite with a ribbon tail
  kite: (F) => { F.box(0.22, 0.22, 0.02, 0, 0.3, 0, 0x3f8fd8, { tilt: Math.PI / 4 }); F.box(0.03, 0.2, 0.025, 0, 0.12, 0, 0xf7c93b); F.box(0.09, 0.04, 0.02, 0, 0.06, 0, 0xe2433a, { tilt: 0.3 }); },
  // an acorn: a brown nut under a darker cap and a stalk
  acorn: (F) => { F.ball(0.1, 0, 0.1, 0, 0xb8803c, { d: 0, soft: true }); F.ball(0.105, 0, 0.19, 0, 0x6e4a26, { d: 0, soft: true }); F.cyl(0.015, 0.015, 0.07, 5, 0, 0.3, 0, 0x4e3418); },
  // a little orange pumpkin with a green stalk
  pumpkin: (F) => { F.ball(0.13, 0, 0.12, 0, 0xe8721c, { d: 0, soft: true }); F.ball(0.08, 0.07, 0.12, 0, 0xf08a34, { d: 0, soft: true }); F.cyl(0.02, 0.025, 0.08, 5, 0, 0.27, 0, 0x4f7a2a); },
  // two autumn leaves, one red and one gold, on a stalk
  leaf: (F) => { F.cyl(0.012, 0.012, 0.22, 5, 0, 0.11, 0, 0x6e4a26); F.ball(0.09, -0.07, 0.26, 0, 0xd8502c, { d: 0, soft: true }); F.ball(0.09, 0.07, 0.3, 0, 0xf2a82c, { d: 0, soft: true }); },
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
