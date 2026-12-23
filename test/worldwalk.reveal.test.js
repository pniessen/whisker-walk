// The world map's gate reveal and zoom levels (wave 2, slice S5): the record of places already seen open (one local storage
// key, written before anything shows), the reveal itself (glide, gate, pop, back; skipped by any input; still under reduced
// motion) and the far zoom's region chips.
import { describe, it, expect, vi } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { createCameraRig, NEAR } from '../src/worldwalk/camera.js';
import { noteOpen, createOpened, MAP_OPEN_KEY, REVEAL_MAX } from '../src/worldwalk/life/opened.js';
import { createReveal, gateNodeFor, WAIT_S, GLIDE_S, SWING_S, POP_S, LINE_S } from '../src/worldwalk/reveal.js';
import { REGIONS, zoomName, regionList, layoutChips, createRegions } from '../src/worldwalk/life/regions.js';
import { classify } from '../src/savekeys.js';
import { isPlayerKey } from '../src/players.js';
import { memoryStorage } from '../src/safestorage.js';
import { listenView } from '../src/worldwalk/input.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { readSource } from './helpers/readsrc.js';

const ids = Object.keys(CATALOG.areas);
const state = (areas) => ({ edition: 'canon', points: 0, area: 'neighborhood', walks: Object.fromEntries(ids.map((i) => [i, 9])), unlocked: { cats: ['tabby'], accessories: [], areas }, equipped: { cat: 'tabby' } });
const model = () => walkMapModel(state(['neighborhood', 'park', 'docks', 'farm', 'fair']), CATALOG);

// ---- a small page: enough of an element for these two (no jsdom in this project) ------------------------------------
function el(tag, doc) {
  const listeners = new Map(), attrs = new Map(), classes = new Set();
  const node = {
    tag, ownerDocument: doc, children: [], parentNode: null, style: {}, dataset: {}, textContent: '', hidden: false, className: '',
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) },
    setAttribute: (k, v) => attrs.set(k, String(v)), getAttribute: (k) => attrs.get(k) ?? null,
    appendChild(c) { c.parentNode = node; node.children.push(c); return c; },
    remove() { if (node.parentNode) node.parentNode.children = node.parentNode.children.filter((x) => x !== node); node.parentNode = null; },
    get lastChild() { return node.children[node.children.length - 1]; },
    addEventListener: (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
    removeEventListener: (type, fn) => listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)),
    fire(type, ev = {}) { for (const f of listeners.get(type) ?? []) f(ev); },
    get listening() { return [...listeners.values()].flat().length; },
    querySelectorAll: (sel) => node.children.filter((c) => (sel.startsWith('.') ? c.classList.contains(sel.slice(1)) : c.getAttribute(sel.slice(1, -1)) !== null)),
  };
  return node;
}
function page({ reduced = false, m = model() } = {}) {
  const doc = el('#document', null);
  doc.createElement = (tag) => el(tag, doc);
  const root = el('div', doc), view = el('div', doc), stopsEl = el('div', doc);
  view.clientWidth = 900; view.clientHeight = 500;
  for (const s of m.stops) stopsEl.appendChild(el('button', doc)).setAttribute('data-wwm-stop', s.id);
  const cam = createCameraRig({ land: [[0, -30], [190, -30], [190, 100], [0, 100]], reduced });
  cam.setRange(NEAR, 250); cam.follow(86, 54, 0); for (let i = 0; i < 300; i++) cam.step(1 / 60);
  const gates = [];
  const ctx = /** @type {any} */ ({
    root, view, stopsEl, getModel: () => m, reduced: () => reduced, redraw: vi.fn(), storage: memoryStorage(),
    scene: { cam, style: null, playGate: (n) => gates.push(n.id) },
  });
  const stop = (id) => stopsEl.children.find((b) => b.getAttribute('data-wwm-stop') === id);
  return { doc, root, view, stopsEl, cam, ctx, gates, stop, m };
}
/** Run a feature and the camera for some seconds. */
const run = (f, cam, s) => { for (let t = 0; t < s - 1e-9; t += 1 / 60) { cam.step(1 / 60); f.tick(1 / 60, t); } };
const ONE = GLIDE_S + SWING_S + POP_S;

