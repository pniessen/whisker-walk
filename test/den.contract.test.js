// The Den: the one contract for its small tests (the test diet, step 14; docs/test-diet.md).
// Rows, not files: a new Den pass adds rows to a block here. Each block below was a test file; it keeps its own scope.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync, existsSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { WORDS, denWord, DEN_WORD_IDS } from '../src/ui/denwords.js';
import { SERIES_ON, inEachWordSet } from '../src/wordset.js';
import { PLAYROOM_SPOTS } from '../src/denrooms.js';
import { DEN_SPOTS, DEN_ITEMS, DEN_CAMERA_WEDGE } from '../src/den.js';
import { DEN_DANGLERS } from '../src/world/den.js';
import { LAMP } from '../src/world/dencosy.js';
import { pickNext } from '../src/gamepadnavcore.js';
import { PLAN_COLS, PLAN_ROWS, PLAN_CELLS, cellFor, planOrderOk, ITEM_ICON, iconFor } from '../src/ui/denplan.js';
import { renderWishesHtml } from '../src/ui/denwishes.js';
import { renderDenShopHtml } from '../src/ui/denshop.js';
import { DEN_WISH_LINES } from '../src/denwishwords.js';
import { phrase } from '../src/clanphrases.js';
import { attachDenWishes } from '../src/world/denwishdraw.js';
import { nextThing, denWisher, wishSummaryHtml } from '../src/ui/nextthing.js';
import { sanitizeSave, CATALOG } from '../src/progression.js';
import { createLazyDenShop } from '../src/ui/denshoplazy.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

