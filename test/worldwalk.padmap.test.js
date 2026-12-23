// The world map with a controller (src/worldwalk/padmap.js): a push of the stick or the D-pad sends her to the place that way on
// the screen, along the real roads. On both maps (today's and ?landscape=1), a fresh save and an all-open one: every open place is
// reached by pushes from every other, no place is a dead end, the balloon is one push from its place, L1 / R1 visit every open place.
import { describe, it, expect, afterAll, vi } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { MAP_SPOT } from '../src/tour/stops.js';
import { SCALE } from '../src/worldwalk/graph.js';
import { install, uninstall } from '../src/worldwalk/landscape/index.js';
import { setLandscape } from '../src/landscapeflag.js';
import { BALLOON, BUTTONS, STRIP, CONE, createPadMap, padDir, sector, balloonAnchor, neighbours, pushTarget, ringOrder, ringStep, mapOnTop } from '../src/worldwalk/padmap.js';
import { PAD_BUTTONS } from '../src/gamepadinput.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});
const fresh = () => ({ edition: 'canon', points: 0, walks: {}, area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } });

// The eight ways of the D-pad and its diagonals, on the screen (y down). The map's own camera looks north, so the screen is x and z.
const WAYS = /** @type {const} */ ([['→', 1, 0], ['↘', 1, 1], ['↓', 0, 1], ['↙', -1, 1], ['←', -1, 0], ['↖', -1, -1], ['↑', 0, -1], ['↗', 1, -1]]);
const dirOf = (/** @type {readonly [string, number, number]} */ w) => { const n = Math.hypot(w[1], w[2]); return { x: w[1] / n, y: w[2] / n }; };

/** The pushes of one map: from each place (and the balloon), where each of the eight ways goes. */
function pushes(/** @type {ReturnType<typeof walkMapModel>} */ m, /** @type {{ x: number, z: number }} */ spot) {
  const anchor = balloonAnchor(m, spot);
  /** @type {(id: string) => { x: number, y: number } | null} */
  const at = (id) => { if (id === BALLOON) return { x: spot.x, y: spot.z }; const s = m.stops.find((t) => t.id === id); return s ? { x: s.x, y: s.z } : null; };
  const places = [...m.stops.map((s) => s.id), BALLOON];
  /** @type {Map<string, (string | null)[]>} */
  const table = new Map();
  for (const id of places) table.set(id, WAYS.map((w) => pushTarget(neighbours(m, id, anchor), /** @type {{ x: number, y: number }} */ (at(id)), dirOf(w), at)));
  return { table, anchor };
}

/** The places reached from `from` by pushes alone. */
function reach(/** @type {Map<string, (string | null)[]>} */ table, /** @type {string} */ from) {
  const seen = new Set([from]), todo = [from];
  while (todo.length) for (const t of table.get(/** @type {string} */ (todo.pop())) ?? []) if (t && !seen.has(t)) { seen.add(t); todo.push(t); }
  return seen;
}

const MAPS = /** @type {const} */ ([
  ['today', () => {}, () => ({ x: MAP_SPOT.x * SCALE, z: MAP_SPOT.y * SCALE })],
  ['landscape', () => { setLandscape(true); install(); }, () => ({ x: 430, z: 95 })],
]);
afterAll(() => { uninstall(); setLandscape(null); });

