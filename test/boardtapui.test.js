import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTouchUI } from '../src/ui/touchui.js';
import { readSource } from './helpers/readsrc.js';

// The phone's touch layer, asked for a wider tap (the Board's glass): a finger that moves 20 px and lifts quickly is a
// tap there (tapWorld) and a drag on a phone.
function fakeEl() {
  const listeners = {};
  return {
    listeners, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    set innerHTML(_v) {}, set className(_v) {},
    appendChild(c) { this.child = c; return c; },
    querySelector: () => fakeEl(), querySelectorAll: () => [],
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  };
}
let now = 0;
beforeEach(() => {
  now = 0;
  vi.stubGlobal('document', { body: { classList: { toggle() {} } }, createElement: () => fakeEl() });
  vi.stubGlobal('window', { innerWidth: 1920, innerHeight: 1080 });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function tapWith(opts, dx = 20) {
  const actions = [];
  const root = fakeEl();
  createTouchUI(root, { onMove() {}, onOrbit() {}, onAction: (n) => actions.push(n) }, opts);
  const wrap = root.child;
  const fire = (type, x, y) => { const e = { changedTouches: [{ identifier: 1, clientX: x, clientY: y, target: null }], preventDefault() {} }; for (const fn of wrap.listeners[type] || []) fn(e); };
  fire('touchstart', 1500, 500); // the orbit side
  now = 100;
  fire('touchend', 1500 + dx, 500);
  return actions;
}

describe('Board tap tolerance', () => {
  it('a phone: 20 px is a drag. The Board: 20 px is a tap, and 30 px is still a drag', () => {
    expect(tapWith({})).toEqual([]);
    expect(tapWith({ tapPx: 24 })).toEqual(['tapWorld']);
    expect(tapWith({ tapPx: 24 }, 30)).toEqual([]);
  });

  it('main.js asks for the wide tap on the Board build only', () => {
    expect(readSource('src/main.js')).toMatch(/tapPx: __BOARD__ \? 24 : 10/);
  });
});
