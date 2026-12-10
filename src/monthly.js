// Small monthly events (fun review 2026-12, change 9; behind ?monthly=1, default off). One small find errand a month: a handful of
// hidden things in one place, and the last one found gives an earned piece to wear. The calendar below is a table decided by the
// LOCAL date (like src/holidays.js), so every device shows the same event on the same day; a wrong device clock only moves a window.
//
// No new save key. The pieces are owned the way every earned outfit is: in unlocked.accessories (progression.earnMonthlyPiece). The
// errand has no counter between walks: the things are hand-placed (the same spots every device), and a walk that finds them all gives
// the piece; a walk that finds some keeps nothing, so the next walk starts the errand again. Once the piece is owned the errand is done.
//
// Pure and DOM-free; imports only clanphrases.js, so progression.js can import it without a cycle. The drawing is world/monthlyfinds.js.
import { phrase } from './clanphrases.js';

// One entry a month. `from` and `to` are [year, month, day] (local midnight, `to` exclusive). `look` is the hidden thing's shape
// (world/monthlyfinds.js LOOKS). Each month is one more entry here,
// plus its piece (below, hats.js BUILD, foundhead.js and the phrase table).
export const MONTHLY_EVENTS = Object.freeze([
  Object.freeze({ month: '2027-01', from: [2027, 1, 7], to: [2027, 2, 1], area: 'neighborhood', look: 'mitten', count: 5, piece: 'cosybeanie' }), // from the 7th: Winter Lights ends on the 6th
  Object.freeze({ month: '2027-02', from: [2027, 2, 1], to: [2027, 3, 1], area: 'market', look: 'note', count: 5, piece: 'kindnesscap' }),
  Object.freeze({ month: '2027-03', from: [2027, 3, 1], to: [2027, 4, 1], area: 'park', look: 'clover', count: 5, piece: 'clovercap' }),
  // April to November 2027 (December is Winter Lights'). Places: the holiday finds' spots where the place has them, else the found outfits' ground spots (world/monthlyfinds.js).
  Object.freeze({ month: '2027-04', from: [2027, 4, 1], to: [2027, 5, 1], area: 'farm', look: 'egg', count: 5, piece: 'eggbonnet' }),
  Object.freeze({ month: '2027-05', from: [2027, 5, 1], to: [2027, 6, 1], area: 'park', look: 'petal', count: 5, piece: 'petalcollar' }),
  Object.freeze({ month: '2027-06', from: [2027, 6, 1], to: [2027, 7, 1], area: 'seaside', look: 'shell', count: 5, piece: 'shellcharm' }),
  Object.freeze({ month: '2027-07', from: [2027, 7, 1], to: [2027, 8, 1], area: 'neighborhood', look: 'firefly', count: 5, piece: 'fireflylantern' }),
  Object.freeze({ month: '2027-08', from: [2027, 8, 1], to: [2027, 9, 1], area: 'fair', look: 'kite', count: 5, piece: 'kitetail' }),
  Object.freeze({ month: '2027-09', from: [2027, 9, 1], to: [2027, 10, 1], area: 'treehouse', look: 'acorn', count: 5, piece: 'acornsatchel' }),
  Object.freeze({ month: '2027-10', from: [2027, 10, 1], to: [2027, 11, 1], area: 'farm', look: 'pumpkin', count: 5, piece: 'pumpkinhat' }),
  Object.freeze({ month: '2027-11', from: [2027, 11, 1], to: [2027, 12, 1], area: 'park', look: 'leaf', count: 5, piece: 'leafscarf' }),
]);

