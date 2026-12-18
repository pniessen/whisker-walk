import { describe, it, expect, afterEach, afterAll } from 'vitest';
import {
  HOLIDAY_IDS, HANUKKAH_FIRST_NIGHT, HANUKKAH_FALLBACK, LUNAR_NEW_YEAR, LUNAR_NEW_YEAR_FALLBACK, TABLE_YEARS_AHEAD, holidayWindow, holidayOn, shelfOpen, activeHolidays,
  holidayYear, nightOf, parseOverride, setHolidayOverride, currentOverride, hanukkahInTable, hanukkahFirstNight, lunarNewYearDay, lunarInTable, holidayOwnDay, OWN_DAY_FIXED, OWN_DAY_MOVING,
  SHELF_LEAD_DAYS,
} from '../src/holidays.js';
import { HOLIDAY_CATALOG } from '../src/foundwear/holidaywear.js';

const d = (y, m, day, h = 12) => new Date(y, m - 1, day, h, 0, 0);
const NONE = { holiday: null, night: null, day: null };
const on = (id, now) => holidayOn(id, now, { override: NONE });
const shelf = (id, now) => shelfOpen(id, now, { override: NONE });
const night = (now) => nightOf(now, { override: NONE });

afterEach(() => setHolidayOverride(null));

describe('holidays: the windows', () => {
  it('Christmas is 1 to 26 Dec, edges included', () => {
    expect(on('christmas', d(2026, 11, 30, 23))).toBe(false);
    expect(on('christmas', d(2026, 12, 1, 0))).toBe(true);
    expect(on('christmas', d(2026, 12, 26, 23))).toBe(true);
    expect(on('christmas', d(2026, 12, 27, 0))).toBe(false);
  });
  it('Winter Lights spans New Year: 1 Dec to 6 Jan', () => {
    expect(on('winter', d(2026, 12, 31, 23))).toBe(true);
    expect(on('winter', d(2027, 1, 1, 0))).toBe(true);
    expect(on('winter', d(2027, 1, 6, 23))).toBe(true);
    expect(on('winter', d(2027, 1, 7, 0))).toBe(false);
    expect(on('winter', d(2026, 11, 30))).toBe(false);
  });
  it('Hanukkah 2026 is Fri 4 Dec through Sat 12 Dec', () => {
    expect(on('hanukkah', d(2026, 12, 3, 23))).toBe(false);
    expect(on('hanukkah', d(2026, 12, 4, 0))).toBe(true);
    expect(on('hanukkah', d(2026, 12, 12, 23))).toBe(true);
    expect(on('hanukkah', d(2026, 12, 13, 0))).toBe(false);
  });
  it('2027 crosses New Year: 24 Dec to 1 Jan 2028, found from either side of 1 Jan', () => {
    expect(on('hanukkah', d(2027, 12, 31))).toBe(true);
    expect(on('hanukkah', d(2028, 1, 1, 23))).toBe(true);
    expect(on('hanukkah', d(2028, 1, 2, 0))).toBe(false);
    expect(holidayYear('hanukkah', d(2028, 1, 1), { override: NONE })).toBe(2027);
  });
  it('the shelf opens a week early and closes with the window', () => {
    expect(shelf('hanukkah', d(2026, 11, 26))).toBe(false);
    expect(shelf('hanukkah', d(2026, 11, 27, 0))).toBe(true);
    expect(on('hanukkah', d(2026, 11, 27))).toBe(false); // the window itself has not opened
    expect(shelf('hanukkah', d(2026, 12, 13))).toBe(false);
    expect(shelf('christmas', d(2026, 11, 24, 0))).toBe(true);
    expect(shelf('christmas', d(2026, 11, 23, 23))).toBe(false);
    expect(shelf('winter', d(2026, 7, 4))).toBe(false);
  });
  it('days overlap: 5 Dec 2026 has all three on', () => {
    expect(activeHolidays(d(2026, 12, 5), { override: NONE })).toEqual(['winter', 'christmas', 'hanukkah']);
    expect(activeHolidays(d(2026, 7, 5), { override: NONE })).toEqual([]);
  });
  it('a bad id or a bad clock is never on', () => {
    expect(on('easter', d(2026, 12, 5))).toBe(false);
    expect(on('christmas', new Date('nope'))).toBe(false);
    expect(on('christmas', NaN)).toBe(false);
    expect(nightOf(NaN, { override: NONE })).toBe(0);
    expect(holidayWindow('easter', 2026)).toBe(null);
  });
  it('daylight-saving changes do not move a window edge', () => {
    // the US spring-forward and fall-back weekends sit far from these windows, but a window's edge is built from the calendar date, not 24 h sums
    for (const y of [2026, 2027, 2028, 2029, 2030]) {
      const w = holidayWindow('hanukkah', y);
      expect(new Date(w.from).getHours()).toBe(0);
      expect(new Date(w.to).getHours()).toBe(0);
    }
  });
});

