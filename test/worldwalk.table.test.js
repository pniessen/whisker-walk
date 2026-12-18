// The Board's table map (src/worldwalk/table/, wave 2 slice S6): the seat and the turned names, the other children's tokens
// (read-only, this device, names only ever as text), the held Go (the Board's replayed clicks swallowed), straight down, and
// a board style framed to suit.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { memoryStorage } from '../src/safestorage.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { createWorldScene } from '../src/worldwalk/scene.js';
import { boardScene } from '../src/worldwalk/boardstyle.js';
import { buildBoard, BOARD_TOP, BOARD_BOTTOM } from '../src/worldwalk/board.js';
import { createCameraRig, TILT_MAX, TILT_START } from '../src/worldwalk/camera.js';
import { seatAt, turnNames, SEAT_BAND } from '../src/worldwalk/table/seat.js';
import { otherPlayers, drawTokens, clearTokens } from '../src/worldwalk/table/tokens.js';
import { createHoldToGo, GO_HOLD_MS, HOLD_SLOP_PX, AFTER_PRESS_MS } from '../src/worldwalk/table/hold.js';
import { createTable, TABLE_LOW } from '../src/worldwalk/table/index.js';
import { phrase } from '../src/clanphrases.js';
import { readSource } from './helpers/readsrc.js';

// ---- a small stand-in page (no jsdom in this project): elements, classes, the selectors the table asks, events in order ------
const matches = (el, sel) => sel.split(',').map((s) => s.trim()).some((s) => {
  if (s.startsWith('.')) return el.classList.contains(s.slice(1));
  const attr = /^\[([\w-]+)\]$/.exec(s);
  return !!attr && el.getAttribute(attr[1]) !== null;
});
function page() {
  const listeners = new Map(); // node -> [type, fn, capture][]
  const listen = (node) => ({
    addEventListener: (type, fn, capture = false) => { listeners.set(node, [...(listeners.get(node) ?? []), [type, fn, !!capture]]); },
    removeEventListener: (type, fn, capture = false) => { listeners.set(node, (listeners.get(node) ?? []).filter((l) => !(l[0] === type && l[1] === fn && l[2] === !!capture))); },
  });
  const doc = { defaultView: { innerWidth: 1000, innerHeight: 600 } };
  Object.assign(doc, listen(doc));
  function element(cls = '', attrs = {}) {
    const set = new Set(cls.split(' ').filter(Boolean)), at = new Map(Object.entries(attrs));
    const el = {
      ownerDocument: doc, children: [], parentNode: null, style: { transform: '' }, textContent: '', innerHTML: '',
      classList: { add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)), contains: (c) => set.has(c) },
      get className() { return [...set].join(' '); },
      set className(v) { set.clear(); v.split(' ').filter(Boolean).forEach((x) => set.add(x)); },
      get isConnected() { return el === doc.documentElement || !!el.parentNode?.isConnected; },
      setAttribute: (k, v) => at.set(k, String(v)),
      getAttribute: (k) => (at.has(k) ? at.get(k) : null),
      removeAttribute: (k) => at.delete(k),
      append: (...kids) => kids.forEach((k) => { k.parentNode?.children.splice(k.parentNode.children.indexOf(k), 1); k.parentNode = el; el.children.push(k); }),
      remove: () => { if (el.parentNode) el.parentNode.children.splice(el.parentNode.children.indexOf(el), 1); el.parentNode = null; },
      closest: (s) => { for (let n = el; n && n !== doc; n = n.parentNode) if (matches(n, s)) return n; return null; },
      querySelectorAll: (s) => el.children.flatMap((c) => [...(matches(c, s) ? [c] : []), ...c.querySelectorAll(s)]),
      querySelector: (s) => el.querySelectorAll(s)[0] ?? null,
      click: () => fire(el, 'click', { detail: 0 }),
    };
    Object.assign(el, listen(el));
    return el;
  }
  /** Capture from the document down, then bubble up. */
  function fire(target, type, extra = {}) {
    let stopped = false;
    const ev = { type, target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; }, ...extra };
    const path = [];
    for (let n = target; n; n = n.parentNode) path.push(n);
    if (target.isConnected) path.push(doc);
    for (const [nodes, capture] of [[[...path].reverse(), true], [path, false]]) {
      for (const n of nodes) {
        if (stopped) return ev;
        for (const [t, fn, c] of listeners.get(n) ?? []) if (t === type && c === capture) fn(ev);
      }
    }
    return ev;
  }
  doc.documentElement = element();
  doc.createElement = () => element();
  const count = () => [...listeners.values()].reduce((n, l) => n + l.length, 0);
  return { doc, element, fire, count };
}

