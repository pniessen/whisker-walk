// Rank by deeds (src/catranks.js; docs/superpowers/plans/2026-12-05-long-dry.md, M9): the stored rank of every owned cat,
// the one-time conversion, the cleaner, the merge, the role card and the room's role. The walk-count rule that holds while
// the Long Dry is off is test/catrole.test.js and catrole2.test.js.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { setLongDryForced } from '../src/longdryflag.js';
import { cleanRank, storedRank, sanitizeCatRanks, startingRanks, raiseRank } from '../src/catranks.js';
import { ownRole, ownRoleStep, ownPickable, roleField } from '../src/customcats.js';
import { createProgression, sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, DEFAULT_LOOK } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { roleCardModel, roleCardHtml, stepCard, nextDeed } from '../src/ui/rolecard.js';
import { attachOwnTag } from '../src/game/owntag.js';
import { rankWord } from '../src/wordset.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

beforeEach(() => setLongDryForced(true));
afterEach(() => setLongDryForced(null));

const SAVE = 'whisker-walk-save';
const LOOK = DEFAULT_LOOK;
const cat = (id = 'mine1', extra = {}) => ({ id, name: 'Pickles', personality: 'keenNose', look: LOOK, ...extra });
const save = (over = {}) => ({ ...sanitizeSave({ version: 4 }), ...over });
// a save as an older build wrote it, then loaded
const load = (over = {}) => {
  const storage = memoryStorage();
  const old = save(over);
  delete old.catRanks; delete old.catRanksSince;
  storage.setItem(SAVE, JSON.stringify(old));
  return { p: createProgression(storage), storage };
};
const walks = (n) => ({ ...save().walks, park: n });

describe('the stored value', () => {
  it('is 1 or 2 and nothing else', () => {
    expect([1, 2].map(cleanRank)).toEqual([1, 2]);
    for (const bad of [0, 3, -1, 1.5, '1', true, null, undefined, {}, NaN]) expect(cleanRank(bad)).toBe(0);
    expect(storedRank({ catRanks: { tabby: 2 } }, 'tabby')).toBe(2);
    expect(storedRank({ catRanks: Object.create({ tabby: 2 }) }, 'tabby')).toBe(0);
    expect(storedRank({}, '__proto__')).toBe(0);
    expect(storedRank(null, 'tabby')).toBe(0);
  });
  it('is kept only for a cat that exists, and for at most 64', () => {
    const isPreset = (id) => Object.hasOwn(CATALOG.cats, id);
    const raw = { tabby: 1, mine1: 2, mine2: 2, nobody: 1, siamese: 7, persian: 0 };
    expect(sanitizeCatRanks(raw, [cat()], isPreset)).toEqual({ tabby: 1, mine1: 2 });
    for (const bad of [null, 5, 'x', [1]]) expect(sanitizeCatRanks(bad, [], isPreset)).toEqual({});
    const many = Object.fromEntries(Array.from({ length: 70 }, (_, i) => [`c${i}`, 1]));
    expect(Object.keys(sanitizeCatRanks(many, [], () => true))).toHaveLength(64);
    expect(sanitizeCatRanks(JSON.parse('{"__proto__":2,"constructor":1}'), [], isPreset)).toEqual({});
  });
  it('survives the sanitiser, a sleeping cat\'s too', () => {
    const out = sanitizeSave({ version: 4, customCats: [cat()], catRanks: { tabby: 2, mine1: 1, mine3: 2 }, catRanksSince: '2026-12-05', sleepingCats: [cat('mine2', { rank: 2 }), cat('mine3', { name: 'Zed', rank: 9 })] });
    expect(out.catRanks).toEqual({ tabby: 2, mine1: 1 });
    expect(out.catRanksSince).toBe('2026-12-05');
    expect(out.sleepingCats.map((c) => c.rank)).toEqual([2, undefined]);
    expect(sanitizeSave({ version: 4, catRanksSince: 'yesterday' }).catRanksSince).toBeNull();
  });
  it('only goes up', () => {
    const state = save();
    expect(raiseRank(state, 'tabby', 2)).toBe(true);
    expect(raiseRank(state, 'tabby', 1)).toBe(false);
    expect(raiseRank(state, 'tabby', 2)).toBe(false);
    expect(state.catRanks).toEqual({ tabby: 2 });
  });
});