describe('holidays: tonight\'s candle (nightOf)', () => {
  it('counts by the local date for the whole day: 1 on 4 Dec 2026, 8 on 11 and 12 Dec', () => {
    expect(night(d(2026, 12, 3))).toBe(0);
    expect(night(d(2026, 12, 4, 0))).toBe(1);
    expect(night(d(2026, 12, 4, 23))).toBe(1);
    expect(night(d(2026, 12, 6, 13))).toBe(3);
    expect(night(d(2026, 12, 11))).toBe(8);
    expect(night(d(2026, 12, 12, 22))).toBe(8);
    expect(night(d(2026, 12, 13))).toBe(0);
  });
  it('the week before shows no candle', () => {
    expect(night(d(2026, 11, 29))).toBe(0);
  });
  it('2027 counts across 1 Jan 2028: night 8 on 31 Dec and 1 Jan', () => {
    expect(night(d(2027, 12, 24))).toBe(1);
    expect(night(d(2027, 12, 31))).toBe(8);
    expect(night(d(2028, 1, 1))).toBe(8);
  });
  it('is 0 in the middle of summer', () => { expect(night(d(2026, 7, 4))).toBe(0); });
});

describe('holidays: the table', () => {
  it('has every year from this clock\'s year to at least +8 (refresh it in an ordinary release)', () => {
    const y = new Date().getFullYear();
    for (let k = 0; k <= TABLE_YEARS_AHEAD; k++) expect(hanukkahInTable(y + k), `Hanukkah ${y + k}`).toBe(true);
  });
  it('2026 to 2030 are the spec\'s list; no row is a bad date', () => {
    expect(HANUKKAH_FIRST_NIGHT[2026]).toEqual([12, 4]);
    expect(HANUKKAH_FIRST_NIGHT[2027]).toEqual([12, 24]);
    expect(HANUKKAH_FIRST_NIGHT[2028]).toEqual([12, 12]);
    expect(HANUKKAH_FIRST_NIGHT[2029]).toEqual([12, 1]);
    expect(HANUKKAH_FIRST_NIGHT[2030]).toEqual([12, 20]);
    for (const [y, [m, day]] of Object.entries(HANUKKAH_FIRST_NIGHT)) {
      const t = new Date(Number(y), m - 1, day);
      expect(t.getMonth()).toBe(m - 1);
      expect([11, 12]).toContain(m);
    }
  });
  it('last days: Sat 12 Dec 2026 and Sat 1 Jan 2028', () => {
    expect(new Date(holidayWindow('hanukkah', 2026).to - 1).getDay()).toBe(6);
    expect(new Date(holidayWindow('hanukkah', 2027).to - 1).getDay()).toBe(6);
    expect(new Date(holidayWindow('hanukkah', 2027).to - 1).getDate()).toBe(1);
  });
  it('outside the table the window is the fixed fortnight from 5 Dec', () => {
    expect(hanukkahInTable(2040)).toBe(false);
    expect(on('hanukkah', d(2040, 12, 4))).toBe(false);
    expect(on('hanukkah', d(2040, 12, 5))).toBe(true);
    expect(on('hanukkah', d(2040, 12, 18, 23))).toBe(true);
    expect(on('hanukkah', d(2040, 12, 19))).toBe(false);
    expect(night(d(2040, 12, 5))).toBe(1);
    expect(HANUKKAH_FALLBACK.days).toBe(14);
  });
});

