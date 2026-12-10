// Save format 9 (docs/save-format.md, 2026-12-09): the holiday save record and the Ride pack outfit ids, taken once. Nothing is visible yet:
// the new keys and ids survive a save and a merge, and the pieces show nowhere until a holiday's own build adds its id to HOLIDAY_IDS.
import { describe, it, expect } from 'vitest';
import {
  HOLIDAY_WEAR, HOLIDAY_WEAR_HELD, SAVE_HOLIDAYS, sanitizeHolidays, mergeHolidays, sanitizeHolidayFinds, mergeHolidayFinds, holidayPiecesOwned,
  withHolidayBit, shelfShows, pieceLive,
} from '../src/foundwear/holidaywear.js';
import { HOLIDAY_IDS } from '../src/holidays.js';
import { SAVE_FORMAT, saveIsNewer } from '../src/saveformat.js';
import { sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { renderSlotPickerHtml } from '../src/ui/dressingroom.js';
import fixture from './fixtures/save-keys.json';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const NEW_HOLIDAYS = ['harvest', 'spring', 'summer', 'valentine', 'masquerade'];
const RIDE_IDS = ['pompomhat', 'skisash', 'longshiphat', 'furcollar', 'aviatorcap', 'cloudscarf'];
const HELD_IDS = HOLIDAY_WEAR_HELD.map((r) => r.id);
const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });

describe('format 9: the number and the key list', () => {
  it('arrived in 9, whose entry is format 8\'s byte for byte (no new top-level key)', () => {
    expect(SAVE_FORMAT).toBeGreaterThanOrEqual(9); // the holidays arrived in 9
    expect(JSON.stringify(fixture.formats[9])).toBe(JSON.stringify(fixture.formats[8]));
  });
});

describe('format 9: holiday keys survive sanitize and merge', () => {
  it.each(NEW_HOLIDAYS)('holidays.%s<year> is a bitmask, cut to 8 bits, merged by union both ways', (h) => {
    expect(sanitizeHolidays({ [`${h}2027`]: 1, [`${h}2028`]: 256 + 2 })).toEqual({ [`${h}2027`]: 1, [`${h}2028`]: 2 });
    const a = { [`${h}2027`]: 1 }, b = { [`${h}2027`]: 2, winter2026: 4 };
    expect(mergeHolidays(a, b)).toEqual({ [`${h}2027`]: 3, winter2026: 4 });
    expect(mergeHolidays(b, a)).toEqual({ [`${h}2027`]: 3, winter2026: 4 });
    const l = fresh({ holidays: a }), c = fresh({ holidays: b });
    expect(mergeSaves({ local: l, cloud: c, localAt: 1, cloudAt: 5 }).save.holidays).toEqual({ [`${h}2027`]: 3, winter2026: 4 });
    expect(mergeSaves({ local: c, cloud: l, localAt: 5, cloudAt: 1 }).save.holidays).toEqual({ [`${h}2027`]: 3, winter2026: 4 });
  });
  it.each(['harvest', 'summer', 'valentine', 'masquerade'])('holidayFinds.%s<year> is a count 1 to 3, merged by the larger, both ways', (h) => {
    expect(sanitizeHolidayFinds({ [`${h}2027`]: 2, [`${h}2028`]: 9, [`${h}2029`]: 0 })).toEqual({ [`${h}2027`]: 2, [`${h}2028`]: 3 });
    expect(mergeHolidayFinds({ [`${h}2027`]: 1 }, { [`${h}2027`]: 3 })).toEqual({ [`${h}2027`]: 3 });
    expect(mergeHolidayFinds({ [`${h}2027`]: 3 }, { [`${h}2027`]: 1 })).toEqual({ [`${h}2027`]: 3 });
    const l = fresh({ holidayFinds: { [`${h}2027`]: 1 } }), c = fresh({ holidayFinds: { [`${h}2027`]: 2 } });
    expect(mergeSaves({ local: l, cloud: c, localAt: 5, cloudAt: 1 }).save.holidayFinds).toEqual({ [`${h}2027`]: 2 });
    expect(mergeSaves({ local: c, cloud: l, localAt: 1, cloudAt: 5 }).save.holidayFinds).toEqual({ [`${h}2027`]: 2 });
  });
  it('holidayFinds.spring<year> is stage * 1000 + day of the year: 1000 to 3365, merged by the larger', () => {
    expect(sanitizeHolidayFinds({ spring2027: 1000, spring2028: 2075, spring2029: 3365, spring2030: 3999 })).toEqual({ spring2027: 1000, spring2028: 2075, spring2029: 3365, spring2030: 3365 });
    expect(sanitizeHolidayFinds({ spring2027: 3 })).toEqual({}); // a bare count is not a stage
    expect(sanitizeHolidayFinds({ spring2027: 999, spring2028: 4000, spring2029: 1.5, spring2030: -1000 })).toEqual({});
    expect(mergeHolidayFinds({ spring2027: 1080 }, { spring2027: 2070 })).toEqual({ spring2027: 2070 });
    expect(mergeHolidayFinds({ spring2027: 2070 }, { spring2027: 1080 })).toEqual({ spring2027: 2070 });
    expect(mergeHolidayFinds({ spring2027: 2070 }, { spring2027: 2071 })).toEqual({ spring2027: 2071 });
    expect(fresh({ holidayFinds: { spring2027: 2070 } }).holidayFinds).toEqual({ spring2027: 2070 });
  });
  it('an unknown holiday name, a wrong year shape or a lookalike is still dropped', () => {
    const junk = { newyear2027: 1, easter2027: 1, snowstar2027: 1, harvest27: 1, Harvest2027: 1, harvest2027x: 1, springtime2027: 1, harvest: 1, ['__proto__']: 1 };
    expect(sanitizeHolidays(junk)).toEqual({});
    expect(sanitizeHolidayFinds({ ...junk, snowstar2027: undefined })).toEqual({});
    expect(fresh({ holidays: { ...junk, harvest2027: 1 } }).holidays).toEqual({ harvest2027: 1 });
  });
  it('the save may name a holiday the game has not switched on; only HOLIDAY_IDS can be earned', () => {
    expect(SAVE_HOLIDAYS).toEqual([...HOLIDAY_IDS, ...NEW_HOLIDAYS]);
    expect(HOLIDAY_IDS).toEqual(['winter', 'christmas', 'hanukkah']);
    for (const h of NEW_HOLIDAYS) expect(withHolidayBit({}, h, 2027, 0)).toEqual({});
  });
  it('an earned piece\'s bit names it in the held table, and the sanitizer rebuilds it as owned', () => {
    expect(holidayPiecesOwned({ harvest2027: 1, spring2027: 1, summer2027: 1, valentine2027: 1, masquerade2027: 1 }).sort())
      .toEqual(['blossomcrown', 'friendcharm', 'littleharvestmoon', 'lollyshades', 'masquerademask']);
    expect(fresh({ holidays: { valentine2027: 1 } }).unlocked.accessories).toContain('friendcharm');
  });
});