describe('the one-time conversion', () => {
  const OLD = {
    walks: walks(12), unlocked: { ...save().unlocked, cats: ['tabby', 'siamese'] },
    customCats: [cat('mine1'), cat('mine2', { name: 'Mochi', catRole: { born: 8, pick: null, stem: null, seen: 0 } }), cat('mine3', { name: 'Bean', catRole: { born: 11, pick: null, stem: null, seen: 0 } })],
  };
  it('ready-made cats she owns are apprentices; made cats keep their walk-count rank', () => {
    const { p } = load(OLD);
    const ready = Object.fromEntries(p.state.unlocked.cats.map((id) => [id, 1]));
    expect(p.state.catRanks).toEqual({ ...ready, mine1: 2, mine2: 1 }); // mine1 12 walks, mine2 4, mine3 1 (a kit)
    expect(p.state.catRanksSince).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.state.customCats).toEqual(sanitizeSave({ version: 4, ...OLD }).customCats); // catRole is untouched
  });
  it('runs once, is never lowered, and walks no longer promote', () => {
    const { p, storage } = load(OLD);
    p.state.walks.park = 99;
    p.setPetName('Whiskers'); // (any write carries the marker)
    const again = createProgression(storage);
    expect(again.state.catRanks).toEqual(p.state.catRanks);
    again.equipCustom('mine3');
    expect(ownRole(again.state).role).toBe('kit');
    again.equipCustom('mine2');
    expect(ownRole(again.state).role).toBe('apprentice');
  });
  it('a ready-made cat she gets later is a kit, and so is a new made cat', () => {
    const { p, storage } = load({ ...OLD, points: 100000, customCats: [] });
    const later = Object.keys(CATALOG.cats).find((id) => !p.state.unlocked.cats.includes(id) && p.buy('cats', id));
    expect(later).toBeTruthy();
    p.equipCat(later);
    expect(ownRole(p.state).role).toBe('kit');
    const id = p.createCustomCat({ name: 'New', personality: 'keenNose', look: LOOK });
    expect(storedRank(createProgression(storage).state, later)).toBe(0);
    expect(storedRank(p.state, id)).toBe(0);
  });
  it('a brand new player, and Start over, begin with kits', () => {
    const storage = memoryStorage();
    const p = createProgression(storage);
    expect([p.state.catRanks, typeof p.state.catRanksSince]).toEqual([{}, 'string']);
    p.setPetName('Whiskers');
    expect(createProgression(storage).state.catRanks).toEqual({});
    const old = load(OLD).p;
    old.reset();
    expect([old.state.catRanks, typeof old.state.catRanksSince]).toEqual([{}, 'string']);
  });
  it('waits while the Long Dry is off: nothing is written', () => {
    setLongDryForced(false);
    const { p } = load(OLD);
    expect([p.state.catRanks, p.state.catRanksSince]).toEqual([{}, null]);
    // switched off again after a deed, a rank is never read as less than it was
    p.state.catRanks = { mine3: 2 };
    p.equipCustom('mine3');
    expect(ownRole(p.state).role).toBe('warrior');
  });
  it('a slot used again, or emptied, starts clean', () => {
    const { p } = load(OLD);
    p.equipCat('tabby');
    p.removeOtherCats();
    expect(Object.keys(p.state.catRanks).filter((id) => id.startsWith('mine'))).toEqual([]);
    p.state.catRanks.mine1 = 2;
    expect(p.createCustomCat({ name: 'New', personality: 'keenNose', look: LOOK })).toBe('mine1');
    expect(p.state.catRanks.mine1).toBeUndefined();
  });
});