for (const [name, setup, spotOf] of MAPS) {
  describe(`the ${name} map with a controller`, () => {
    for (const [saveName, save] of /** @type {const} */ ([['a fresh save', fresh], ['an all-open save', full]])) {
      it(`${saveName}: every open place is reached by pushes from every other, none is a dead end, and the balloon is one push from its place`, () => {
        setup();
        const m = walkMapModel(save(), CATALOG);
        const spot = spotOf();
        const { table, anchor } = pushes(m, spot);
        const open = m.stops.filter((s) => s.open).map((s) => s.id);
        expect(open.length, 'open places').toBeGreaterThan(0);
        // the direction table, printed to read (one row a place: where → ↘ ↓ ↙ ← ↖ ↑ ↗ go)
        if (process.env.PADMAP_TABLE) console.log(`${name}, ${saveName}:\n${[...table].map(([id, row]) => `${id.padEnd(16)} ${row.map((t, i) => `${WAYS[i][0]}${(t ?? '·').padEnd(14)}`).join(' ')}`).join('\n')}`);
        for (const from of open) {
          const got = reach(table, from);
          for (const to of open) expect(got.has(to), `${from} → ${to}`).toBe(true);
        }
        for (const id of [...open, BALLOON]) expect(table.get(id)?.some(Boolean), `${id} has a way out`).toBe(true);
        expect(anchor, 'the balloon has a place').not.toBeNull();
        expect(table.get(/** @type {string} */ (anchor)), `${anchor} pushes to the balloon`).toContain(BALLOON);
        expect(table.get(BALLOON), 'the balloon pushes back to its place').toContain(anchor);
        // every road out of a place can be taken with the stick (a busy place has more roads than the D-pad has ways: those it reaches round)
        const at = (/** @type {string} */ id) => { if (id === BALLOON) return { x: spot.x, y: spot.z }; const s = m.stops.find((t) => t.id === id); return s ? { x: s.x, y: s.z } : null; };
        for (const s of m.stops) {
          const list = neighbours(m, s.id, anchor), got = new Set();
          for (let a = 0; a < 360; a += 2) got.add(pushTarget(list, { x: s.x, y: s.z }, { x: Math.cos((a * Math.PI) / 180), y: Math.sin((a * Math.PI) / 180) }, at));
          for (const n of list) expect(got.has(n), `${s.id} reaches its road to ${n}`).toBe(true);
        }
        // a shut place's card can be opened: it is a push from an open neighbour
        const shut = m.stops.filter((s) => !s.open).map((s) => s.id);
        for (const id of shut) if (open.some((o) => neighbours(m, o, anchor).length <= 8 && neighbours(m, o, anchor).includes(id))) expect([...table.values()].some((r) => r.includes(id)), `${id}: the D-pad reaches its card`).toBe(true);
      });
      it(`${saveName}: L1 / R1 visit every open place round the map, and come back`, () => {
        setup();
        const m = walkMapModel(save(), CATALOG);
        const ring = ringOrder(m), open = m.stops.filter((s) => s.open).map((s) => s.id);
        expect([...ring].sort()).toEqual([...open].sort());
        for (const step of [1, -1]) {
          let here = /** @type {string | null} */ (open[0]);
          const seen = new Set();
          for (let i = 0; i < open.length; i++) { here = ringStep(ring, here, step); seen.add(here); }
          expect(here).toBe(open[0]);
          expect(seen.size).toBe(open.length);
        }
      });
    }
  });
}

