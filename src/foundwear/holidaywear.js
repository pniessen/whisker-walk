// Holiday outfits (docs/superpowers/specs/2026-11-27-holiday-merch-design.md, D3, D6, D14, D16).
// Two kinds, both worn like the gift outfits and drawn in the same cat-side files
// (src/cat/hats.js BUILD, foundneck.js FOUND_NECKS / FOUND_COLLARS, foundbody.js FOUND_BODY / FOUND_FLOATS):
//
//   an EARNED piece   { id, slot, emoji, name, holiday, bit }   price 0, `prize: true, holiday: '<id>'`:
//                     never sold, never traded, never in a code. The save's `holidays` record
//                     ({ winter2026: bitmask }, one key per holiday and window year) is the durable
//                     truth: sanitizeState rebuilds the pieces it names into owned on every load, so a
//                     cloud load never loses one, and a merge is the union of the bitmasks.
//   a SHOP piece      { id, slot, emoji, name, season, price }   a plain shop item whose shelf is open
//                     only in `season`'s window and the week before (holidays.js shelfOpen). Once
//                     bought it is owned for good and always wearable.
//
// `bit` is the piece's place in its holiday's bitmask: never changes once shipped.
// Imports only clanphrases.js and holidays.js, so progression.js can import it without a cycle.
import { phrase } from '../clanphrases.js';
import { HOLIDAY_IDS, shelfOpen } from '../holidays.js';
import { sanitizeWinterMap, mergeWinterMaps } from '../holidaylights.js';

/** @param {string} id @param {string} slot @param {string} emoji @param {string} holiday @param {number} bit @param {() => string} name */
const earned = (id, slot, emoji, holiday, bit, name) => Object.freeze({ id, slot, emoji, holiday, bit, name });

/** @param {string} id @param {string} slot @param {string} emoji @param {string} season @param {number} price @param {() => string} name */
const sold = (id, slot, emoji, season, price, name) => Object.freeze({ id, slot, emoji, season, price, name });

export const HOLIDAY_WEAR = Object.freeze([
  // Winter Lights, the umbrella: four earned pieces (the errand's basket, H7). Meshes: hats.js (snowcap), foundneck.js (lightscarf,
  // lanterncharm), foundbody.js (startopper).
  earned('lanterncharm', 'collar', '🏮', 'winter', 0, () => phrase('wear.lanterncharm.name')),
  earned('snowcap', 'head', '❄️', 'winter', 1, () => phrase('wear.snowcap.name')),
  earned('lightscarf', 'neck', '💡', 'winter', 2, () => phrase('wear.lightscarf.name')),
  earned('startopper', 'back', '⭐', 'winter', 3, () => phrase('wear.startopper.name')),
  // Christmas: five shop items (the Christmas shelf, 1 Dec to 26 Dec and the week before) and one earned piece (the errand, H7).
  // Meshes: hats.js (redcozyhat, reindeerantlers), foundneck.js (candyscarf, jinglecollar), foundbody.js (evergreensweater, littlegoldstar).
  sold('redcozyhat', 'head', '🎅', 'christmas', 30, () => phrase('wear.redcozyhat.name')),
  sold('reindeerantlers', 'head', '🦌', 'christmas', 35, () => phrase('wear.reindeerantlers.name')),
  sold('jinglecollar', 'collar', '🔔', 'christmas', 25, () => phrase('wear.jinglecollar.name')),
  sold('candyscarf', 'neck', '🍬', 'christmas', 30, () => phrase('wear.candyscarf.name')),
  sold('evergreensweater', 'body', '🎄', 'christmas', 35, () => phrase('wear.evergreensweater.name')),
  earned('littlegoldstar', 'back', '🌟', 'christmas', 0, () => phrase('wear.littlegoldstar.name')),
  // Hanukkah: five shop items (the Hanukkah shelf, its eight days and the week before) and one earned piece (the errand, H7). No
  // six-pointed star anywhere. Meshes: hats.js (bluestarbeanie), foundneck.js (bluescarf, dreidelcharm), foundbody.js (snowflakesweater,
  // geltpouch, menorahglow, lit by nightOf).
  sold('bluestarbeanie', 'head', '🧢', 'hanukkah', 25, () => phrase('wear.bluestarbeanie.name')),
  sold('dreidelcharm', 'collar', '🪀', 'hanukkah', 25, () => phrase('wear.dreidelcharm.name')),
  sold('bluescarf', 'neck', '🧣', 'hanukkah', 30, () => phrase('wear.bluescarf.name')),
  sold('geltpouch', 'back', '👝', 'hanukkah', 30, () => phrase('wear.geltpouch.name')),
  sold('snowflakesweater', 'body', '❄️', 'hanukkah', 35, () => phrase('wear.snowflakesweater.name')),
  earned('menorahglow', 'back', '🕎', 'hanukkah', 0, () => phrase('wear.menorahglow.name')),
]);
export const HOLIDAY_WEAR_IDS = Object.freeze(HOLIDAY_WEAR.map((r) => r.id));