describe('the record of places seen open', () => {
  it('is one key of the cat\'s own: per player, cleared by a fresh cat, never in the save', () => {
    expect(MAP_OPEN_KEY).toBe('whisker-walk-map-open');
    expect(classify(MAP_OPEN_KEY)).toBe('reset');
    expect(isPlayerKey(MAP_OPEN_KEY)).toBe(true);
    for (const f of ['src/progression.js', 'src/saveformat.js', 'src/catmerge.js']) expect(readSource(f), f).not.toContain('map-open');
  });
  it('is written without a word the first time, then names only the new ones, and never forgets', () => {
    const s = memoryStorage();
    expect(noteOpen(s, ['neighborhood', 'park'])).toEqual([]);
    expect(JSON.parse(s.getItem(MAP_OPEN_KEY))).toEqual(['neighborhood', 'park']);
    expect(noteOpen(s, ['neighborhood', 'park'])).toEqual([]);
    expect(noteOpen(s, ['neighborhood', 'docks'])).toEqual(['docks']);
    expect(noteOpen(s, ['neighborhood', 'park', 'docks'])).toEqual([]);
    expect(JSON.parse(s.getItem(MAP_OPEN_KEY))).toEqual(['neighborhood', 'park', 'docks']);
  });
  it('says nothing for a broken record or a storage that will not keep it', () => {
    for (const bad of ['{', '"park"', '{"a":1}']) {
      const s = memoryStorage();
      s.setItem(MAP_OPEN_KEY, bad);
      expect(noteOpen(s, ['park']), bad).toEqual([]);
      expect(JSON.parse(s.getItem(MAP_OPEN_KEY))).toEqual(['park']);
    }
    const full = { getItem: () => '["park"]', setItem: () => { throw new Error('full'); } };
    expect(noteOpen(full, ['park', 'docks'])).toEqual([]);
    expect(noteOpen({ getItem: () => { throw new Error('no'); }, setItem: () => {} }, ['park'])).toEqual([]);
  });
  it('the reveal\'s chunk is fetched only for a new place at the first look, after the record is written, two at most', async () => {
    const p = page();
    const seen = [];
    const load = vi.fn(async () => ({ createReveal: (_c, list) => { seen.push(list); return { tick: () => false, dispose: vi.fn() }; } }));
    createOpened(p.ctx, load).update(p.m, /** @type {any} */ (null));
    expect(load).not.toHaveBeenCalled(); // no record yet
    p.ctx.storage.setItem(MAP_OPEN_KEY, '["neighborhood"]');
    const f = createOpened(p.ctx, load);
    f.update(p.m, /** @type {any} */ (null));
    expect(JSON.parse(p.ctx.storage.getItem(MAP_OPEN_KEY))).toContain('farm'); // before anything is shown
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toHaveLength(1);
    expect(seen[0]).toHaveLength(REVEAL_MAX);
    f.update(walkMapModel(state(ids), CATALOG), /** @type {any} */ (null)); // opened while the map is up: remembered only
    expect(load).toHaveBeenCalledTimes(1);
    expect(JSON.parse(p.ctx.storage.getItem(MAP_OPEN_KEY))).toContain('lighthouse');
    createOpened(p.ctx, load).update(p.m, /** @type {any} */ (null));
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('a map let go before the chunk arrives makes nothing; a failed fetch is only logged', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = page();
    p.ctx.storage.setItem(MAP_OPEN_KEY, '[]');
    const make = vi.fn();
    const f = createOpened(p.ctx, async () => /** @type {any} */ ({ createReveal: make }));
    f.update(p.m, /** @type {any} */ (null)); f.dispose();
    p.ctx.storage.setItem(MAP_OPEN_KEY, '[]');
    createOpened(p.ctx, async () => { throw new Error('offline'); }).update(p.m, /** @type {any} */ (null));
    await new Promise((r) => setTimeout(r, 0));
    expect(make).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('the gate reveal', () => {
  it('finds where each place\'s gate stood', () => {
    setTele(true); setTreehouse(true); setJungle(true);
    try {
      const m = walkMapModel(state(ids), CATALOG);
      for (const s of m.stops.filter((x) => x.id !== 'neighborhood')) expect(gateNodeFor(m, s.id)?.id, s.id).toBe(`${s.id}#gate`);
    } finally { setTele(null); setTreehouse(null); setJungle(null); }
  });
  it('glides to the gate, opens it, pops the name and comes back, one place after the other', () => {
    const p = page();
    const r = createReveal(p.ctx, ['farm', 'fair']);
    const line = p.view.children[0];
    expect(line.getAttribute('aria-live')).toBe('polite');
    expect(line.textContent).toBe('');
    run(r, p.cam, WAIT_S + 0.05);
    const name = (id) => p.m.stops.find((s) => s.id === id).name;
    expect(line.textContent).toContain(name('farm'));
    expect(line.textContent).toContain(name('fair'));
    expect(p.cam.panned).toBe(true);
    expect(p.gates).toEqual([]);
    run(r, p.cam, GLIDE_S);
    expect(p.gates).toEqual(['farm#gate']);
    run(r, p.cam, SWING_S);
    expect(p.stop('farm').classList.contains('wwm-pop')).toBe(true);
    run(r, p.cam, POP_S + GLIDE_S);
    expect(p.gates).toEqual(['farm#gate', 'fair#gate']);
    run(r, p.cam, SWING_S + POP_S + 0.1);
    expect(p.cam.panned).toBe(false);
    expect(2 * ONE).toBeLessThanOrEqual(4.2);
    run(r, p.cam, LINE_S);
    expect(r.done).toBe(true);
    expect(p.view.children).toHaveLength(0);
    expect(p.root.listening + p.doc.listening).toBe(0);
    expect(p.stop('farm').classList.contains('wwm-pop')).toBe(false);
  });
  it('any input skips it and gives the view back', () => {
    for (const how of ['keydown', 'wheel', 'click', 'intents']) {
      const p = page();
      const r = createReveal(p.ctx, ['farm', 'fair']);
      run(r, p.cam, WAIT_S + 0.2);
      expect(p.cam.panned).toBe(true);
      if (how === 'intents') r.intents([{ zoom: 1.1 }]); else (how === 'keydown' ? p.doc : p.root).fire(how);
      expect(p.cam.panned, how).toBe(false);
      run(r, p.cam, 4);
      expect(p.gates, how).toEqual([]);
    }
  });
  it('a finger down stops it, and the view moves only when it lifts', () => {
    const p = page();
    const r = createReveal(p.ctx, ['farm']);
    run(r, p.cam, WAIT_S + 0.2);
    p.root.fire('pointerdown');
    expect(p.cam.panned).toBe(true);
    p.root.fire('pointerup');
    expect(p.cam.panned).toBe(false);
    run(r, p.cam, 3);
    expect(p.gates).toEqual([]);
  });
  it('reduced motion: the gates fade where they are, nothing glides or pops', () => {
    const p = page({ reduced: true });
    const r = createReveal(p.ctx, ['farm', 'fair']);
    const moved = vi.spyOn(p.cam, 'lookAtPoint');
    run(r, p.cam, WAIT_S + 0.05);
    expect(p.gates).toEqual(['farm#gate', 'fair#gate']);
    expect(moved).not.toHaveBeenCalled();
    expect(p.stop('farm').classList.contains('wwm-pop')).toBe(false);
  });
  it('a view she is already using (a card open, the whole map) is not taken from her', () => {
    for (const busy of ['card', 'whole']) {
      const p = page();
      if (busy === 'card') p.root.classList.add('has-card'); else p.cam.setWhole(true);
      const moved = vi.spyOn(p.cam, 'lookAtPoint');
      run(createReveal(p.ctx, ['farm']), p.cam, WAIT_S + 0.05);
      expect(moved, busy).not.toHaveBeenCalled();
      expect(p.gates).toEqual(['farm#gate']);
    }
  });
  it('is its own chunk: nothing imports it but by import()', () => {
    for (const f of ['life/index.js', 'life/opened.js', 'life/regions.js', 'index.js']) expect(readSource(`src/worldwalk/${f}`), f).not.toMatch(/from\s*'\.\.?\/reveal\.js'/);
    expect(readSource('src/worldwalk/life/index.js')).toContain("import('../reveal.js')");
  });
});

describe('the zoom levels', () => {
  it('near under 0.35, far over 0.7, else mid', () => {
    expect([0, 0.34, 0.35, 0.7, 0.71, 1].map(zoomName)).toEqual(['near', 'near', 'mid', 'mid', 'far', 'far']);
  });
  it('every place is in exactly one region', () => {
    const all = Object.values(REGIONS).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const id of ids) expect(all, `put ${id} in a region (src/worldwalk/life/regions.js)`).toContain(id);
  });
  it('tallies the open places of each region the map has', () => {
    const { stops } = model();
    const list = regionList(stops);
    const open = REGIONS.town.filter((id) => stops.find((s) => s.id === id)?.open).length;
    expect(open).toBeGreaterThan(0);
    expect(open).toBeLessThan(5);
    expect(list.find((r) => r.id === 'town')).toMatchObject({ open, all: 5 });
    expect(regionList([])).toEqual([]);
  });
  it('chips keep off each other and off the places\' dots, inside the view', () => {
    const chips = [{ x: 100, y: 100, w: 90, h: 44 }, { x: 104, y: 102, w: 90, h: 44 }, { x: 2, y: 2, w: 90, h: 44 }];
    const dots = [{ x: 100, y: 100 }];
    const at = layoutChips(chips, dots, 600, 400);
    for (const [i, a] of at.entries()) {
      expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0);
      expect(a.y - a.h / 2).toBeGreaterThanOrEqual(0);
      expect(Math.abs(a.x - 100) < a.w / 2 && Math.abs(a.y - 100) < a.h / 2, `chip ${i} on the dot`).toBe(false);
      for (const b of at.slice(i + 1)) expect(Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h).toBe(false);
    }
  });
  it('keeps a region chip off a place name that is showing (the landscape map passes the names)', () => {
    const name = { x: 300, y: 200, w: 120, h: 24 };
    const [c] = layoutChips([{ x: 300, y: 200, w: 92, h: 44 }], [], 600, 400, [name]);
    expect(Math.abs(c.x - name.x) * 2 < c.w + name.w && Math.abs(c.y - name.y) * 2 < c.h + name.h).toBe(false);
  });
  it('sets data-zoom as the camera moves, and a chip glides to its region at the middle zoom', () => {
    const p = page();
    const f = createRegions(p.ctx);
    f.update(p.m, /** @type {any} */ (null));
    expect(p.root.dataset.zoom).toBe('near');
    p.cam.setWhole(true); run(f, p.cam, 3);
    expect(p.root.dataset.zoom).toBe('far');
    const box = p.view.children[0];
    expect(box.children.map((c) => c.getAttribute('data-wwm-region'))).toEqual(regionList(p.m.stops).map((r) => r.id));
    const shore = box.children.find((c) => c.getAttribute('data-wwm-region') === 'shore');
    expect(shore.getAttribute('aria-label')).toMatch(/Shore: \d of \d places open/);
    f.placed((x, z) => ({ x: x * 4, y: 150 + z * 3 }));
    expect(shore.style.transform).toContain('translate(');
    shore.fire('click');
    run(f, p.cam, 4);
    expect(p.root.dataset.zoom).toBe('mid');
    expect(p.cam.zoomT).toBeCloseTo(0.5, 2);
    f.dispose();
    expect(p.root.dataset.zoom).toBeUndefined();
    expect(p.view.children).toHaveLength(0);
  });
  it('a finger on a chip is the chip\'s, not a walk on the map', () => {
    const handlers = new Map();
    const view = /** @type {any} */ ({ addEventListener: (t, fn) => handlers.set(t, fn), getBoundingClientRect: () => ({ left: 0, top: 0 }) });
    const down = vi.fn(() => []);
    listenView(view, /** @type {any} */ ({ mode: 'none', down }), () => {}, () => true);
    const chip = { closest: (sel) => (sel.includes('data-wwm-region') ? {} : null) };
    handlers.get('pointerdown')({ target: chip, pointerId: 1, clientX: 1, clientY: 1, pointerType: 'touch', button: 0 });
    expect(down).not.toHaveBeenCalled();
  });
});
