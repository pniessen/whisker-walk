import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import './helpers/jobtools.js'; // the skip hint's words come through the jobs chunk's injected phrase()
import { createGlimpse } from '../src/jobs/glimpse.js';
import { createGlimpseLive } from '../src/jobs/glimpselive.js';

// A tiny fake DOM (the project's tests have no jsdom).
class FakeEl {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parent = null; this.id = ''; this.className = ''; this.text = '';
    this.style = {};
    const self = this;
    this.classList = {
      _s() { return new Set(self.className.split(/\s+/).filter(Boolean)); },
      add(c) { const s = this._s(); s.add(c); self.className = [...s].join(' '); },
      remove(c) { const s = this._s(); s.delete(c); self.className = [...s].join(' '); },
      contains(c) { return this._s().has(c); },
    };
  }
  set textContent(t) { this.text = String(t); this.children = []; }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; this.text = ''; cs.forEach((c) => this.appendChild(c)); }
  after(n) { const p = this.parent; n.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  querySelector(sel) {
    for (const c of this.children) {
      if (sel === `#${c.id}` || c.tag === sel) return c;
      const r = c.querySelector(sel); if (r) return r;
    }
    return null;
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = v; }
  addEventListener(t, f) { ((this.ls ??= {})[t] ??= []).push(f); }
  fire(t, e = {}) { (this.ls?.[t] ?? []).forEach((f) => f(e)); }
  find(cls) { return this.children.flatMap((c) => (c.classList.contains(cls) ? [c] : []).concat(c.find(cls))); }
}


const STOPS = [
  { x: 10, y: 5, z: 0, lookX: 0, lookY: 1, lookZ: 0 },
  { x: 20, y: 6, z: 8, lookX: 30, lookY: 1, lookZ: 8 },
];
const FROM = { pos: { x: 0, y: 2, z: 0 }, look: { x: 0, y: 1, z: -5 } };

describe('the glimpse path', () => {
  it('starts at the camera, reaches the last stop at 3 s, then holds it 3 s', () => {
    const g = createGlimpse(STOPS, { from: FROM });
    let r = g.tick(0.0001);
    expect(r.done).toBe(false);
    expect(r.pos.x).toBeCloseTo(0, 1);
    r = g.tick(1.4);
    expect(r.done).toBe(false);
    r = g.tick(1.6);
    expect(r.done).toBe(false);
    expect(r.pos).toEqual({ x: 20, y: 6, z: 8 });
    expect(r.look).toEqual({ x: 30, y: 1, z: 8 });
    r = g.tick(2.9);
    expect(r.done).toBe(false);
    expect(r.pos).toEqual({ x: 20, y: 6, z: 8 });
    r = g.tick(0.11);
    expect(r.done).toBe(true);
    expect(r.pos).toEqual({ x: 20, y: 6, z: 8 });
  });
  it('a glance that comes back holds on what it looked at (1.5 s), not on her own view, at the same speed', () => {
    const back = { x: 0, y: 2, z: 0, lookX: 0, lookY: 1, lookZ: -5 };
    const g = createGlimpse([STOPS[0], back], { from: FROM, hold: 1.5, holdAt: 0 });
    expect(g.tick(1.5).pos.x).toBeCloseTo(10, 5); // the way there: still 1.5 s
    expect(g.tick(1.4).pos.x).toBeCloseTo(10, 5);
    const mid = g.tick(0.85); // 3.75 s: halfway back
    expect(mid.pos.x).toBeCloseTo(5, 5);
    expect(mid.done).toBe(false);
    expect(g.tick(0.76).done).toBe(true);
  });
  it('visits the middle stop halfway', () => {
    const g = createGlimpse(STOPS, { from: FROM });
    const r = g.tick(1.5);
    expect(r.pos.x).toBeCloseTo(10, 5);
  });
  it('skip makes the next tick done, at the last stop', () => {
    const g = createGlimpse(STOPS, { from: FROM });
    g.tick(0.5);
    g.skip();
    const r = g.tick(0.016);
    expect(r.done).toBe(true);
    expect(r.pos.x).toBe(20);
  });
  it('reduced, a glance that comes back shows what it looked at, not her own view', () => {
    const back = { x: 0, y: 2, z: 0, lookX: 0, lookY: 1, lookZ: -5 };
    const g = createGlimpse([STOPS[0], back], { from: FROM, reduced: true, hold: 1.5, holdAt: 0 });
    expect(g.tick(3.4).pos.x).toBe(10);
    expect(g.tick(0.11).done).toBe(true);
  });
  it('reduced never moves and lasts 2.0 s plus the 3 s hold', () => {
    const g = createGlimpse(STOPS, { from: FROM, reduced: true });
    const a = g.tick(0.5);
    const b = g.tick(1.0);
    expect(a.done).toBe(false);
    expect(a.pos).toEqual({ x: 20, y: 6, z: 8 });
    expect(b.pos).toEqual(a.pos);
    expect(g.tick(3.49).done).toBe(false);
    expect(g.tick(0.02).done).toBe(true);
  });
  it('one stop and no from is a still frame', () => {
    const g = createGlimpse([STOPS[0]]);
    expect(g.tick(1).pos).toEqual({ x: 10, y: 5, z: 0 });
  });
});

