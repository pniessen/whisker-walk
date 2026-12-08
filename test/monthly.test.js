// The monthly events (src/monthly.js, src/world/monthlyfinds.js; behind ?monthly=1): the calendar by the local date, the flag, the hidden
// things and their spots, the piece earned on a walk that finds them all and kept in unlocked.accessories (no save key), the dress-up card,
// and the words in both sets.
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';
import { bannedIn, withOffWords } from './helpers/offwords.js';
import { buildCat } from '../src/cat/model.js';
import { PRESETS, triangles } from './helpers/catfingerprint.js';

stubCanvasDocument();

const hf = await import('../src/world/holidayfinds.js');
hf.bind(hf.NEEDS.map((k) => THREE[k]));
const mf = await import('../src/world/monthlyfinds.js');
const { MONTHLY_EVENTS, MONTHLY_WEAR, MONTHLY_CATALOG, MONTHLY_IDS, monthlyEvent, monthlyOn, monthlyPieceShown, setMonthly } = await import('../src/monthly.js');
const { createProgression, sanitizeSave, CATALOG, isPrizeAccessory, isTradeableAccessory } = await import('../src/progression.js');
const { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } = await import('../src/world/holidayspots.js');
const { MONTHLY_LINES } = await import('../src/world/monthlywords.js');
const { phrase } = await import('../src/clanphrases.js');
const { renderSlotPickerHtml } = await import('../src/ui/dressingroom.js');

afterEach(() => setMonthly(null));
const jan = new Date(2027, 0, 20, 12), feb = new Date(2027, 1, 14, 12), mar = new Date(2027, 2, 31, 23, 59);

describe('the calendar', () => {
  it('is off by default and with no address', () => {
    expect(monthlyOn()).toBe(false);
    expect(monthlyEvent(jan)).toBe(null);
  });
  it('is the local date: January from the 7th, February, March, then none until another entry is added', () => {
    setMonthly(true);
    expect(monthlyEvent(new Date(2027, 0, 6, 23, 59))).toBe(null); // Winter Lights is still on
    expect(monthlyEvent(new Date(2027, 0, 7, 0, 0))?.month).toBe('2027-01');
    expect(monthlyEvent(jan)?.piece).toBe('cosybeanie');
    expect(monthlyEvent(new Date(2027, 1, 1, 0, 0))?.month).toBe('2027-02');
    expect(monthlyEvent(feb)?.piece).toBe('kindnesscap');
    expect(monthlyEvent(mar)?.piece).toBe('clovercap');
    expect(monthlyEvent(new Date(2027, 3, 1, 0, 0))).toBe(null);
    expect(monthlyEvent(NaN)).toBe(null);
  });
  it('a pinned month (the address ?monthly=2027-02) wins over the clock; an unknown one is no event', () => {
    setMonthly('2027-02');
    expect(monthlyOn()).toBe(true);
    expect(monthlyEvent(new Date(2030, 5, 5))?.month).toBe('2027-02');
    setMonthly('2031-05');
    expect(monthlyEvent(jan)).toBe(null);
  });
  it('each entry has a place with five hand-placed spots, a piece of its own, and its months do not overlap', () => {
    const seen = new Set();
    MONTHLY_EVENTS.forEach((e, i) => {
      expect(Object.isFrozen(e)).toBe(true);
      expect(e.count).toBe(5);
      expect(Object.hasOwn(mf.LOOKS, e.look)).toBe(true);
      expect(MONTHLY_IDS).toContain(e.piece);
      expect(seen.has(e.piece)).toBe(false); seen.add(e.piece);
      expect([...HOLIDAY_FIND_SPOTS[e.area], ...HOLIDAY_STAR_SPOTS[e.area]].length).toBeGreaterThanOrEqual(5);
      if (i) expect(new Date(...MONTHLY_EVENTS[i - 1].to.map((v, k) => (k === 1 ? v - 1 : v))).getTime()).toBeLessThanOrEqual(new Date(...e.from.map((v, k) => (k === 1 ? v - 1 : v))).getTime());
    });
    expect(MONTHLY_WEAR.map((r) => r.id)).toEqual(MONTHLY_EVENTS.map((e) => e.piece));
  });
});