/** The map's page as the table meets it: the root, a card with Go, the bar, the names. */
function mapPage() {
  const p = page();
  const root = p.element('wwm'), view = p.element('wwm-view'), stopsEl = p.element('wwm-stops'), card = p.element('wwm-card'), bar = p.element('wwm-bar'), hint = p.element('wwm-hint');
  const go = p.element('wwm-go', { 'data-dr-place': 'park' });
  p.doc.documentElement.append(root);
  root.append(view, bar, hint, card);
  view.append(stopsEl);
  card.append(go);
  for (const id of ['neighborhood', 'park']) {
    const b = p.element('wwm-stop', { 'data-wwm-stop': id, 'aria-label': id });
    b.style.transform = 'translate(10px, 20px) translate(-50%, -50%)';
    stopsEl.append(b);
  }
  const picked = [];
  p.doc.documentElement.addEventListener('click', (ev) => picked.push(ev.target)); // the home screen's own handler
  return { ...p, root, view, stopsEl, card, bar, hint, go, picked };
}

describe('the seat', () => {
  it('is the edge of the screen nearest the press', () => {
    expect(seatAt(500, 580, 1000, 600)).toBe('bottom');
    expect(seatAt(500, 20, 1000, 600)).toBe('top');
    expect(seatAt(15, 300, 1000, 600)).toBe('left');
    expect(seatAt(990, 300, 1000, 600)).toBe('right');
  });
  it('is not moved by a press far from every edge (a place in the upper middle of the screen)', () => {
    expect(seatAt(500, 220, 1000, 600)).toBeNull();
    expect(seatAt(500, 300, 1000, 600)).toBeNull();
    expect(seatAt(500, 600 * SEAT_BAND, 1000, 600)).toBe('top');
  });
  it('on a page turned around, is read where the page\'s elements are', () => {
    expect(seatAt(500, 580, 1000, 600, true)).toBe('top');
    expect(seatAt(15, 300, 1000, 600, true)).toBe('right');
  });
  it('turns each name once, however often it is asked, and turns it back', () => {
    const p = mapPage();
    const base = 'translate(10px, 20px) translate(-50%, -50%)';
    turnNames(p.stopsEl, 'left'); turnNames(p.stopsEl, 'left');
    expect(p.stopsEl.children[0].style.transform).toBe(`${base} rotate(90deg)`);
    turnNames(p.stopsEl, 'top');
    expect(p.stopsEl.children[1].style.transform).toBe(`${base} rotate(180deg)`);
    turnNames(p.stopsEl, 'right');
    expect(p.stopsEl.children[1].style.transform).toBe(`${base} rotate(-90deg)`);
    turnNames(p.stopsEl, 'bottom');
    expect(p.stopsEl.children[1].style.transform).toBe(base);
  });
});

/** A device with four players: p1 playing, p2 and p3 with cats, p4 added and never played. */
function device(extra = {}) {
  const raw = memoryStorage();
  raw.setItem('whisker-walk-players', JSON.stringify({ v: 1, active: 'p1', players: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }, { id: 'p4' }] }));
  raw.setItem('whisker-walk-save', JSON.stringify({ area: 'docks', equipped: { cat: 'tabby' } }));
  raw.setItem('whisker-walk-save.p2', JSON.stringify({ area: 'park', equipped: { custom: 'c1' }, customCats: [{ id: 'c1', name: '<img src=x onerror=alert(1)>' }] }));
  raw.setItem('whisker-walk-save.p3', JSON.stringify({ area: 'nowhere-on-this-map', equipped: { cat: 'tabby' } }));
  for (const [k, v] of Object.entries(extra)) raw.setItem(k, v);
  return raw;
}
const opts = { saveKey: 'whisker-walk-save', nameOf: () => 'Tabby' };