// The earned pieces of one holiday, by bit (a hole is null).
/** @param {string} holiday */
export function holidayPrizeIds(holiday, wear = /** @type {any} */ (HOLIDAY_WEAR)) {
  const out = [];
  for (const r of wear) if (r.holiday === holiday) out[r.bit] = r.id;
  return Array.from(out, (id) => id ?? null);
}

// The CATALOG.accessories entries.
export const HOLIDAY_CATALOG = Object.freeze(Object.fromEntries(/** @type {any[]} */ (HOLIDAY_WEAR).map((record) => [record.id, {
  get name() { return record.name(); },
  slot: record.slot,
  price: record.holiday ? 0 : record.price,
  ...(record.holiday ? { prize: true, holiday: record.holiday } : { season: record.season }),
  emoji: record.emoji,
}])));

// ---- the save field: { winter2026: 5 } ----

// A bitmask is kept to this many bits (a holiday has at most four earned pieces; room to grow).
export const HOLIDAY_MASK = 0xff;
// A ceiling on keys for a hostile payload: three holidays, a key a year, a few decades.
export const HOLIDAYS_MAX = 96;
const KEY_RE = /^(winter|christmas|hanukkah)(20\d\d)$/;

/** @param {string} holiday @param {number | string} year */
export const holidayKey = (holiday, year) => `${holiday}${year}`;
/** @param {unknown} key */
export function parseHolidayKey(key) {
  const m = typeof key === 'string' ? KEY_RE.exec(key) : null;
  return m && HOLIDAY_IDS.includes(m[1]) ? { holiday: m[1], year: Number(m[2]) } : null;
}

// Own keys of a valid shape with a non-empty mask, each mask cut to HOLIDAY_MASK; anything else is dropped.
/** @param {unknown} v */
export function sanitizeHolidays(v) {
  const out = /** @type {Record<string, number>} */ ({});
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  let n = 0;
  for (const key of Object.keys(v)) {
    if (n >= HOLIDAYS_MAX) break;
    if (!parseHolidayKey(key)) continue;
    const mask = Number(/** @type {Record<string, unknown>} */ (v)[key]);
    if (!Number.isInteger(mask) || mask <= 0) continue;
    const cut = mask & HOLIDAY_MASK;
    if (cut === 0) continue;
    out[key] = cut;
    n += 1;
  }
  return out;
}

// The OR of two records (a merge: nothing earned on either side is lost).
/** @param {unknown} a @param {unknown} b */
export function mergeHolidays(a, b) {
  const x = sanitizeHolidays(a), y = sanitizeHolidays(b), out = /** @type {Record<string, number>} */ ({});
  for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) out[key] = (x[key] ?? 0) | (y[key] ?? 0);
  return out;
}

