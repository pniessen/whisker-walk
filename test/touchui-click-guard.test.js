import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTouchUI } from '../src/ui/touchui.js';

// One tap on an action button must fire its action once. The touchstart fires
// it (and its preventDefault stops the synthesized click on browsers that obey
// it); the click that does still come must not fire it again, on browsers that
// report sourceCapabilities (Chromium) and on those that do not (Safari).
// No DOM in this project's tests: a recording fake that keeps its buttons, so the
// test can reach each one's listeners.
function fakeEl(action = '') {
  const listeners = {};
  return {
    listeners,
    style: {},
    dataset: action ? { action } : {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    set innerHTML(_v) {},
    set className(_v) {},
    appendChild(c) { this.child = c; return c; },
    setAttribute() {},
    querySelector() { return fakeEl(); },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  };
}

// Made fresh for each test: createTouchUI adds its listeners to these, and they must not pile up across tests.
let pounce;
let meow;
let camera;
let pause;
let calls;
let now;

// Fire one event on one element; `extra` is merged into the event object.
function fire(el, type, touches = [], extra = {}) {
  const e = {
    changedTouches: touches.map(([id, x, y]) => ({ identifier: id, clientX: x, clientY: y, target: null })),
    preventDefault: vi.fn(),
    ...extra,
  };
  for (const fn of el.listeners[type] || []) fn(e);
  return e;
}

beforeEach(() => {
  now = 0;
  pounce = fakeEl('pounce');
  meow = fakeEl('meow');
  camera = fakeEl('camera');
  pause = fakeEl();
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  // createTouchUI builds its layer with createElement, then appends it to root.
  // The layer's lookups return the buttons above, so their listeners can be fired.
  const layer = fakeEl();
  layer.querySelector = (s) => {
    if (s === '.tui-btn[data-action="pounce"]') return pounce;
    if (s === '#tui-pause') return pause;
    return fakeEl();
  };
  layer.querySelectorAll = (s) => (s === '.tui-btn' ? [pounce, meow, camera] : []);
  vi.stubGlobal('document', { body: { classList: { toggle() {} } }, createElement: () => layer });
  vi.stubGlobal('window', { innerWidth: 390, innerHeight: 844 });
  calls = [];
  const root = fakeEl();
  createTouchUI(root, {
    onMove() {},
    onOrbit() {},
    onAction: (n) => calls.push(n),
    onZoom() {},
  }).setVisible(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('one tap, one action on a touch button', () => {
  it('touchstart then click with sourceCapabilities.firesTouchEvents: fires once', () => {
    fire(pounce, 'touchstart', [[1, 300, 700]]);
    fire(pounce, 'touchend', [[1, 300, 700]]);
    now = 80;
    fire(pounce, 'click', [], { sourceCapabilities: { firesTouchEvents: true } });
    expect(calls).toEqual(['pounce']);
  });

  it('touchstart then click on a browser without sourceCapabilities (Safari): fires once', () => {
    fire(pounce, 'touchstart', [[1, 300, 700]]);
    fire(pounce, 'touchend', [[1, 300, 700]]);
    now = 300; // the synthesized click arrives a few hundred ms after the lift
    fire(pounce, 'click', []);
    expect(calls).toEqual(['pounce']);
  });

  it('a click while the touch is still down (no touchend yet) does not fire again', () => {
    fire(meow, 'touchstart', [[1, 200, 700]]);
    now = 10;
    fire(meow, 'click', []);
    expect(calls).toEqual(['meow']);
  });

  it('a touch on the camera button, then its click, fires once', () => {
    fire(camera, 'touchstart', [[3, 200, 700]]);
    fire(camera, 'touchend', [[3, 200, 700]]);
    now = 200;
    fire(camera, 'click', []);
    expect(calls).toEqual(['camera']);
  });

  it('a plain mouse click (no touch before it) still fires once', () => {
    fire(pounce, 'click', [], { sourceCapabilities: { firesTouchEvents: false } });
    expect(calls).toEqual(['pounce']);
  });

  it('a click long after a touch (not its synthesized click) fires its own action', () => {
    fire(meow, 'touchstart', [[1, 200, 700]]);
    fire(meow, 'touchend', [[1, 200, 700]]);
    now = 5000;
    fire(meow, 'click', []);
    expect(calls).toEqual(['meow', 'meow']);
  });

  it('a touch that was cancelled does not block a later mouse click', () => {
    fire(pounce, 'touchstart', [[1, 300, 700]]);
    fire(pounce, 'touchcancel', [[1, 300, 700]]);
    now = 5000;
    fire(pounce, 'click', []);
    expect(calls).toEqual(['pounce', 'pounce']);
  });
});