describe('the other children\'s tokens', () => {
  it('reads the device\'s other players who have a cat, and writes nothing', () => {
    const raw = device();
    const set = vi.spyOn(raw, 'setItem'), del = vi.spyOn(raw, 'removeItem');
    expect(otherPlayers(raw, opts)).toEqual([
      { id: 'p2', name: '<img src=x onerror=alert(1)>', area: 'park', n: 2 },
      { id: 'p3', name: 'Tabby', area: 'nowhere-on-this-map', n: 3 },
    ]);
    expect(set).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });
  it('none for one player, no store, or a save that cannot be read', () => {
    expect(otherPlayers(memoryStorage(), opts)).toEqual([]);
    expect(otherPlayers(null, opts)).toEqual([]);
    expect(otherPlayers(device({ 'whisker-walk-save.p2': '{broken', 'whisker-walk-save.p3': 'null' }), opts)).toEqual([]);
  });
  it('stands each on its place (or at home), the name as text only, said in the button\'s label once', () => {
    const p = mapPage();
    const players = otherPlayers(device(), opts);
    drawTokens(p.stopsEl, players);
    drawTokens(p.stopsEl, players);
    const [home, park] = p.stopsEl.children;
    expect(park.querySelectorAll('.wwm-token')).toHaveLength(1);
    expect(park.querySelector('.wwm-token-name').textContent).toBe('<img src=x onerror=alert(1)>');
    expect(home.querySelector('.wwm-token-name').textContent).toBe('Tabby');
    expect(p.stopsEl.querySelectorAll('.wwm-tokens')).toHaveLength(2);
    for (const el of p.stopsEl.querySelectorAll('.wwm-token, .wwm-token-name, .wwm-tokens')) expect(el.innerHTML).toBe('');
    expect(park.getAttribute('aria-label')).toBe(`park. ${phrase('wwm.table.here', '<img src=x onerror=alert(1)>')}`);
    clearTokens(p.stopsEl);
    expect(p.stopsEl.querySelectorAll('.wwm-tokens')).toHaveLength(0);
    expect(park.getAttribute('aria-label')).toBe('park');
  });
  it('nothing in the table\'s files can send or store anything', () => {
    for (const f of ['index.js', 'seat.js', 'tokens.js', 'hold.js', 'words.js']) {
      expect(readSource(`src/worldwalk/table/${f}`), f).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|setItem|removeItem|supabase|\/cloud|telemetry/i);
    }
    expect(readSource('src/worldwalk/table/tokens.js')).not.toContain('innerHTML');
  });
});

