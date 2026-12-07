// The den cats' wishes and feasts: the rules (src/denwishes.js), the save key, an old save, and the catch-up merge.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { emptyDenWishes, sanitizeDenWishes } from '../src/denwishes.js';
import { wishState, grantWish, holdFeast, feastOffer, mergeDenWishes, wishRefund, WISH_PRICES, FEAST_PRICES } from '../src/denwishrules.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { sanitizeSave, CATALOG, createProgression } from '../src/progression.js';
import { isStrayName } from '../src/straynames.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const W = (granted = {}, at = {}, feasts = []) => ({ granted, at, feasts });

describe('the wish rules', () => {
  it('prices are 100, 200, 300 and the feasts 300 to 1,500', () => {
    expect([...WISH_PRICES]).toEqual([100, 200, 300]);
    expect([...FEAST_PRICES]).toEqual([300, 600, 1000, 1500]);
  });
  it('the first wish is ready at once; the next only after a later walk, never by the clock', () => {
    const st = { points: 1000, denWishes: emptyDenWishes() };
    expect(wishState(st.denWishes, 'Biscuit', 7)).toBe('ready');
    expect(grantWish(st, 'Biscuit', 7)).toBe(true);
    expect(st.points).toBe(900);
    expect(wishState(st.denWishes, 'Biscuit', 7)).toBe('wait');
    expect(grantWish(st, 'Biscuit', 7)).toBe(false);
    expect(st.points).toBe(900);
    expect(wishState(st.denWishes, 'Biscuit', 8)).toBe('ready');
    expect(grantWish(st, 'Biscuit', 8)).toBe(true);
    expect(grantWish(st, 'Biscuit', 9)).toBe(true);
    expect(st.points).toBe(1000 - 600);
    expect(wishState(st.denWishes, 'Biscuit', 99)).toBe('done');
    expect(grantWish(st, 'Biscuit', 99)).toBe(false);
  });
  it('too few paws changes nothing', () => {
    const st = { points: 99, denWishes: emptyDenWishes() };
    expect(grantWish(st, 'Biscuit', 1)).toBe(false);
    expect(st).toEqual({ points: 99, denWishes: emptyDenWishes() });
  });
  it('feasts: offered at 3, 6, 12, 24 tamed cats, lowest first, each once', () => {
    const st = { points: 5000, denWishes: emptyDenWishes() };
    expect(feastOffer(st.denWishes, 2)).toBe(-1);
    expect(feastOffer(st.denWishes, 7)).toBe(0);
    expect(holdFeast(st, 1, 5)).toBe(false); // not enough cats yet
    expect(holdFeast(st, 0, 7)).toBe(true);
    expect(holdFeast(st, 0, 7)).toBe(false);
    expect(st.points).toBe(4700);
    expect(feastOffer(st.denWishes, 7)).toBe(1);
    expect(holdFeast(st, 1, 7)).toBe(true);
    expect(st.denWishes.feasts).toEqual([3, 6]);
  });
});

describe('the save key', () => {
  it('a bad value is cleaned: unknown names, bad counts, bad feasts', () => {
    const w = sanitizeDenWishes({ granted: { Biscuit: 9, Mochi: 2, __proto__: 1, Nobody: 2, Pickles: 'x' }, at: { Mochi: 4 }, feasts: [6, 5, 3, 3, 'x'] }, isStrayName);
    expect(w.granted).toEqual({ Biscuit: 3, Mochi: 2 });
    expect(w.at.Mochi).toBe(4);
    expect(w.feasts).toEqual([3, 6]);
    expect(sanitizeDenWishes('x', isStrayName)).toEqual(emptyDenWishes());
    expect(sanitizeDenWishes(null, isStrayName)).toEqual(emptyDenWishes());
  });
  it('an old save (no key) loads with none, and main\'s sanitiser carries a granted wish', () => {
    expect(sanitizeSave({ version: 4 }).denWishes).toEqual(emptyDenWishes());
    const kept = sanitizeSave({ version: 4, denWishes: W({ Biscuit: 2 }, { Biscuit: 3 }, [3]) }).denWishes;
    expect(kept).toEqual(W({ Biscuit: 2 }, { Biscuit: 3 }, [3]));
  });
  it('the format is recorded for the key', () => {
    const fx = JSON.parse(readFileSync(new URL('./fixtures/save-keys.json', import.meta.url), 'utf8'));
    expect(Object.values(fx.formats).at(-1)).toContain('denWishes');
    expect(Object.values(fx.formats)[0]).not.toContain('denWishes');
  });
  it('the progression runs a wish change, pays, and saves only when it worked', () => {
    const store = memoryStorage();
    const pr = createProgression(store);
    pr.state.points = 500;
    expect(pr.applyDenWishes((s) => grantWish(s, 'Biscuit', 0))).toBe(true);
    expect(pr.state.points).toBe(400);
    expect(pr.state.denWishes.granted.Biscuit).toBe(1);
    expect(pr.applyDenWishes((s) => holdFeast(s, 0, 2))).toBe(false);
    expect(pr.applyDenWishes((s) => holdFeast(s, 0, 3))).toBe(true);
    expect(pr.state.points).toBe(100);
  });
});