describe('the plan', () => {
  const plan = (o = {}) => mf.planMonthlyFinds({ areaId: 'neighborhood', now: jan, ...o });
  it('is empty with the flag off, in another place, in the den, on the first walk, and once the piece is hers', () => {
    expect(plan()).toEqual([]);
    setMonthly(true);
    expect(plan().length).toBe(5);
    expect(plan({ areaId: 'park' })).toEqual([]);
    expect(plan({ isDen: true })).toEqual([]);
    expect(plan({ lessonKind: 'first' })).toEqual([]);
    expect(plan({ owned: ['cosybeanie'] })).toEqual([]);
    expect(plan({ now: new Date(2027, 3, 9) })).toEqual([]);
  });
  it('is the same on every call (no random draw), five distinct spots from the proven ones', () => {
    setMonthly(true);
    expect(plan()).toEqual(plan());
    for (const [area, now] of [['neighborhood', jan], ['market', feb], ['park', mar]]) {
      const p = mf.planMonthlyFinds({ areaId: area, now });
      expect(new Set(p.map((f) => f.id)).size).toBe(5);
      expect(new Set(p.map((f) => `${f.x},${f.z}`)).size).toBe(5);
      const known = [...HOLIDAY_FIND_SPOTS[area], ...HOLIDAY_STAR_SPOTS[area]].map((s) => s.join(','));
      for (const f of p) expect(known).toContain(`${f.x},${f.z}`);
    }
  });
  it('the cards: each month has a plain, clean intro and found line, the same in both sets', () => {
    setMonthly(true);
    for (const [area, now] of [['neighborhood', jan], ['market', feb], ['park', mar]]) {
      const intro = mf.monthlyIntro(mf.planMonthlyFinds({ areaId: area, now }));
      expect(intro).toContain('5');
      expect(bannedIn(intro)).toBe(null);
      expect(withOffWords(() => mf.monthlyIntro(mf.planMonthlyFinds({ areaId: area, now })))).toBe(intro);
    }
    for (const [k, f] of Object.entries(MONTHLY_LINES)) {
      const line = typeof f === 'function' ? f('Pip', 5) : f;
      expect(bannedIn(line), k).toBe(null);
      expect(withOffWords(() => phrase(k, 'Pip', 5)), k).toBe(phrase(k, 'Pip', 5));
    }
  });
});