const earned = (/** @type {string} */ id, /** @type {string} */ slot, /** @type {string} */ emoji, /** @type {string} */ month, /** @type {() => string} */ name) => Object.freeze({ id, slot, emoji, month, name });
export const MONTHLY_WEAR = Object.freeze([
  // Meshes: hats.js (cosybeanie is the Beanie's shape, kindnesscap and clovercap the Peaked Cap's), foundhead.js (Hagrid's).
  earned('cosybeanie', 'head', '🧶', '2027-01', () => phrase('wear.cosybeanie.name')),
  earned('kindnesscap', 'head', '💌', '2027-02', () => phrase('wear.kindnesscap.name')),
  earned('clovercap', 'head', '🍀', '2027-03', () => phrase('wear.clovercap.name')),
  // April to November: meshes in hats.js (eggbonnet, pumpkinhat), foundneck.js (petalcollar, shellcharm, fireflylantern, leafscarf), foundbody.js (kitetail, acornsatchel)
  earned('eggbonnet', 'head', '🥚', '2027-04', () => phrase('wear.eggbonnet.name')),
  earned('petalcollar', 'collar', '🌸', '2027-05', () => phrase('wear.petalcollar.name')),
  earned('shellcharm', 'collar', '🐚', '2027-06', () => phrase('wear.shellcharm.name')),
  earned('fireflylantern', 'collar', '✨', '2027-07', () => phrase('wear.fireflylantern.name')),
  earned('kitetail', 'back', '🪁', '2027-08', () => phrase('wear.kitetail.name')),
  earned('acornsatchel', 'back', '🌰', '2027-09', () => phrase('wear.acornsatchel.name')),
  earned('pumpkinhat', 'head', '🎃', '2027-10', () => phrase('wear.pumpkinhat.name')),
  earned('leafscarf', 'neck', '🍂', '2027-11', () => phrase('wear.leafscarf.name')),
]);
export const MONTHLY_IDS = Object.freeze(MONTHLY_WEAR.map((r) => r.id));

// The CATALOG.accessories entries: prizes (never sold, traded or in a code), flagged `monthly` with their month.
export const MONTHLY_CATALOG = Object.freeze(Object.fromEntries(MONTHLY_WEAR.map((record) => [record.id, {
  get name() { return record.name(); },
  slot: record.slot, price: 0, prize: true, monthly: record.month, emoji: record.emoji,
}])));

const at = (/** @type {number[]} */ [y, m, d]) => new Date(y, m - 1, d, 0, 0, 0, 0).getTime();

/** @type {boolean | string | null} */ let forced = null;
// ?monthly=1 turns the events on; ?monthly=2027-02 turns them on and pins that month (for testing and the owner). Read at call time.
export function monthlyPin() {
  if (forced !== null) return typeof forced === 'string' ? forced : null;
  try {
    const v = new URLSearchParams(globalThis.location?.search).get('monthly');
    return v && /^20\d\d-(0[1-9]|1[0-2])$/.test(v) ? v : null;
  } catch { return null; }
}
export function monthlyOn() {
  if (forced !== null) return !!forced;
  try { const v = new URLSearchParams(globalThis.location?.search).get('monthly'); return v === '1' || monthlyPin() !== null; } catch { return false; }
}
// For tests and harness pages: true or false forces it, a 'YYYY-MM' string forces it on and pins that month, null reads the address bar.
export function setMonthly(/** @type {boolean | string | null | undefined} */ value) { forced = value === null || value === undefined ? null : value; }

// The event whose window holds `now` (or the pinned one), or null: nothing off, or in a month with no entry yet.
export function monthlyEvent(now = new Date()) {
  if (!monthlyOn()) return null;
  const pin = monthlyPin();
  if (pin) return MONTHLY_EVENTS.find((e) => e.month === pin) ?? null;
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(t)) return null;
  return MONTHLY_EVENTS.find((e) => t >= at([...e.from]) && t < at([...e.to])) ?? null;
}

// Has `piece`'s month begun (so the dress-up may show its "earned in the monthly errand" card)? Never when the events are off.
export function monthlyPieceShown(/** @type {string} */ monthKey, now = new Date()) {
  if (!monthlyOn() || typeof monthKey !== 'string') return false;
  const pin = monthlyPin();
  const t = now instanceof Date ? now.getTime() : Number(now);
  const e = MONTHLY_EVENTS.find((x) => x.month === monthKey);
  return !!e && (pin ? pin >= monthKey : t >= at([...e.from]));
}

export const monthlyEventOf = (/** @type {string} */ id) => MONTHLY_EVENTS.find((e) => e.piece === id) ?? null;
