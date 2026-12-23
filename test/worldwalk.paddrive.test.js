// The world map's pad controller, a frame at a time (src/worldwalk/padmap.js createPadMap), on today's map with an all-open save:
// a push lights the place that way at once and she runs after it, with no card; Cross goes into the lit world even while she runs;
// a held push slides on; L1 / R1 jump between lands with the land's name said; the map opens on her own place; the left stick never walks her.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { BUTTONS, STRIP, createPadMap } from '../src/worldwalk/padmap.js';
import { pickToward, groupsOf, holdClock, holdPick } from '../src/worldwalk/padpick.js';
import { joinPads, standardPads, oddPadLine, PAD_LINES } from '../src/worldwalk/padjoin.js';
import { LINES } from '../src/worldwalk/words.js';
import { addPhrases } from '../src/clanphrases.js';
import { readSource } from './helpers/readsrc.js';

const ids = Object.keys(CATALOG.areas);
const save = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});

/** A pad: these buttons held, the left stick at (x, y). */
const pad = (/** @type {number[]} */ held = [], lx = 0, ly = 0) => /** @type {Gamepad} */ (/** @type {unknown} */ ({ axes: [lx, ly, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 })) }));

function rig() {
  const m = walkMapModel(save(), CATALOG);
  /** @type {Map<string, { lit: boolean }>} */
  const els = new Map();
  const el = (/** @type {string} */ id) => {
    if (!els.has(id)) els.set(id, { lit: false });
    const e = /** @type {{ lit: boolean }} */ (els.get(id));
    return { getAttribute: () => id, classList: { add: (/** @type {string} */ c) => { if (c === 'wwm-lit') e.lit = true; }, remove: (/** @type {string} */ c) => { if (c === 'wwm-lit') e.lit = false; }, toggle() {} } };
  };
  const cls = (/** @type {string[]} */ names) => ({ contains: (/** @type {string} */ c) => names.includes(c), add() {}, remove() {}, toggle() {} });
  /** @type {{ x: number, z: number }[]} */
  const looks = [];
  let cardFor = /** @type {string | null} */ (null), entered = /** @type {string | null} */ (null), backs = 0;
  const area = { textContent: '', classList: { on: false, add() { this.on = true; }, remove() { this.on = false; } }, setAttribute() {}, remove() {} };
  const root = {
    classList: cls(['wwm']), closest: () => null, lastChild: null, tabIndex: 0, focus() {}, toggleAttribute() {}, removeAttribute() {}, append() {},
    querySelectorAll: (/** @type {string} */ s) => (s === '.wwm-lit' ? [...els].filter(([, e]) => e.lit).map(([id]) => el(id)) : []),
    querySelector: (/** @type {string} */ s) => {
      const stop = /data-wwm-stop="([^"]+)"/.exec(s);
      if (stop) return el(stop[1]);
      if (s === '.wwm-card .wwm-go' && cardFor) return { getAttribute: () => cardFor, click: () => { entered = cardFor; } };
      return null;
    },
  };
  const doc = { body: { classList: cls(['pad-focus']) }, activeElement: root, createElement: (/** @type {string} */ t) => (t === 'p' && !doc.made++ ? { setAttribute() {}, remove() {} } : area), getElementById: () => null, querySelectorAll: () => [root], made: 0 };
  let trip = /** @type {{ to: string | null, left: number, total: number } | null} */ (null);
  const home = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'neighborhood'));
  const walker = {
    pos: { node: /** @type {string | null} */ ('neighborhood'), x: home.x, z: home.z }, x: home.x, z: home.z, h: 0,
    get moving() { return !!trip; }, get seconds() { return trip ? trip.total : 0; },
    cancel() { trip = null; }, tick(/** @type {number} */ dt) { if (trip && (trip.left -= dt) <= 0) { walker.pos = { node: trip.to, x: 0, z: 0 }; trip = null; } },
  };
  const scene = { style: null, project: (/** @type {number} */ x, /** @type {number} */ z) => ({ x, y: z }), cam: { lookAtPoint: (/** @type {number} */ x, /** @type {number} */ z) => looks.push({ x, z }), backToCat: () => { backs++; } } };
  const gone = /** @type {(string | null | undefined)[]} */ ([]);
  const pm = createPadMap(/** @type {any} */ ({
    root, doc, walker, getScene: () => scene, getModel: () => m, listOpen: () => false, cardOpen: () => !!cardFor, closeCard() { cardFor = null; },
    go(/** @type {{ len: number, to: string | null } | null} */ t, /** @type {string | undefined} */ place) { gone.push(place); cardFor = null; if (t) trip = { to: t.to, left: 3, total: 3 }; },
    visit(/** @type {string} */ id) { cardFor = id; }, apply() {},
  }));
  const lit = () => [...els].filter(([, e]) => e.lit).map(([id]) => id);
  return { m, pm, lit, gone, looks, area, walker, home, get trip() { return trip; }, get entered() { return entered; }, get card() { return cardFor; }, set card(v) { cardFor = v; }, get backs() { return backs; } };
}