describe('the merge', () => {
  const since = '2026-12-05';
  const merged = (l, c) => mergeSaves({ local: l, cloud: c }).save;
  it('keeps the larger rank per cat and the earlier day', () => {
    const l = save({ customCats: [cat()], catRanks: { tabby: 2, mine1: 1 }, catRanksSince: '2026-12-09' });
    const c = save({ customCats: [cat()], catRanks: { tabby: 1, mine1: 2, siamese: 1 }, catRanksSince: since });
    for (const m of [merged(l, c), merged(c, l)]) {
      expect(m.catRanks).toEqual({ tabby: 2, mine1: 2, siamese: 1 });
      expect(m.catRanksSince).toBe(since);
    }
  });
  it('leaves two unconverted saves unconverted (the load then converts)', () => {
    const m = merged(save({ walks: walks(5) }), save());
    expect([m.catRanks, m.catRanksSince]).toEqual([{}, null]);
  });
  it('a long-played cloud save from before gets the starting ranks, even onto a new device', () => {
    const fresh = save({ catRanksSince: since });
    const old = save({ walks: walks(12), lifetimePoints: 50, customCats: [cat()], unlocked: { ...save().unlocked, cats: ['tabby', 'siamese'] } });
    for (const m of [merged(fresh, old), merged(old, fresh)]) {
      expect(m.catRanks).toMatchObject({ tabby: 1, siamese: 1, mine1: 2 });
      expect(m.catRanksSince).toBe(since);
    }
  });
  it('an older build that dropped the ranks cannot make a later kit an apprentice, or lower a rank', () => {
    const owned = [...save().unlocked.cats];
    const mine = save({ walks: walks(4), customCats: [cat()], unlocked: { ...save().unlocked, cats: owned }, catRanks: { tabby: 2 }, catRanksSince: since });
    const other = CATALOG.cats && Object.keys(CATALOG.cats).find((id) => !owned.includes(id));
    mine.unlocked.cats = [...owned, other]; // bought after the conversion
    const dropped = { ...structuredClone(mine), catRanks: {}, catRanksSince: null };
    for (const m of [merged(mine, dropped), merged(dropped, mine)]) {
      expect(m.catRanks.tabby).toBe(2);
      expect(m.catRanks[other]).toBeUndefined();
      expect(m.catRanks.mine1).toBe(1); // a made cat's walks on the old build still count
    }
  });
  it('a cat moved to another slot, or put to sleep, keeps her rank', () => {
    const names = ['A', 'B', 'C'];
    const l = save({ customCats: [cat('mine1', { name: 'Mine' })], catRanks: { mine1: 2 }, catRanksSince: since });
    const c = save({ customCats: names.map((name, i) => cat(`mine${i + 1}`, { name })), catRanks: { mine2: 1 }, catRanksSince: since });
    const m = merged(l, c);
    expect(m.sleepingCats.map((s) => [s.name, s.rank])).toEqual([['Mine', 2]]);
    expect(m.catRanks).toEqual({ mine2: 1 });
    // a slot comes free: she wakes with it
    const freed = { ...structuredClone(m), customCats: m.customCats.slice(0, 2) };
    const woken = merged(freed, freed);
    expect(woken.customCats.find((x) => x.name === 'Mine').id).toBe('mine3');
    expect(woken.catRanks.mine3).toBe(2);
    expect(woken.sleepingCats).toEqual([]);
  });
});