describe('holidays: Lunar New Year window and table', () => {
  it('Lunar New Year 2026 is Mon 16 Feb through Tue 3 Mar (eve to Lantern Festival)', () => {
    expect(on('lunar', d(2026, 2, 15))).toBe(false);
    expect(on('lunar', d(2026, 2, 16, 0))).toBe(true);
    expect(on('lunar', d(2026, 3, 3, 23))).toBe(true);
    expect(on('lunar', d(2026, 3, 4))).toBe(false);
  });
  it('Lunar New Year 2026 is a 16-day season: eve through day 15 (Lantern Festival)', () => {
    const w = holidayWindow('lunar', 2026);
    const days = (w.to - w.from) / (24 * 60 * 60 * 1000);
    expect(days).toBe(16);
  });
  it('2027 is earlier in the year: Fri 5 Feb through Sat 20 Feb (eve to Lantern Festival)', () => {
    expect(on('lunar', d(2027, 2, 4))).toBe(false);
    expect(on('lunar', d(2027, 2, 5, 0))).toBe(true);
    expect(on('lunar', d(2027, 2, 20, 23))).toBe(true);
    expect(on('lunar', d(2027, 2, 21))).toBe(false);
  });
  it('has every year from this clock\'s year to at least +8 (refresh it in an ordinary release)', () => {
    const y = new Date().getFullYear();
    for (let k = 0; k <= TABLE_YEARS_AHEAD; k++) expect(lunarInTable(y + k), `Lunar ${y + k}`).toBe(true);
  });
  it('2026 to 2035 are the spec\'s list; no row is a bad date', () => {
    expect(LUNAR_NEW_YEAR[2026]).toEqual([2, 17]);
    expect(LUNAR_NEW_YEAR[2027]).toEqual([2, 6]);
    expect(LUNAR_NEW_YEAR[2028]).toEqual([1, 26]);
    expect(LUNAR_NEW_YEAR[2033]).toEqual([1, 31]);
    expect(LUNAR_NEW_YEAR[2035]).toEqual([2, 8]);
    for (const [y, [m, day]] of Object.entries(LUNAR_NEW_YEAR)) {
      const t = new Date(Number(y), m - 1, day);
      expect(t.getMonth()).toBe(m - 1);
      expect([1, 2, 3]).toContain(m);
    }
  });
  it('outside the table the window is the fixed fortnight from 1 to 15 Feb', () => {
    expect(lunarInTable(2040)).toBe(false);
    expect(on('lunar', d(2040, 1, 31))).toBe(false);
    expect(on('lunar', d(2040, 2, 1))).toBe(true);
    expect(on('lunar', d(2040, 2, 15, 23))).toBe(true);
    expect(on('lunar', d(2040, 2, 16))).toBe(false);
    expect(LUNAR_NEW_YEAR_FALLBACK.days).toBe(15);
  });
});

describe('holidays: the override', () => {
  it('parses ?holiday= and &night=, drops anything else', () => {
    expect(parseOverride('?holiday=hanukkah&night=3')).toEqual({ holiday: 'hanukkah', night: 3, day: null });
    expect(parseOverride('?holiday=winter')).toEqual({ holiday: 'winter', night: null, day: null });
    expect(parseOverride('?holiday=off')).toEqual({ holiday: 'off', night: null, day: null });
    expect(parseOverride('?holiday=christmas&night=3')).toEqual({ holiday: 'christmas', night: null, day: null });
    expect(parseOverride('?holiday=hanukkah&night=9')).toEqual({ holiday: 'hanukkah', night: null, day: null });
    expect(parseOverride('?holiday=lunar')).toEqual({ holiday: 'lunar', night: null, day: null });
    expect(parseOverride('?holiday=easter')).toEqual(NONE);
    expect(parseOverride('?night=3')).toEqual(NONE);
    expect(parseOverride(undefined)).toEqual(NONE);
    expect(parseOverride(7)).toEqual(NONE);
  });
  it('a pinned holiday is on any day and the others are off; off is all off', () => {
    const summer = d(2026, 7, 4);
    expect(holidayOn('winter', summer, { override: { holiday: 'winter', night: null } })).toBe(true);
    expect(holidayOn('christmas', summer, { override: { holiday: 'winter', night: null } })).toBe(false);
    expect(holidayOn('christmas', d(2026, 12, 5), { override: { holiday: 'off', night: null } })).toBe(false);
    expect(shelfOpen('christmas', d(2026, 12, 5), { override: { holiday: 'off', night: null } })).toBe(false);
    expect(nightOf(summer, { override: { holiday: 'hanukkah', night: 3 } })).toBe(3);
    expect(nightOf(summer, { override: { holiday: 'winter', night: null } })).toBe(0);
  });
  it('setHolidayOverride is what the clock-free callers read', () => {
    expect(currentOverride()).toEqual(NONE);
    setHolidayOverride({ holiday: 'christmas' });
    expect(holidayOn('christmas', d(2026, 7, 4))).toBe(true);
    setHolidayOverride(null);
    expect(holidayOn('christmas', d(2026, 7, 4))).toBe(false);
  });
  it('ids', () => { expect(HOLIDAY_IDS).toEqual(['winter', 'christmas', 'hanukkah', 'lunar']); });
});

