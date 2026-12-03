// Winter Lights' snow-stars (src/world/holidayfinds.js, src/foundwear/holidaywear.js holidayFindStep, progression recordHolidayFind):
// one snow-star a walk in the Winter Lights window, on a spot of its own, never moving the Christmas and Hanukkah finds; one counted a
// walk, apart from those; every three kept give the next of the four Winter Lights pieces she does not own (Lantern Charm, Snow Cap,
// Light-string Scarf, Star Topper), so a child who keeps neither religious holiday can still earn all four. No paws, nothing missed:
// a later winter carries on where she stopped. The save keys stay additive (`holidayFinds.winter<year>`, `holidays.winter<year>`).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';
import { bannedIn, withOffWords } from './helpers/offwords.js';

stubCanvasDocument();

const hf = await import('../src/world/holidayfinds.js');
hf.bind(hf.NEEDS.map((k) => THREE[k]));
const { planHolidayFinds, createHolidayFinds, holidayFinds, WALK_KEY, WINTER_WALK_KEY, HOLIDAY_FIND_KINDS } = hf;
const { HOLIDAY_FIND_SPOTS } = await import('../src/world/holidayspots.js');
const { createProgression, sanitizeSave } = await import('../src/progression.js');
const { holidayFindStep, holidayFindsMax, holidayPrizeIds, sanitizeHolidayFinds, mergeHolidayFinds, HOLIDAY_FINDS_NEEDED } = await import('../src/foundwear/holidaywear.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { phrase } = await import('../src/clanphrases.js');

const XMAS = { christmas: true, hanukkah: false, night: 0 };
const BOTH = { christmas: true, hanukkah: true, night: 3 };
const WINTER = { christmas: false, hanukkah: false, night: 0 };
const PIECES = ['lanterncharm', 'snowcap', 'lightscarf', 'startopper'];
const day = (m, d, y = 2026) => new Date(y, m - 1, d, 12);

afterEach(() => setHolidayOverride(null));

describe('which walks have a snow-star', () => {
  const plan = (set, winter, seed = 12345, extra = {}) => planHolidayFinds({ areaId: 'park', set, winter, seed, ...extra });
  it('Winter Lights adds one snow-star on a spot of its own, and never moves the Christmas or Hanukkah finds', () => {
    expect(HOLIDAY_FIND_KINDS.snowstar).toBe('winter');
    for (const place of Object.keys(HOLIDAY_FIND_SPOTS)) {
      for (let seed = 1; seed < 60; seed++) {
        for (const set of [XMAS, BOTH]) {
          const without = planHolidayFinds({ areaId: place, set, seed: seed * 7919 });
          const withStar = planHolidayFinds({ areaId: place, set, winter: true, seed: seed * 7919 });
          expect(withStar.slice(0, 2)).toEqual(without);
          expect(withStar.length).toBe(3);
          expect(withStar[2]).toMatchObject({ kind: 'snowstar', holiday: 'winter' });
          expect(new Set(withStar.map((f) => f.id)).size).toBe(3);
        }
      }
    }
  });
  it('Winter Lights alone (a family that keeps neither, or after Christmas) gives one snow-star', () => {
    const p = plan(WINTER, true);
    expect(p.map((f) => f.kind)).toEqual(['snowstar']);
    expect(plan(null, true).map((f) => f.kind)).toEqual(['snowstar']);
    expect(plan(WINTER, false)).toEqual([]);
  });
  it('none in the den, on the guided first walk, without a seed, or in a place with only two spots', () => {
    expect(plan(WINTER, true, 5, { isDen: true })).toEqual([]);
    expect(plan(WINTER, true, 5, { lessonKind: 'first' })).toEqual([]);
    expect(plan(WINTER, true, NaN)).toEqual([]);
    expect(planHolidayFinds({ areaId: 'x', set: XMAS, winter: true, seed: 5, spots: { x: [[1, 1], [9, 9]] } }).map((f) => f.kind)).toEqual(['ornament', 'ornament']);
  });
  it('the same seed puts the snow-star on the same spot (both devices of a room)', () => {
    expect(plan(BOTH, true, 99)).toEqual(plan(BOTH, true, 99));
    const spots = new Set();
    for (let seed = 1; seed < 200; seed++) spots.add(plan(WINTER, true, seed * 104729)[0].id);
    expect(spots.size).toBeGreaterThan(1);
  });
  it('the walk reads the clock and the Settings choice: Winter Lights alone after Christmas, none when Off or outside the window', () => {
    setHolidayOverride(null);
    const late = holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, now: day(12, 28) });
    expect(late.finds.map((f) => f.kind)).toEqual(['snowstar']);
    late.dispose();
    const jan = holidayFinds(new THREE.Scene(), { areaId: 'house', seed: 5, pick: 'christmas', now: day(1, 3, 2027) });
    expect(jan.finds.map((f) => f.kind)).toEqual(['snowstar']);
    jan.dispose();
    expect(holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, pick: 'off', now: day(12, 28) })).toBe(null);
    expect(holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, now: day(1, 8, 2027) })).toBe(null);
    setHolidayOverride({ holiday: 'winter' });
    const pinned = holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, now: day(7, 4) });
    expect(pinned.finds.map((f) => f.kind)).toEqual(['snowstar']);
    pinned.dispose();
  });
  it('a snow-star on the ground is one small group with a twinkle, and is picked up like the others', () => {
    const scene = new THREE.Scene();
    const live = createHolidayFinds(scene, { plan: planHolidayFinds({ areaId: 'farm', set: WINTER, winter: true, seed: 4242 }) });
    const [f] = live.finds;
    expect(f.group.children.length).toBeGreaterThanOrEqual(2);
    let tris = 0;
    f.group.traverse((o) => { if (o.isMesh && o !== f.twinkle) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    expect(tris).toBeGreaterThan(0);
    expect(tris).toBeLessThan(120);
    const a = live.update(0.016, 1, { x: f.x + 0.3, z: f.z, pawsY: 0, camera: null, remotes: null, busy: false });
    expect(a.find).toBe(f);
    live.dispose();
    expect(scene.children.filter((c) => c.userData.holidayFind).length).toBe(0);
  });
});