let prevDoc, hud, doc, styles, listeners, cam, session, calls;
beforeEach(() => {
  prevDoc = globalThis.document;
  styles = []; listeners = {}; calls = 0;
  hud = new FakeEl(); hud.id = 'hud';
  doc = {
    createElement: (t) => new FakeEl(t),
    getElementById: (id) => styles.find((s) => s.id === id) ?? null,
    head: { appendChild: (s) => styles.push(s) },
    addEventListener: (t, f) => { (listeners[t] ??= []).push(f); },
    removeEventListener: (t, f) => { listeners[t] = (listeners[t] ?? []).filter((x) => x !== f); },
  };
  hud.ownerDocument = doc;
  globalThis.document = doc;
  cam = { position: { x: 0, y: 2, z: 5, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, looked: null, lookAt(x, y, z) { this.looked = { x, y, z }; } };
  session = { glimpseHold: false };
});
afterEach(() => { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; });

const make = (o = {}) => createGlimpseLive({ camera: cam, hudRoot: hud, premise: 'Find the lost bell', stops: STOPS, session, onDone: () => { calls++; }, ...o });
// the frame is a lazy chunk: wait for it to load and attach
const frameLoaded = async () => { await import('../src/jobs/previewframe.js'); await new Promise((r) => setTimeout(r, 0)); };
const caption = () => hud.children.find((c) => c.id === 'hud-job-caption');

describe('the live glimpse', () => {
  it('shows the premise by textContent, holds the cat, and moves the camera', () => {
    const g = make();
    expect(caption().textContent).toBe('Find the lost bell');
    expect(session.glimpseHold).toBe(true);
    expect(styles.length).toBe(1);
    expect(styles[0].textContent).toContain('#hud-job-caption');
    g.update(1.5);
    expect(cam.position.x).toBeCloseTo(10, 5);
    expect(cam.looked).not.toBeNull();
    expect(caption().classList.contains('on')).toBe(true);
  });
  it('the caption and the box heading never show together: the hud is marked while the caption shows, and unmarked after', () => {
    const g = make();
    expect(hud.classList.contains('job-glimpse')).toBe(true);
    g.update(6.5);
    expect(hud.classList.contains('job-glimpse')).toBe(false);
    const g2 = make();
    g2.dispose();
    expect(hud.classList.contains('job-glimpse')).toBe(false);
  });
  it('with caption: false (a step’s own glance) there is no caption and no mark, but the camera and the hold are the same', () => {
    const g = make({ caption: false });
    expect(caption()).toBeUndefined();
    expect(hud.classList.contains('job-glimpse')).toBe(false);
    expect(session.glimpseHold).toBe(true);
    g.update(1.5);
    expect(cam.position.x).toBeCloseTo(10, 5);
    g.dispose();
  });
  it('a key during the hold skips at once', () => {
    const g = make();
    g.update(0.3);
    g.update(4);
    expect(g.active).toBe(true);
    listeners.keydown[0]({ type: 'keydown' });
    g.update(0.016);
    expect(calls).toBe(1);
    expect(session.glimpseHold).toBe(false);
  });
  it('holds the last stop 3 s with the caption showing, fades only at the very end, then clears everything', () => {
    const g = make();
    g.update(3.0);
    expect(cam.position.x).toBe(20);
    g.update(2.4); // 5.4 s: deep in the hold
    expect(caption().classList.contains('on')).toBe(true);
    expect(session.glimpseHold).toBe(true);
    expect(cam.position.x).toBe(20);
    g.update(0.2); // 5.6 s
    expect(caption().classList.contains('on')).toBe(false);
    expect(calls).toBe(0);
    g.update(0.5);
    g.update(0.5);
    expect(calls).toBe(1);
    expect(g.active).toBe(false);
    expect(caption()).toBeUndefined();
    expect(session.glimpseHold).toBe(false);
    expect(listeners.keydown.length).toBe(0);
  });
  it('any key or pointer skips; onDone once', () => {
    const g = make();
    g.update(0.3);
    listeners.pointerdown[0]({});
    g.update(0.016);
    expect(calls).toBe(1);
    g.skip(); g.update(0.016);
    expect(calls).toBe(1);
    const h = make();
    h.update(0.3);
    listeners.keydown[0]({ type: 'keydown' });
    h.update(0.016);
    expect(calls).toBe(2);
  });
  it('dispose mid-glimpse restores hold, removes the caption, and never calls onDone twice', () => {
    const g = make();
    g.update(0.5);
    g.dispose();
    g.dispose();
    expect(session.glimpseHold).toBe(false);
    expect(caption()).toBeUndefined();
    expect(listeners.keydown.length).toBe(0);
    g.update(1);
    expect(calls).toBe(0);
  });
  it('reduced: a still view of the last stop for 5 s, no fade', () => {
    const g = make({ reduced: true });
    g.update(0.5);
    expect(cam.position.x).toBe(20);
    expect(caption().classList.contains('on')).toBe(true);
    g.update(1.0);
    g.update(3.4);
    expect(calls).toBe(0);
    expect(caption().classList.contains('on')).toBe(true);
    g.update(0.2);
    expect(calls).toBe(1);
    expect(cam.position.x).toBe(20);
  });
  it('a repeating key never skips', () => {
    const g = make();
    g.update(0.3);
    listeners.keydown[0]({ type: 'keydown', repeat: true });
    g.update(0.016);
    expect(g.active).toBe(true);
    listeners.keydown[0]({ type: 'keydown' });
    g.update(0.016);
    expect(calls).toBe(1);
  });
  it('a pointerdown inside the first 0.25 s is ignored, after it skips', () => {
    const g = make();
    g.update(0.016);
    listeners.pointerdown[0]({ type: 'pointerdown' });
    g.update(0.016);
    expect(g.active).toBe(true);
    g.update(0.3);
    listeners.mousedown[0]({ type: 'mousedown' });
    g.update(0.016);
    expect(calls).toBe(1);
  });
  it('a pad button held at the start does not skip; a new press does', () => {
    const prev = globalThis.navigator;
    const pad = { buttons: [{ pressed: true }, { pressed: false }] };
    Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
    try {
      const g = make();
      g.update(0.1);
      g.update(0.1);
      expect(g.active).toBe(true);
      pad.buttons[1].pressed = true;
      g.update(0.1);
      expect(calls).toBe(1);
    } finally { Object.defineProperty(globalThis, 'navigator', { value: prev, configurable: true }); }
  });
  it('attaches its listeners on the first update, not at construction (the starting key cannot reach them)', () => {
    const g = make();
    expect(listeners.keydown ?? []).toHaveLength(0);
    expect(listeners.pointerdown ?? []).toHaveLength(0);
    g.update(0.016);
    expect(listeners.keydown).toHaveLength(1);
    g.dispose();
    expect(listeners.keydown).toHaveLength(0);
  });
  it('a keydown inside the first 0.25 s does not skip; a later press does', () => {
    const g = make();
    g.update(0.016);
    listeners.keydown[0]({ type: 'keydown' }); // the key that started the walk, arriving late
    g.update(0.016);
    expect(g.active).toBe(true);
    g.update(0.3);
    listeners.keydown[0]({ type: 'keydown' });
    g.update(0.016);
    expect(calls).toBe(1);
  });
  it('a pad A held while the walk engages does not skip, released and pressed again does', () => {
    const prev = globalThis.navigator;
    const pad = { buttons: [{ pressed: true }] };
    Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
    try {
      const g = make(); // built while A is still down (the card was dismissed with it), engaged later
      pad.buttons[0].pressed = false; // released before the walk engages
      g.update(0.1);
      expect(g.active).toBe(true);
      pad.buttons[0].pressed = true;
      g.update(0.1);
      expect(calls).toBe(1);
    } finally { Object.defineProperty(globalThis, 'navigator', { value: prev, configurable: true }); }
  });
  it('a pad A still held at the first update is a baseline, not a skip', () => {
    const prev = globalThis.navigator;
    const pad = { buttons: [{ pressed: true }] };
    Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
    try {
      const g = make();
      g.update(0.1);
      g.update(0.1);
      expect(g.active).toBe(true);
    } finally { Object.defineProperty(globalThis, 'navigator', { value: prev, configurable: true }); }
  });
  it('with a title, shows the preview frame with letterbox bars and title', async () => {
    make({ title: 'Test Story' });
    await frameLoaded();
    const frame = hud.children.find((c) => c.id === 'hud-preview-frame');
    expect(frame).toBeTruthy();
    expect(frame.children.length).toBe(2); // top and bottom bars
    expect(frame.children[0].children.some((c) => c.id === 'hud-preview-title')).toBe(true);
  });
  it('with skipHint: false, the skip hint is not shown', async () => {
    make({ title: 'Test Story', skipHint: false });
    await frameLoaded();
    const frame = hud.children.find((c) => c.id === 'hud-preview-frame');
    expect(frame).toBeTruthy();
    expect(frame.querySelector('#hud-preview-skip')).toBeNull();
  });
  it('the frame is removed with a close animation when the glimpse finishes', async () => {
    const g = make({ title: 'Test Story' });
    await frameLoaded();
    const frame = hud.querySelector('#hud-preview-frame');
    expect(frame).toBeTruthy();
    g.update(3.5); // 3 s of travel and the 3 s hold: 3.5 s is still in the hold, so the frame stays
    expect(frame.classList.contains('closing')).toBe(false);
    g.update(3.0); // 6.5 s: the hold is over
    expect(frame.classList.contains('closing')).toBe(true);
  });
  it('with reduced motion, the frame is removed immediately without animation', async () => {
    const g = make({ title: 'Test Story', reduced: true });
    await frameLoaded();
    expect(hud.querySelector('#hud-preview-frame')).toBeTruthy();
    g.update(3.0); // the still frame (2 s) and its 3 s hold: 3 s is still in the hold
    expect(hud.querySelector('#hud-preview-frame')).toBeTruthy();
    g.update(2.0); // 5 s: done
    expect(hud.querySelector('#hud-preview-frame')).toBeNull();
  });
});

describe('the preview frame chunk that fails to load', () => {
  it('is noted and the glimpse runs on: no unhandled rejection, and the closer still runs', async () => {
    vi.resetModules();
    vi.doMock('../src/jobs/previewframe.js', () => { throw new Error('offline: the frame chunk did not load'); });
    const { loadPreviewFrame } = await import('../src/jobs/jobtext.js');
    const { diagnostics } = await import('../src/diagnostics.js');
    const unhandled = [];
    const onUnhandled = (reason) => { unhandled.push(reason); };
    process.on('unhandledRejection', onUnhandled);
    try {
      const hud = new FakeEl('div');
      const close = loadPreviewFrame(hud, 'Test Story', true, false);
      await new Promise((r) => setTimeout(r, 20)); // let the failed import settle
      expect(() => close()).not.toThrow();
      expect(unhandled).toEqual([]);
      expect(diagnostics.entries().some((e) => e.kind === 'ui')).toBe(true);
      expect(hud.children.length).toBe(0); // no frame drawn
    } finally {
      process.off('unhandledRejection', onUnhandled);
      vi.doUnmock('../src/jobs/previewframe.js');
      vi.resetModules();
    }
  });
});