describe('the pad on the map', () => {
  it('a visit present put away under the map (display:none) does not take the pad from it; shown, it does', () => {
    const el = (cls, inner = []) => { const c = new Set(cls); const me = { classList: { contains: (k) => c.has(k) }, cls: c, querySelector: (s) => (s === '.wwm' ? inner.find((i) => i.classList.contains('wwm')) ?? null : null),
      closest: (s) => (s.split(',').some((p) => { p = p.trim(); return (p === '.hidden' && c.has('hidden')) || (p === '.away' && c.has('away')); }) ? me : null) }; return me; };
    const map = el(['ww-layer'], [el(['wwm'])]); const present = el(['visit-cel', 'away']);
    const doc = /** @type {Document} */ (/** @type {unknown} */ ({ querySelectorAll: () => [map, present], getElementById: () => null }));
    expect(mapOnTop(doc)).toBe(true);
    present.cls.delete('away');
    expect(mapOnTop(doc)).toBe(false);
  });
  it('the map on the home screen\'s own sheet (no layer, the overlay empty and hidden) is on top: the home base holds it', () => {
    const el = (cls, inner = [], kids = 0) => { const c = new Set(cls); const me = { classList: { contains: (k) => c.has(k) }, children: { length: kids }, querySelector: (s) => (s === '.wwm' ? inner.find((i) => i.classList.contains('wwm')) ?? null : null),
      closest: (s) => (s.split(',').some((p) => p.trim() === '.hidden' && c.has('hidden')) ? me : null) }; return me; };
    const home = el([], [el(['wwm'])]), overlay = el(['hidden']);
    const doc = /** @type {Document} */ (/** @type {unknown} */ ({ querySelectorAll: () => [], getElementById: (id) => (id === 'overlay' ? overlay : id === 'homebase' ? home : null) }));
    expect(mapOnTop(doc)).toBe(true);
  });
  it('names the PlayStation buttons by the standard pad layout', () => {
    expect(BUTTONS).toMatchObject({ cross: PAD_BUTTONS.A, circle: PAD_BUTTONS.B, square: PAD_BUTTONS.X, triangle: PAD_BUTTONS.Y, l1: PAD_BUTTONS.L1, r1: PAD_BUTTONS.R1, r3: 11, up: 12, down: 13, left: 14, right: 15 });
  });
  it('the strip names every button it uses, as button pictures', () => {
    for (const t of ['move', 'confirm', 'photo', 'interact', 'zoomOut', 'zoomIn', 'back']) expect(STRIP).toContain(`⟦${t}⟧`);
  });
  it('the D-pad and the left stick are the same push; a light touch of the stick is none', () => {
    const pad = (/** @type {number[]} */ axes, /** @type {number[]} */ held = []) => /** @type {Gamepad} */ (/** @type {unknown} */ ({ axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 })) }));
    expect(padDir(pad([0, 0], [15]))).toEqual({ x: 1, y: 0 });
    expect(padDir(pad([1, 0]))).toEqual({ x: 1, y: 0 });
    expect(padDir(pad([0, -1]))).toEqual({ x: 0, y: -1 });
    expect(sector(/** @type {{ x: number, y: number }} */ (padDir(pad([0, 0], [12]))))).toBe(sector({ x: 0, y: -1 }));
    expect(padDir(pad([0.3, 0.2]))).toBeNull();
    expect(padDir(pad([0, 0]))).toBeNull();
  });
  it('a push picks the place nearest its way within about 60°, and none outside it', () => {
    const at = (/** @type {string} */ id) => ({ a: { x: 10, y: 0 }, b: { x: 10, y: 10 }, c: { x: -10, y: 0 } })[id] ?? null;
    expect(pushTarget(['a', 'b', 'c'], { x: 0, y: 0 }, { x: 1, y: 0 }, at)).toBe('a');
    expect(pushTarget(['b', 'c'], { x: 0, y: 0 }, { x: 0, y: 1 }, at)).toBe('b'); // 45° off: in
    expect(pushTarget(['c'], { x: 0, y: 0 }, { x: 0, y: 1 }, at)).toBeNull(); // 90° off: the place shakes
    expect(CONE).toBeCloseTo(0.5);
  });
  it('the Cross that shuts a card on top of the map (the World Tour) is not pressed again on the map below', () => {
    const cls = (/** @type {string[]} */ names) => ({ contains: (/** @type {string} */ c) => names.includes(c), add() {}, remove() {}, toggle() {} });
    let goes = 0;
    const root = { classList: cls(['wwm']), closest: () => null, lastChild: null, tabIndex: 0, focus() {}, toggleAttribute() {}, removeAttribute() {}, querySelectorAll: () => [],
      querySelector: (/** @type {string} */ s) => (s === '.wwm-card .wwm-go' ? { click: () => { goes++; }, getAttribute: (/** @type {string} */ a) => (a === 'data-dr-place' ? 'park' : null) } : null) }; // (the card is the lit place's: park, where she stands)
    const layers = [root, { classList: cls([]), closest: () => null, querySelector: () => null }]; // (the map, the World Tour over it)
    const doc = { body: { classList: cls(['pad-focus']) }, activeElement: root, createElement: () => ({ setAttribute() {} }), getElementById: () => null, querySelectorAll: () => layers };
    vi.stubGlobal('CSS', { escape: (/** @type {string} */ s) => s });
    const walker = { pos: { node: 'park', x: 0, z: 0 }, moving: false, cancel() {}, tick() {} };
    const pm = createPadMap(/** @type {any} */ ({ root, doc, walker, getScene: () => null, getModel: () => ({ stops: [] }), listOpen: () => false, cardOpen: () => true, closeCard() {}, go() {}, visit() {}, apply() {} }));
    const pad = (/** @type {number[]} */ held) => /** @type {Gamepad} */ (/** @type {unknown} */ ({ axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 })) }));
    pm.frame(pad([]), 0.016); // the World Tour is up: not the map's
    layers.pop(); // Cross shut it (gamepad.js, the card's Back) ...
    pm.frame(pad([BUTTONS.cross]), 0.016); // ... and the same Cross reaches the map
    expect(goes).toBe(0);
    pm.frame(pad([]), 0.016);
    pm.frame(pad([BUTTONS.cross]), 0.016); // the next Cross is the map's
    expect(goes).toBe(1);
    vi.unstubAllGlobals();
  });
});