describe('Go is held', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const rig = (o = {}) => {
    const p = mapPage(), sound = vi.fn();
    const hold = createHoldToGo({ root: p.root, reduced: () => !!o.reduced, sound, now: () => Date.now() });
    const down = (id = 1, el = p.go) => p.fire(el, 'pointerdown', { pointerId: id, button: 0, clientX: 100, clientY: 100 });
    const up = (id = 1, el = p.go) => p.fire(el, 'pointerup', { pointerId: id, clientX: 100, clientY: 100 });
    const touch = (type, id = 7, x = 100, el = p.go) => p.fire(el, type, { changedTouches: [{ identifier: id, clientX: x, clientY: 100 }] });
    return { ...p, hold, sound, down, up, touch };
  };

  it('a quick tap does nothing but say what to do', () => {
    const r = rig();
    r.down(); vi.advanceTimersByTime(GO_HOLD_MS - 50); r.up();
    const click = r.fire(r.go, 'click', { detail: 1 });
    vi.advanceTimersByTime(1000);
    expect(click.defaultPrevented).toBe(true);
    expect(r.picked).toHaveLength(0);
    expect(r.sound).not.toHaveBeenCalled();
  });
  it('the tip shows after an early lift and goes again', () => {
    const r = rig();
    r.down(); r.up();
    expect(r.go.querySelector('.wwm-hold-tip').textContent).toBe(phrase('wwm.table.hold'));
    expect(r.go.querySelector('.wwm-hold-ring')).toBeNull();
    vi.advanceTimersByTime(2000);
    expect(r.go.querySelector('.wwm-hold-tip')).toBeNull();
  });
  it('a finger held fills the ring, chimes and presses once; the click of letting go is swallowed', () => {
    const r = rig();
    r.down();
    expect(r.go.querySelector('.wwm-hold-ring')).not.toBeNull();
    vi.advanceTimersByTime(GO_HOLD_MS);
    expect(r.sound).toHaveBeenCalledWith('chime');
    expect(r.picked).toEqual([r.go]);
    expect(r.go.querySelector('.wwm-hold-ring')).toBeNull();
    r.up(); r.fire(r.go, 'click', { detail: 1 });
    expect(r.picked).toHaveLength(1);
  });
  it('the Board\'s replayed finger (touch events, then click()) cannot start a walk with a tap', () => {
    const r = rig();
    r.touch('touchstart'); vi.advanceTimersByTime(80); r.touch('touchend'); r.go.click();
    expect(r.picked).toHaveLength(0);
    r.touch('touchstart', 8); vi.advanceTimersByTime(GO_HOLD_MS); r.touch('touchend', 8); r.go.click();
    expect(r.picked).toEqual([r.go]); // the hold's own press, not the replayed one
  });
  it('a finger the browser reports both ways presses once, and a slide or another finger lifting is understood', () => {
    const r = rig();
    r.down(3); r.touch('touchstart'); vi.advanceTimersByTime(GO_HOLD_MS);
    expect(r.picked).toHaveLength(1);
    r.down(4); r.up(99); expect(r.hold.holding).toBe(true); // another finger lifting is nothing to it
    r.fire(r.go, 'pointermove', { pointerId: 4, clientX: 100 + HOLD_SLOP_PX + 1, clientY: 100 });
    expect(r.hold.holding).toBe(false);
    r.touch('touchstart'); r.touch('touchmove', 7, 200); vi.advanceTimersByTime(GO_HOLD_MS);
    r.down(5); r.fire(r.go, 'pointercancel', { pointerId: 5 }); vi.advanceTimersByTime(GO_HOLD_MS);
    r.down(6); r.fire(r.root, 'scroll'); vi.advanceTimersByTime(GO_HOLD_MS);
    expect(r.picked).toHaveLength(1);
  });
  it('a button drawn over while it is held is not pressed', () => {
    const r = rig();
    r.down(); r.go.remove(); vi.advanceTimersByTime(GO_HOLD_MS);
    expect(r.picked).toHaveLength(0);
    expect(r.sound).not.toHaveBeenCalled();
  });
  it('Open is held too; other buttons are not; a keyboard or a pad still presses', () => {
    const r = rig();
    const open = r.element('wwm-go', { 'data-dr-place-buy': 'park' }), x = r.element('wwm-x', { 'data-wwm-close': '' });
    r.card.append(open, x);
    r.fire(open, 'click', { detail: 1 });
    expect(r.picked).toHaveLength(0);
    r.fire(x, 'click', { detail: 1 });
    open.click(); // no press before it: Enter, the pad's A, a screen reader
    expect(r.picked).toEqual([x, open]);
    r.down(); r.up(); vi.advanceTimersByTime(AFTER_PRESS_MS + 1); r.go.click();
    expect(r.picked).toEqual([x, open, r.go]);
  });
  it('reduced motion: the ring is whole at once, with no sweep', () => {
    const r = rig({ reduced: true });
    r.down();
    expect(r.go.querySelector('.wwm-hold-ring').classList.contains('still')).toBe(true);
  });
  it('disposed, it lets every click through again and leaves no listener', () => {
    const p = mapPage(), before = p.count();
    const hold = createHoldToGo({ root: p.root, reduced: () => false });
    hold.dispose();
    expect(p.count()).toBe(before);
    p.fire(p.go, 'click', { detail: 1 });
    expect(p.picked).toHaveLength(1);
  });
});