describe('the step: every three snow-stars, the next piece she lacks', () => {
  it('Winter Lights has its four pieces in bit order, so twelve finds a year at most', () => {
    expect(holidayPrizeIds('winter')).toEqual(PIECES);
    expect(holidayFindsMax('winter')).toBe(4 * HOLIDAY_FINDS_NEEDED);
    expect(holidayFindsMax('christmas')).toBe(HOLIDAY_FINDS_NEEDED);
  });
  it('the next piece is the first she does not own, whatever she earned before', () => {
    const owns = (ids) => (id) => ids.includes(id);
    expect(holidayFindStep('winter', 0)).toEqual({ count: 1, counted: true, done: false, bit: null, piece: null, next: 'lanterncharm' });
    expect(holidayFindStep('winter', 2)).toEqual({ count: 3, counted: true, done: false, bit: 0, piece: 'lanterncharm', next: 'snowcap' });
    expect(holidayFindStep('winter', 2, owns(['lanterncharm', 'lightscarf']))).toEqual({ count: 3, counted: true, done: false, bit: 1, piece: 'snowcap', next: 'startopper' });
    expect(holidayFindStep('winter', 5, owns(['lanterncharm', 'snowcap', 'lightscarf']))).toEqual({ count: 6, counted: true, done: true, bit: 3, piece: 'startopper', next: null });
    expect(holidayFindStep('winter', 1, owns(PIECES))).toEqual({ count: 1, counted: false, done: true, bit: null, piece: null, next: null });
    expect(holidayFindStep('winter', 12)).toMatchObject({ count: 12, counted: false, done: true, bit: null });
  });
  it('Christmas and Hanukkah are unchanged: one piece at three, nothing after', () => {
    expect(holidayFindStep('christmas', 1)).toEqual({ count: 2, counted: true, done: false, bit: null });
    expect(holidayFindStep('hanukkah', 2)).toEqual({ count: 3, counted: true, done: true, bit: 0 });
    expect(holidayFindStep('christmas', 3)).toEqual({ count: 3, counted: false, done: true, bit: null });
    expect(holidayFindStep('easter', 0)).toMatchObject({ counted: false, done: true });
  });
});

