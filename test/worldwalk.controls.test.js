// The world map's round buttons (src/worldwalk/controls.js) and the camera's other new hands: zoom, viewing angle and "back to
// my cat" on screen and on the keys, a trackpad's scroll told from a mouse wheel, and Space + drag. Played through the real
// map (createWalkMap) and the real camera rig, over a small stand-in page.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { createWalkMap } from '../src/worldwalk/index.js';
import { createCameraRig, TILT_MIN, TILT_MAX, TILT_START } from '../src/worldwalk/camera.js';
import { createGestures, wheelIntent, keyIntent, KEY_TILT } from '../src/worldwalk/gestures.js';
import { controlsHtml, createMapControls, HOLD_MS, REPEAT_MS } from '../src/worldwalk/controls.js';
import * as bj from '../scripts/buildjson.mjs';
import { readSource } from './helpers/readsrc.js';

const save = () => ({
  edition: 'canon', points: 120, area: 'park', walks: { neighborhood: 6, park: 3 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park'] }, equipped: { cat: 'tabby' },
});

function element() {
  const parts = new Map(), on = {}, attrs = new Map();
  const el = {
    innerHTML: '', textContent: '', className: '', childElementCount: 0, hidden: false, clientHeight: 500,
    classList: { add() {}, toggle(name, v) { attrs.set(`class:${name}`, !!v); } },
    setAttribute(k, v) { attrs.set(k, String(v)); }, getAttribute: (k) => attrs.get(k) ?? null, hasClass: (n) => !!attrs.get(`class:${n}`),
    remove() {}, prepend() {}, focus() {}, replaceChildren() {},
    querySelector(sel) { if (!parts.has(sel)) parts.set(sel, element()); return parts.get(sel); },
    querySelectorAll: () => [],
    addEventListener(type, fn) { (on[type] ??= []).push(fn); }, removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
    fire(type, ev = {}) { const e = { preventDefault() {}, stopPropagation() {}, button: 0, detail: 0, timeStamp: 0, ...ev }; for (const f of on[type] ?? []) f(e); return e; },
  };
  return el;
}

async function open(extra = {}) {
  let root = null, frame = null;
  const listeners = {};
  const doc = {
    createElement: () => (root = element()), body: { classList: { contains: () => false } },
    addEventListener: (t, f) => { listeners[t] = f; }, removeEventListener() {},
  };
  const cam = createCameraRig({ reduced: true });
  const scene = {
    canvas: { addEventListener() {}, remove() {} }, cam, camera: { updateMatrixWorld() {} }, get overview() { return cam.whole; },
    setModel() {}, resize() { cam.setRange(58, 200); }, putCat() {}, follow(x, z, h) { cam.follow(x, z, h); }, step: (dt) => cam.step(dt), render() {},
    anchor: () => null, project: () => null, pick: () => null, setOverview(on) { cam.setWhole(on); }, dispose() {},
  };
  const map = createWalkMap({
    state: save(), catalog: CATALOG, doc, createScene: () => scene, features: { loaders: [] }, cards: () => new Promise(() => {}),
    raf: (cb) => { frame = cb; return 1; }, caf() {}, ...extra,
  });
  map.attach(element());
  await vi.dynamicImportSettled(); // (the buttons are their own lazy chunk)
  let t = 0;
  const run = () => frame((t += 16));
  run();
  const ctl = root.querySelector('.wwm-ctl'), view = root.querySelector('.wwm-view');
  const button = (name) => ctl.querySelector(`[data-wwm-ctl="${name}"]`);
  const target = (name) => ({ closest: () => ({ getAttribute: () => name }) });
  /** A mouse or a finger's click: down, up, and the click that follows. */
  const click = (name) => {
    const down = ctl.fire('pointerdown', { target: target(name) });
    ctl.fire('pointerup', { target: target(name) });
    ctl.fire('click', { target: target(name), detail: 1 });
    run();
    return down;
  };
  const key = (k, over = {}) => { listeners.keydown({ key: k, preventDefault() {}, target: null, ...over }); run(); };
  const keyUp = (k) => listeners.keyup({ key: k, preventDefault() {} });
  return { map, cam, ctl, view, button, target, click, key, keyUp, run };
}

afterEach(() => { vi.useRealTimers(); });

describe('the map\'s round buttons', () => {
  it('are named for a screen reader and stand in the map\'s own box', () => {
    const html = controlsHtml();
    for (const label of ['Zoom in', 'Zoom out', 'Look from higher', 'Look from lower', 'Back to my cat']) expect(html).toContain(`aria-label="${label}"`);
    expect(html.match(/<button type="button"/g)).toHaveLength(5);
  });
  it('are their own lazy chunk with their own ceiling', () => {
    expect(bj.MAPCONTROLS_ENTRY_MODULES).toEqual({ mapcontrols: ['src/worldwalk/controls.js'] });
    expect(bj.MAPCONTROLS_GZIP_CEILING_KB).toBe(3);
    expect(readSource('scripts/buildjson.mjs')).toContain('lazyProblems(manifest, MAPCONTROLS_ENTRY_MODULES)');
    expect(readSource('src/worldwalk/index.js')).not.toMatch(/^import .*'\.\/controls\.js'/m);
  });
  it('one click is one zoom step, the same as the key, and one press of the pad too', async () => {
    const a = await open(), b = await open(), c = await open();
    a.click('out');
    b.key('-');
    c.ctl.fire('click', { target: c.target('out'), detail: 0 }); // a pad's or a screen reader's click
    expect(a.cam.wantDist).toBeCloseTo(58 * 1.25, 6);
    expect(b.cam.wantDist).toBeCloseTo(a.cam.wantDist, 9);
    expect(c.cam.wantDist).toBeCloseTo(a.cam.wantDist, 9);
    a.click('in');
    expect(a.cam.wantDist).toBeCloseTo(58, 6);
  });
  it('one click tilts one step, as the key does', async () => {
    const a = await open(), b = await open();
    a.click('higher'); b.key('PageUp');
    expect(a.cam.wantTilt).toBeCloseTo(TILT_START + KEY_TILT, 9);
    expect(b.cam.wantTilt).toBeCloseTo(a.cam.wantTilt, 9);
    a.click('lower'); b.key('[');
    expect(a.cam.wantTilt).toBeCloseTo(TILT_START, 9);
    expect(b.cam.wantTilt).toBeCloseTo(TILT_START, 9);
  });
  it('grey out at the limits, and a greyed one does nothing', async () => {
    const t = await open();
    const off = (n) => t.button(n).getAttribute('aria-disabled');
    expect(off('in')).toBe('true'); // today's close view is the closest
    expect(off('out')).toBe('false');
    t.click('in');
    expect(t.cam.wantDist).toBe(58);
    for (let i = 0; i < 12; i++) t.click('out');
    expect(t.cam.wantDist).toBe(200);
    expect(off('out')).toBe('true');
    expect(off('in')).toBe('false');
    for (let i = 0; i < 12; i++) t.click('higher');
    expect(t.cam.wantTilt).toBeCloseTo(TILT_MAX, 9);
    expect(off('higher')).toBe('true');
    for (let i = 0; i < 12; i++) t.click('lower');
    expect(t.cam.wantTilt).toBeCloseTo(TILT_MIN, 9);
    expect(off('lower')).toBe('true');
    expect(off('higher')).toBe('false');
  });
  it('held, it repeats about six times a second, and stops when let go or at the end', async () => {
    vi.useFakeTimers();
    const t = await open();
    t.ctl.fire('pointerdown', { target: t.target('out') });
    const one = t.cam.wantDist;
    vi.advanceTimersByTime(HOLD_MS - 1);
    expect(t.cam.wantDist).toBe(one);
    vi.advanceTimersByTime(1);
    expect(t.cam.wantDist).toBeCloseTo(one * 1.25, 6);
    vi.advanceTimersByTime(REPEAT_MS);
    expect(t.cam.wantDist).toBeCloseTo(one * 1.25 ** 2, 6);
    expect(1000 / REPEAT_MS).toBeCloseTo(6, 0);
    t.ctl.fire('pointerup');
    const let_go = t.cam.wantDist;
    vi.advanceTimersByTime(2000);
    expect(t.cam.wantDist).toBe(let_go);
    t.ctl.fire('keydown', { target: t.target('in'), key: 'Enter' }); // Enter held repeats the same way
    vi.advanceTimersByTime(5000);
    expect(t.cam.wantDist).toBe(58);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('never walk the cat or tap the map underneath', async () => {
    const t = await open();
    const at = { ...t.map.walker.pos };
    const stop = vi.fn();
    t.ctl.fire('pointerdown', { target: t.target('out'), stopPropagation: stop });
    t.ctl.fire('pointerup', { target: t.target('out') });
    t.run();
    expect(stop).toHaveBeenCalled(); // the map's own hand (on the box around them) never hears the press
    expect(t.map.walker.moving).toBe(false);
    expect(t.map.walker.pos).toEqual(at);
    expect(t.map.card).toBeNull();
  });
  it('the tilt pair goes away where the style locks the tilt', async () => {
    const t = await open();
    expect(t.button('higher').hidden).toBe(false);
    t.cam.setFrame({ centre: { x: 90, z: 40 }, lockTilt: true });
    t.run();
    expect(t.button('higher').hidden).toBe(true);
    expect(t.button('lower').hidden).toBe(true);
    expect(t.button('in').hidden).toBe(false);
  });
  it('on the Board\'s table the tilt pair stays: the table starts flat, and the lower one greys at its floor', async () => {
    const t = await open();
    t.cam.setFrame({ centre: { x: 90, z: 40 }, lockTilt: true }); // (the board's frame)
    t.cam.setTilting({ floor: 0.9, free: true, start: TILT_MAX }); // (the table)
    t.run();
    expect(t.button('higher').hidden).toBe(false);
    expect(t.button('lower').hidden).toBe(false);
    for (let i = 0; i < 12; i++) t.click('lower');
    expect(t.cam.wantTilt).toBeCloseTo(0.9, 6);
    expect(t.button('lower').getAttribute('aria-disabled')).toBe('true');
    t.click('higher');
    expect(t.button('lower').getAttribute('aria-disabled')).toBe('false');
  });
  it('a touch steps once, a held touch repeats, and the click the Board replays after a tap does not step again', async () => {
    vi.useFakeTimers();
    const t = await open();
    const at = t.cam.wantDist; // (today's close view: the zoom out has room)
    t.ctl.fire('touchstart', { target: t.target('out') });
    t.ctl.fire('touchend', { target: t.target('out') });
    t.ctl.fire('click', { target: t.target('out'), detail: 0 }); // the Board's replayed tap, after its touch
    expect(t.cam.wantDist).toBeCloseTo(at * 1.25, 6);
    t.ctl.fire('touchstart', { target: t.target('out') }); // a held finger: one step now, then about six a second
    vi.advanceTimersByTime(HOLD_MS);
    expect(t.cam.wantDist).toBeCloseTo(at * 1.25 ** 3, 6);
    t.ctl.fire('touchend', { target: t.target('out') });
    const let_go = t.cam.wantDist;
    vi.advanceTimersByTime(2000);
    expect(t.cam.wantDist).toBe(let_go);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('a press on the Board\'s table clicks when it moves the view; the web map has no click', async () => {
    const cam = createCameraRig({ reduced: true });
    cam.setRange(58, 200);
    const el = element(), sound = vi.fn();
    const ctl = createMapControls({ el, getCam: () => cam, act: (it) => { if (it.zoom) cam.zoomBy(it.zoom, true); }, sound });
    ctl.sync();
    const press = (name) => { el.fire('pointerdown', { target: { closest: () => ({ getAttribute: () => name }) } }); el.fire('pointerup', {}); };
    press('in'); // (at the close view already: greyed, so no step and no click)
    expect(sound).not.toHaveBeenCalled();
    press('out');
    expect(sound).toHaveBeenCalledTimes(1);
    expect(sound).toHaveBeenCalledWith('click');
    ctl.dispose();
    const webSound = vi.fn();
    const web = await open({ sound: webSound }); // (the web map: its buttons give the same steps, and no click)
    web.click('out');
    expect(web.cam.wantDist).toBeCloseTo(58 * 1.25, 6);
    expect(webSound).not.toHaveBeenCalled();
  });
  it('"back to my cat" shows only when the view is off the cat, and C, Home and the button all bring it back', async () => {
    for (const back of [(t) => t.click('back'), (t) => t.key('c'), (t) => t.key('Home')]) {
      const t = await open();
      expect(t.button('back').hidden).toBe(true);
      t.cam.panBy(20, 0); t.run();
      expect(t.button('back').hidden).toBe(false);
      back(t);
      expect(t.cam.pan).toEqual({ x: 0, z: 0 });
      expect(t.button('back').hidden).toBe(true);
    }
  });
  it('go away while the list is up', async () => {
    const t = await open();
    expect(t.ctl.hidden).toBe(false);
    t.map.root.fire('click', { target: { closest: () => ({ hasAttribute: (a) => a === 'data-wwm-list', getAttribute: () => null }) } });
    expect(t.ctl.hidden).toBe(true);
  });
});

describe('looking around', () => {
  it('Space held, a left drag moves the view and does not walk her', async () => {
    const t = await open();
    t.key(' ');
    expect(t.view.hasClass('grab')).toBe(true);
    const mouse = { pointerId: 1, pointerType: 'mouse', button: 0, target: null };
    t.view.fire('pointerdown', { ...mouse, clientX: 300, clientY: 200 });
    t.view.fire('pointermove', { ...mouse, clientX: 200, clientY: 200 });
    t.view.fire('pointerup', { ...mouse, clientX: 200, clientY: 200 });
    t.run();
    expect(t.cam.pan.x).toBeGreaterThan(1);
    expect(t.map.walker.moving).toBe(false);
    t.keyUp(' ');
    expect(t.view.hasClass('grab')).toBe(false);
  });
  it('without Space a left drag is still the stick', () => {
    const g = createGestures();
    g.down({ id: 1, x: 0, y: 0, type: 'mouse', button: 0 });
    expect(g.move({ id: 1, x: 80, y: 0 })[0].walk).toBeTruthy();
    const h = createGestures();
    h.down({ id: 1, x: 0, y: 0, type: 'mouse', button: 0, grab: true });
    expect(h.move({ id: 1, x: 80, y: 0 })).toEqual([{ pan: { dx: 80, dy: 0 } }]);
  });
  it('a one-finger touch drag over the map looks around and does not walk her', async () => {
    const t = await open();
    const finger = { pointerId: 7, pointerType: 'touch', button: 0, target: null };
    t.view.fire('pointerdown', { ...finger, clientX: 300, clientY: 200 });
    t.view.fire('pointermove', { ...finger, clientX: 200, clientY: 200 });
    t.view.fire('pointerup', { ...finger, clientX: 200, clientY: 200 });
    t.run();
    expect(t.cam.pan.x).toBeGreaterThan(1); // the finger went left: the view looks east, as the mouse's right drag does
    expect(t.map.walker.moving).toBe(false);
  });
  it('a trackpad scroll over the map pans it', async () => {
    const t = await open();
    t.view.fire('wheel', { deltaX: 30, deltaY: 0, deltaMode: 0, wheelDeltaY: 0, timeStamp: 1000 });
    expect(t.cam.pan.x).toBeGreaterThan(1);
    expect(t.cam.wantDist).toBe(58);
  });
});

describe('what a wheel event is', () => {
  it('a mouse wheel zooms: a big whole step, whole lines, or a notch in wheelDelta', () => {
    for (const ev of [{ deltaY: 100, wheelDeltaY: -120 }, { deltaY: 120 }, { deltaY: 3, deltaMode: 1 }, { deltaY: 4.000244, wheelDeltaY: -120 }]) {
      expect(wheelIntent(ev).zoom, JSON.stringify(ev)).toBeGreaterThan(1);
      expect(wheelIntent(ev).pan).toBeUndefined();
    }
  });
  it('a trackpad scroll looks around: small, fractional or sideways steps', () => {
    expect(wheelIntent({ deltaY: 6, wheelDeltaY: -18 })).toEqual({ pan: { dx: 0, dy: -6 } });
    expect(wheelIntent({ deltaY: 40, wheelDeltaY: -120 }, true)).toEqual({ pan: { dx: 0, dy: -40 } }); // three times the delta: no mouse notch
    expect(wheelIntent({ deltaY: 52.5 }).pan).toEqual({ dx: 0, dy: -52.5 });
    expect(wheelIntent({ deltaX: -70, deltaY: 0 }).pan).toEqual({ dx: 70, dy: 0 });
    expect(wheelIntent({ deltaY: 90 }, true).pan).toEqual({ dx: 0, dy: -90 }); // the fast part of a swipe already begun
  });
  it('a pinch (ctrl) zooms, and Shift tilts', () => {
    expect(wheelIntent({ deltaY: -2.5, ctrlKey: true }).zoom).toBeLessThan(1);
    expect(wheelIntent({ deltaY: 5, shiftKey: true }).tilt).toBeGreaterThan(0);
  });
  it('PageUp or ] looks from higher, PageDown or [ lower, C or Home goes back', () => {
    expect(keyIntent('PageUp').tilt).toBe(KEY_TILT);
    expect(keyIntent(']').tilt).toBe(KEY_TILT);
    expect(keyIntent('PageDown').tilt).toBe(-KEY_TILT);
    expect(keyIntent('[').tilt).toBe(-KEY_TILT);
    for (const k of ['c', 'C', 'Home']) expect(keyIntent(k)).toEqual({ home: true });
  });
});
