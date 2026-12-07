// The Wishes tab: its HTML, its words in both word sets, and the keepsakes it puts in the den.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { renderWishesHtml } from '../src/ui/denwishes.js';
import { renderDenShopHtml } from '../src/ui/denshop.js';
import { DEN_WISH_LINES } from '../src/denwishwords.js';
import { phrase } from '../src/clanphrases.js';
import { inEachWordSet } from '../src/wordset.js';
import { DEN_ITEMS, DEN_SPOTS } from '../src/den.js';
import { attachDenWishes } from '../src/world/denwishdraw.js';
import { nextThing, denWisher, wishSummaryHtml } from '../src/ui/nextthing.js';
import { sanitizeSave, CATALOG } from '../src/progression.js';

const W = (granted = {}, at = {}, feasts = []) => ({ granted, at, feasts });
const NAMES = ['Biscuit', 'Mochi', 'Pickles'];
const state = (over = {}) => ({ points: 1000, walks: { park: 5 }, den: { owned: [], placed: {} }, denWishes: W(), ...over });

describe('the Wishes tab html', () => {
  it('is empty with no tame cat (so the tab is not shown)', () => {
    expect(renderWishesHtml(state(), [])).toBe('');
    expect(renderDenShopHtml(state(), DEN_ITEMS, DEN_SPOTS, { tab: 'wishes', wishesHtml: '' })).not.toContain('data-den-tab="wishes"');
  });
  it('a Give button per cat that can have its first wish, a feast offer at three cats', () => {
    const html = renderWishesHtml(state(), NAMES);
    for (const n of NAMES) expect(html).toContain(`data-wish-give="${n}"`);
    expect(html).toContain('data-feast-hold="0"');
    expect(html).toContain('Biscuit would love a sardine supper');
  });
  it('a cat that was given a wish today waits for the next walk; a finished cat says so', () => {
    const html = renderWishesHtml(state({ walks: { park: 5 }, denWishes: W({ Biscuit: 1, Mochi: 3 }, { Biscuit: 5, Mochi: 1 }) }), NAMES);
    expect(html).not.toContain('data-wish-give="Biscuit"');
    expect(html).toContain('after your next walk');
    expect(html).toContain('everything it wished for');
    expect(html).toContain('Bowl');
  });
  it('too few paws shows the price and how many more, not a button', () => {
    const html = renderWishesHtml(state({ points: 40 }), NAMES);
    expect(html).not.toContain('data-wish-give');
    expect(html).not.toContain('data-feast-hold');
    expect(html).toContain('Need 60 more');
  });
  it('a held feast is not offered again; a name from the save is escaped', () => {
    expect(renderWishesHtml(state({ denWishes: W({}, {}, [3]) }), NAMES)).not.toContain('data-feast-hold');
    const html = renderWishesHtml(state(), ['<img src=x>']);
    expect(html).not.toContain('<img');
  });
  it('the shop shows the tab and the body when the tab is asked for', () => {
    const wishesHtml = renderWishesHtml(state(), NAMES);
    const html = renderDenShopHtml(state(), DEN_ITEMS, DEN_SPOTS, { tab: 'wishes', wishesHtml });
    expect(html).toContain('data-den-tab="wishes"');
    expect(html).toContain('data-wish-give="Biscuit"');
    expect(renderDenShopHtml(state(), DEN_ITEMS, DEN_SPOTS, { tab: 'shop', wishesHtml })).not.toContain('data-wish-give');
  });
});