describe('the counter and the four pieces', () => {
  const fresh = () => createProgression(memoryStorage());
  const owned = (p) => PIECES.filter((id) => p.state.unlocked.accessories.includes(id));
  it('twelve snow-stars give the four pieces, one every three, in order, never put on, and no paws', () => {
    setHolidayOverride(null);
    const p = fresh();
    const points = p.state.points;
    const equipped = JSON.stringify(p.state.equipped);
    const got = [];
    for (let i = 1; i <= 12; i++) {
      const r = p.recordHolidayFind('winter', day(12, 5 + i));
      expect(r.count).toBe(i);
      expect(r.earned).toBe(i % 3 === 0);
      if (r.earned) got.push(r.piece);
      expect(r.done).toBe(i === 12);
    }
    expect(got).toEqual(PIECES);
    expect(owned(p)).toEqual(PIECES);
    expect(p.state.holidays.winter2026).toBe(0b1111);
    expect(p.state.holidayFinds).toEqual({ winter2026: 12 });
    expect(p.recordHolidayFind('winter', day(12, 30))).toEqual({ count: 12, done: true, earned: false, piece: null, next: null });
    expect(p.state.points).toBe(points);
    expect(JSON.stringify(p.state.equipped)).toBe(equipped);
  });
  it('the window runs into January: a find on 6 Jan counts for the winter that began in December; 7 Jan has none', () => {
    setHolidayOverride(null);
    const p = fresh();
    expect(p.recordHolidayFind('winter', day(1, 6, 2027))).toMatchObject({ count: 1, next: 'lanterncharm' });
    expect(p.state.holidayFinds).toEqual({ winter2026: 1 });
    expect(p.recordHolidayFind('winter', day(1, 7, 2027))).toBe(null);
    expect(p.recordHolidayFind('winter', day(11, 30))).toBe(null);
  });
  it('snow-stars count apart from Christmas and Hanukkah', () => {
    setHolidayOverride(null);
    const p = fresh();
    for (let i = 0; i < 3; i++) { p.recordHolidayFind('christmas', day(12, 10)); p.recordHolidayFind('winter', day(12, 10)); }
    expect(p.state.holidayFinds).toEqual({ christmas2026: 3, winter2026: 3 });
    expect(owned(p)).toEqual(['lanterncharm']);
    expect(p.state.unlocked.accessories.includes('littlegoldstar')).toBe(true);
  });
  it('nothing is missed: a later winter carries on from the pieces she has, and those stay hers', () => {
    setHolidayOverride(null);
    const storage = memoryStorage();
    const p = createProgression(storage);
    for (let i = 0; i < 7; i++) p.recordHolidayFind('winter', day(12, 20));
    expect(owned(p)).toEqual(['lanterncharm', 'snowcap']);
    const q = createProgression(storage); // a reload, and next December
    expect(q.state.holidayFinds).toEqual({ winter2026: 7 });
    expect(owned(q)).toEqual(['lanterncharm', 'snowcap']);
    const later = [];
    for (let i = 0; i < 8; i++) later.push(q.recordHolidayFind('winter', day(12, 10, 2027)));
    expect(later[2]).toMatchObject({ count: 3, earned: true, piece: 'lightscarf', next: 'startopper', done: false });
    expect(later[5]).toMatchObject({ count: 6, earned: true, piece: 'startopper', next: null, done: true });
    expect(later[6]).toEqual({ count: 6, done: true, earned: false, piece: null, next: null });
    expect(owned(q)).toEqual(PIECES);
    expect(q.state.holidays).toEqual({ winter2026: 0b0011, winter2027: 0b1100 });
    expect(q.state.holidayFinds).toEqual({ winter2026: 7, winter2027: 6 });
  });
});

