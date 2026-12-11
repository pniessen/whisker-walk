import { describe, it, expect, vi } from 'vitest';
import { createGamepad } from '../src/gamepad.js';

const ID = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
function pad(over = {}) {
  return { index: 0, connected: true, mapping: 'standard', id: ID, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ...over };
}
function rig(opts = {}) {
  const listeners = {};
  const win = { addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, removeEventListener() {} };
  let current = null;
  const nav = { getGamepads: () => [current] };
  const hooks = { onPadUse: vi.fn(), onPadConnect: vi.fn(), onPadDisconnect: vi.fn() };
  const menuNav = { enter() {}, step() {}, alt() {}, press() {}, scroll() {}, settle() {} };
  const g = createGamepad({ win, nav, doc: null, menuNav, getEngaged: () => false, toast() {}, ...hooks, ...opts });
  return {
    g, hooks, set: (p) => { current = p; },
    fire: (t, e) => (listeners[t] || []).forEach((f) => f(e)),
  };
}
const press = (i) => pad({ buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k === i, value: k === i ? 1 : 0 })) });

describe('pad hooks', () => {
  it('padInfo is null with no pad, then the active pad\'s id and vendor', () => {
    const r = rig();
    expect(r.g.padInfo()).toBeNull();
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    expect(r.g.padInfo()).toEqual({ id: ID, vendor: '054c' });
  });

  it('Firefox-style ids give the vendor too', () => {
    const r = rig();
    const p = pad({ id: '054c-0ce6-Wireless Controller' });
    r.set(p);
    r.fire('gamepadconnected', { gamepad: p });
    expect(r.g.padInfo().vendor).toBe('054c');
  });

  it('connect and disconnect each fire once, with the pad\'s info', () => {
    const r = rig();
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    expect(r.hooks.onPadConnect).toHaveBeenCalledTimes(1);
    expect(r.hooks.onPadConnect.mock.calls[0][0].vendor).toBe('054c');
    r.fire('gamepaddisconnected', { gamepad: pad() });
    expect(r.hooks.onPadDisconnect).toHaveBeenCalledTimes(1);
    expect(r.g.padInfo()).toBeNull();
  });

  it('a disconnect of another pad fires nothing', () => {
    const r = rig();
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    r.fire('gamepaddisconnected', { gamepad: pad({ index: 3 }) });
    expect(r.hooks.onPadDisconnect).not.toHaveBeenCalled();
  });

  it('connecting alone is not use; a press is, and a held press tells only now and then', () => {
    const r = rig();
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    r.g.poll(0.016);
    expect(r.hooks.onPadUse).not.toHaveBeenCalled();
    r.set(press(0));
    r.g.poll(0.016);
    expect(r.hooks.onPadUse).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 10; i++) r.g.poll(0.016);
    expect(r.hooks.onPadUse).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 40; i++) r.g.poll(0.016); // 0.7 s more
    expect(r.hooks.onPadUse.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(r.hooks.onPadUse.mock.calls[0][0].id).toBe(ID);
  });

  it('a firm stick push is use; a rest is not', () => {
    const r = rig();
    r.set(pad());
    r.g.poll(0.016);
    r.set(pad({ axes: [0.1, 0.1, 0, 0] }));
    r.g.poll(0.016);
    expect(r.hooks.onPadUse).not.toHaveBeenCalled();
    r.set(pad({ axes: [0.9, 0, 0, 0] }));
    r.g.poll(0.016);
    expect(r.hooks.onPadUse).toHaveBeenCalledTimes(1);
  });

  // A pad that goes away lets go of everything it held (review 2026-12-10, findings 2 and 4).
  const kickAndPush = (over = {}) => ({ ...press(0), axes: [0, -1, 0, 0], ...over });
  function walking() {
    const onMove = vi.fn(), onKick = vi.fn();
    const r = rig({ getEngaged: () => true, onMove, onKick });
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    r.g.poll(0.016);
    return { r, onMove, onKick };
  }
  function holding() {
    const w = walking();
    w.r.set(kickAndPush());
    w.r.g.poll(0.016);
    expect(w.onKick.mock.calls).toEqual([[true]]);
    w.onMove.mockClear(); w.onKick.mockClear();
    return w;
  }

  it('the disconnect event lets go of the stick and the kick, once', () => {
    const { r, onMove, onKick } = holding();
    r.fire('gamepaddisconnected', { gamepad: pad() });
    r.set(null);
    r.g.poll(0.016); r.g.poll(0.016);
    expect(onMove.mock.calls).toEqual([[null]]);
    expect(onKick.mock.calls).toEqual([[false]]);
  });

  it.each([['gone from the list', null], ['listed as not connected', kickAndPush({ connected: false })]])(
    'a pad that pick() finds %s lets go too, and the late event adds nothing', (_, lost) => {
      const { r, onMove, onKick } = holding();
      r.set(lost);
      r.g.poll(0.016); r.g.poll(0.016);
      r.fire('gamepaddisconnected', { gamepad: pad() });
      expect(onMove.mock.calls).toEqual([[null]]);
      expect(onKick.mock.calls).toEqual([[false]]);
    });

  it('a pad that held nothing sends nothing, so a touch hold is left alone', () => {
    const { r, onMove, onKick } = walking();
    r.fire('gamepaddisconnected', { gamepad: pad() });
    expect(onMove).not.toHaveBeenCalled();
    expect(onKick).not.toHaveBeenCalled();
  });

  it.each(['the disconnect event', 'pick()'])('A held in a menu when %s loses the pad does not swallow the next pad\'s first press', (how) => {
    const menuNav = { enter() {}, step() {}, alt() {}, press: vi.fn(), scroll() {}, settle() {} };
    const r = rig({ menuNav });
    r.set(pad());
    r.fire('gamepadconnected', { gamepad: pad() });
    r.g.poll(0.016);
    r.set(press(0));
    r.g.poll(0.016);
    expect(menuNav.press).toHaveBeenCalledTimes(1);
    if (how !== 'pick()') r.fire('gamepaddisconnected', { gamepad: pad() });
    r.set(null);
    r.g.poll(0.016);
    r.set(press(0));
    r.g.poll(0.016);
    expect(menuNav.press).toHaveBeenCalledTimes(2);
  });

  it('with no hooks given nothing throws', () => {
    const r = rig({ onPadUse: undefined, onPadConnect: undefined, onPadDisconnect: undefined });
    r.set(press(0));
    r.fire('gamepadconnected', { gamepad: pad() });
    expect(() => { r.g.poll(0.016); r.fire('gamepaddisconnected', { gamepad: pad() }); }).not.toThrow();
  });
});