describe('holidays: the own day (C0, spec 2026-12-10 D1)', () => {
  const md = (id, y) => { const t = holidayOwnDay(id, y); return t === null ? null : [new Date(t).getMonth() + 1, new Date(t).getDate()]; };
  it('the live ids keep theirs: Christmas 25 Dec, Hanukkah its first night, Lunar New Year, Winter Lights none', () => {
    for (const y of [2026, 2027, 2030, 2040]) { expect(md('christmas', y)).toEqual([12, 25]); expect(md('hanukkah', y)).toEqual(hanukkahFirstNight(y).slice(1)); expect(md('lunar', y)).toEqual(lunarNewYearDay(y)); expect(md('winter', y)).toBe(null); }
  });
  it('the fixed days are data for ids that are not listed yet, and no id is made live by them', () => {
    expect(Object.fromEntries(Object.entries(OWN_DAY_FIXED).map(([k, v]) => [k, [...v]]))).toEqual({
      christmas: [12, 25], valentine: [2, 14], spring: [3, 20], summer: [6, 21], catday: [8, 8], harvest: [9, 22], masquerade: [10, 31], kwanzaa: [12, 26],
    });
    for (const id of Object.keys(OWN_DAY_FIXED)) if (id !== 'christmas') { expect(HOLIDAY_IDS).not.toContain(id); expect(holidayWindow(id, 2027)).toBe(null); expect(holidayOn(id, d(2027, 2, 14), { override: NONE })).toBe(false); }
  });
  it('an unknown or inherited name has no own day', () => { for (const id of ['nonsense', 'toString', '__proto__', undefined]) expect(holidayOwnDay(id, 2027)).toBe(null); });
});

// docs/holiday-windows.md is generated here from the code's own tables, so it cannot drift. After a calendar change, rewrite it:
//   npx vitest run test/holidays.test.js -u
describe('holidays: the table in docs/holiday-windows.md', () => {
  const FIRST = 2027, LAST = 2036;
  const ids = [...new Set([...HOLIDAY_IDS, ...Object.keys(OWN_DAY_FIXED), ...Object.keys(OWN_DAY_MOVING)])];
  const sold = new Set(Object.values(HOLIDAY_CATALOG).map((e) => e.season));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (t, year) => { const x = new Date(t); return `${x.getDate()} ${MONTHS[x.getMonth()]}${x.getFullYear() === year ? '' : ` ${x.getFullYear()}`}`; };
  const daysBefore = (t, n) => { const x = new Date(t); x.setDate(x.getDate() - n); return x.getTime(); };
  const span = (a, b, year) => (a === b ? day(a, year) : `${day(a, year)} to ${day(b, year)}`);
  const guessed = (id, y) => (id === 'hanukkah' && !hanukkahInTable(y) ? ' (fallback)' : '');

  const row = (id, y) => {
    const w = HOLIDAY_IDS.includes(id) ? holidayWindow(id, y) : null;
    const own = holidayOwnDay(id, y);
    const window = w ? span(w.from, daysBefore(w.to, 1), y) + guessed(id, y) : 'not in the game yet';
    const opens = w && sold.has(id) ? day(daysBefore(w.from, SHELF_LEAD_DAYS), y) : '-';
    return `| \`${id}\` | ${window} | ${opens} | ${own === null ? '-' : day(own, y) + guessed(id, y)} |`;
  };
  // Runs of days in calendar year `y` with the same three or more windows open.
  const crowded = (y) => {
    const runs = [];
    for (let t = new Date(y, 0, 1, 12); t.getFullYear() === y; t.setDate(t.getDate() + 1)) {
      const open = activeHolidays(t, { override: NONE });
      if (open.length < 3) continue;
      const key = open.map((id) => `\`${id}\``).join(', '), last = runs.at(-1);
      if (last && last.key === key && daysBefore(t.getTime(), 1) === last.to) last.to = t.getTime();
      else runs.push({ key, count: open.length, from: t.getTime(), to: t.getTime() });
    }
    return runs.map((r) => `- **${r.count} open:** ${span(r.from, r.to, y)} (${r.key})`);
  };
  const build = () => {
    const out = [
      `# Holiday windows and own days, ${FIRST} to ${LAST}`,
      '',
      'GENERATED from `src/holidays.js` by `test/holidays.test.js`; do not edit by hand. After a calendar change, run',
      '`npx vitest run test/holidays.test.js -u` and commit the result.',
      '',
      '- **Window:** first to last day, both included, on the device\'s own calendar. A date in another year says which.',
      `  Only ids in \`HOLIDAY_IDS\` (${HOLIDAY_IDS.map((id) => `\`${id}\``).join(', ')}) have a window. The others say "not in the game yet".`,
      `- **Shelf opens:** ${SHELF_LEAD_DAYS} days before the window, for a holiday that sells something. It closes with the window.`,
      '- **Own day:** `holidayOwnDay`, the day the home screen ranks by when windows overlap.',
      '- **(fallback):** the year is past the Hanukkah date table, so the date is a stand-in and not the real one.',
      '- **Three or more open:** counts only windows that are in the game. Designed holidays that are not built are not counted, and',
      '  nor are shelves or the monthly events. The designs under `docs/superpowers/specs/` discuss those overlaps.',
    ];
    for (let y = FIRST; y <= LAST; y++) {
      const busy = crowded(y);
      out.push('', `## ${y}`, '', '| id | Window | Shelf opens | Own day |', '|---|---|---|---|', ...ids.map((id) => row(id, y)), '',
        ...(busy.length ? busy : ['No day with three or more windows open.']));
    }
    return `${out.join('\n')}\n`;
  };

  it('is what the code says', async () => { await expect(build()).toMatchFileSnapshot('../docs/holiday-windows.md'); });
});

