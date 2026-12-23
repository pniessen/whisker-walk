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

// HELD pieces (save format 9, docs/save-format.md): ids the save can already hold, so the holidays' own builds add only looks, decor and
// finds. A held piece's holiday or season is NOT in HOLIDAY_IDS yet, so it has no window and its shelf never opens; `pieceLive` is false
// for it, and the shop, the picker, the "next thing" hint and the wardrobe's locked card all skip it. A later holiday build adds its id to
// HOLIDAY_IDS (and meshes, names, finds) and the piece goes live with no further save change. No cat-side mesh yet: nothing can wear one.
// Prices of the Ride pack rows are placeholders (the design gives none); that pack has no window and is never live from here.
export const HOLIDAY_WEAR_HELD = Object.freeze([
  // Harvest Moon (docs/superpowers/specs/2026-12-09-harvest-moon-design.md D5, D6)
  sold('moonlanterncollar', 'collar', '🏮', 'harvest', 25, () => phrase('wear.moonlanterncollar.name')),
  sold('harveststrawhat', 'head', '👒', 'harvest', 30, () => phrase('wear.harveststrawhat.name')),
  sold('plaidscarf', 'neck', '🧣', 'harvest', 30, () => phrase('wear.plaidscarf.name')),
  sold('applebasket', 'back', '🍎', 'harvest', 30, () => phrase('wear.applebasket.name')),
  sold('harvestvest', 'body', '🍂', 'harvest', 35, () => phrase('wear.harvestvest.name')),
  earned('littleharvestmoon', 'back', '🌕', 'harvest', 0, () => phrase('wear.littleharvestmoon.name')),
  // Spring Bloom (spring-bloom-design.md D5, D6)
  sold('daisycollar', 'collar', '🌼', 'spring', 25, () => phrase('wear.daisycollar.name')),
  sold('wateringcan', 'back', '🚿', 'spring', 30, () => phrase('wear.wateringcan.name')),
  sold('sprouthat', 'head', '🌱', 'spring', 30, () => phrase('wear.sprouthat.name')),
  earned('blossomcrown', 'head', '🌸', 'spring', 0, () => phrase('wear.blossomcrown.name')),
  // Summer Splash (summer-splash-design.md D5, D6)
  sold('lollycollar', 'collar', '🍭', 'summer', 25, () => phrase('wear.lollycollar.name')),
  sold('sunvisor', 'head', '🧢', 'summer', 25, () => phrase('wear.sunvisor.name')),
  sold('duckring', 'body', '🦆', 'summer', 30, () => phrase('wear.duckring.name')),
  earned('lollyshades', 'face', '😎', 'summer', 0, () => phrase('wear.lollyshades.name')),
  // Valentine / Friendship Day (valentine-design.md D6): one earned keepsake, no shelf at all
  earned('friendcharm', 'collar', '💛', 'valentine', 0, () => phrase('wear.friendcharm.name')),
  // Moonlit Masquerade (moonlit-masquerade-design.md D6)
  sold('plumehat', 'head', '🎩', 'masquerade', 30, () => phrase('wear.plumehat.name')),
  sold('masqbow', 'neck', '🎀', 'masquerade', 25, () => phrase('wear.masqbow.name')),
  sold('smileylantern', 'collar', '🎃', 'masquerade', 25, () => phrase('wear.smileylantern.name')),
  sold('starrycape', 'back', '⭐', 'masquerade', 30, () => phrase('wear.starrycape.name')),
  sold('dressupcoat', 'body', '🧥', 'masquerade', 35, () => phrase('wear.dressupcoat.name')),
  earned('masquerademask', 'face', '🎭', 'masquerade', 0, () => phrase('wear.masquerademask.name')),
  // The Ride pack's six outfit pieces (ride-pack-design.md section 5): plain accessories, one hat and one neck piece per ride set. No
  // "pack owned" flag and no hiding rule (not approved); the season 'ridepack' is no holiday, so the shelf stays shut.
  sold('pompomhat', 'head', '🧶', 'ridepack', 30, () => phrase('wear.pompomhat.name')),
  sold('skisash', 'neck', '🎿', 'ridepack', 25, () => phrase('wear.skisash.name')),
  sold('longshiphat', 'head', '⛵', 'ridepack', 30, () => phrase('wear.longshiphat.name')),
  sold('furcollar', 'neck', '🧥', 'ridepack', 25, () => phrase('wear.furcollar.name')),
  sold('aviatorcap', 'head', '🎈', 'ridepack', 30, () => phrase('wear.aviatorcap.name')),
  sold('cloudscarf', 'neck', '☁️', 'ridepack', 25, () => phrase('wear.cloudscarf.name')),
]);
const ALL_WEAR = Object.freeze([...HOLIDAY_WEAR, ...HOLIDAY_WEAR_HELD]);

// The earned pieces of one holiday, by bit (a hole is null).
/** @param {string} holiday */
export function holidayPrizeIds(holiday, wear = /** @type {any} */ (ALL_WEAR)) {
  const out = [];
  for (const r of wear) if (r.holiday === holiday) out[r.bit] = r.id;
  return Array.from(out, (id) => id ?? null);
}

// The CATALOG.accessories entries.
export const HOLIDAY_CATALOG = Object.freeze(Object.fromEntries(/** @type {any[]} */ (ALL_WEAR).map((record) => [record.id, {
  get name() { return record.name(); },
  slot: record.slot,
  price: record.holiday ? 0 : record.price,
  ...(record.holiday ? { prize: true, holiday: record.holiday } : { season: record.season }),
  emoji: record.emoji,
}])));

// ---- the save field: { winter2026: 5 } ----