describe('the table', () => {
  const table = (reduced = true) => {
    const p = mapPage();
    const cam = createCameraRig({ reduced });
    const scene = { cam, refit: vi.fn(), add: vi.fn() };
    const ctx = /** @type {any} */ ({ root: p.root, stopsEl: p.stopsEl, view: p.view, scene, reduced: () => reduced, sound: vi.fn() });
    const before = p.count();
    const t = createTable(ctx, { raw: device() });
    const press = (el, x, y) => { p.fire(el, 'pointerdown', { pointerId: 1, button: 0, clientX: x, clientY: y }); p.fire(el, 'pointerup', { pointerId: 1, clientX: x, clientY: y }); };
    return { ...p, cam, scene, t, press, before };
  };

  it('looks straight down to begin with, tilts only down to its low floor and back, and puts nothing into the picture', () => {
    const r = table();
    r.cam.step(1);
    expect(r.cam.tilt).toBeCloseTo(TILT_MAX);
    r.cam.tiltBy(-0.8, true);
    expect(r.cam.tilt).toBeCloseTo(TABLE_LOW);
    expect(r.cam.atLow).toBe(true);
    expect(r.cam.tiltLocked).toBe(false); // the elevation buttons stay
    r.cam.tiltBy(0.3, true);
    expect(r.cam.tilt).toBeCloseTo(TABLE_LOW + 0.3);
    expect(r.cam.atLow).toBe(false);
    expect(r.scene.refit).toHaveBeenCalledTimes(1);
    expect(r.scene.add).not.toHaveBeenCalled(); // no triangles of the TABLE allowance used
    expect(r.hint.textContent).toBe(phrase('wwm.table.hint'));
    r.hint.textContent = 'drawn again'; r.t.attach();
    expect(r.hint.textContent).toBe(phrase('wwm.table.hint'));
  });
  it('frames the whole table again once at each new angle, and not while the angle stays', () => {
    const r = table();
    expect(r.t.tick(0.1, 0)).toBe(false);
    r.cam.tiltBy(-0.3, true);
    expect(r.t.tick(0.1, 0)).toBe(true);
    expect(r.scene.refit).toHaveBeenCalledTimes(2);
    expect(r.t.tick(0.1, 0)).toBe(false);
    expect(r.scene.refit).toHaveBeenCalledTimes(2);
  });
  it('lets the frame\'s lock back when it goes: the board style holds its own tilt again', () => {
    const r = table();
    r.cam.setFrame({ centre: { x: 90, z: 40 }, lockTilt: true });
    expect(r.cam.tiltLocked).toBe(false); // (the table's own, while it is up)
    r.t.dispose();
    expect(r.cam.tiltLocked).toBe(true);
    expect(r.cam.tilt).toBeCloseTo(TILT_START);
  });
  it('a press on the round buttons says nothing to the seat', () => {
    const r = table();
    const box = r.element('wwm-ctl'), btn = r.element('wwm-round', { 'data-wwm-ctl': 'out' });
    r.root.append(box);
    box.append(btn);
    r.press(btn, 500, 5);
    expect(r.root.classList.contains('wwm-seat-bottom')).toBe(true);
  });
  it('turns to whoever pressed last, when the finger lifts; the card and the bar do not count', () => {
    const r = table();
    r.fire(r.view, 'pointerdown', { pointerId: 1, button: 0, clientX: 500, clientY: 5 });
    expect(r.root.classList.contains('wwm-seat-bottom')).toBe(true); // nothing moves under a finger that is down
    r.fire(r.view, 'pointerup', { pointerId: 1 });
    expect(r.root.classList.contains('wwm-seat-top')).toBe(true);
    expect(r.stopsEl.children[0].style.transform).toContain('rotate(180deg)');
    r.press(r.card, 500, 590); r.press(r.bar, 500, 590); r.press(r.view, 500, 300);
    expect(r.root.classList.contains('wwm-seat-top')).toBe(true);
    r.stopsEl.children[0].style.transform = 'translate(1px, 2px) translate(-50%, -50%)'; // the map placed it again
    r.t.placed(() => null);
    expect(r.stopsEl.children[0].style.transform).toContain('rotate(180deg)');
    r.fire(r.view, 'touchstart', { changedTouches: [{ identifier: 2, clientX: 10, clientY: 300 }] }); // a replayed finger
    r.fire(r.view, 'touchend', { changedTouches: [{ identifier: 2 }] });
    expect(r.root.classList.contains('wwm-seat-left')).toBe(true);
    expect(r.root.classList.contains('wwm-seat-top')).toBe(false);
  });
  it('shows the others\' tokens on update, and leaves the map as it found it', () => {
    const r = table();
    r.t.update(/** @type {any} */ (null), /** @type {any} */ (null));
    expect(r.stopsEl.querySelectorAll('.wwm-token')).toHaveLength(2);
    r.press(r.view, 500, 5);
    r.t.detach(); r.t.dispose();
    r.cam.step(1);
    expect(r.stopsEl.querySelectorAll('.wwm-token')).toHaveLength(0);
    expect(r.stopsEl.children[0].style.transform).not.toContain('rotate');
    expect(r.root.className).toBe('wwm');
    expect(r.count()).toBe(r.before);
    r.cam.tiltBy(-0.3, true);
    expect(r.cam.tilt).toBeCloseTo(TILT_MAX - 0.3);
  });
});