describe('holidays: a device clock the save cannot key (outside 2000 to 2099)', () => {
  const odd = [d(1970, 1, 2), d(1999, 12, 10), d(2100, 12, 5), d(2100, 7, 4), d(2000, 1, 1)];
  it('answers no window year and no holiday on', () => {
    for (const t of odd) {
      for (const id of HOLIDAY_IDS) {
        expect(holidayYear(id, t, { override: NONE })).toBe(null);
        expect(on(id, t)).toBe(false);
        expect(shelf(id, t)).toBe(false);
      }
      expect(night(t)).toBe(0);
    }
  });
  it('a pinned override still has no year to save under', () => {
    expect(holidayYear('winter', d(1970, 1, 2), { override: { holiday: 'winter', night: null } })).toBe(null);
    expect(holidayYear('winter', d(2026, 1, 2), { override: { holiday: 'winter', night: null } })).toBe(2026);
  });
  it('the New Year edges: 1 Jan 2000 is closed (its window began in 1999), 6 Jan 2100 is open (began in 2099)', () => {
    expect(holidayYear('winter', d(2000, 1, 1), { override: NONE })).toBe(null);
    expect(holidayYear('winter', d(2000, 12, 1), { override: NONE })).toBe(2000);
    expect(holidayYear('winter', d(2100, 1, 6), { override: NONE })).toBe(2099);
    expect(holidayYear('winter', d(2100, 1, 7), { override: NONE })).toBe(null);
    expect(holidayYear('winter', d(2027, 1, 3), { override: NONE })).toBe(2026);
  });
});

// ---- Folded from test/holidayseason.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// The 2026 season edges on the device clock (H8): Winter Lights and Christmas open 1 Dec, Hanukkah's first night is Fri 4 Dec,
// its eighth Sat 12 Dec, Christmas ends 26 Dec. Dates are the device's local calendar, so each edge is checked just after local
// midnight and just before the next one, in three time zones (a phone and a tablet need not share one).

setHolidayOverride(null);
const realTZ = process.env.TZ;
afterAll(() => { if (realTZ === undefined) delete process.env.TZ; else process.env.TZ = realTZ; });

const EDGES = [
  // [month, day, holidays on, night]
  [11, 30, [], 0],
  [12, 1, ['winter', 'christmas'], 0],
  [12, 3, ['winter', 'christmas'], 0],
  [12, 4, ['winter', 'christmas', 'hanukkah'], 1],
  [12, 12, ['winter', 'christmas', 'hanukkah'], 8],
  [12, 13, ['winter', 'christmas'], 0],
  [12, 26, ['winter', 'christmas'], 0],
  [12, 27, ['winter'], 0],
];

for (const tz of ['America/New_York', 'Europe/London', 'Pacific/Auckland']) {
  describe(`season edges, device clock in ${tz}`, () => {
    for (const [m, d, on, night] of EDGES) {
      it(`${d} ${m === 11 ? 'Nov' : 'Dec'} 2026: ${on.join(', ') || 'nothing'}, night ${night}`, () => {
        process.env.TZ = tz;
        for (const [h, mi] of [[0, 0], [12, 0], [23, 59]]) {
          const now = new Date(2026, m - 1, d, h, mi);
          expect(activeHolidays(now), `${h}:${mi}`).toEqual(on);
          expect(nightOf(now), `${h}:${mi}`).toBe(night);
        }
      });
    }
  });
}
}