describe('what a snow-star does in a walk (handle)', () => {
  const D = day(12, 10);
  function setup(set = BOTH) {
    setHolidayOverride(null);
    const progression = createProgression(memoryStorage());
    const marks = new Map();
    const log = { count: (k) => marks.get(k) ?? 0, mark: (k) => marks.set(k, 1) };
    const toasts = [];
    const sounds = [];
    const live = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set, winter: true, seed: 77 }) });
    const ctx = { progression, log, hud: { toast: (t) => toasts.push(t) }, audio: { fanfare: () => sounds.push('fanfare') }, fx: null, cat: { position: { x: 0, y: 0, z: 0 } }, now: D };
    return { progression, log, toasts, sounds, live, ctx };
  }
  const star = (live) => live.finds.find((f) => f.kind === 'snowstar');
  it('a snow-star and a Christmas or Hanukkah find on the same walk both count, each once', () => {
    const { progression, live, ctx, toasts, log } = setup();
    const other = live.finds.find((f) => f.holiday !== 'winter');
    live.handle({ find: other, by: 'me', petName: null }, ctx);
    live.handle({ find: star(live), by: 'me', petName: null }, ctx);
    expect(toasts[1]).toBe(`A sparkly snow-star! That is 1 of 3 for the ${phrase('wear.lanterncharm.name')}. ❄️`);
    expect(progression.state.holidayFinds).toEqual({ [`${other.holiday}2026`]: 1, winter2026: 1 });
    expect([log.count(WALK_KEY), log.count(WINTER_WALK_KEY)]).toEqual([1, 1]);
  });
  it('one snow-star counts a walk (a walk picked up again does not count it twice, and it stays off the ground)', () => {
    const { progression, live, ctx, log } = setup(WINTER);
    live.handle({ find: star(live), by: 'me', petName: null }, ctx);
    const again = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set: WINTER, winter: true, seed: 77 }) });
    again.restore(log);
    expect(again.finds[0].taken).toBe(true);
    expect(again.handle({ find: again.finds[0], by: 'me', petName: null }, ctx)).toBe(false);
    expect(progression.state.holidayFinds).toEqual({ winter2026: 1 });
  });
  it('the third gives the next piece with the fanfare and names it; the twelfth says all four', () => {
    const { progression, ctx, toasts, sounds } = setup(WINTER);
    const walk = () => {
      const live = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set: WINTER, winter: true, seed: 77 }) });
      const marks = new Map();
      live.handle({ find: live.finds[0], by: 'me', petName: null }, { ...ctx, log: { count: (k) => marks.get(k) ?? 0, mark: (k) => marks.set(k, 1) } });
    };
    for (let i = 0; i < 3; i++) walk();
    expect(sounds).toEqual(['fanfare']);
    expect(toasts[2]).toBe(`That is three! The ${phrase('wear.lanterncharm.name')} is yours for keeps, and more snow-stars are out there. ⭐`);
    walk();
    expect(toasts[3]).toBe(`A sparkly snow-star! That is 1 of 3 for the ${phrase('wear.snowcap.name')}. ❄️`);
    for (let i = 0; i < 8; i++) walk();
    expect(sounds.length).toBe(4);
    expect(toasts[11]).toBe(`That is three! The ${phrase('wear.startopper.name')} is yours for keeps. That is all four Winter Lights pieces! ⭐`);
    walk();
    expect(toasts[12]).toBe(phrase('holiday.find.kept'));
    expect(PIECES.every((id) => progression.state.unlocked.accessories.includes(id))).toBe(true);
  });
  it('a partner reaching it counts for her too', () => {
    const { progression, live, ctx, toasts } = setup(WINTER);
    live.handle({ find: star(live), by: 'partner', petName: 'Pip' }, ctx);
    expect(toasts[0]).toMatch(/^Pip found one, and it counts for you both\. A sparkly snow-star!/);
    expect(progression.state.holidayFinds).toEqual({ winter2026: 1 });
  });
});

describe('the save keys (additive: holidayFinds.winter<year>, holidays.winter<year>)', () => {
  it('round trips through a save and keeps the pieces it names', () => {
    const out = sanitizeSave({ version: 4, holidayFinds: { winter2026: 7, christmas2026: 2 }, holidays: { winter2026: 3 } });
    expect(out.holidayFinds).toEqual({ winter2026: 7, christmas2026: 2 });
    expect(sanitizeSave(JSON.parse(JSON.stringify(out))).holidayFinds).toEqual(out.holidayFinds);
    expect(out.unlocked.accessories).toEqual(expect.arrayContaining(['lanterncharm', 'snowcap']));
    expect(sanitizeHolidayFinds({ winter2026: 13, winter2027: -1, winter20x: 2 })).toEqual({ winter2026: 12 });
  });
  it('a merge and a cloud load keep the larger count', () => {
    expect(mergeHolidayFinds({ winter2026: 4 }, { winter2026: 9, christmas2026: 1 })).toEqual({ winter2026: 9, christmas2026: 1 });
    setHolidayOverride(null);
    const p = createProgression(memoryStorage());
    for (let i = 0; i < 4; i++) p.recordHolidayFind('winter', day(12, 10));
    p.replaceFromPayload(sanitizeSave({ version: 4, holidayFinds: { winter2026: 2 } }));
    expect(p.state.holidayFinds).toEqual({ winter2026: 4 });
    expect(p.state.unlocked.accessories.includes('lanterncharm')).toBe(true);
  });
});

describe('the words', () => {
  const lines = () => [phrase('holiday.find.snowstar', 2, phrase('wear.snowcap.name')), phrase('holiday.find.done.winter', phrase('wear.snowcap.name')), phrase('holiday.find.done.winterall', phrase('wear.startopper.name'))];
  it('plain, the same in the everyday set, nothing banned, no countdown, no money, no star of David', () => {
    const a = lines();
    expect(withOffWords(lines)).toEqual(a);
    for (const t of a) {
      expect(bannedIn(t), t).toBe(null);
      expect(t).not.toMatch(/undefined|✡|🔯|\bdays? left\b|\bhurry\b|\blast chance\b|\bmissed\b|\$|\bbuy\b|paw|point/i);
    }
  });
});