describe('the picture, straight down', () => {
  const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });
  const state = { edition: 'canon', points: 0, area: 'neighborhood', walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } };
  it('the board style frames its whole board along the held tilt, and as before without one', () => {
    const model = walkMapModel(state, CATALOG);
    const scene = boardScene(null)(/** @type {any} */ ({ reduced: true, createRenderer: () => fake() }));
    scene.resize(1280, 630);
    scene.setModel(model);
    const { x0, x1, z0, z1 } = buildBoard(model).board;
    const corners = () => {
      scene.setOverview(true); scene.step(1);
      return [[x0, z0, BOARD_TOP], [x1, z0, BOARD_TOP], [x0, z1, BOARD_BOTTOM], [x1, z1, BOARD_BOTTOM]].map(([x, z, h]) => scene.project(x, z, h));
    };
    const inside = (pts) => pts.every((p) => p && p.x >= -1 && p.x <= 1281 && p.y >= -1 && p.y <= 631);
    const as = corners(), farAs = scene.cam.far;
    expect(inside(as)).toBe(true);
    scene.api.cam.lockTilt(TILT_MAX); scene.api.refit();
    expect(inside(corners())).toBe(true);
    expect(scene.cam.far).not.toBeCloseTo(farAs, 0);
    scene.api.cam.lockTilt(null); scene.api.refit();
    expect(scene.cam.wantTilt).toBe(TILT_START);
    expect(scene.cam.far).toBeCloseTo(farAs, 6);
    scene.dispose();
  });
  it('today\'s look takes the refit too', () => {
    const scene = createWorldScene({ reduced: true, createRenderer: () => /** @type {any} */ (fake()) });
    scene.resize(800, 450);
    scene.setModel(walkMapModel(state, CATALOG));
    const far = scene.cam.far;
    scene.api.cam.lockTilt(TILT_MAX); scene.api.refit();
    expect(scene.cam.far).toBe(far);
    scene.dispose();
  });
  it('the chime reaches the map from the game\'s own sounds', () => {
    expect(readSource('src/worldwalk/index.js')).toContain('sound: deps.sound');
    expect(readSource('src/main.js')).toContain("k === 'chime') audio.chime()");
  });
});
