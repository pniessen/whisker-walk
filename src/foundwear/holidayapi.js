// The holiday methods of the progression api (src/progression.js spreads them into `api`): lifted out to keep that file line-neutral
// (docs/file-splitting.md). They read the state through `getState` (progression reassigns it) and write it through `save`.
import { withHolidayBit, holidayPrizeIds, holidayKey, HOLIDAY_FINDS_NEEDED, SNOWSTARS_MAX, snowstarKey } from './holidaywear.js';
import { holidayYear } from '../holidays.js';
import { emptyMonthly, monthlyFindId } from '../monthlysave.js';
import { MONTHLY_EVENTS } from '../monthly.js';
import { applySparks, piecesDue, SPARKS_A_WALK } from '../holidaylights.js';

/** @param {() => import('../types/save.js').State} getState @param {() => void} save @param {Set<string>} known the area ids a lit place may be @param {Record<string, unknown>} accessories CATALOG.accessories */
export function holidayApi(getState, save, known, accessories) {
  // earnHolidayPiece(holiday, bit[, now]) — an earned holiday piece (src/foundwear/holidaywear.js): its bit is set in
  // the `holidays` record for this window's year (and kept for good), and the piece is owned in the same save().
  // Never put on. True when she did not own it before; an unknown holiday or bit, or a holiday outside its window
  // (unless a ?holiday= override pins it), is false and writes nothing.
  /** @param {string} holiday @param {number} bit @param {Date} [now] @returns {boolean} */
  function earnHolidayPiece(holiday, bit, now = new Date()) {
    const state = getState();
    const id = holidayPrizeIds(holiday)[bit];
    const year = holidayYear(holiday, now);
    if (!id || year === null || !Object.hasOwn(accessories, id)) return false;
    state.holidays = withHolidayBit(state.holidays, holiday, year, bit);
    const isNew = !state.unlocked.accessories.includes(id);
    if (isNew) state.unlocked.accessories.push(id);
    save();
    return isNew;
  }
  // One snow-star kept (Winter Lights), counted in `snowstar<year>` alone (`winter<year>`, the lit places' map, is never read or written
  // here). Every third gives the first of the four winter pieces she does not own, however the others came (snow-stars or lit places),
  // so a piece is hers once; the lighting path's earnHolidayPiece then answers false for it and nothing is said twice. With all four
  // hers, or twelve counted, nothing is written.
  function keepSnowstar(/** @type {number} */ year, /** @type {Date} */ now) {
    const state = getState();
    const ids = holidayPrizeIds('winter');
    const [bit, after] = ids.map((_, b) => b).filter((b) => !state.unlocked.accessories.includes(/** @type {string} */ (ids[b])));
    const key = snowstarKey(year);
    const had = Number(state.holidayFinds[key] ?? 0);
    if (bit === undefined || had >= SNOWSTARS_MAX) return { count: had, done: true, earned: false, piece: null, next: null };
    const count = had + 1;
    state.holidayFinds = { ...state.holidayFinds, [key]: count };
    if (count % HOLIDAY_FINDS_NEEDED) { save(); return { count, done: false, earned: false, piece: null, next: ids[bit] }; }
    return { count, done: after === undefined, earned: earnHolidayPiece('winter', bit, now), piece: ids[bit], next: ids[after] ?? null };
  }
  return {
    earnHolidayPiece,
    // earnMonthlyPiece(id) — a monthly event's piece (src/monthly.js): owned for good in unlocked.accessories (no save key of its own), never put on.
    // True when she did not own it before; an id that is not a monthly piece is false and writes nothing.
    /** @param {unknown} id @returns {boolean} */
    earnMonthlyPiece(id) {
      const state = getState();
      if (typeof id !== 'string' || !Object.hasOwn(accessories, id) || !/** @type {{ monthly?: string }} */ (accessories[id]).monthly || state.unlocked.accessories.includes(id)) return false;
      state.unlocked.accessories.push(id);
      save();
      return true;
    },
    // keepMonthlyFind(month, n) — the monthly hunt's find number n (0 up) of that month is kept (save key `monthly`, format 6): { found, total, done }.
    // A hunt from another month starts afresh. Not an event month or a number outside it is null and writes nothing. When all are kept the hunt
    // is over: the key clears (the piece is the record) and the caller gives the piece (earnMonthlyPiece).
    /** @param {string} month @param {number} n @returns {{ found: number, total: number, done: boolean } | null} */
    keepMonthlyFind(month, n) {
      const state = getState();
      const e = MONTHLY_EVENTS.find((x) => x.month === month);
      if (!e || !Number.isInteger(n) || n < 0 || n >= e.count) return null;
      const had = state.monthly.month === month ? state.monthly.found : [];
      const found = had.includes(monthlyFindId(month, n)) ? had : [...had, monthlyFindId(month, n)];
      const done = found.length >= e.count;
      state.monthly = done ? emptyMonthly() : { month, found };
      save();
      return { found: found.length, total: e.count, done };
    },
    // recordHolidayFind(holiday[, now]) — one find of the holiday errand kept (an ornament, a dreidel, a gelt coin or a snow-star; the walk
    // counts one a walk for each holiday): { count, done, earned }. The third gives the holiday's earned piece (earned: true when it is
    // new to her); more after that change nothing. Winter Lights (snow-stars, keepSnowstar above) adds { piece, next }: the piece this
    // find gave and the one the next three are for. Null outside the holiday's window (a ?holiday= override counts). No paws.
    /** @param {string} holiday @param {Date} [now] @returns {import('../types/save.js').HolidayFindResult | null} */
    recordHolidayFind(holiday, now = new Date()) {
      const state = getState();
      const year = holidayYear(holiday, now);
      if (year === null) return null;
      if (holiday === 'winter') return keepSnowstar(year, now);
      const key = holidayKey(holiday, year);
      const had = Number(state.holidayFinds[key] ?? 0);
      if (had >= HOLIDAY_FINDS_NEEDED) return { count: had, done: true, earned: false };
      const count = had + 1;
      state.holidayFinds = { ...state.holidayFinds, [key]: count };
      if (count < HOLIDAY_FINDS_NEEDED) { save(); return { count, done: false, earned: false }; }
      return { count, done: true, earned: earnHolidayPiece(holiday, 0, now) };
    },
    // recordWinterSparks(area, n[, now]) — Light the Lights (src/holidaylights.js): up to n sparks (a place holds three) go to `area`'s
    // lit thirds in this window's year, and any winter piece her fully lit places have earned is earned. { lit, newPieces }: lit is how
    // many sparks took, newPieces the bits new to her, full whether this made the place fully lit. Zero outside the window or for an
    // unknown place. No paws.
    /** @param {string} area @param {number} n @param {Date} [now] @returns {{ lit: number, newPieces: number[], full: boolean }} */
    recordWinterSparks(area, n, now = new Date()) {
      const state = getState();
      const year = holidayYear('winter', now);
      const none = { lit: 0, newPieces: [], full: false };
      if (year === null || !known.has(area) || !(n >= 1)) return none;
      const key = holidayKey('winter', year);
      const r = applySparks(state.holidayFinds[key], area, Math.min(n, SPARKS_A_WALK));
      if (!r.lit) return none;
      state.holidayFinds = { ...state.holidayFinds, [key]: r.map };
      save();
      return { lit: r.lit, newPieces: piecesDue(r.map).filter((bit) => earnHolidayPiece('winter', bit, now)), full: r.full };
    },
  };
}
