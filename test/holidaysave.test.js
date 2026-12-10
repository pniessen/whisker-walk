// H1: the holiday save field, the shelf rule and the merge (src/foundwear/holidaywear.js). The pieces themselves arrive with H2 and H3,
// so the table logic is checked here with a made-up table and the plumbing with the real (still empty) one.
import { describe, it, expect } from 'vitest';
import {
  HOLIDAY_WEAR, HOLIDAY_CATALOG, sanitizeHolidays, mergeHolidays, holidayPiecesOwned, withHolidayBit, holidayPrizeIds, holidayKey, parseHolidayKey,
  shelfShows, HOLIDAYS_MAX, SAVE_HOLIDAYS, sanitizeHolidayFinds, mergeHolidayFinds,
} from '../src/foundwear/holidaywear.js';
import { sanitizeSave, CATALOG } from '../src/progression.js';
import { SAVE_FORMAT, saveIsNewer } from '../src/saveformat.js';
import { readFileSync } from 'node:fs';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';

const TABLE = [
  { id: 'aaa', holiday: 'winter', bit: 0 }, { id: 'bbb', holiday: 'winter', bit: 2 }, { id: 'ccc', holiday: 'christmas', bit: 0 },
];

describe('holiday save field', () => {
  it('keeps valid keys, cuts masks, drops junk', () => {
    expect(sanitizeHolidays({ winter2026: 3, christmas2027: 256 + 1, hanukkah2026: 0, easter2026: 1, winter26: 1, winter2026x: 1, nope: 'x' })).toEqual({ winter2026: 3, christmas2027: 1 });
    expect(sanitizeHolidays({ winter2026: 1.5 })).toEqual({});
    expect(sanitizeHolidays({ winter2026: -1 })).toEqual({});
    expect(sanitizeHolidays(null)).toEqual({});
    expect(sanitizeHolidays([1])).toEqual({});
    expect(sanitizeHolidays({ ['__proto__']: 1 })).toEqual({});
  });
  it('is capped for a hostile payload', () => {
    const big = {};
    for (let y = 2000; y < 2100; y++) for (const h of ['winter', 'christmas', 'hanukkah']) big[`${h}${y}`] = 1;
    expect(Object.keys(sanitizeHolidays(big)).length).toBeLessThanOrEqual(HOLIDAYS_MAX);
  });
  it('keys round trip', () => {
    expect(parseHolidayKey(holidayKey('hanukkah', 2031))).toEqual({ holiday: 'hanukkah', year: 2031 });
    expect(parseHolidayKey('toString')).toBe(null);
    expect(parseHolidayKey(5)).toBe(null);
  });
  it('a bit names its holiday\'s piece, in any year', () => {
    expect(holidayPrizeIds('winter', TABLE)).toEqual(['aaa', null, 'bbb']);
    expect(holidayPiecesOwned({ winter2026: 5 }, TABLE).sort()).toEqual(['aaa', 'bbb']);
    expect(holidayPiecesOwned({ winter2026: 1, winter2028: 4, christmas2026: 1 }, TABLE).sort()).toEqual(['aaa', 'bbb', 'ccc']);
    expect(holidayPiecesOwned({ winter2026: 2 }, TABLE)).toEqual([]); // a hole in the table owns nothing
    expect(holidayPiecesOwned({ hanukkah2026: 1 }, TABLE)).toEqual([]);
  });
  it('withHolidayBit sets, never clears, and refuses nonsense', () => {
    const a = withHolidayBit({}, 'winter', 2026, 1);
    expect(a).toEqual({ winter2026: 2 });
    expect(withHolidayBit(a, 'winter', 2026, 0)).toEqual({ winter2026: 3 });
    expect(withHolidayBit(a, 'winter', 2026, 1)).toEqual({ winter2026: 2 });
    expect(withHolidayBit(a, 'easter', 2026, 0)).toEqual(a);
    expect(withHolidayBit(a, 'winter', 26, 0)).toEqual(a);
    expect(withHolidayBit(a, 'winter', 2026, 9)).toEqual(a);
  });
  it('a merge is the OR of both sides', () => {
    expect(mergeHolidays({ winter2026: 1, christmas2026: 1 }, { winter2026: 4, hanukkah2026: 1 })).toEqual({ winter2026: 5, christmas2026: 1, hanukkah2026: 1 });
  });
  it('round trips through the sanitiser and the cloud merge', () => {
    const out = sanitizeSave({ version: 4, holidays: { winter2026: 3 } });
    expect(out.holidays).toEqual({ winter2026: 3 });
    expect(sanitizeSave({ version: 4 }).holidays).toEqual({});
    useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
    const L = sanitizeSave({ version: 4, holidays: { winter2026: 1 } });
    const C = sanitizeSave({ version: 4, holidays: { winter2026: 2, christmas2026: 1 } });
    expect(mergeSaves({ local: L, cloud: C }).save.holidays).toEqual({ winter2026: 3, christmas2026: 1 });
  });
});

