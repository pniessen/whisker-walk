// Holiday flair on home and the Menu (src/ui/holidayflair.js, the H5 milestone): which holiday shows (the nearer-holiday rule),
// the words, the badges (nine lights, no six-pointed star), reduced motion, the Settings choice, and what is built where.
import { describe, it, expect } from 'vitest';
import { pickHoliday, greeting, menorahSvg, mountFlair, FLAIR_CSS } from '../src/ui/holidayflair.js';
import { HOLIDAY_IDS, setHolidayOverride, hanukkahFirstNight, holidayOn, holidayWindow, holidayOwnDay, OWN_DAY_MOVING } from '../src/holidays.js';
import { newYearDay } from '../src/ui/newyear.js';
import { readSource } from './helpers/readsrc.js';
import { createSettings } from '../src/settings.js';
import { memoryStorage } from './helpers/storage.js';
import { bannedIn, withOffWords } from './helpers/offwords.js';
import { HOLIDAY_BANNED_WORDS, holidayBannedIn } from './helpers/holidaywords.js';
import { HOLIDAY_FIND_LINES } from '../src/world/holidayfindwords.js';
import { HOLIDAY_FIND_KINDS } from '../src/world/holidayfinds.js';
import { BLING_KINDS } from '../src/world/holidaybling.js';
import { HOLIDAY_WEAR } from '../src/foundwear/holidaywear.js';
import { phrase } from '../src/clanphrases.js';

const at = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
const pick = (p, now) => { setHolidayOverride(null); return pickHoliday(p, now); };

describe('which holiday home shows', () => {
  it('nothing outside every window, and nothing when the choice is Off', () => {
    expect(pick('auto', at(7, 4))).toBe(null);
    expect(pick('off', at(12, 5))).toBe(null);
  });
  it('Winter Lights shows alone in its own days (2 Jan, and 28 Dec in 2026)', () => {
    expect(pick('auto', at(1, 2, 2027))?.id).toBe('winter');
    expect(pick('auto', at(12, 28))?.id).toBe('winter');
  });
  it('the nearer holiday only: Hanukkah on its nights (4 to 12 Dec 2026), Christmas for the rest of the month, the other held for the Menu', () => {
    const [, m, d] = hanukkahFirstNight(2026);
    for (let day = d; day <= 12; day++) expect(pick('auto', at(m, day))).toMatchObject({ id: 'hanukkah', other: 'christmas' });
    expect(pick('auto', at(12, 1))).toMatchObject({ id: 'christmas', other: null });
    expect(pick('auto', at(12, 13))).toMatchObject({ id: 'christmas', other: null });
    expect(pick('auto', at(12, 25))).toMatchObject({ id: 'christmas' });
  });
  it('2027: Hanukkah begins on 24 Dec, Christmas Day itself is Christmas, 26 Dec the day after is Christmas, 27 Dec on is Hanukkah', () => {
    expect(pick('auto', at(12, 24, 2027))?.id).toBe('hanukkah');
    expect(pick('auto', at(12, 25, 2027))?.id).toBe('christmas');
    expect(pick('auto', at(12, 26, 2027))?.id).toBe('christmas');
    expect(pick('auto', at(12, 27, 2027))?.id).toBe('hanukkah');
    expect(pick('auto', at(12, 31, 2027))?.id).toBe('hanukkah');
  });
  it('a chosen holiday in its own window wins; one out of its window falls back to Automatic', () => {
    expect(pick('christmas', at(12, 6))?.id).toBe('christmas');
    expect(pick('hanukkah', at(12, 6))?.id).toBe('hanukkah');
    expect(pick('hanukkah', at(12, 20))?.id).toBe('christmas');
    expect(pick('christmas', at(7, 4))).toBe(null);
  });
  it('the night comes with it (4 Dec is night 1, 12 Dec night 8), and the ?holiday= override pins one', () => {
    expect(pick('auto', at(12, 4))?.night).toBe(1);
    expect(pick('auto', at(12, 12))?.night).toBe(8);
    setHolidayOverride({ holiday: 'hanukkah', night: 5 });
    try { expect(pickHoliday('auto', at(7, 4))).toMatchObject({ id: 'hanukkah', night: 5 }); } finally { setHolidayOverride(null); }
  });
});