describe('her role from the stored rank', () => {
  const withDoc = (fn) => {
    const prev = globalThis.document;
    globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({ font: '' }, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } }) }) };
    try { return fn(); } finally { if (prev === undefined) delete globalThis.document; else globalThis.document = prev; }
  };
  const ready = (rank) => save({ petName: 'Whiskers', catRanks: rank ? { tabby: rank } : {}, walks: walks(50) });
  it('a ready-made cat has a rank, no special role, and is never drawn smaller', () => {
    expect([0, 1, 2].map((n) => ownRole(ready(n)).role)).toEqual(['kit', 'apprentice', 'warrior']);
    for (const n of [0, 1, 2]) expect(ownRole(ready(n))).toMatchObject({ id: 'tabby', scale: 1, name: 'Whiskers', stem: null });
    expect(ownPickable(ready(2))).toEqual([]);
    expect(roleField(ready(1))).toEqual({ role: 'apprentice' }); // the room's field
    withDoc(() => {
      const g = new THREE.Group();
      expect(attachOwnTag(g, ready(0))).toBeNull();
      expect(g.scale.x).toBe(1);
    });
  });
  it('a made cat is a kit or apprentice by her rank, not her walks, and drawn as before', () => {
    const state = (rank) => save({ walks: walks(50), customCats: [cat()], equipped: { ...save().equipped, custom: 'mine1' }, catRanks: rank ? { mine1: rank } : {} });
    expect([0, 1, 2].map((n) => [ownRole(state(n)).role, ownRole(state(n)).scale])).toEqual([['kit', 0.6], ['apprentice', 0.85], ['warrior', 1]]);
    expect(roleField(state(2))).toEqual({ role: 'warrior' });
    expect(ownPickable(state(0))).toContain('elder'); // the special roles still count walks
  });
  it('a made cat\'s step card is shown once per step', () => {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: LOOK });
    p.equipCustom(id);
    p.state.walks.park = 50;
    expect(ownRoleStep(p.state)).toBeNull();
    raiseRank(p.state, id, 1);
    expect(ownRoleStep(p.state)).toEqual({ id, step: 1 });
    p.markRoleSeen(id, 1);
    expect(ownRoleStep(p.state)).toBeNull();
  });
  it('a ready-made cat gets the card for a deed, not for the conversion', () => {
    const { p } = load({ walks: walks(4) });
    expect(ownRoleStep(p.state)).toBeNull();
    p.equipCat('siamese');
    raiseRank(p.state, 'siamese', 2);
    expect(ownRoleStep(p.state)).toEqual({ id: 'siamese', step: 2 });
    expect(stepCard(p.state, 2).line).toBe('Your cat has grown a step!');
    expect(p.markRoleSeen('siamese', 2)).toBe(true);
    expect(ownRoleStep(p.state)).toBeNull();
    expect(p.markRoleSeen('siamese', 2)).toBe(false);
  });
});

describe('the role card', () => {
  const at = (rank, saga) => save({ petName: 'Whiskers', catRanks: rank ? { tabby: rank } : {}, placeStories: saga ? { longdry: saga } : {} });
  it('names the next step as a deed', () => {
    expect(nextDeed(at(0), 0)).toEqual({ word: rankWord('apprentice'), deed: 'prologue' });
    expect(nextDeed(at(1), 1)).toEqual({ word: rankWord('warrior'), deed: 'ceremony' });
    expect(nextDeed(at(0, { step: 2 }), 0)).toEqual({ word: rankWord('warrior'), deed: 'ceremony' }); // the prologue is past
    expect(nextDeed(at(0, { step: 4, done: 1 }), 0)).toEqual({ word: rankWord('apprentice'), deed: 'later' });
    expect(nextDeed(at(1, { step: 4, done: 1 }), 1)).toEqual({ word: rankWord('warrior'), deed: 'later' });
    expect(nextDeed(at(2), 2)).toBeNull();
  });
  it('a ready-made cat\'s card has her rank and the next step only', () => {
    const html = roleCardHtml(roleCardModel(at(0)));
    expect(html).toContain('Whiskers');
    expect(html).toContain('when you begin The Long Dry');
    expect(html).not.toMatch(/more walk|data-role|role-pick/);
    expect(roleCardHtml(roleCardModel(at(2)))).toContain('Fully grown!');
    expect(roleCardHtml(roleCardModel(at(2)))).not.toContain('Special roles');
  });
  it('a made cat\'s card says the deed, and keeps its picks', () => {
    const state = save({ walks: walks(1), customCats: [cat()], equipped: { ...save().equipped, custom: 'mine1' }, catRanks: { mine1: 1 } });
    const html = roleCardHtml(roleCardModel(state));
    expect(html).toContain('at the ceremony that ends The Long Dry');
    expect(html).not.toContain('Next step: warrior, after');
    expect(html).toContain('19 more walks'); // the special roles
  });
  it('every deed line is clean in the everyday words', () => {
    withOffWords(() => {
      for (const state of [at(0), at(1), at(1, { step: 4, done: 1 }), at(2)]) expect(bannedIn(roleCardHtml(roleCardModel(state)).replace(/<[^>]+>/g, ' '))).toBeNull();
    });
  });
  it('conversion helper gives nothing to a cat she does not own', () => {
    expect(Object.keys(startingRanks(save()).catRanks).sort()).toEqual([...save().unlocked.cats].sort());
  });
});