// A bitmask is kept to this many bits (a holiday has at most four earned pieces; room to grow).
export const HOLIDAY_MASK = 0xff;
// A ceiling on keys for a hostile payload: the holidays, a key a year, a few decades (save format 12, docs/save-format.md; 96 before).
export const HOLIDAYS_MAX = 256;
// The holidays the SAVE can name: the three that are live (HOLIDAY_IDS) and the five whose own builds come later (format 9). Naming a
// holiday here only lets its key survive a save; a window, shelf, decor or earning comes from HOLIDAY_IDS alone.
export const SAVE_HOLIDAYS = Object.freeze([...HOLIDAY_IDS, 'harvest', 'spring', 'summer', 'valentine', 'masquerade']);
const KEY_RE = /^(winter|christmas|hanukkah|harvest|spring|summer|valentine|masquerade)(20\d\d)$/;

/** @param {string} holiday @param {number | string} year */
export const holidayKey = (holiday, year) => `${holiday}${year}`;
/** @param {unknown} key */
export function parseHolidayKey(key) {
  const m = typeof key === 'string' ? KEY_RE.exec(key) : null;
  return m && SAVE_HOLIDAYS.includes(m[1]) ? { holiday: m[1], year: Number(m[2]) } : null;
}

// Over the ceiling the NEWEST keys are kept: the later year first, then the key later in the record. The kept ones stay in their order.
/** @template T @param {Record<string, T>} rec @returns {Record<string, T>} */
function newestKept(rec) {
  const keys = Object.keys(rec);
  if (keys.length <= HOLIDAYS_MAX) return rec;
  const ranked = keys.map((key, at) => ({ key, at, year: Number(key.slice(-4)) })).sort((a, b) => b.year - a.year || b.at - a.at);
  const keep = new Set(ranked.slice(0, HOLIDAYS_MAX).map((r) => r.key));
  return Object.fromEntries(Object.entries(rec).filter(([key]) => keep.has(key)));
}

// Own keys of a valid shape with a non-empty mask, each mask cut to HOLIDAY_MASK; anything else is dropped.
/** @param {unknown} v */
export function sanitizeHolidays(v) {
  const out = /** @type {Record<string, number>} */ ({});
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const key of Object.keys(v)) {
    if (!parseHolidayKey(key)) continue;
    const mask = Number(/** @type {Record<string, unknown>} */ (v)[key]);
    if (!Number.isInteger(mask) || mask <= 0) continue;
    const cut = mask & HOLIDAY_MASK;
    if (cut === 0) continue;
    out[key] = cut;
  }
  return newestKept(out);
}

// The OR of two records (a merge: nothing earned on either side is lost).
/** @param {unknown} a @param {unknown} b */
export function mergeHolidays(a, b) {
  const x = sanitizeHolidays(a), y = sanitizeHolidays(b), out = /** @type {Record<string, number>} */ ({});
  for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) out[key] = (x[key] ?? 0) | (y[key] ?? 0);
  return newestKept(out);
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
  for (const key of Object.keys(v)) {
    const k = SNOWSTAR_RE.test(key) ? { holiday: 'snowstar' } : parseHolidayKey(key);
    if (!k) continue;
    if (k.holiday === 'winter') { // Winter Lights: a map { <areaId>: 0..3 } of the places' lit thirds (src/holidaylights.js), never a count
      const m = sanitizeWinterMap(/** @type {Record<string, unknown>} */ (v)[key], known);
      if (Object.keys(m).length) out[key] = m;
      continue;
    }
    const c = Number(/** @type {Record<string, unknown>} */ (v)[key]);
    if (!Number.isInteger(c) || c < 1) continue;
    if (k.holiday === 'spring') { // Spring Bloom's bed: stage * 1000 + the day of the year of the last visit (stage 1 to 3, day 0 to 365)
      if (c < 1000 || c >= 4000) continue;
      out[key] = Math.floor(c / 1000) * 1000 + Math.min(c % 1000, 365);
      continue;
    }
    out[key] = Math.min(c, k.holiday === 'snowstar' ? SNOWSTARS_MAX : HOLIDAY_FINDS_NEEDED);
  }
  return newestKept(out);
}
/** @param {unknown} a @param {unknown} b @param {Set<string> | null} [known] */
export function mergeHolidayFinds(a, b, known = null) {
  const x = sanitizeHolidayFinds(a, known), y = sanitizeHolidayFinds(b, known), out = /** @type {Record<string, number | Record<string, number>>} */ ({});
  for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
    out[key] = typeof x[key] === 'object' || typeof y[key] === 'object' ? mergeWinterMaps(x[key], y[key]) : Math.max(x[key] ?? 0, y[key] ?? 0);
  }
  return newestKept(out);
}

// The accessory ids a record owns: every bit set, in any year, names that holiday's piece.
/** @param {unknown} holidays */
export function holidayPiecesOwned(holidays, wear = ALL_WEAR) {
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

// Is this catalog entry's holiday (an earned piece) or season (a shop piece) one the game has switched on, i.e. in HOLIDAY_IDS? An entry
// with neither is always live. A held piece (HOLIDAY_WEAR_HELD) is not, so nothing shows it until its holiday's own build adds the id.
/** @param {{ season?: string, holiday?: string } | null | undefined} entry */
export const pieceLive = (entry) => { const h = entry?.season ?? entry?.holiday; return !h || HOLIDAY_IDS.includes(h); };

// Should the shop show this catalog entry? Everything without a season always; a seasonal one while its shelf is open,
// and always once it is owned (an owned item is never hidden).
/** @param {{ season?: string, cart?: number, shop?: string } | null | undefined} entry @param {boolean} owned */
export function shelfShows(entry, owned, now = new Date()) {
  if (entry?.shop) return owned === true; // a bigger-shop piece (src/shophook.js) is bought in the Shop screen; the slot picker shows it once it is hers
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