describe('the words and the pictures', () => {
  it('one plain line per holiday, the night in the Hanukkah one, no banned or series words', () => {
    expect(greeting('christmas')).toBe('Merry Christmas! Lights are up all over.');
    expect(greeting('hanukkah', 3)).toBe('Happy Hanukkah! Tonight is night 3.');
    expect(greeting('winter')).toBe('Happy Winter Lights!');
    for (const g of [greeting('christmas'), greeting('hanukkah', 3), greeting('hanukkah', 0), greeting('winter')]) expect(bannedIn(g)).toBe(null);
  });
  it('the menorah badge has nine lights, the shamash higher, and exactly the nights lit, left to right', () => {
    for (let n = 0; n <= 8; n++) {
      const svg = menorahSvg(n);
      expect(svg.match(/<ellipse/g).length).toBe(9);
      expect(svg.match(/fill="#ffc247"/g).length).toBe(n + 1); // the shamash always
      const ys = [...svg.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
      const shamash = ys.find(([x]) => x === 20);
      expect(Math.min(...ys.map(([, y]) => y))).toBe(shamash[1]);
      const lit = [...svg.matchAll(/<ellipse cx="([\d.]+)"[^>]*fill="(#ffc247|#6f7d94)"/g)].filter((m) => m[1] !== '20').sort((a, b) => a[1] - b[1]).map((m) => m[2] === '#ffc247');
      expect(lit).toEqual(Array.from({ length: 8 }, (_, i) => i < n));
    }
  });
  it('no six-pointed star and no text drawn in any badge, no image loaded', () => {
    for (const s of [menorahSvg(3), FLAIR_CSS]) { expect(s).not.toMatch(/<text|<image|url\(|star of david/i); }
  });
  it('the lights and the snow stop under reduced motion, on the system setting and on the game\'s own', () => {
    expect(FLAIR_CSS).toMatch(/html\.hf-still \.hf-strip[^{]*\{ animation: none/);
    expect(FLAIR_CSS).toMatch(/prefers-reduced-motion: reduce\) \{ \.hf-strip, \.hf-snow::after \{ animation: none/);
    expect(FLAIR_CSS).not.toMatch(/animation:[^;]*\b0?\.\d+s\b/); // nothing flashes: only the 6 s fades
  });
  it('phone and TV sizes are set, and the greeting sits out of the way of the birthday banner', () => {
    expect(FLAIR_CSS).toMatch(/html\.phone \.hf-strip \{ height: 6px/);
    expect(FLAIR_CSS).toMatch(/html\.phone \.hf-badge \{ height: 28px/);
    expect(FLAIR_CSS).toMatch(/html\.tv \.hf-badge/);
    expect(FLAIR_CSS).toMatch(/\.dr-stage\.party-on \.hf-greet \{ display: none/);
  });
});

describe('the one banned-word list (spec D9): every greeting and find name', () => {
  // Every holiday string of the live holidays, labelled. A new holiday, find line or piece joins by being listed in the source.
  const strings = () => {
    const out = [];
    for (const id of HOLIDAY_IDS) for (let night = 0; night <= 8; night++) out.push([`greeting ${id} ${night}`, greeting(id, night)]);
    const names = HOLIDAY_WEAR.map((r) => r.name());
    HOLIDAY_WEAR.forEach((r, i) => out.push([`piece ${r.id}`, names[i]]));
    for (const key of Object.keys(HOLIDAY_FIND_LINES)) {
      if (key === 'holiday.find.partner') out.push([key, phrase(key, 'Biscuit')]);
      else if (key.startsWith('holiday.find.done.')) for (const n of names) out.push([`${key} ${n}`, phrase(key, n)]);
      else for (let n = 1; n <= 3; n++) out.push([`${key} ${n}`, phrase(key, n, names[0])]);
    }
    // holidayfinds.js and holidaybling.js name their things by kind only
    for (const kind of [...Object.keys(HOLIDAY_FIND_KINDS), ...Object.keys(BLING_KINDS)]) out.push([`kind ${kind}`, kind]);
    return out;
  };
  const failing = () => strings().filter(([, s]) => holidayBannedIn(s)).map(([label, s]) => `${label}: ${s}`);

  it('the list finds each of its words, with an ending too, and not inside another word', () => {
    for (const w of HOLIDAY_BANNED_WORDS) expect(holidayBannedIn(`A ${w.toUpperCase()} thing`), w).toBe(w.toUpperCase());
    for (const s of ['darkness', 'it hurts', 'fighting', 'a graveyard']) expect(holidayBannedIn(s), s).not.toBe(null);
    for (const s of ['gravel', 'deadline', 'Merry Christmas!']) expect(holidayBannedIn(s), s).toBe(null);
  });
  it('nothing in either word set uses one', () => {
    expect(failing()).toEqual([]);
    withOffWords(() => expect(failing()).toEqual([]));
  });
});

describe('the Settings choice', () => {
  it('Automatic, Christmas, Hanukkah and Off, Automatic by default, junk is Automatic, stored on this device only', () => {
    const storage = memoryStorage();
    const s = createSettings(storage);
    expect(s.get('holidayDecor')).toBe('auto');
    for (const v of ['christmas', 'hanukkah', 'off', 'auto']) { s.set('holidayDecor', v); expect(createSettings(storage).get('holidayDecor')).toBe(v); }
    s.set('holidayDecor', 'easter'); expect(s.get('holidayDecor')).toBe('auto');
    s.set('holidayDecor', 'off'); s.set('holidayDecor', 7); expect(s.get('holidayDecor')).toBe('off');
    expect(s.get('holidayDecor')).not.toBeUndefined();
  });
});

// A stand-in for the few DOM calls the module makes.
function node(cls = '', kids = {}) {
  const n = { className: cls, dataset: {}, attrs: {}, children: [], text: '', innerHTML: '', after(x) { n.sibling = x; }, before(x) { n.sibling = x; },
    classList: { add: (c) => { n.className += ` ${c}`; }, contains: (c) => n.className.split(/\s+/).includes(c), toggle() {} },
    setAttribute(k, v) { n.attrs[k] = v; }, appendChild(c) { n.children.push(c); return c; }, set textContent(v) { n.text = v; }, get textContent() { return n.text; },
    querySelector: (sel) => kids[sel] ?? null };
  return n;
}
function fakeRoot({ home = true, menu = false } = {}) {
  const made = [];
  const doc = { head: node(), documentElement: node(), getElementById: () => null, createElement: () => { const e = node(); made.push(e); return e; } };
  const top = node('dr-top', { '.dr-visit': node('hb-pill dr-visit'), '.dr-title': node('dr-title') });
  const stage = node('dr-stage');
  const m = node('hb-menu', { h2: node() });
  const root = { ownerDocument: doc, querySelector: (sel) => (sel === '.dr-top' && home ? top : sel === '#dr-stage' && home ? stage : sel === '.hb-menu' && menu ? m : null) };
  return { root, doc, top, stage, m, made };
}

describe('what is built where', () => {
  it('home gets a strip, a badge and a greeting; once only; the Menu gets a tint and both lines when two holidays overlap', () => {
    const r = fakeRoot({ home: true, menu: true });
    expect(mountFlair(r.root, { now: at(12, 6) })).toBe(true);
    expect(r.top.children.some((c) => c.className === 'hf-strip' && c.dataset.hf === 'hanukkah' && c.attrs['aria-hidden'] === 'true')).toBe(true);
    expect(r.stage.children[0].text).toBe('Happy Hanukkah! Tonight is night 3.');
    expect(r.m.className).toContain('hf-menu'); expect(r.m.dataset.hf).toBe('hanukkah');
    const n = r.made.length;
    mountFlair(r.root, { now: at(12, 6) });
    expect(r.made.length).toBe(n); // dressed already: left alone
  });
  it('outside every window, or Off, nothing is built at all', () => {
    for (const [p, now] of [['auto', at(7, 4)], ['off', at(12, 6)]]) { const r = fakeRoot(); expect(mountFlair(r.root, { pick: p, now })).toBe(false); expect(r.made.length).toBe(0); }
  });
  it('snow-dust only for Winter Lights; the badge of a holiday shows its own thing', () => {
    const r = fakeRoot(); mountFlair(r.root, { now: at(1, 3, 2027) });
    expect(r.top.querySelector('.dr-title').className).toContain('hf-snow');
    const c = fakeRoot(); mountFlair(c.root, { now: at(12, 20) });
    expect(c.top.querySelector('.dr-title').className).not.toContain('hf-snow');
  });
});

// ---- C0, the shared calendar step (docs/superpowers/specs/2026-12-10-holiday-calendar-design.md, D1, D2): the rule over TEST-ONLY future ids ----
// None of these ids is listed in HOLIDAY_IDS; the table below is the spec's section 1 window column, and the moving days are the spec's own.
describe('C0: an own day for every holiday, any pick honoured', () => {
  const T = (y, m, d) => new Date(y, m - 1, d).getTime();
  const LUNAR_NY = { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3] };
  const DIWALI = { 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };
  const FUTURE = ['valentine', 'lunar', 'spring', 'summer', 'catday', 'harvest', 'masquerade', 'diwali', 'kwanzaa'];
  const WIN = {
    valentine: (y) => [T(y, 2, 11), T(y, 2, 18)],
    lunar: (y) => { const [m, d] = LUNAR_NY[y] ?? [2, 1]; return [T(y, m, d - 1), T(y, m, d + 15)]; },
    spring: (y) => [T(y, 3, 15), T(y, 3, 26)],
    summer: (y) => [T(y, 6, 14), T(y, 6, 29)],
    catday: (y) => [T(y, 8, 5), T(y, 8, 12)],
    harvest: (y) => [T(y, 9, 22), T(y, 11, 16)],
    masquerade: (y) => [T(y, 10, 28), T(y, 11, 4)],
    diwali: (y) => { const [m, d] = DIWALI[y] ?? [10, 28]; return [T(y, m, d - 3), T(y, m, d + 4)]; },
    kwanzaa: (y) => [T(y, 12, 26), T(y, 12, 33)],
  };
  const MOVING = { hanukkah: OWN_DAY_MOVING.hanukkah, lunar: (y) => LUNAR_NY[y] ?? [2, 1], diwali: (y) => DIWALI[y] ?? [10, 28] };
  const cal = {
    ids: ['winter', 'christmas', 'hanukkah', ...FUTURE],
    on: (id, now) => {
      if (!FUTURE.includes(id)) return holidayOn(id, now, { override: { holiday: null, night: null } });
      const t = new Date(now).getTime(), y = new Date(now).getFullYear();
      return [y - 1, y].some((yy) => { const [a, b] = WIN[id](yy); return t >= a && t < b; });
    },
    window: (id, y) => (FUTURE.includes(id) ? (([from, to]) => ({ from, to }))(WIN[id](y)) : holidayWindow(id, y)),
    ownDay: (id, y) => holidayOwnDay(id, y, MOVING),
  };
  const shown = (m, d, y, p = 'auto') => { setHolidayOverride(null); return pickHoliday(p, at(m, d, y), cal)?.id; };
  const days = (y, m, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [m, a + i, y]);

  it('the own-day table: the spec dates, and a missing one is no day at all', () => {
    const md = (id, y) => { const t = holidayOwnDay(id, y, MOVING); return t === null ? null : [new Date(t).getMonth() + 1, new Date(t).getDate()]; };
    expect(['valentine', 'spring', 'summer', 'catday', 'harvest', 'masquerade', 'kwanzaa', 'christmas'].map((id) => md(id, 2027)))
      .toEqual([[2, 14], [3, 20], [6, 21], [8, 8], [9, 22], [10, 31], [12, 26], [12, 25]]);
    expect(md('lunar', 2029)).toEqual([2, 13]); expect(md('diwali', 2030)).toEqual([10, 26]); expect(md('hanukkah', 2027)).toEqual([12, 24]);
    expect(md('winter', 2027)).toBe(null); expect(md('nonsense', 2027)).toBe(null);
  });

  it('valentine / lunar: 2027 Friendship Day 11 to 17 Feb, Lunar either side; 2029 Lunar 12 and 13 Feb then Friendship 14 to 17', () => {
    for (const [m, d, y] of days(2027, 2, 5, 10)) expect(shown(m, d, y), `${d} Feb 2027`).toBe('lunar');
    for (const [m, d, y] of days(2027, 2, 11, 17)) expect(shown(m, d, y), `${d} Feb 2027`).toBe('valentine');
    for (const [m, d, y] of days(2027, 2, 18, 20)) expect(shown(m, d, y), `${d} Feb 2027`).toBe('lunar');
    expect(shown(2, 11, 2029)).toBe('valentine');
    for (const d of [12, 13]) expect(shown(2, d, 2029), `${d} Feb 2029`).toBe('lunar');
    for (const d of [14, 15, 16, 17]) expect(shown(2, d, 2029), `${d} Feb 2029`).toBe('valentine');
    for (const d of [18, 20, 27]) expect(shown(2, d, 2029), `${d} Feb 2029`).toBe('lunar');
    expect(shown(2, 9, 2028)).toBe('lunar'); expect(shown(2, 11, 2028)).toBe('valentine'); // Lunar 2028 ends 9 Feb: no overlap
    for (const [m, d, y] of days(2030, 2, 11, 17)) expect(shown(m, d, y), `${d} Feb 2030`).toBe('valentine'); // Lunar's own day is 3 Feb
  });

  it('harvest / masquerade: Masquerade shows all seven days, 28 Oct to 3 Nov, every year, Harvest held for the Menu', () => {
    const diwaliNearer = { 2027: ['10-28', '10-29', '10-30'], 2029: ['11-3'], 2030: ['10-28'] };
    for (const y of [2027, 2028, 2029, 2030]) for (const [m, d] of [...days(y, 10, 28, 31), ...days(y, 11, 1, 3)]) {
      if ((diwaliNearer[y] ?? []).includes(`${m}-${d}`)) continue;
      setHolidayOverride(null);
      const h = pickHoliday('auto', at(m, d, y), cal);
      expect(h.id, `${d}/${m}/${y}`).toBe('masquerade');
      expect(h.others).toContain('harvest');
    }
  });

  it('harvest / diwali: Diwali shows on every day of its window that Masquerade does not hold, Harvest named after it', () => {
    const rows = [[2027, 10, 26, 27], [2028, 10, 14, 20], [2029, 11, 4, 8], [2030, 10, 23, 27]];
    for (const [y, m, a, b] of rows) for (const [mm, d, yy] of days(y, m, a, b)) {
      setHolidayOverride(null);
      const h = pickHoliday('auto', at(mm, d, yy), cal);
      expect(h.id, `${d}/${mm}/${yy}`).toBe('diwali');
      expect(h.others).toContain('harvest');
    }
  });

  it('masquerade / diwali: 2027 Diwali 26 to 30 Oct, Masquerade 31 Oct to 3 Nov; 2029 and 2030 go by the nearer own day', () => {
    for (const [m, d, y] of days(2027, 10, 26, 30)) expect(shown(m, d, y), `${d} Oct 2027`).toBe('diwali');
    for (const [m, d, y] of [...days(2027, 10, 31, 31), ...days(2027, 11, 1, 3)]) expect(shown(m, d, y), `${d}/${m} 2027`).toBe('masquerade');
    expect(shown(11, 2, 2029)).toBe('masquerade'); expect(shown(11, 3, 2029)).toBe('diwali'); // own days 31 Oct and 5 Nov
    expect(shown(10, 28, 2030)).toBe('diwali'); expect(shown(10, 29, 2030)).toBe('masquerade'); // own days 26 and 31 Oct
    expect(shown(10, 20, 2028)).toBe('diwali'); expect(shown(10, 28, 2028)).toBe('masquerade'); // none in 2028
  });

  it('christmas / hanukkah / kwanzaa: Kwanzaa from 26 Dec (Hanukkah 2027 loses nights 3 to 8 on the home, still named in the Menu); 25 Dec stays Christmas', () => {
    for (const y of [2027, 2028, 2029, 2030]) { expect(shown(12, 25, y), `25 Dec ${y}`).not.toBe('kwanzaa'); expect(shown(12, 26, y), `26 Dec ${y}`).toBe('kwanzaa'); }
    for (const d of [26, 27, 28, 29, 30, 31]) expect(shown(12, d, 2027), `${d} Dec 2027`).toBe('kwanzaa');
    expect(shown(1, 1, 2028)).toBe('kwanzaa');
    setHolidayOverride(null);
    expect(pickHoliday('auto', at(12, 28, 2027), cal).others).toContain('hanukkah');
    expect(shown(12, 25, 2027)).toBe('christmas');
    for (const d of [26, 27, 28]) expect(shown(12, d, 2030), `${d} Dec 2030`).toBe('kwanzaa');
    expect(shown(12, 22, 2030)).toBe('hanukkah');
  });

  it('every listed id is honoured as the Settings pick inside its window, and Automatic is used outside it', () => {
    setHolidayOverride(null);
    const cases = [['valentine', 2, 12, 2029], ['lunar', 2, 14, 2027], ['harvest', 10, 30, 2027], ['masquerade', 11, 1, 2028], ['diwali', 11, 1, 2027], ['kwanzaa', 12, 27, 2027], ['hanukkah', 12, 27, 2027], ['christmas', 12, 10, 2026]];
    for (const [id, m, d, y] of cases) expect(pickHoliday(id, at(m, d, y), cal)?.id, `${id} ${d}/${m}/${y}`).toBe(id);
    expect(pickHoliday('valentine', at(2, 9, 2027), cal)?.id).toBe('lunar'); // out of window: Automatic
    expect(pickHoliday('spring', at(7, 4, 2027), cal)).toBe(null);
    expect(pickHoliday('off', at(2, 14, 2027), cal)).toBe(null);
    expect(pickHoliday('nonsense', at(2, 14, 2027), cal)?.id).toBe('valentine');
  });

  it('`others` is a list in the shown-first order: the Menu can name three; `other` is its first', () => {
    setHolidayOverride(null);
    const h = pickHoliday('auto', at(10, 31, 2027), cal);
    expect(h.id).toBe('masquerade'); expect(h.others).toEqual(['diwali', 'harvest']); expect(h.other).toBe('diwali');
    expect(pickHoliday('auto', at(12, 20, 2026))).toMatchObject({ id: 'christmas', others: [], other: null });
    expect(pickHoliday('auto', at(12, 5, 2026))).toMatchObject({ id: 'hanukkah', others: ['christmas'], other: 'christmas' });
  });
});

describe('New Year moment (NY1)', () => {
  it('newYearDay returns eve on 31 Dec, day on 1 Jan, null otherwise, only while Winter Lights is open', () => {
    for (const y of [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035]) {
      expect(newYearDay(at(12, 31, y))).toBe('eve');
      expect(newYearDay(at(1, 1, y + 1))).toBe('day');
      expect(newYearDay(at(12, 30, y))).toBe(null);
      expect(newYearDay(at(1, 2, y + 1))).toBe(null);
    }
    expect(newYearDay(at(7, 4, 2026))).toBe(null);
  });
  it('newYearDay returns null when Winter Lights is not open (after 6 Jan or before 1 Dec)', () => {
    expect(newYearDay(at(1, 7, 2027))).toBe(null);
    expect(newYearDay(at(11, 30, 2026))).toBe(null);
    expect(newYearDay(at(2, 1, 2026))).toBe(null);
  });
  it('the New Year phrases pass holidayBannedIn', () => {
    expect(holidayBannedIn('Almost a new year! Happy walking.')).toBe(null);
    expect(holidayBannedIn("Happy New Year! Here's to a year of walks.")).toBe(null);
  });
  it('src/ui/newyear.js does not store state in localStorage, sessionStorage, or save records', () => {
    const src = readSource('../src/ui/newyear.js');
    expect(src).not.toMatch(/localStorage\b|sessionStorage\b|\.holidays\b|\.holidayFinds\b|\.catalogue\b/);
  });
});