// ---------- the den panel under TV mode (was test/denpaneltv.test.js) ----------
{
// The den panel under TV mode (den shop UX M3): target sizes at 1080p and the old list card gone.

const TV = readFileSync(new URL('../src/tv/tv.css', import.meta.url), 'utf8');
const FONTS = readFileSync(new URL('../src/tv/fonts.css', import.meta.url), 'utf8');
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rule = (sel) => (TV.match(new RegExp(`html\\.tv ${reEscape(sel)} \\{([^}]*)\\}`)) ?? [])[1] ?? '';

describe('den panel under html.tv', () => {
  it('spots are at least 96 px square, tabs and chips at least 64 px tall (x --tv-s)', () => {
    expect(rule('.dp-spot')).toMatch(/min-height: calc\(96px \* var\(--tv-s, 1\)\)/);
    expect(rule('.dp-spot')).toMatch(/min-width: calc\(96px \* var\(--tv-s, 1\)\)/);
    expect(TV).toMatch(/html\.tv \.dp-chip, html\.tv \.ds-tab[^{]*\{[^}]*min-height: calc\(64px/);
  });
  it('the plan labels, chips and edges sit on the 24 px floor', () => {
    for (const c of ['.dp-label', '.dp-chip-name', '.dp-chip-at', '.dp-edge']) {
      expect(FONTS).toContain(`html.tv ${c} { font-size: calc(24px * var(--tv-s, 1)) !important; }`);
    }
  });
  it('the per-spot list card is gone, not extended', () => {
    expect(existsSync(new URL('../src/tv/spotlist.js', import.meta.url))).toBe(false);
    expect(TV).not.toContain('.ls-card');
    expect(TV).not.toContain('ds-spot-open');
  });
});
}

// ---------- the den panel words (was test/denwords.test.js) ----------
{
// The den panel's words (den shop UX, M1). The furniture names and spot labels
// are not series words, so both word sets carry the same den text.

const SERIES = ['clan', 'warrior', 'kit', 'apprentice', 'kittypet', 'twoleg', 'patrol', 'loner', 'rogue'];

describe('denwords', () => {
  it('every id has a non-empty line', () => {
    expect(DEN_WORD_IDS.length).toBeGreaterThan(8);
    for (const id of DEN_WORD_IDS) expect(WORDS[id].length, id).toBeGreaterThan(0);
  });
  it('the family set and the everyday set read the same', () => {
    for (const id of DEN_WORD_IDS) expect(denWord(id, SERIES_ON), id).toBe(denWord(id, 'off'));
  });
  it('no line uses a book-series word', () => {
    for (const id of DEN_WORD_IDS) {
      const ws = WORDS[id].toLowerCase().split(/[^a-z]+/);
      for (const w of SERIES) expect(ws.includes(w), `${id}: ${w}`).toBe(false);
    }
  });
  it('slots fill in, and an unknown id is an empty line, never a throw', () => {
    expect(denWord('placeIt', 'off')).toBe(WORDS.placeIt);
    expect(denWord('needMore', 'off', { n: 5 })).toContain('5');
    expect(denWord('nope', 'off')).toBe('');
  });
});
}

// ---------- the den plan layout and pad reach (was test/denplan.test.js) ----------
{
// The den panel's plan-view layout (den shop UX, M1: pure data and checks).

describe('denplan layout', () => {
  it('every spot has exactly one cell, inside the 5x5 grid, and no cell is shared', () => {
    const seen = new Set();
    for (const s of DEN_SPOTS) {
      const c = cellFor(s.id);
      expect(c, s.id).toBeTruthy();
      expect(c.col).toBeGreaterThanOrEqual(0); expect(c.col).toBeLessThan(PLAN_COLS);
      expect(c.row).toBeGreaterThanOrEqual(0); expect(c.row).toBeLessThan(PLAN_ROWS);
      const k = `${c.col},${c.row}`;
      expect(seen.has(k), `${s.id} shares ${k}`).toBe(false);
      seen.add(k);
    }
    expect(Object.keys(PLAN_CELLS).sort()).toEqual([...DEN_SPOTS, ...PLAYROOM_SPOTS].map((s) => s.id).sort()); // the Playroom's six have a plan of their own
    expect(planOrderOk(PLAYROOM_SPOTS)).toBe(true);
    expect(cellFor('nope')).toBeNull();
  });

  it('keeps the room order: no two spots swap places left-right or back-front', () => {
    expect(planOrderOk(DEN_SPOTS)).toBe(true);
    const bad = { ...PLAN_CELLS, center: PLAN_CELLS['corner-d'], 'corner-d': PLAN_CELLS.center };
    expect(planOrderOk(DEN_SPOTS, bad)).toBe(false);
  });

  it('a 13th spot without a cell fails the check', () => {
    expect(planOrderOk([...DEN_SPOTS, { id: 'new-spot', x: 1, z: 1 }])).toBe(false);
  });

  it('cells are at least 44 px apart on a 320 px wide sheet', () => {
    expect(320 / PLAN_COLS).toBeGreaterThanOrEqual(44);
  });

  it('every furniture piece has an icon, and an unknown piece gets a plain one', () => {
    // (the style packs' rows have no art yet: they show the plain icon until their pieces are drawn, slices 4 to 7)
    for (const id of Object.keys(DEN_ITEMS).filter((k) => !DEN_ITEMS[k].pack)) expect(typeof ITEM_ICON[id], id).toBe('string');
    expect(iconFor('nope')).toBe('📦');
    expect(iconFor('rug')).toBe(ITEM_ICON.rug);
  });
});

// The pad's geometric navigation over the plan as drawn: the two tabs on top, the
// twelve spots on the 5x5 plan (60 px cells, 6 px gaps), the shelf chips below.
describe('the plan view is reachable by the pad from every cell', () => {
  const CELL = 60; const GAP = 6;
  const items = [];
  items.push({ id: 'tab-shop', rect: { x: 0, y: 0, w: 160, h: 44 } }, { id: 'tab-things', rect: { x: 166, y: 0, w: 160, h: 44 } });
  for (const s of DEN_SPOTS) {
    const c = PLAN_CELLS[s.id];
    items.push({ id: s.id, rect: { x: c.col * (CELL + GAP), y: 60 + c.row * (CELL + GAP), w: CELL, h: CELL } });
  }
  items.push({ id: 'chip-0', rect: { x: 0, y: 460, w: 150, h: 48 } }, { id: 'chip-1', rect: { x: 156, y: 460, w: 150, h: 48 } });
  const rectOf = (id) => items.find((i) => i.id === id).rect;
  const reach = (start) => {
    const seen = new Set([start]);
    const queue = [start];
    while (queue.length) {
      const id = queue.shift();
      for (const dir of ['up', 'down', 'left', 'right']) {
        const next = pickNext(rectOf(id), items.filter((i) => i.id !== id), dir);
        if (next !== null && !seen.has(next)) { seen.add(next); queue.push(next); }
      }
    }
    return seen;
  };
  it('from any spot, tab or chip, every control can be reached (no dead end, nothing stranded)', () => {
    for (const it of items) expect(reach(it.id).size, it.id).toBe(items.length);
  });
  it('left, right, up and down from the centre spot land on a neighbour in that direction', () => {
    const from = rectOf('center');
    for (const [dir, ok] of [['left', (r) => r.x < from.x], ['right', (r) => r.x > from.x], ['up', (r) => r.y < from.y], ['down', (r) => r.y > from.y]]) {
      const id = pickNext(from, items.filter((i) => i.id !== 'center'), dir);
      expect(id, dir).not.toBeNull();
      expect(ok(rectOf(id)), dir).toBe(true);
    }
  });
});
}

// ---------- applyDenSpot, the live placement (was test/denlive.test.js) ----------
{
// v21 Stream 5 Task 6: the walk-side half of placing furniture in the running
// den (game/denlive.js). den.build's furniture.place swaps the piece and its
// colliders/perches/box; this module does what walk.js did to every prop at
// startWalk — merge its leaves, set its shadow casting, give it a contact
// decal — and frees what was taken out.


const { build } = await import('../src/world/den.js');
const { createContactShadows } = await import('../src/render/contactshadows.js');
const { mergeStaticProps, MERGED_FLAG } = await import('../src/render/mergeprops.js');
const { assignShadowCasters } = await import('../src/render/rig.js');
const { applyDenSpot } = await import('../src/game/denlive.js');

// The startWalk order for a den: build, decals, merge, then (later) casters.
function denSession(placed = {}) {
  const scene = new THREE.Scene();
  const areaData = build(scene, { placed });
  const decals = createContactShadows(scene);
  mergeStaticProps(scene);
  assignShadowCasters(scene);
  const cat = new THREE.Group();
  scene.add(cat);
  return { scene, areaData, decals, cat, perched: null };
}
const fakePlayer = () => ({ perchY: 0, halt: vi.fn() });
const meshCount = (obj) => {
  let n = 0;
  obj.traverse((o) => { if (o.isMesh) n++; });
  return n;
};

describe('applyDenSpot', () => {
  it('a placed piece is merged, casts like a build-time prop, and gets its decal', () => {
    const spot = DEN_SPOTS[1];
    const live = denSession();
    const fresh = denSession({ [spot.id]: 'dresser' });
    const decalsBefore = live.decals.staticCount;
    expect(applyDenSpot(live, spot.id, 'dresser', { player: fakePlayer() })).toBe(true);
    expect(live.decals.staticCount).toBe(fresh.decals.staticCount);
    expect(live.decals.staticCount).toBe(decalsBefore + 1);
    const piece = live.scene.children.find((c) =>
      Math.abs(c.position.x - spot.x) < 1e-6 && Math.abs(c.position.z - spot.z) < 1e-6 && c !== live.cat);
    expect(piece).toBeTruthy();
    // the same draw-call count the build-time merge would have produced
    const freshPiece = fresh.scene.children.find((c) =>
      Math.abs(c.position.x - spot.x) < 1e-6 && Math.abs(c.position.z - spot.z) < 1e-6);
    expect(meshCount(piece)).toBe(meshCount(freshPiece));
    let merged = 0;
    piece.traverse((o) => { if (o.userData[MERGED_FLAG]) merged++; });
    expect(merged).toBeGreaterThan(0);
    // shadows exactly as the sweep set them on the build-time twin
    const flags = (o) => { const out = []; o.traverse((m) => { if (m.isMesh) out.push([m.castShadow, m.receiveShadow]); }); return out; };
    expect(flags(piece)).toEqual(flags(freshPiece));
  });

  it('clearing a piece drops its decal and frees its GPU resources', () => {
    const spot = DEN_SPOTS[1];
    const live = denSession({ [spot.id]: 'dresser' });
    const empty = denSession();
    const piece = live.scene.children.find((c) =>
      Math.abs(c.position.x - spot.x) < 1e-6 && Math.abs(c.position.z - spot.z) < 1e-6);
    let freed = 0;
    piece.traverse((o) => { if (o.geometry) o.geometry.addEventListener('dispose', () => { freed++; }); });
    expect(applyDenSpot(live, spot.id, null, { player: fakePlayer() })).toBe(true);
    expect(piece.parent).toBe(null);
    expect(freed).toBeGreaterThan(0);
    expect(live.decals.staticCount).toBe(empty.decals.staticCount);
  });

  it('a cat sitting on the piece that goes is set down on the floor', () => {
    const spot = DEN_SPOTS[1];
    const live = denSession({ [spot.id]: 'cattree' });
    const perch = live.areaData.perches.find((p) => p.label === 'top of the cat tree');
    live.perched = perch;
    live.cat.position.set(perch.x, perch.y, perch.z);
    const player = fakePlayer();
    player.perchY = perch.y;
    applyDenSpot(live, spot.id, null, { player });
    expect(live.perched).toBe(null);
    expect(player.perchY).toBe(0);
    expect(live.cat.position.y).toBe(0);
    expect(player.halt).toHaveBeenCalled();
  });

  it('a cat perched somewhere else stays put', () => {
    const spot = DEN_SPOTS[1];
    const live = denSession({ [spot.id]: 'cattree' });
    const sill = live.areaData.perches.find((p) => p.label === 'sunny windowsill');
    live.perched = sill;
    live.cat.position.set(sill.x, sill.y, sill.z);
    const player = fakePlayer();
    player.perchY = sill.y;
    applyDenSpot(live, spot.id, null, { player });
    expect(live.perched).toBe(sill);
    expect(player.perchY).toBe(sill.y);
  });

  it('not a den walk, or nothing changed: false and no throw', () => {
    expect(applyDenSpot(null, 'center', 'rug')).toBe(false);
    expect(applyDenSpot({ areaData: {} }, 'center', 'rug')).toBe(false);
    const live = denSession({ [DEN_SPOTS[0].id]: 'bed' });
    expect(applyDenSpot(live, DEN_SPOTS[0].id, 'bed')).toBe(false);
    expect(applyDenSpot(live, 'nowhere', 'bed')).toBe(false);
  });
});
}

// ---------- paw-bat danglers (cat motion round 8) ----------
{
// The paw-bat animation reaches to hanging things (danglers) in the den. The list is built data
// (never saved), render-only, and owned by the place's own builder so beauty passes move with
// the props. Each dangler record is { x, z, hangY, kind }. The first build puts one dangler
// at the hanging lamp.

const { build } = await import('../src/world/den.js');

describe('den paw-bat danglers', () => {
  it('has a dangler at the hanging lamp (render-only, never saved)', () => {
    expect(DEN_DANGLERS.length).toBeGreaterThan(0);
    const lampDangler = DEN_DANGLERS[0];
    expect(lampDangler).toHaveProperty('x');
    expect(lampDangler).toHaveProperty('z');
    expect(lampDangler).toHaveProperty('hangY');
    expect(lampDangler).toHaveProperty('kind');
    // The dangler is at the lamp's position
    expect(lampDangler.x).toBe(LAMP.x);
    expect(lampDangler.z).toBe(LAMP.z);
    // The hanging point is below the lamp shade
    expect(lampDangler.hangY).toBeLessThan(LAMP.shadeBottom);
    expect(lampDangler.hangY).toBeGreaterThan(2);
  });

  it('areaData includes the danglers list', () => {
    const scene = new THREE.Scene();
    const areaData = build(scene, { placed: {} });
    expect(areaData.danglers).toBe(DEN_DANGLERS);
  });
});
}

// ---------- the Wishes tab (was test/denwishes.ui.test.js) ----------
{
// The Wishes tab: its HTML, its words in both word sets, and the keepsakes it puts in the den.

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
  it('the wish bubble holds still with reduced motion (the switch or the device), and bobs without it', () => {
    const bubbleAt = (still) => {
      const scene = new THREE.Scene();
      const cats = attachDenWishes(makeCats(), scene, state({ denWishes: W({}) }), still);
      const g = scene.children[0].children.find((c) => c.position.y === 2.05);
      return [0.3, 1.9].map((t) => { cats.update(0.016, t, { x: 1, z: 3 }); return [g.position.y, g.rotation.y, g.scale.x]; });
    };
    const [a, b] = bubbleAt(false);
    expect(a[0]).not.toBe(b[0]);
    const [c, d] = bubbleAt(true);
    expect(c).toEqual(d);
    expect(c[0]).toBe(2.05);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const [e, f] = bubbleAt(false);
    vi.stubGlobal('matchMedia', undefined); // (not unstubAllGlobals: the file's canvas document stays)
    expect(e).toEqual(f);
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
}

// ---------- den.build furniture.place (was test/denfurniture.test.js) ----------
{
// v21 Stream 5 Task 6: the den shop lives inside the den, so a piece placed or
// cleared during a den walk must appear or vanish in the running room. These
// pin den.build's live re-place API (areaData.furniture.place) against the
// build-time path: a spot placed live must leave the room exactly as a fresh
// build with that placement would.


const { build } = await import('../src/world/den.js');

const ITEM_IDS = Object.keys(DEN_ITEMS).filter((id) => !DEN_ITEMS[id].room && !DEN_ITEMS[id].forRoom && !DEN_ITEMS[id].pack); // (the style packs' pieces have no art yet, slices 4 to 7: test/denpacks.test.js) // (an Upstairs room is never placed; its pieces stand only upstairs: test/upstairs.test.js)
const key = (o) => JSON.stringify(o);
const sorted = (arr) => arr.map(key).sort();
const room = (placed = {}) => {
  const scene = new THREE.Scene();
  const data = build(scene, { placed });
  return { scene, data };
};
// Everything the walking cat and the den cats read off the room.
const plan = (data) => ({
  colliders: sorted(data.colliders),
  perches: sorted(data.perches),
  boxes: sorted(data.boxes),
});

describe('den.build furniture.place — the live re-place', () => {
  it('build returns a furniture handle that knows what stands at each spot', () => {
    const [a] = DEN_SPOTS;
    const { data } = room({ [a.id]: 'cattree' });
    expect(typeof data.furniture.place).toBe('function');
    expect(data.furniture.at(a.id)).toBe('cattree');
    expect(data.furniture.at(DEN_SPOTS[1].id)).toBe(null);
  });

  it('every piece, at every spot: placing it live equals building with it', () => {
    for (const itemId of ITEM_IDS) {
      for (const spot of DEN_SPOTS) {
        const live = room();
        const before = live.scene.children.length;
        const res = live.data.furniture.place(spot.id, itemId);
        expect(res.added).toBeTruthy();
        expect(res.removed).toBe(null);
        expect(live.scene.children.length).toBe(before + 1);
        expect(res.added.parent).toBe(live.scene);
        expect(plan(live.data)).toEqual(plan(room({ [spot.id]: itemId }).data));
      }
    }
  }, 180000);

  it('clearing a spot takes the piece and everything it brought with it', () => {
    const spot = DEN_SPOTS[2];
    for (const itemId of ITEM_IDS) {
      const live = room({ [spot.id]: itemId });
      const before = live.scene.children.length;
      const res = live.data.furniture.place(spot.id, null);
      expect(res.removed).toBeTruthy();
      expect(res.removed.parent).toBe(null);
      expect(res.added).toBe(null);
      expect(live.scene.children.length).toBe(before - 1);
      expect(plan(live.data)).toEqual(plan(room().data));
      expect(live.data.furniture.at(spot.id)).toBe(null);
    }
  });

  it('swapping one piece for another, and a move between two spots', () => {
    const [a, b] = DEN_SPOTS;
    const live = room({ [a.id]: 'armchair', [b.id]: 'tunnel' });
    live.data.furniture.place(a.id, 'telly');
    expect(plan(live.data)).toEqual(plan(room({ [a.id]: 'telly', [b.id]: 'tunnel' }).data));
    // a move is two changes: the old spot cleared, the new one filled
    live.data.furniture.place(b.id, null);
    live.data.furniture.place(DEN_SPOTS[5].id, 'tunnel');
    expect(plan(live.data)).toEqual(plan(room({ [a.id]: 'telly', [DEN_SPOTS[5].id]: 'tunnel' }).data));
  });

  it('mutates the very arrays the walk holds, never replaces them', () => {
    const { data } = room();
    const { colliders, perches, boxes } = data;
    data.furniture.place(DEN_SPOTS[0].id, 'cattree');
    data.furniture.place(DEN_SPOTS[1].id, 'tunnel');
    expect(data.colliders).toBe(colliders);
    expect(data.perches).toBe(perches);
    expect(data.boxes).toBe(boxes);
  });

  it('reports the perches it took away, by identity, so a perched cat can be set down', () => {
    const spot = DEN_SPOTS[0];
    const { data } = room({ [spot.id]: 'armchair' });
    const mine = data.perches.filter((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < 0.5);
    expect(mine.length).toBe(2);
    const res = data.furniture.place(spot.id, null);
    expect(res.removedPerches).toHaveLength(2);
    for (const p of res.removedPerches) expect(mine).toContain(p);
  });

  it('calls prepare with the new piece before it joins the scene', () => {
    const { scene, data } = room();
    let seen = null;
    data.furniture.place(DEN_SPOTS[3].id, 'lamp', {
      prepare: (mesh) => { seen = { mesh, inScene: mesh.parent === scene }; },
    });
    expect(seen.mesh).toBeTruthy();
    expect(seen.inScene).toBe(false);
    expect(seen.mesh.parent).toBe(scene);
  });

  it('the same piece again, an unknown spot, or nothing to clear: no change', () => {
    const spot = DEN_SPOTS[4];
    const { scene, data } = room({ [spot.id]: 'bed' });
    const n = scene.children.length;
    const snap = plan(data);
    expect(data.furniture.place(spot.id, 'bed')).toEqual({ added: null, removed: null, removedPerches: [] });
    expect(data.furniture.place('no-such-spot', 'bed')).toEqual({ added: null, removed: null, removedPerches: [] });
    expect(data.furniture.place(DEN_SPOTS[5].id, null)).toEqual({ added: null, removed: null, removedPerches: [] });
    expect(scene.children.length).toBe(n);
    expect(plan(data)).toEqual(snap);
  });

  it('an id the catalog does not know clears the spot, as build does', () => {
    const spot = DEN_SPOTS[4];
    const { data } = room({ [spot.id]: 'bed' });
    const res = data.furniture.place(spot.id, 'hover-sofa');
    expect(res.removed).toBeTruthy();
    expect(res.added).toBe(null);
    expect(plan(data)).toEqual(plan(room().data));
  });
});
}

// ---------- the cosy shell (was test/dencosy.test.js) ----------
{
const { cosyShell, RAG_RUG, BEAM_Z, LAMP, DEN_DOOR } = await import('../src/world/dencosy.js');
const { build } = await import('../src/world/den.js');

const NAMES = ['denWallpaper', 'denWoodwork', 'denRagRug', 'denLampGlow'];

function meshes(group) {
  group.updateMatrixWorld(true);
  const out = [];
  group.traverse((o) => { if (o.isMesh) out.push(o); });
  return out;
}

// Every vertex of a mesh, in world space.
function worldVerts(mesh) {
  const p = mesh.geometry.attributes.position;
  const v = new THREE.Vector3();
  const out = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    out.push([v.x, v.y, v.z]);
  }
  return out;
}

const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

// build()'s gameplay fields, recorded from main BEFORE the shell was added.
// The shell is looks only: not one collider, perch, spawn, bound or tippable
// may move.
const BEFORE = {"colliders":[{"x":-8.45,"z":-3.85,"r":0.62},{"x":-8.45,"z":-2.9499999999999997,"r":0.62},{"x":7.4,"z":3,"r":0.4},{"x":-7.6,"z":7.4,"r":0.35}],"perches":[{"x":0,"z":-7.95,"y":1,"kind":"roof","label":"sunny windowsill","vantage":true},{"x":-7.85,"z":-5,"y":1.1,"kind":"roof"},{"x":-7.95,"z":-3.4,"y":1.9,"kind":"furniture","label":"top of the bookcase","vantage":true},{"x":-6,"z":7.95,"y":1.52,"kind":"roof","requires":"sure-claws"}],"spawn":{"x":0,"z":4},"bounds":{"minX":-8,"maxX":8,"minZ":-8,"maxZ":8},"tippables":[{"x":-2,"z":-7.4,"kind":"bin"},{"x":-7.3,"z":2.4,"kind":"pot"},{"x":6.6,"z":3.8,"kind":"can"}]};

describe('den cosy shell (polish-cosy)', () => {
  it('is exactly four named meshes; all but the woodwork are noCast', () => {
    const group = cosyShell();
    expect(group.name).toBe('denCosy');
    const ms = meshes(group);
    expect(ms.map((m) => m.name)).toEqual(NAMES);
    const by = Object.fromEntries(ms.map((m) => [m.name, m]));
    expect(by.denWallpaper.userData.noCast).toBe(true);
    expect(by.denRagRug.userData.noCast).toBe(true);
    expect(by.denLampGlow.userData.noCast).toBe(true);
    expect(by.denWoodwork.userData.noCast).toBeFalsy();
    // Four distinct draws: none of them may be welded together by the merge.
    for (const m of ms) expect(m.userData.noMerge).toBe(true);
  });

  it('costs between 1,500 and 8,000 triangles', () => {
    const total = meshes(cosyShell()).reduce((n, m) => n + tris(m.geometry), 0);
    expect(total).toBeGreaterThanOrEqual(1500);
    expect(total).toBeLessThanOrEqual(8000);
  });

  it('keeps the camera wedge in front of the open south wall clear', () => {
    for (const m of meshes(cosyShell())) {
      for (const [x, y, z] of worldVerts(m)) {
        if (z >= DEN_CAMERA_WEDGE.minZ && y > DEN_CAMERA_WEDGE.maxH) {
          expect(Math.abs(x), m.name).toBeGreaterThan(DEN_CAMERA_WEDGE.halfWidth);
        }
        // and the woodwork hangs nothing over the camera side at all
        if (m.name === 'denWoodwork' && z > 2.5 && y > 0.5) expect(Math.abs(x)).toBeGreaterThan(3);
      }
    }
  });

  it('hangs nothing into the camera band except the lamp and the pelmet', () => {
    expect(BEAM_Z.every((z) => z <= 2.5)).toBe(true);
    for (const m of meshes(cosyShell())) {
      if (m.name === 'denRagRug') continue;
      for (const [, y, z] of worldVerts(m)) {
        if (y <= 2.9 || y >= 3.2 - 1e-6) continue;
        const lamp = Math.abs(z - LAMP.z) < 0.5;
        const pelmet = z < -8.3;
        expect(lamp || pelmet, `${m.name} vertex at y ${y} z ${z}`).toBe(true);
      }
    }
    // the beams sit ON the wall tops
    const wood = meshes(cosyShell()).find((m) => m.name === 'denWoodwork');
    const beamVerts = worldVerts(wood).filter(([x, y, z]) => Math.hypot(x - LAMP.x, z - LAMP.z) > 0.35 && BEAM_Z.some((bz) => Math.abs(z - bz) <= 0.1 + 1e-6) && y > 3);
    expect(beamVerts.length).toBeGreaterThan(0);
    for (const [, y] of beamVerts) expect(y).toBeGreaterThanOrEqual(3.2 - 1e-6);
  });

  it('hangs the lamp shade at z <= -5.5 with its bottom at or above 2.75', () => {
    expect(LAMP.z).toBeLessThanOrEqual(-5.5);
    expect(LAMP.shadeBottom).toBeGreaterThanOrEqual(2.75);
    const ms = meshes(cosyShell());
    const wood = ms.find((m) => m.name === 'denWoodwork');
    const near = worldVerts(wood).filter(([x, , z]) => Math.hypot(x - LAMP.x, z - LAMP.z) < 0.4);
    expect(near.length).toBeGreaterThan(0);
    for (const [, y] of near) expect(y).toBeGreaterThanOrEqual(LAMP.shadeBottom - 1e-6);
    const glow = ms.find((m) => m.name === 'denLampGlow');
    for (const [, y] of worldVerts(glow)) expect(y).toBeGreaterThanOrEqual(LAMP.shadeBottom - 1e-6);
  });

  // The chase camera's height is relative to the perch, so a cat up on the
  // bookcase or the wall ledge has it 2.2–2.9 m above her, 4.5 m south. No
  // beam may cross that sightline, and the spawn camera still sees the lamp.
  it('keeps the beams out of the sightlines to the high perches and to the lamp', () => {
    const group = cosyShell();
    group.updateMatrixWorld(true);
    const wood = meshes(group).find((m) => m.name === 'denWoodwork');
    const clear = (from, to, label, skip = () => false) => {
      const dir = to.clone().sub(from);
      const ray = new THREE.Raycaster(from, dir.clone().normalize(), 0, dir.length());
      const hits = ray.intersectObject(wood, false).filter((h) => !skip(h));
      expect(hits.length, `${label}: ${hits.map((h) => h.point.toArray().map((v) => v.toFixed(2)).join(','))}`).toBe(0);
    };
    const high = BEFORE.perches.filter((p) => p.y >= 1.1 && p.x < -7);
    expect(high).toHaveLength(2); // the wall ledge and the bookcase top
    for (const p of high) {
      const cat = new THREE.Vector3(p.x, p.y + 0.3, p.z);
      for (let up = 2.2; up <= 2.9 + 1e-9; up += 0.1) {
        clear(new THREE.Vector3(p.x, p.y + up, p.z + 4.5), cat, `perch (${p.x}, ${p.z}) camera +${up.toFixed(1)}`);
      }
    }
    // the spawn camera to just under the shade (the lamp's own woodwork aside)
    const shade = new THREE.Vector3(LAMP.x, LAMP.shadeBottom - 0.02, LAMP.z);
    clear(new THREE.Vector3(0, 2.9, 8.4), shade, 'spawn camera to the lamp',
      (h) => Math.hypot(h.point.x - LAMP.x, h.point.z - LAMP.z) < 0.4);
  });

  it('keeps the door clear of the north wall pictures', () => {
    // pictures at x ±5.6, 0.85 wide (+ frame); architrave edges inside -7.85..-6.75
    const wood = meshes(cosyShell()).find((m) => m.name === 'denWoodwork');
    const door = worldVerts(wood).filter(([x, y, z]) => z < -8.6 && y < 2.25 && x < -6 && x > -8.5);
    const xs = door.map(([x]) => x);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-7.85);
    expect(Math.max(...xs)).toBeLessThanOrEqual(-6.75);
    expect(DEN_DOOR.x).toBe(-7.3);
  });

  it('lays the rag rug flat under any placed rug, far from every anchor spot', () => {
    const rug = meshes(cosyShell()).find((m) => m.name === 'denRagRug');
    // den-beauty folded the wall herbs and scratches into this mesh: every
    // vertex is either flat on the boards (under 2 cm) or within 5 cm of a wall plane
    for (const [x, y, z] of worldVerts(rug)) {
      if (y >= 0.02) expect(Math.max(Math.abs(x), Math.abs(z)), `wall dressing at ${x},${y},${z}`).toBeGreaterThan(8.8);
    }
    for (const spot of DEN_SPOTS) {
      expect(Math.hypot(spot.x - RAG_RUG.x, spot.z - RAG_RUG.z), spot.id).toBeGreaterThanOrEqual(1.8);
    }
  });

  it('moves nothing the cat can touch', () => {
    const d = build(new THREE.Scene());
    const now = JSON.parse(JSON.stringify({
      colliders: d.colliders.filter((c) => c.r !== 0.3), perches: d.perches, spawn: d.spawn, bounds: d.bounds, tippables: d.tippables,
    }));
    expect(now).toEqual(BEFORE);
  });

  it('adds the shell to the den scene once', () => {
    const scene = new THREE.Scene();
    build(scene);
    expect(scene.children.filter((c) => c.name === 'denCosy')).toHaveLength(1);
  });

  it('is deterministic — two builds are byte-identical', () => {
    const a = meshes(cosyShell());
    const b = meshes(cosyShell());
    for (let i = 0; i < a.length; i++) {
      expect(Array.from(a[i].geometry.attributes.position.array)).toEqual(Array.from(b[i].geometry.attributes.position.array));
      expect(Array.from(a[i].geometry.attributes.color?.array ?? [])).toEqual(Array.from(b[i].geometry.attributes.color?.array ?? []));
    }
  });
});
}

// ---------- the lazy den shop stub (was test/denshoplazy.test.js) ----------
{
// The den shop loads on its first den walk, not at start-up (den shop UX M1).
// The stub keeps the surface main.js, walk.js and the backstack already use.

const fakeView = () => ({
  setActive: vi.fn(), open: vi.fn(), close: vi.fn(), notNow: vi.fn(),
  isOpen: false, isAsking: false,
});
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('createLazyDenShop', () => {
  it('loads nothing until a den walk starts', async () => {
    const load = vi.fn(async () => ({ createDenShopView: () => fakeView() }));
    const shop = createLazyDenShop({}, load);
    expect(load).not.toHaveBeenCalled();
    expect(shop.isOpen).toBe(false);
    expect(shop.isAsking).toBe(false);
    shop.close(); shop.notNow(); shop.setActive(false); // all harmless before the chunk
    expect(load).not.toHaveBeenCalled();
    shop.setActive(true);
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('passes its options through and sets the view active once loaded', async () => {
    const view = fakeView();
    const make = vi.fn(() => view);
    const opts = { progression: { x: 1 } };
    const shop = createLazyDenShop(opts, async () => ({ createDenShopView: make }));
    shop.setActive(true);
    await flush();
    expect(make).toHaveBeenCalledWith(opts);
    expect(view.setActive).toHaveBeenLastCalledWith(true);
  });

  it('delegates after loading, and reads isOpen / isAsking live', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    await flush();
    view.isOpen = true; view.isAsking = true;
    expect(shop.isOpen).toBe(true);
    expect(shop.isAsking).toBe(true);
    shop.open(); shop.close(); shop.notNow();
    expect(view.open).toHaveBeenCalled();
    expect(view.close).toHaveBeenCalled();
    expect(view.notNow).toHaveBeenCalled();
  });

  it('a walk that ends before the chunk arrives leaves the shop off', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    shop.setActive(false);
    await flush();
    expect(view.setActive).toHaveBeenLastCalledWith(false);
  });

  it('a failed load is not fatal and is tried again at the next den walk', async () => {
    let n = 0;
    const view = fakeView();
    const load = vi.fn(async () => { if (++n === 1) throw new Error('offline'); return { createDenShopView: () => view }; });
    const shop = createLazyDenShop({}, load);
    shop.setActive(true);
    await flush();
    expect(shop.isOpen).toBe(false);
    shop.setActive(false);
    shop.setActive(true);
    await flush();
    expect(load).toHaveBeenCalledTimes(2);
    expect(view.setActive).toHaveBeenLastCalledWith(true);
  });

  it('open() before the chunk is there loads it, then opens', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.open();
    await flush();
    expect(view.open).toHaveBeenCalledTimes(1);
  });
});

describe('start-up modules do not import the den shop statically', () => {
  it('main.js and homebase.js reach denshopview only through the stub', () => {
    for (const f of ['src/main.js', 'src/ui/homebase.js', 'src/game/walk.js']) {
      const src = f === 'src/game/walk.js' ? readSource(f) : readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); // with the modules split out of walk.js
      expect(src, f).not.toMatch(/import[^;]*from\s+'[^']*denshopview(\.js)?'/);
      expect(src, f).not.toMatch(/import[^;]*from\s+'[^']*\/denshop(\.js)?'/);
    }
    const stub = readSource('src/ui/denshoplazy.js');
    expect(stub).not.toMatch(/^import .*denshop/m);
    expect(stub).toMatch(/import\('\.\/denshopview\.js'\)/);
  });

  it('main.js hands the lazy shop the live-placement function and the bus (so the chunk imports neither)', () => {
    const main = readSource('src/main.js');
    expect(main).toMatch(/createLazyDenShop\(\{[^}]*applyDenSpot[^}]*bus/s);
    const view = readSource('src/ui/denshopview.js');
    expect(view).not.toMatch(/from '\.\.\/game\/denlive\.js'/);
    expect(view).not.toMatch(/from '\.\.\/events\.js'/);
  });
});

describe('the stub passes the placing state on (M2)', () => {
  it('is not placing before the chunk loads, and forwards stopPlacing after', async () => {
    const stop = vi.fn();
    const stub = createLazyDenShop({}, () => Promise.resolve({ createDenShopView: () => ({ setActive() {}, isPlacing: true, stopPlacing: stop }) }));
    expect(stub.isPlacing).toBe(false);
    stub.stopPlacing(); // nothing loaded: no throw
    stub.setActive(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(stub.isPlacing).toBe(true);
    stub.stopPlacing();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});

describe('the home screen and the pad through the stub (den shop UX M4)', () => {
  it('openHome loads the chunk on the first tap, then opens the sheet; padButton is ours only once loaded', async () => {
    const view = { ...fakeView(), openHome: vi.fn(), padButton: vi.fn(() => true), isHome: false };
    const load = vi.fn(async () => ({ createDenShopView: () => view }));
    const shop = createLazyDenShop({}, load);
    expect(shop.padButton(4)).toBe(false);
    expect(shop.isHome).toBe(false);
    shop.openHome({ onWalkIn: 1 });
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(view.openHome).toHaveBeenCalledWith({ onWalkIn: 1 });
    expect(shop.padButton(4)).toBe(true);
  });
  it('Y on the pause card of a den walk opens the panel (the card says so); never off a den walk', async () => {
    const view = { ...fakeView(), padButton: vi.fn(() => false) };
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    await flush();
    expect(shop.padButton(3)).toBe(true);
    expect(view.open).toHaveBeenCalledTimes(1);
    shop.setActive(false);
    expect(shop.padButton(3)).toBe(false);
    expect(view.open).toHaveBeenCalledTimes(1);
  });
  it('a chunk that will not load says so once and opens nothing; isActive follows the den walk', async () => {
    const onUnavailable = vi.fn();
    const shop = createLazyDenShop({ onUnavailable }, async () => { throw new Error('offline'); });
    expect(shop.isActive).toBe(false);
    shop.openHome();
    await flush();
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    shop.setActive(true);
    expect(shop.isActive).toBe(true);
    shop.setActive(false);
    expect(shop.isActive).toBe(false);
  });
});

describe('main.js wiring (den shop UX M4)', () => {
  const main = readSource('src/main.js');
  it('Y opens the panel through yOpensDen, the home button through openHome, and the pad menu asks the panel first', () => {
    expect(main).toContain('yOpensDen(name, getDenShop().isActive, getSession()?.cameraMode)'); // the pad's wiring moved out of init() to boot/controls.js, where the den shop is a getter
    expect(main).toContain('onOpenDen: (o) => denShop.openHome(o)');
    expect(main).toContain('getDenShop().padButton(i) || (tvHooks.button?.(i) ?? false)');
    expect(readSource('src/boot/backwiring.js')).toContain('home: denShop.isHome'); // the back wiring moved out of init() (review F)
  });
  it('Escape and the pad B close the home sheet before any sheet under it', () => {
    const back = readSource('src/boot/backwiring.js'); // moved out of init() in main.js (review F)
    expect(back).toContain('escape: () => (denShop.isHome ? homeDenBack() : homebase.back())');
    expect(back).toContain('if (!denShop.isHome && homebase.back())');
  });
});
}