beforeEach(() => { vi.stubGlobal('CSS', { escape: (/** @type {string} */ s) => s }); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('the pad on the map, a frame at a time', () => {
  it('opens on the place she is in, lit, and the left stick chooses (it never walks her)', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    expect(r.lit()).toEqual(['neighborhood']);
    expect(r.gone).toEqual([]);
    r.pm.frame(pad([], 1, 0), 0.016);
    expect(r.lit()).toHaveLength(1);
    expect(r.lit()[0]).not.toBe('neighborhood');
    expect(r.gone).toEqual(r.lit()); // she is sent to the lit place, by name: no card on the way or there
  });
  it('a push lights the best place that way at once, and a long trip leaps on so she is never far behind', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.right]), 0.016);
    const want = pickToward(r.m.stops.map((s) => ({ id: s.id, x: s.x, y: s.z, far: s.open ? 1 : 3 })), { x: r.home.x, y: r.home.z }, { x: 1, y: 0 }, 'neighborhood');
    expect(r.lit()).toEqual([want]);
    expect(r.card).toBeNull();
    expect(r.trip?.left).toBeLessThan(1); // (3 s of trip: she leapt on to the last half second)
    expect(r.looks.length).toBeGreaterThan(0); // the view goes to the lit place
  });
  it('Cross goes into the lit world even while she is still running there', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.right]), 0.016);
    const want = r.lit()[0];
    r.pm.frame(pad(), 0.016);
    expect(r.walker.moving).toBe(true);
    r.pm.frame(pad([BUTTONS.cross]), 0.016);
    expect(r.entered).toBe(want);
  });
  it('Cross on a place other than the first goes there, not into a card left open from the first', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.right]), 0.016);
    const first = r.lit()[0];
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.cross]), 0.016);
    expect(r.entered).toBe(first);
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.down]), 0.016);
    const second = r.lit()[0];
    expect(second).not.toBe(first);
    r.card = first; // (the first place's card still up, as after a shut place's Cross)
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.cross]), 0.016);
    expect(r.entered).toBe(second);
  });
  it('a held push steps on and, after three hops, goes area to area that way; a tap is one step', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    for (let i = 0; i < 10; i++) r.pm.frame(pad([BUTTONS.right]), 0.016); // a tap: 0.16 s
    expect(r.gone).toHaveLength(1);
    const t0 = r.gone.length;
    r.pm.frame(pad(), 0.016);
    for (let i = 0; i < 125; i++) r.pm.frame(pad([BUTTONS.left]), 0.016); // held 2 s, back across the map
    expect(r.gone.length - t0).toBeGreaterThanOrEqual(3);
    const c = holdClock(), kinds = [];
    for (let i = 0; i < 150; i++) { const k = c.tick({ x: 1, y: 0 }, 0.02); if (k) kinds.push([k, i]); }
    expect(kinds[0]).toEqual(['hop', 0]); // the first hop at once
    expect(kinds.slice(0, 3).map((k) => k[0])).toEqual(['hop', 'hop', 'hop']);
    expect(kinds.slice(3).every((k) => k[0] === 'area')).toBe(true); // then area to area
    expect(kinds[2][1] - kinds[1][1]).toBeLessThan(kinds[1][1] - kinds[0][1]); // quicker
    for (let i = 1; i < kinds.length; i++) expect((kinds[i][1] - kinds[i - 1][1]) * 0.02, 'never quicker than the eye').toBeGreaterThanOrEqual(0.3);
    c.tick(null, 0.02);
    expect(c.tick({ x: -1, y: 0 }, 0.02)).toBe('hop'); // let go and pushed again: a hop at once
    expect(c.fresh).toBe(true);
  });
  it('held towards a place, each step is nearer it; nothing further that way is one shake', () => {
    const row = [0, 10, 20, 30].map((x, i) => ({ id: `p${i}`, x, y: i % 2 }));
    expect(pickToward(row, row[0], { x: 1, y: 0 }, 'p0')).toBe('p1');
    expect(pickToward(row, row[3], { x: 1, y: 0 }, 'p3')).toBeNull();
    const two = [{ id: 'h', x: 0, y: 0 }, { id: 'near', x: 10, y: 6 }, { id: 'far', x: 30, y: 0 }], area = (/** @type {string} */ id) => (id === 'far' ? 'b' : 'a');
    expect(holdPick(two, two[0], { x: 1, y: 0 }, 'h', two[0], 'hop', area)).toBe('near');
    expect(holdPick(two, two[0], { x: 1, y: 0 }, 'h', two[0], 'area', area)).toBe('far'); // an area step leaves her own area
  });
  it('L1 / R1 jump between lands, the land named large, its nearest open place lit', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.r1]), 0.016);
    expect(r.area.textContent).not.toBe('');
    expect(r.area.classList.on).toBe(true);
    const first = r.lit()[0];
    expect(groupsOf(r.m, false).some((g) => g.ids.includes(first))).toBe(true);
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.r1]), 0.016);
    expect(r.lit()[0]).not.toBe(first);
    for (let i = 0; i < 120; i++) r.pm.frame(pad(), 0.016);
    expect(r.area.classList.on).toBe(false); // (the name goes after a moment)
  });
  it('when she is there the view goes back to her', () => {
    const r = rig();
    r.pm.frame(pad(), 0.016);
    r.pm.frame(pad([BUTTONS.right]), 0.016);
    for (let i = 0; i < 60; i++) { r.walker.tick(0.016); r.pm.frame(pad(), 0.016); } // (the map's loop moves her, then asks the pad)
    expect(r.walker.moving).toBe(false);
    expect(r.backs).toBeGreaterThan(0);
  });
  it('the strip says choose, go, next area, zoom, look and back, in button pictures', () => {
    for (const t of ['⟦move⟧ choose', '⟦confirm⟧ go', '⟦zoomOut⟧⟦zoomIn⟧ next area', '⟦mapOut⟧⟦mapIn⟧ zoom', '⟦look⟧ look', '⟦back⟧ back']) expect(STRIP).toContain(t);
  });
});