describe('a walk with the hunt', () => {
  function walk(area, now, storage = memoryStorage()) {
    setMonthly(true);
    const scene = new THREE.Scene();
    const progression = createProgression(storage);
    const live = hf.holidayFinds(scene, { areaId: area, pick: 'off', seed: 7, now, owned: progression.state.unlocked.accessories, monthly: progression.state.monthly });
    const marks = new Map(), toasts = [], sounds = [];
    const log = { count: (k) => marks.get(k) ?? 0, mark: (k) => marks.set(k, 1) };
    const ctx = { progression, log, hud: { toast: (t) => toasts.push(t) }, audio: { fanfare: () => sounds.push('fanfare') }, fx: null, cat: null, now };
    return { storage, progression, live, toasts, sounds, ctx, scene };
  }
  it('draws five things, each a small cheap group, and gives the intro as the arrival card', () => {
    const { live, scene } = walk('neighborhood', jan);
    expect(live.finds.length).toBe(5);
    expect(live.intro).toMatch(/lost mittens/);
    expect(scene.children.filter((c) => c.userData.holidayFind).length).toBe(5);
    for (const f of live.finds) { let tri = 0; f.group.traverse((o) => { if (o.isMesh && o !== f.twinkle) tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); expect(tri).toBeLessThan(200); }
  });
  it('finds counted along the way, the last gives the piece (once, kept across a reload; the hunt key is clear again)', () => {
    const { live, toasts, sounds, ctx, progression, storage } = walk('neighborhood', jan);
    live.finds.forEach((f, i) => {
      expect(live.handle({ find: f, by: 'me', petName: null }, ctx)).toBe(true);
      if (i < 4) expect(progression.state.unlocked.accessories).not.toContain('cosybeanie');
    });
    expect(toasts[0]).toBe('A lost mitten! That is 1 of 5. 🧤');
    expect(toasts[3]).toContain('4 of 5');
    expect(toasts[4]).toContain('Cosy Mitten Beanie');
    expect(sounds).toEqual(['fanfare']);
    expect(progression.state.unlocked.accessories).toContain('cosybeanie');
    expect(progression.state.monthly).toEqual({ month: '', found: [] });
    expect(createProgression(storage).state.unlocked.accessories).toContain('cosybeanie');
    expect(progression.earnMonthlyPiece('cosybeanie')).toBe(false);
    expect(progression.earnMonthlyPiece('snowcap')).toBe(false);
    expect(progression.earnMonthlyPiece('nonsense')).toBe(false);
  });
  it('a partner picking one up counts for the child too, and a thing taken is never counted twice', () => {
    const { live, toasts, ctx } = walk('market', feb);
    const [a, b] = live.finds;
    expect(live.handle({ find: a, by: 'partner', petName: 'Pip' }, ctx)).toBe(true);
    expect(toasts[0]).toContain('Pip found one');
    expect(live.handle({ find: a, by: 'me', petName: null }, ctx)).toBe(false);
    expect(live.handle({ find: b, by: 'me', petName: null }, ctx)).toBe(true);
    expect(toasts[1]).toContain('2 of 5');
  });
  it('a hunt carries over across two walks: the second walk has only what is left, and the last find gives the piece', () => {
    const storage = memoryStorage();
    const one = walk('neighborhood', jan, storage);
    expect(one.live.finds.length).toBe(5);
    for (const f of one.live.finds.slice(0, 3)) expect(one.live.handle({ find: f, by: 'me', petName: null }, one.ctx)).toBe(true);
    expect(one.progression.state.monthly.found.length).toBe(3);
    expect(one.progression.state.unlocked.accessories).not.toContain('cosybeanie');
    const two = walk('neighborhood', jan, storage);
    expect(two.live.finds.length).toBe(2);
    expect(two.live.intro).toContain('2');
    expect(two.live.finds.map((f) => f.id)).toEqual([3, 4].map((i) => `mf-2027-01-${i}`));
    two.live.finds.forEach((f) => two.live.handle({ find: f, by: 'me', petName: null }, two.ctx));
    expect(two.toasts[0]).toContain('4 of 5');
    expect(two.toasts[1]).toContain('Cosy Mitten Beanie');
    expect(two.sounds).toEqual(['fanfare']);
    expect(two.progression.state.monthly).toEqual(emptyMonthly());
    expect(createProgression(storage).state.unlocked.accessories).toContain('cosybeanie');
  });
  it('nothing in another month, with the flag off, or after the piece is hers', () => {
    expect(hf.holidayFinds(new THREE.Scene(), { areaId: 'neighborhood', pick: 'off', seed: 7, now: jan })).toBe(null);
    setMonthly(true);
    expect(hf.holidayFinds(new THREE.Scene(), { areaId: 'neighborhood', pick: 'off', seed: 7, now: jan, owned: ['cosybeanie'] })).toBe(null);
  });
});

describe('the pieces', () => {
  it('are prizes in the catalog, never sold or traded, hats of the cheap kind, named alike in both sets', () => {
    for (const r of MONTHLY_WEAR) {
      const a = CATALOG.accessories[r.id];
      expect(a).toBe(MONTHLY_CATALOG[r.id]);
      expect(a.prize).toBe(true); expect(a.price).toBe(0); expect(a.slot).toBe('head'); expect(a.monthly).toMatch(/^20\d\d-\d\d$/);
      expect(isPrizeAccessory(r.id)).toBe(true); expect(isTradeableAccessory(r.id)).toBe(false);
      expect(bannedIn(r.name())).toBe(null);
      expect(withOffWords(() => r.name())).toBe(r.name());
      for (const breed of PRESETS) {
        const bare = buildCat(breed, { head: null }), worn = buildCat(breed, { head: r.id });
        expect(triangles(worn) - triangles(bare), `${r.id} ${breed}`).toBeLessThanOrEqual(900);
      }
    }
  });
  it('a save keeps an owned piece, and drops a made-up one', () => {
    const out = sanitizeSave({ version: 4, unlocked: { accessories: ['clovercap', 'nopehat'] }, equipped: { head: 'clovercap' } });
    expect(out.unlocked.accessories).toContain('clovercap');
    expect(out.unlocked.accessories).not.toContain('nopehat');
    expect(out.equipped.head).toBe('clovercap');
  });
  it('the dress-up shows a monthly piece only once its month has begun, and never with the flag off', () => {
    const state = (owned) => ({ points: 100, unlocked: { cats: ['tabby'], accessories: owned, areas: ['neighborhood'] }, equipped: {}, walks: {} });
    vi.useFakeTimers({ toFake: ['Date'], now: feb });
    try {
      expect(renderSlotPickerHtml(state([]), CATALOG, 'head', null, null)).not.toContain('monthly hunt');
      setMonthly(true);
      const html = renderSlotPickerHtml(state([]), CATALOG, 'head', null, null);
      expect(html).toContain('Earned in a monthly hunt');
      expect((html.match(/Earned in a monthly hunt/g) ?? []).length).toBe(2); // January's and February's; March's is not here yet
      expect(renderSlotPickerHtml(state(['cosybeanie']), CATALOG, 'head', null, null)).toContain('Cosy Mitten Beanie');
    } finally { vi.useRealTimers(); }
    expect(monthlyPieceShown('2027-02', feb)).toBe(true);
    expect(monthlyPieceShown('2027-03', feb)).toBe(false);
  });
});

const { emptyMonthly, sanitizeMonthly, mergeMonthly } = await import('../src/monthlysave.js');
const { mergeSaves, useSaveTools } = await import('../src/catmerge.js');
const { SAVE_FORMAT } = await import('../src/saveformat.js');

describe('save format 6: the hunt carries over between walks', () => {
  const ids = (m, ...n) => n.map((i) => `mf-${m}-${i}`);
  it('the sanitizer keeps real finds of a real month, in order, once each, and nothing else', () => {
    expect(sanitizeMonthly(undefined)).toEqual(emptyMonthly());
    expect(sanitizeMonthly({ month: '2027-02', found: [...ids('2027-02', 3, 1, 3), 'mf-2027-02-5', 'mf-2027-01-0', 'x', 7, null] })).toEqual({ month: '2027-02', found: ids('2027-02', 1, 3) });
    expect(sanitizeMonthly({ month: '2031-02', found: ids('2031-02', 0) })).toEqual(emptyMonthly()); // not an event month
    expect(sanitizeMonthly({ month: '2027-02', found: ids('2027-01', 0) })).toEqual(emptyMonthly()); // another month's thing
    expect(sanitizeMonthly({ month: '2027-02', found: 'mf-2027-02-0' })).toEqual(emptyMonthly());
    expect(sanitizeMonthly({ month: ['2027-02'], found: [] })).toEqual(emptyMonthly());
    expect(sanitizeSave({ version: 4, monthly: { month: '2027-03', found: ids('2027-03', 2, 9) } }).monthly).toEqual({ month: '2027-03', found: ids('2027-03', 2) });
  });
  it('a format 5 save (no key) loads into 6 with an empty hunt and the new format', () => {
    const out = sanitizeSave({ version: 4, format: 5, points: 12 });
    expect(out.monthly).toEqual(emptyMonthly());
    expect(out.format).toBe(SAVE_FORMAT);
    expect(SAVE_FORMAT).toBeGreaterThanOrEqual(6); // the hunt arrived in 6
    expect(out.points).toBe(12);
  });
  it('the merge is the union of the finds of the same month, and the later month stands otherwise', () => {
    const a = { month: '2027-02', found: ids('2027-02', 0, 2) }, b = { month: '2027-02', found: ids('2027-02', 2, 4) };
    expect(mergeMonthly(a, b)).toEqual({ month: '2027-02', found: ids('2027-02', 0, 2, 4) });
    expect(mergeMonthly(a, emptyMonthly())).toEqual(a);
    expect(mergeMonthly(emptyMonthly(), b)).toEqual(b);
    const mar2 = { month: '2027-03', found: ids('2027-03', 1) };
    expect(mergeMonthly(a, mar2)).toEqual(mar2);
    expect(mergeMonthly(mar2, a)).toEqual(mar2);
    const L = sanitizeSave({ version: 4, monthly: a }), C = sanitizeSave({ version: 4, monthly: b });
    useSaveTools({ CATALOG, sanitizeSave, mergeColony: (x) => x, mergeUsage: (x) => x, sanitizeMarks: (x) => x, MARK_AREAS: [], CUSTOM_IDS: [], CUSTOM_BASE: 0, CUSTOM_MAX: 0, OUTFIT_IDS: [], sameWear: () => true, mergeJobs: (x) => x });
    expect(mergeSaves({ local: L, cloud: C }).save.monthly).toEqual({ month: '2027-02', found: ids('2027-02', 0, 2, 4) });
  });
  it('keepMonthlyFind keeps finds, starts a new month afresh, clears when all are kept, and refuses a made-up month', () => {
    const p = createProgression(memoryStorage());
    expect(p.keepMonthlyFind('2027-02', 1)).toEqual({ found: 1, total: 5, done: false });
    expect(p.keepMonthlyFind('2027-02', 1)).toEqual({ found: 1, total: 5, done: false });
    expect(p.keepMonthlyFind('2027-03', 0)).toEqual({ found: 1, total: 5, done: false });
    expect(p.state.monthly).toEqual({ month: '2027-03', found: ids('2027-03', 0) });
    expect(p.keepMonthlyFind('2031-01', 0)).toBe(null);
    expect(p.keepMonthlyFind('2027-03', 5)).toBe(null);
    expect(p.state.monthly.month).toBe('2027-03');
  });
  it('with the flag off nothing is planned or written', () => {
    const storage = memoryStorage();
    const progression = createProgression(storage);
    setMonthly(false);
    expect(hf.holidayFinds(new THREE.Scene(), { areaId: 'neighborhood', pick: 'off', seed: 7, now: jan, monthly: progression.state.monthly })).toBe(null);
    expect(createProgression(storage).state.monthly).toEqual(emptyMonthly());
  });
});