describe('the seasonal shelf', () => {
  const item = { season: 'christmas', price: 30, slot: 'head' };
  const dec = (d) => new Date(2026, 11, d, 12);
  it('an item with no season is always shown; a seasonal one in its week-before and window, or once owned', () => {
    expect(shelfShows({ price: 30 }, false, dec(1))).toBe(true);
    expect(shelfShows(item, false, new Date(2026, 10, 23, 12))).toBe(false);
    expect(shelfShows(item, false, new Date(2026, 10, 24, 12))).toBe(true);
    expect(shelfShows(item, false, dec(26))).toBe(true);
    expect(shelfShows(item, false, dec(27))).toBe(false);
    expect(shelfShows(item, true, new Date(2026, 6, 4))).toBe(true);
  });
  it('the catalog holds only well-formed holiday rows (none before H2)', () => {
    for (const r of HOLIDAY_WEAR) {
      const row = HOLIDAY_CATALOG[r.id];
      expect(row.holiday ? row.prize === true && row.price === 0 : typeof row.season === 'string' && row.price > 0 && row.price <= 35).toBe(true);
      expect(CATALOG.accessories[r.id]).toBe(row);
    }
  });
});

describe('the cap of 256 holidays (save format 12)', () => {
  // n keys, oldest year first: every holiday of 2000, then of 2001, and so on
  const many = (n, value = 1) => {
    const out = {};
    for (let i = 0; i < n; i++) out[holidayKey(SAVE_HOLIDAYS[i % SAVE_HOLIDAYS.length], 2000 + Math.floor(i / SAVE_HOLIDAYS.length))] = value;
    return out;
  };
  const load = (save) => sanitizeSave(JSON.parse(JSON.stringify(save)));

  it('is format 12, whose key list is format 10\'s byte for byte; a build that knows less holds back', () => {
    const { formats } = JSON.parse(readFileSync(new URL('./fixtures/save-keys.json', import.meta.url), 'utf8'));
    expect(HOLIDAYS_MAX).toBe(256);
    expect(SAVE_FORMAT).toBeGreaterThanOrEqual(12);
    expect(JSON.stringify(formats[12])).toBe(JSON.stringify(formats[10]));
    expect(saveIsNewer({ version: 4, format: SAVE_FORMAT + 1 })).toBe(true);
  });
  it('an old save loads unchanged', () => {
    const holidays = { christmas2027: 1, winter2026: 5, hanukkah2026: 1 };
    const holidayFinds = { christmas2027: 2, snowstar2026: 6, spring2027: 2070 };
    const out = load({ version: 4, format: 10, holidays, holidayFinds });
    expect(JSON.stringify(out.holidays)).toBe(JSON.stringify(holidays)); // the same keys, in the same order
    expect(JSON.stringify(out.holidayFinds)).toBe(JSON.stringify(holidayFinds));
  });
  it.each([97, 256])('%i holidays survive a save and load round trip, and a cloud merge', (n) => {
    const holidays = many(n), holidayFinds = many(n, 1000);
    for (const k of Object.keys(holidayFinds)) if (!k.startsWith('spring')) holidayFinds[k] = 2;
    for (const k of Object.keys(holidayFinds)) if (k.startsWith('winter')) delete holidayFinds[k]; // winter holds a map of places
    const out = load(load({ version: 4, holidays, holidayFinds }));
    expect(out.holidays).toEqual(holidays);
    expect(out.holidayFinds).toEqual(holidayFinds);
    const merged = mergeSaves({ local: out, cloud: load({ version: 4 }) }).save;
    expect(merged.holidays).toEqual(holidays);
    expect(merged.holidayFinds).toEqual(holidayFinds);
  });
  it('257 are trimmed to 256: the newest are kept and the oldest goes, whatever the order in the record', () => {
    const all = many(257), keys = Object.keys(all);
    const oldestYear = keys.filter((k) => k.endsWith('2000'));
    for (const rec of [all, Object.fromEntries(Object.entries(all).reverse())]) {
      const kept = Object.keys(load({ version: 4, holidays: rec }).holidays);
      expect(kept).toHaveLength(256);
      expect(kept).toContain(keys[256]); // the newest
      const gone = keys.filter((k) => !kept.includes(k));
      expect(gone).toHaveLength(1);
      expect(oldestYear).toContain(gone[0]);
      expect(kept).toEqual(Object.keys(rec).filter((k) => k !== gone[0])); // the order is not shuffled
    }
  });
  it('the finds record is trimmed the same way', () => {
    const finds = {};
    for (let y = 2000; y < 2100; y++) for (const h of ['christmas', 'hanukkah', 'harvest']) finds[`${h}${y}`] = 1;
    const kept = Object.keys(sanitizeHolidayFinds(finds));
    expect(kept).toHaveLength(256);
    expect(kept).toContain('harvest2099');
    expect(kept.some((k) => k.endsWith('2000'))).toBe(false);
  });
  it('a merge that passes the cap keeps the newest too', () => {
    const old = many(256), newer = { christmas2099: 1 };
    for (const out of [mergeHolidays(old, newer), mergeHolidays(newer, old), mergeHolidayFinds(many(256), newer), mergeHolidayFinds(newer, many(256))]) {
      expect(Object.keys(out).length).toBeLessThanOrEqual(256);
      expect(out.christmas2099).toBe(1);
    }
    const cloud = mergeSaves({ local: load({ version: 4, holidays: many(256) }), cloud: load({ version: 4, holidays: newer }) }).save.holidays;
    expect(Object.keys(cloud)).toHaveLength(256);
    expect(cloud.christmas2099).toBe(1);
  });
});