// ---- the errand's counter: { christmas2026: 2 } ----
// How many of the holiday's finds she has kept in this window's year (one counts a walk), up to HOLIDAY_FINDS_NEEDED, when the earned
// piece is hers. Christmas and Hanukkah hold that count; Winter Lights holds a map of lit thirds per place instead (src/holidaylights.js).
// A merge keeps the larger of each side's count (per place for the map).
// The Winter Lights snow-stars have a key of their own beside that map, `snowstar2026`: the snow-stars kept this window, one a walk, up to
// SNOWSTARS_MAX (three for each of the four winter pieces; holidayapi.js). It is a count, never a map, and `winter2026` is not touched.
export const HOLIDAY_FINDS_NEEDED = 3;
export const SNOWSTARS_MAX = 4 * HOLIDAY_FINDS_NEEDED;
/** @param {number | string} year */
export const snowstarKey = (year) => `snowstar${year}`;
const SNOWSTAR_RE = /^snowstar20\d\d$/;
/** @param {unknown} v @param {Set<string> | null} [known] @returns {Record<string, number | Record<string, number>>} */
export function sanitizeHolidayFinds(v, known = null) {
  const out = /** @type {Record<string, number | Record<string, number>>} */ ({});
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  let n = 0;
  for (const key of Object.keys(v)) {
    if (n >= HOLIDAYS_MAX) break;
    const k = SNOWSTAR_RE.test(key) ? { holiday: 'snowstar' } : parseHolidayKey(key);
    if (!k) continue;
    if (k.holiday === 'winter') { // Winter Lights: a map { <areaId>: 0..3 } of the places' lit thirds (src/holidaylights.js), never a count
      const m = sanitizeWinterMap(/** @type {Record<string, unknown>} */ (v)[key], known);
      if (Object.keys(m).length) { out[key] = m; n += 1; }
      continue;
    }
    const c = Number(/** @type {Record<string, unknown>} */ (v)[key]);
    if (!Number.isInteger(c) || c < 1) continue;
    out[key] = Math.min(c, k.holiday === 'snowstar' ? SNOWSTARS_MAX : HOLIDAY_FINDS_NEEDED);
    n += 1;
  }
  return out;
}
/** @param {unknown} a @param {unknown} b @param {Set<string> | null} [known] */
export function mergeHolidayFinds(a, b, known = null) {
  const x = sanitizeHolidayFinds(a, known), y = sanitizeHolidayFinds(b, known), out = /** @type {Record<string, number | Record<string, number>>} */ ({});
  for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
    out[key] = typeof x[key] === 'object' || typeof y[key] === 'object' ? mergeWinterMaps(x[key], y[key]) : Math.max(x[key] ?? 0, y[key] ?? 0);
  }
  return out;
}

// The accessory ids a record owns: every bit set, in any year, names that holiday's piece.
/** @param {unknown} holidays */
export function holidayPiecesOwned(holidays, wear = HOLIDAY_WEAR) {
  const out = new Set();
  for (const [key, mask] of Object.entries(sanitizeHolidays(holidays))) {
    const { holiday } = /** @type {{ holiday: string, year: number }} */ (parseHolidayKey(key));
    holidayPrizeIds(holiday, wear).forEach((id, bit) => { if (id && (mask & (1 << bit))) out.add(id); });
  }
  return [...out];
}

// The record with `holiday`'s bit `bit` set for window year `year` (a new object); the same record for an unknown holiday or bit.
/** @param {unknown} holidays @param {string} holiday @param {number} year @param {number} bit */
export function withHolidayBit(holidays, holiday, year, bit) {
  const base = sanitizeHolidays(holidays);
  if (!HOLIDAY_IDS.includes(holiday) || !Number.isInteger(year) || !/^20\d\d$/.test(String(year)) || !Number.isInteger(bit) || bit < 0 || bit > 7) return base;
  const key = holidayKey(holiday, year);
  return { ...base, [key]: (base[key] ?? 0) | (1 << bit) };
}

// ---- the seasonal shelf ----

// Should the shop show this catalog entry? Everything without a season always; a seasonal one while its shelf is open,
// and always once it is owned (an owned item is never hidden).
/** @param {{ season?: string, cart?: number } | null | undefined} entry @param {boolean} owned */
export function shelfShows(entry, owned, now = new Date()) {
  if (entry && typeof entry.cart === 'number') return owned === true; // a Travelling Cart piece shows in the dressing room only once it is hers (src/cart.js)
  if (!entry?.season) return true;
  return owned === true || shelfOpen(entry.season, now);
}

// The line a not-yet-earned holiday piece shows in the picker ("Earned in Winter Lights"); the same words in every set.
const PRIZE_LINES = {
  winter: () => phrase('wear.holidayPrize.winter'),
  christmas: () => phrase('wear.holidayPrize.christmas'),
  hanukkah: () => phrase('wear.holidayPrize.hanukkah'),
};
/** @param {string} holiday */
export const holidayPrizeLine = (holiday) => (Object.hasOwn(PRIZE_LINES, holiday) ? PRIZE_LINES[/** @type {keyof typeof PRIZE_LINES} */ (holiday)]() : '');