describe('the words, in every word set', () => {
  it('every line reads in every set, and none is empty or says undefined', () => {
    const lines = Object.keys(DEN_WISH_LINES);
    const seen = inEachWordSet((id) => lines.map((k) => {
      const f = DEN_WISH_LINES[k];
      const out = phrase(k, ...(typeof f === 'function' ? (k === 'wish.has' ? [1] : ['Biscuit', 1]) : []));
      expect(out.length, `${id} ${k}`).toBeGreaterThan(0);
      expect(out, `${id} ${k}`).not.toMatch(/undefined|NaN|\[object/);
      return out;
    }));
    expect(seen.length).toBeGreaterThanOrEqual(2);
  });
  it('the feast says the set\'s own group word', () => {
    const [on, off] = inEachWordSet(() => phrase('feast.give'));
    expect(on).not.toBe(off);
  });
});

describe('the keepsakes in the room', () => {
  const makeCats = () => ({ list: NAMES.map((name, i) => ({ name, yaw: i, group: (() => { const g = new THREE.Group(); g.position.set(i * 3 - 3, 0, -2); return g; })() })), update() {}, dispose() {} });
  it('a given wish stays at the cat\'s spot; a ready wish shows a bubble; refresh replaces, dispose clears', () => {
    const scene = new THREE.Scene();
    const cats = attachDenWishes(makeCats(), scene, state({ denWishes: W({ Biscuit: 2 }, { Biscuit: 1 }) }));
    const first = scene.children[0];
    expect(scene.children).toHaveLength(1);
    // Biscuit: 2 keepsakes; Mochi and Pickles: a bubble each (their first wish is ready); Biscuit's third is ready too (a later walk)
    expect(first.children.filter((c) => c.type === 'Group')).toHaveLength(2 + 3);
    cats.refreshWishes(state({ denWishes: W({ Biscuit: 3, Mochi: 3, Pickles: 3 }, {}, [3]) }));
    expect(scene.children).toHaveLength(1);
    expect(scene.children[0]).not.toBe(first);
    expect(scene.children[0].children).toHaveLength(9 + 3 + 1); // nine keepsakes, a plate each, the feast room
    cats.update(0.016, 1);
    cats.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('a den with no wishes draws nothing', () => {
    const scene = new THREE.Scene();
    attachDenWishes({ list: [], update() {}, dispose() {} }, scene, state());
    expect(scene.children[0].children).toHaveLength(0);
  });
});

describe('the home screen line and the walk summary line', () => {
  const ME = '11111111-1111-4111-8111-111111111111';
  const colony = { id: null, partner: null, feeds: [], cats: [{ name: 'Biscuit', finder: ME, area: 'neighborhood', x: 1, z: 1, wear: null, tamedBy: ME, tamedWalk: 'walk-900' }] };
  const allWear = Object.keys(CATALOG.accessories);
  const save = (over = {}) => sanitizeSave({ version: 4, clanPick: { mine: 'woods' }, walks: { neighborhood: 4, woods: 1, park: 5 }, unlocked: { accessories: allWear, areas: ['neighborhood', 'woods'] }, lifetimePoints: 100, points: 150, colony, ...over });
  it('a ready wish she can pay for is named, and says so on the walk summary', () => {
    expect(denWisher(save())?.cat.name).toBe('Biscuit');
    expect(nextThing(save())).toMatchObject({ rule: 8, id: 'home.wish', action: 'den' });
    expect(nextThing(save()).text).toContain('Biscuit has a wish');
    expect(wishSummaryHtml(save())).toContain('Biscuit has a wish');
  });
  it('it sits above the cheapest thing to wear', () => {
    const fewer = allWear.filter((id) => !CATALOG.accessories[id].prize).slice(1);
    expect(nextThing(save({ unlocked: { accessories: fewer, areas: ['neighborhood', 'woods'] }, points: 150 })).id).toBe('home.wish');
  });
  it('not when it cannot be paid for, has to wait for a walk, or is finished', () => {
    expect(denWisher(save({ points: 99 }))).toBeNull();
    expect(denWisher(save({ denWishes: W({ Biscuit: 1 }, { Biscuit: 10 }) }))).toBeNull();
    expect(denWisher(save({ points: 900, denWishes: W({ Biscuit: 1 }, { Biscuit: 9 }) }))?.cat.name).toBe('Biscuit');
    expect(denWisher(save({ denWishes: W({ Biscuit: 3 }) }))).toBeNull();
    expect(wishSummaryHtml(save({ colony: undefined }))).toBe('');
  });
});
