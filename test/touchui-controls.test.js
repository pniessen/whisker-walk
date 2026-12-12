import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTouchUI, CLIMB_LABEL } from '../src/ui/touchui.js';
import { bus } from '../src/events.js';

// The lighter walk controls (controls review, 2026-11-19): no yarn button, the
// photo button named "Photo", the paw's climb badge, the zoom pair opt-in.
// No DOM in this project's tests: a small fake that remembers what it is told.
function fakeEl(name = 'el') {
  const attrs = {};
  const kids = new Map();
  const cls = new Set();
  return {
    name, attrs, cls,
    style: {}, dataset: {}, textContent: '',
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, on) => (on ?? !cls.has(c) ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) },
    set innerHTML(v) { this.html = v; },
    set className(_v) {},
    appendChild(c) { this.child = c; return c; },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k],
    querySelector(sel) { if (!kids.has(sel)) kids.set(sel, fakeEl(sel)); return kids.get(sel); },
    querySelectorAll: () => [],
    addEventListener() {},
  };
}

let body;
let root;
let ui;
beforeEach(() => {
  body = fakeEl('body');
  vi.stubGlobal('document', { body, createElement: () => fakeEl('div') });
  vi.stubGlobal('window', { innerWidth: 390, innerHeight: 844 });
  root = fakeEl('hud');
  ui = createTouchUI(root, { onMove() {}, onOrbit() {}, onAction() {}, onZoom() {} });
});
afterEach(() => vi.unstubAllGlobals());

// While she rides a skateboard the three buttons say jump, kickflip and spin, by word and by name, and go back to the walk's words after
// (setRide, or the bus event 'skate:buttons' that boardlive.js sends). The words are set as text, never in the markup.
describe('while she rides a skateboard', () => {
  const RIDE = { pounce: { label: 'jump', name: 'Jump' }, meow: { label: 'kickflip', name: 'Kickflip' }, camera: { label: 'spin', name: 'Spin' } };
  const word = (/** @type {string} */ action) => root.child.querySelector(`.tui-btn[data-action="${action}"]`);
  const name = (/** @type {string} */ action) => word(action).attrs['aria-label'];
  const label = (/** @type {string} */ action) => word(action).querySelector('.tui-label').textContent;
  it('the three buttons say jump, kickflip and spin, by word and by name', () => {
    ui.setRide(RIDE);
    expect([label('pounce'), name('pounce')]).toEqual(['jump', 'Jump']);
    expect([label('meow'), name('meow')]).toEqual(['kickflip', 'Kickflip']);
    expect([label('camera'), name('camera')]).toEqual(['spin', 'Spin']);
    expect(root.child.cls.has('tui-labelled')).toBe(true);
    expect(root.child.html).not.toMatch(/kickflip|spin/); // the markup keeps the walk's words; the ride's are text set by the code
  });
  it('the climb badge does not change the paw\'s name while she rides; the walk\'s name comes back after', () => {
    ui.setClimb('up');
    ui.setRide(RIDE);
    ui.setClimb(null);
    expect(name('pounce')).toBe('Jump');
    ui.setClimb('up');
    ui.setRide(null);
    expect([label('pounce'), name('pounce')]).toEqual(['pounce', CLIMB_LABEL.up]);
  });
  it('null puts the walk\'s words back: pounce, meow and photo', () => {
    ui.setRide(RIDE);
    ui.setRide(null);
    expect([label('pounce'), name('pounce')]).toEqual(['pounce', CLIMB_LABEL.null]);
    expect([label('meow'), name('meow')]).toEqual(['meow', 'Meow']);
    expect([label('camera'), name('camera')]).toEqual(['photo', 'Photo']);
  });
  it('a walk that ends while she rides (the touch UI hidden) gives the words back', () => {
    ui.setRide(RIDE);
    ui.setVisible(false);
    expect([label('meow'), name('camera')]).toEqual(['meow', 'Photo']);
  });
  it('a word the walk has learnt (used twice) hides on foot only: riding shows the skateboard\'s', () => {
    for (const a of ['pounce', 'meow', 'camera']) word(a).dataset.action = a;
    root.child.querySelectorAll = () => ['pounce', 'meow', 'camera'].map((a) => word(a));
    ui.setLabels({ pounce: true, meow: false, camera: true });
    expect(word('meow').cls.has('tui-known')).toBe(true);
    ui.setRide(RIDE);
    expect(word('meow').cls.has('tui-known')).toBe(false);
    ui.setRide(null);
    expect(word('meow').cls.has('tui-known')).toBe(true);
  });
  it('the bus carries the words from boardlive: riding sets them, null sets the walk\'s back', () => {
    bus.emit('skate:buttons', RIDE);
    expect(label('meow')).toBe('kickflip');
    bus.emit('skate:buttons', null);
    expect(label('meow')).toBe('meow');
  });
});

describe('the touch buttons', () => {
  it('four buttons: paw, meow, photo (named "Photo") and pause; no yarn', () => {
    const html = root.child.html;
    expect([...html.matchAll(/data-action="(\w+)"/g)].map((m) => m[1])).toEqual(['pounce', 'meow', 'camera', 'zoomIn', 'zoomOut']);
    expect(html).toContain('aria-label="Photo"');
    expect(html).not.toMatch(/yarn|🧶|Toggle camera/);
    expect(html).toContain('id="tui-pause"');
    // the paw is named before any climb badge shows, and keeps its words (was a source pin in pawicon.test.js)
    expect(html).toMatch(/data-action="pounce" aria-label="Pounce or climb">[^\n]*<span class="tui-badge" aria-hidden="true"><\/span><span class="tui-label">pounce<\/span>/);
  });

  it('the paw wears ⬆ or ⬇ and says "Climb up" or "Hop down"; nothing to say, no badge', () => {
    const paw = root.child.querySelector('.tui-btn[data-action="pounce"]');
    const badge = paw.querySelector('.tui-badge');
    ui.setClimb('up');
    expect([paw.dataset.climb, badge.textContent, paw.attrs['aria-label']]).toEqual(['up', '⬆', 'Climb up']);
    ui.setClimb('down');
    expect([paw.dataset.climb, badge.textContent, paw.attrs['aria-label']]).toEqual(['down', '⬇', 'Hop down']);
    ui.setClimb(null);
    expect([paw.dataset.climb, badge.textContent, paw.attrs['aria-label']]).toEqual(['', '', 'Pounce or climb']);
    ui.setClimb('sideways');
    expect(paw.attrs['aria-label']).toBe(CLIMB_LABEL[null]);
  });

  it('a new walk starts with no badge', () => {
    const paw = root.child.querySelector('.tui-btn[data-action="pounce"]');
    ui.setClimb('up');
    ui.setVisible(true);
    ui.setVisible(false);
    ui.setVisible(true);
    expect(paw.attrs['aria-label']).toBe('Pounce or climb');
  });

  it('the + / − pair is on screen only with the switch on', () => {
    ui.setZoomButtons(true);
    expect(body.cls.has('zoom-buttons')).toBe(true);
    ui.setZoomButtons(false);
    expect(body.cls.has('zoom-buttons')).toBe(false);
  });
});