describe('every pad plugged in drives the map (padjoin.js)', () => {
  const p = (/** @type {number[]} */ down, /** @type {number[]} */ axes = [0, 0, 0, 0], mapping = 'standard') => ({ connected: true, mapping, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
  afterEach(() => { vi.unstubAllGlobals(); });
  it('both players: a button on either is pressed, the stick pushed furthest wins', () => {
    const j = joinPads([p([0], [0.1, 0, 0, 0]), p([5], [-0.8, 0.3, 0, 0])]);
    expect(j?.buttons[0].pressed).toBe(true);
    expect(j?.buttons[5].pressed).toBe(true);
    expect(j?.buttons[1].pressed).toBe(false);
    expect(j?.axes[0]).toBe(-0.8);
    expect(j?.axes[1]).toBe(0.3);
  });
  it('a pad plugged in or out while the map is open is read the next frame', () => {
    /** @type {any[]} */
    const list = [];
    vi.stubGlobal('navigator', { getGamepads: () => list });
    expect(standardPads().pad).toBeNull();
    list.push(p([0]));
    expect(standardPads().pad?.buttons[0].pressed).toBe(true);
    list.length = 0;
    expect(standardPads().pad).toBeNull();
  });
  it('a pad the browser cannot read is said in one friendly line, and the line goes with it', () => {
    addPhrases(LINES);
    vi.stubGlobal('navigator', { getGamepads: () => [p([0], [0, 0], '')] });
    const r = standardPads();
    expect(r.pad).toBeNull();
    expect(r.odd).toBe(true);
    const hint = { textContent: 'Click a place' };
    oddPadLine(/** @type {any} */ (hint), true);
    expect(hint.textContent).toBe(PAD_LINES['wwm.hint.padodd']);
    oddPadLine(/** @type {any} */ (hint), false);
    expect(hint.textContent).toBe('Click a place');
  });
});

describe('the button strip has a row of its own (padmap.css)', () => {
  it('stands in the map\'s column under List and Whole map, not over them or the zoom buttons, and the keyboard hint is gone while a pad is used', () => {
    const css = readSource('src/worldwalk/padmap.css');
    const rule = css.match(/\.pad-focus \.wwm\[data-pad-own\] \.wwm-padstrip \{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toContain('display: flex');
    expect(rule).not.toMatch(/position:\s*(absolute|fixed)/);
    expect(css).toMatch(/\.pad-focus \.wwm:not\(\.wwm-table\) \.wwm-hint \{ display: none; \}/);
    const html = readSource('src/worldwalk/index.js');
    expect(html.indexOf('wwm-bar')).toBeLessThan(html.indexOf('<p class=\"wwm-hint'));
    expect(readSource('src/worldwalk/padmap.js')).toContain("(root.querySelector('.wwm-hint') ?? root.lastChild)?.after?.(strip)");
  });
});