describe('format 9: older saves and the older build\'s gate', () => {
  it('a format-8 save loads unchanged (its holiday keys, counters and owned pieces stay), and reads as the current format', () => {
    const eight = { version: 4, format: 8, holidays: { winter2026: 5, christmas2026: 1 }, holidayFinds: { christmas2026: 2, snowstar2026: 6 }, unlocked: { cats: ['tabby'], accessories: ['bell', 'bandana'], areas: ['neighborhood'] } };
    const out = fresh(eight);
    expect(out.holidays).toEqual({ winter2026: 5, christmas2026: 1 });
    expect(out.holidayFinds).toEqual({ christmas2026: 2, snowstar2026: 6 });
    expect(out.unlocked.accessories).toEqual(expect.arrayContaining(['bell', 'bandana', 'lanterncharm', 'lightscarf', 'littlegoldstar']));
    expect(out.format).toBe(SAVE_FORMAT);
    expect(JSON.stringify(sanitizeSave(JSON.parse(JSON.stringify(out))))).toBe(JSON.stringify(out));
  });
  it('a format-9 save is "newer" to a build that only knows 8 (the same rule this build applies to 10): it stops pushing and asks for an update', () => {
    expect(saveIsNewer({ version: 4, format: 8 })).toBe(false);
    expect(saveIsNewer({ version: 4, format: 9 })).toBe(false); // 9 is not newer here
    expect(saveIsNewer({ version: 4, format: SAVE_FORMAT + 1 })).toBe(true);
  });
});

describe('format 9: nothing shows yet', () => {
  it('every held piece is a catalogue row with no live holiday, and its id is a valid, unclashed accessory id', () => {
    const base = Object.keys(CATALOG.accessories).filter((id) => !HELD_IDS.includes(id));
    expect(HELD_IDS.length).toBe(new Set(HELD_IDS).size);
    for (const r of HOLIDAY_WEAR_HELD) {
      expect(base, r.id).not.toContain(r.id);
      expect(r.id).toMatch(/^[a-z]{3,20}$/);
      const row = CATALOG.accessories[r.id];
      expect(row, r.id).toBeTruthy();
      expect(pieceLive(row), r.id).toBe(false);
      expect(HOLIDAY_IDS).not.toContain(r.holiday ?? r.season);
      expect(row.name.length).toBeGreaterThan(0);
    }
    expect(HELD_IDS.filter((id) => RIDE_IDS.includes(id)).sort()).toEqual([...RIDE_IDS].sort());
    for (const r of HOLIDAY_WEAR) expect(pieceLive(CATALOG.accessories[r.id]), r.id).toBe(true);
  });
  it('earned pieces are prizes at price 0, shop pieces are sold with a season; the Ride pack has no "pack owned" flag', () => {
    for (const r of HOLIDAY_WEAR_HELD) {
      const row = CATALOG.accessories[r.id];
      if (r.holiday) { expect(row.prize, r.id).toBe(true); expect(row.price).toBe(0); expect(row.holiday).toBe(r.holiday); } else { expect(row.prize, r.id).toBeUndefined(); expect(row.price).toBeGreaterThan(0); }
      expect(Object.keys(row).filter((k) => /pack|owned|hidden/i.test(k))).toEqual([]);
    }
    expect(fresh().ridePack).toBeUndefined();
  });
  it('no shop shelf ever opens for a shop piece, on any day of the year, unless it is owned', () => {
    for (let d = 0; d < 366; d++) {
      const now = new Date(2027, 0, 1 + d, 12);
      for (const r of HOLIDAY_WEAR_HELD.filter((x) => x.season)) expect(shelfShows(CATALOG.accessories[r.id], false, now), `${r.id} ${now.toDateString()}`).toBe(false);
    }
  });
  it('the dressing room lists none of them in any slot, on a normal day or in the seasons they are for', () => {
    const state = { ...fresh(), points: 500 };
    for (const slot of ['head', 'face', 'neck', 'collar', 'body', 'back', 'feet']) {
      const html = renderSlotPickerHtml(state, CATALOG, slot, null);
      for (const id of HELD_IDS) expect(html, `${slot} ${id}`).not.toContain(`"${id}"`);
    }
  });
});