describe('the catch-up merge', () => {
  it('keeps the larger count per cat and every feast, never loses a granted wish', () => {
    const m = mergeDenWishes(W({ Biscuit: 1, Mochi: 3 }, { Biscuit: 4, Mochi: 9 }, [3]), W({ Biscuit: 2 }, { Biscuit: 6 }, [6]));
    expect(m.granted).toEqual({ Biscuit: 2, Mochi: 3 });
    expect(m.at).toEqual({ Biscuit: 6, Mochi: 9 });
    expect(m.feasts).toEqual([3, 6]);
  });
  it('a wish both devices paid for since the base is charged once', () => {
    const b = W({}, {}, []);
    expect(wishRefund(b, W({ Biscuit: 1 }), W({ Biscuit: 1 }))).toBe(100);
    expect(wishRefund(b, W({ Biscuit: 2 }), W({ Biscuit: 1 }))).toBe(100);
    expect(wishRefund(b, W({ Biscuit: 1 }), W({ Mochi: 1 }))).toBe(0);
    expect(wishRefund(W({ Biscuit: 1 }), W({ Biscuit: 2 }), W({ Biscuit: 2 }))).toBe(200);
    expect(wishRefund(b, W({}, {}, [3]), W({}, {}, [3]))).toBe(300);
    expect(wishRefund(W({}, {}, [3]), W({}, {}, [3]), W({}, {}, [3]))).toBe(0);
  });
  const save = (points, denWishes) => sanitizeSave({ version: 4, points, denWishes });
  it('through mergeSaves: two devices give Biscuit the same bowl, paws go down by 100 once', () => {
    const base = save(300, W());
    const l = save(200, W({ Biscuit: 1 }, { Biscuit: 5 }));
    const c = save(200, W({ Biscuit: 1 }, { Biscuit: 6 }));
    const { save: out } = mergeSaves({ local: l, cloud: c, base });
    expect(out.denWishes.granted).toEqual({ Biscuit: 1 });
    expect(out.points).toBe(200);
  });
  it('through mergeSaves: different cats on two devices keep both and both payments', () => {
    const base = save(300, W());
    const l = save(200, W({ Biscuit: 1 }));
    const c = save(200, W({ Mochi: 1 }));
    const { save: out } = mergeSaves({ local: l, cloud: c, base });
    expect(out.denWishes.granted).toEqual({ Biscuit: 1, Mochi: 1 });
    expect(out.points).toBe(100);
  });
  it('an older save with no key on one side loses nothing', () => {
    const l = save(50, W({ Biscuit: 2 }, { Biscuit: 3 }, [3]));
    const { save: out } = mergeSaves({ local: l, cloud: { version: 4, points: 50 } });
    expect(out.denWishes.granted.Biscuit).toBe(2);
    expect(out.denWishes.feasts).toEqual([3]);
  });
});

describe('the thought bubble picture', () => {
  it('follows the cat\'s next wish and is gone when nothing is ready', async () => {
    const { bubbleKind } = await import('../src/denwishrules.js');
    const w = { granted: {}, at: {}, feasts: [] };
    expect(bubbleKind(w, 'Biscuit', 0)).toBe('bowl');
    w.granted.Biscuit = 1; w.at.Biscuit = 3;
    expect(bubbleKind(w, 'Biscuit', 3)).toBe(null); // waits for a walk
    expect(bubbleKind(w, 'Biscuit', 4)).toBe('toy');
    w.granted.Biscuit = 2; w.at.Biscuit = 4;
    expect(bubbleKind(w, 'Biscuit', 5)).toBe('cushion');
    w.granted.Biscuit = 3;
    expect(bubbleKind(w, 'Biscuit', 99)).toBe(null);
  });
});
