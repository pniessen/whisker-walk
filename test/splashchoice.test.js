// The loading screen's chooser: the Settings choice kept in ww.splash's style field, ?splash= forcing one, nothing chosen = 3-D default
// (falling back to Drawn if too slow, no WebGL, or an error), and ?splash=off or ?splash=plain falls back to today's splash without storing.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SPLASH_KEY, readSplash, writeSplash, wantedStyle, shownStyle, chooseSplash } from '../src/splash/store.js';
import { runShow, DISPOSE_MS } from '../src/splash/show.js';
import { bootSplash } from '../src/splash/boot.js';
import { createSplash3dRenderer, letterWobble } from '../src/splash/render3d.js';

const store = (seed = {}) => {
  const m = new Map(Object.entries(seed));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, m };
};
const rec = (style) => store({ [SPLASH_KEY]: JSON.stringify({ next: 2, style }) });

describe('the stored choice', () => {
  it('nothing chosen reads as null in the record (not shown in Settings), but wantedStyle defaults to 3d (the new default)', () => {
    const r = readSplash(store());
    expect(r.style).toBeNull();
    expect(wantedStyle(null, r)).toBe('3d');
    expect(shownStyle(r)).toBe('');
    expect(shownStyle(readSplash(rec('3d')))).toBe('3d');
  });
  it('a chosen style is kept; junk reads as not chosen', () => {
    expect(readSplash(rec('3d')).style).toBe('3d');
    expect(readSplash(rec('flat')).style).toBe('flat');
    expect(readSplash(rec('hologram')).style).toBeNull();
  });
  it('?splash=flat|3d forces one for the page load, over the choice; ?splash=off|plain gives today\'s splash; unknown values use the default', () => {
    expect(wantedStyle('flat', readSplash(rec('3d')))).toBe('flat');
    expect(wantedStyle('3d', readSplash(store()))).toBe('3d');
    expect(wantedStyle('off', readSplash(rec('3d')))).toBeNull();
    expect(wantedStyle('plain', readSplash(store()))).toBeNull();
    expect(wantedStyle('nope', readSplash(rec('3d')))).toBe('3d');
    expect(wantedStyle('nope', readSplash(store()))).toBe('3d');
  });
  it('chooseSplash keeps only the two real styles, and keeps the rotation and coat', () => {
    const s = rec(null);
    expect(chooseSplash(s, '3d')).toBe(true);
    expect(readSplash(s)).toMatchObject({ next: 2, style: '3d' });
    expect(chooseSplash(s, 'flat')).toBe(true);
    expect(readSplash(s).style).toBe('flat');
    expect(chooseSplash(s, 'evil')).toBe(false);
    expect(chooseSplash(s, undefined)).toBe(false);
    expect(readSplash(s).style).toBe('flat');
    expect(Object.keys(JSON.parse(s.m.get(SPLASH_KEY))).sort()).toEqual(['coat', 'next', 'style']); // no new field
  });
  it('a show never writes the choice (a forced ?splash= or a fallback leaves it alone)', () => {
    const s = rec('3d');
    const host = { addEventListener() {}, removeEventListener() {} };
    const win = { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, setTimeout: () => 1, clearTimeout() {} };
    runShow({ win, doc: { getElementById: () => host, readyState: 'complete' }, storage: s, renderer: { name: 'flat', onDone: null, start() {}, skip() {} }, hide: vi.fn() });
    expect(readSplash(s)).toMatchObject({ next: 3, style: '3d' });
  });
  it('the save and the sanitizer are not involved: the choice is not a settings key either', () => {
    const src = readFileSync(new URL('../src/settings.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/splash/i);
  });
});

describe('the Settings row', () => {
  it('is a plain row in the Settings card, offering Drawn and 3D', () => {
    const src = readFileSync(new URL('../src/ui/homesettingsview.js', import.meta.url), 'utf8');
    expect(src).toContain('id="set-splash"');
    expect(src).toContain('<option value="flat"');
    expect(src).toContain('>Drawn</option><option value="3d"');
    expect(src).toContain('>Loading screen<');
  });
  it('a change goes to chooseSplash and nowhere else', () => {
    const src = readFileSync(new URL('../src/ui/homesettingsclick.js', import.meta.url), 'utf8');
    expect(src).toMatch(/id === 'set-splash'\) \{ chooseSplash\(safeStorage\(\), e\.target\.value\)/);
  });
});

describe('boot: which show runs', () => {
  const win = (search, extra = {}) => ({ location: { search }, setTimeout: (f) => { f(); return 1; }, ...extra });
  const none = () => new Promise(() => {});
  it('nothing chosen and no switch: 3-D loads by default (unless ?splash=off)', () => {
    const load = vi.fn(none); const load3d = vi.fn(none); const add = vi.fn();
    const p = bootSplash({ win: win(''), doc: { getElementById: () => ({ classList: { add } }) }, storage: store(), load, load3d });
    expect(p).not.toBeUndefined(); expect(load3d).toHaveBeenCalledTimes(1); expect(load).not.toHaveBeenCalled();
  });
  it('?splash=off: nothing loads, the old splash is left alone', () => {
    const load = vi.fn(none); const load3d = vi.fn(none); const add = vi.fn();
    expect(bootSplash({ win: win('?splash=off'), doc: { getElementById: () => ({ classList: { add } }) }, storage: store(), load, load3d })).toBeUndefined();
    expect(load).not.toHaveBeenCalled(); expect(load3d).not.toHaveBeenCalled(); expect(add).not.toHaveBeenCalled();
  });
  it('the Settings choice picks the renderer', () => {
    const a = { load: vi.fn(none), load3d: vi.fn(none) };
    bootSplash({ win: win(''), doc: {}, storage: rec('flat'), ...a });
    expect(a.load).toHaveBeenCalledTimes(1); expect(a.load3d).not.toHaveBeenCalled();
    const b = { load: vi.fn(none), load3d: vi.fn(none) };
    bootSplash({ win: win(''), doc: {}, storage: rec('3d'), ...b });
    expect(b.load3d).toHaveBeenCalledTimes(1); expect(b.load).not.toHaveBeenCalled();
  });
  it('?splash=flat and ?splash=3d force one, whatever was chosen', () => {
    const a = { load: vi.fn(none), load3d: vi.fn(none) };
    bootSplash({ win: win('?splash=flat'), doc: {}, storage: rec('3d'), ...a });
    expect(a.load).toHaveBeenCalledTimes(1); expect(a.load3d).not.toHaveBeenCalled();
    const b = { load: vi.fn(none), load3d: vi.fn(none) };
    bootSplash({ win: win('?splash=3d'), doc: {}, storage: rec('flat'), ...b });
    expect(b.load3d).toHaveBeenCalledTimes(1); expect(b.load).not.toHaveBeenCalled();
  });
  const page = () => ({ getElementById: (id) => (id === 'splash' ? { classList: { add() {}, remove() {} }, addEventListener() {}, removeEventListener() {} } : null), readyState: 'loading' });
  const fakeRenderer = (name) => ({ name, onDone: null, start: vi.fn(), skip() {} });
  const w = (search) => ({ ...win(search), matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, clearTimeout() {} });
  it('3-D that loads in time runs; the choice stays 3d', async () => {
    const r3 = fakeRenderer('3d'); const load = vi.fn(none);
    await bootSplash({ win: w(''), doc: page(), storage: rec('3d'), load, load3d: () => Promise.resolve({ createSplash3dRenderer: () => r3 }) });
    expect(r3.start).toHaveBeenCalledTimes(1); expect(load).not.toHaveBeenCalled();
  });
  it('3-D that is not ready within the time falls back to the drawn cat, for this launch only', async () => {
    const rf = fakeRenderer('flat'); const s = rec('3d');
    const win2 = { ...w(''), setTimeout: (f, ms) => { if (ms === 1500) f(); else if (ms !== 12000) f(); return 1; } };
    await bootSplash({ win: win2, doc: page(), storage: s, engineMs: 1500, load: () => Promise.resolve({ createFlatRenderer: () => rf }), load3d: none });
    expect(rf.start).toHaveBeenCalledTimes(1);
    expect(readSplash(s).style).toBe('3d');
  });
  it('3-D code that will not load falls back to the drawn cat', async () => {
    const rf = fakeRenderer('flat');
    await bootSplash({ win: w(''), doc: page(), storage: rec('3d'), load: () => Promise.resolve({ createFlatRenderer: () => rf }), load3d: () => Promise.reject(new Error('chunk failed')) });
    expect(rf.start).toHaveBeenCalledTimes(1);
  });
  // Changed 2026-12-12 (splash-wait-keeps-logo): the old logo used to be hidden when the app's start fired, while the chunk was still
  // loading (blank navy). It is now kept until the renderer is in hand, in the iOS app too (see the rows below).
  it('in the iOS app the old logo stays up while the 3-D code loads, not at boot or at the start', () => {
    const add = vi.fn(); const timers = [];
    bootSplash({ win: { location: { search: '?splash=3d' }, webkit: { messageHandlers: { launch: {} } }, setTimeout: (f, ms) => { timers.push({ f, ms }); return 1; } }, doc: { getElementById: () => ({ classList: { add } }) }, storage: store(), load: none, load3d: none });
    expect(add).not.toHaveBeenCalled();
    timers[0].f();
    expect(add).not.toHaveBeenCalled();
  });
  // The three-way check for 3-D: the old logo stays while the code loads, is hidden once the show has started, and a fallback
  // to the drawn cat (too slow, or no 3-D code) hides it only once the drawn show starts.
  const pageFor = () => {
    const cls = new Set();
    const host = { cls, ownerDocument: { getElementById: () => null }, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) }, addEventListener() {}, removeEventListener() {} };
    const timers = [];
    const win = { location: { search: '?splash=3d' }, matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, clearTimeout() {}, setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; } };
    const doc = { readyState: 'complete', getElementById: (id) => (id === 'splash' ? host : null) };
    return { cls, win, doc, timers };
  };
  it('3-D ready in time: the old logo stays until the 3-D show starts, then is hidden', async () => {
    const pg = pageFor(); const r3 = { name: '3d', onDone: null, start: vi.fn(), skip() {} };
    const p = bootSplash({ win: pg.win, doc: pg.doc, storage: store(), load3d: () => Promise.resolve({ createSplash3dRenderer: () => r3 }) });
    pg.timers[0].f();
    await p;
    expect(r3.start).toHaveBeenCalledTimes(1);
    expect(pg.cls.has('flat-pending')).toBe(true);
  });
  it('3-D too slow: the old logo stays while the drawn cat loads, then is hidden when that show starts', async () => {
    const pg = pageFor(); const rf = { name: 'flat', onDone: null, start: vi.fn(), skip() {} };
    let arrive; const flat = new Promise((r) => { arrive = r; });
    const p = bootSplash({ win: pg.win, doc: pg.doc, storage: store(), engineMs: 1500, load3d: none, load: () => flat.then(() => ({ createFlatRenderer: () => rf })) });
    pg.timers[0].f(); // the start: the 3-D code is asked for
    pg.timers.find((t) => t.ms === 1500).f(); // ...and is not ready in time: the drawn cat's code is asked for
    await new Promise((r) => setTimeout(r, 0)); // let the fallback run
    expect(pg.cls.has('flat-pending')).toBe(false);
    arrive();
    await p;
    expect(rf.start).toHaveBeenCalledTimes(1);
    expect(pg.cls.has('flat-pending')).toBe(true);
  });
  it('3-D code that fails to load: the drawn cat is asked for and the old logo is hidden only with it', async () => {
    const pg = pageFor(); const rf = { name: 'flat', onDone: null, start: vi.fn(), skip() {} };
    const p = bootSplash({ win: pg.win, doc: pg.doc, storage: store(), load3d: () => Promise.reject(new Error('chunk failed')), load: () => Promise.resolve({ createFlatRenderer: () => rf }) });
    pg.timers[0].f();
    await p;
    expect(rf.start).toHaveBeenCalledTimes(1);
    expect(pg.cls.has('flat-pending')).toBe(true);
  });
});

describe('the 3-D renderer inside the core', () => {
  const stageEl = { style: { removeProperty() {} } };
  const host = () => {
    const cls = new Set();
    return { cls, ownerDocument: { getElementById: (id) => (id === 'splash-stage' ? stageEl : null), querySelector: () => null }, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) }, getBoundingClientRect: () => ({ width: 0, height: 0 }) };
  };
  const opts = { ending: 2, coat: { base: '#e8923c' }, reducedMotion: false };
  const fake = (onStart) => () => {
    const s = { onDone: () => {}, start: vi.fn((h, o) => onStart?.(s, h, o)), skip: vi.fn(() => s.onDone('skipped')), dispose: vi.fn() };
    return s;
  };
  it('names itself 3d, shows the drawn logo at once, and reports done when the show ends', () => {
    let inner; const h = host();
    const r = createSplash3dRenderer({ create: () => { inner = fake()(); return inner; } });
    const done = vi.fn(); r.onDone = done;
    r.start(h, opts);
    expect(r.name).toBe('3d'); expect(h.cls.has('flat')).toBe(true);
    expect(inner.start.mock.calls[0][1]).toMatchObject({ ending: 2, reducedMotion: false });
    inner.onDone('done');
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('a tap skips it without a done call (the core owns the tap)', () => {
    let inner; const r = createSplash3dRenderer({ create: () => { inner = fake()(); return inner; } });
    const done = vi.fn(); r.onDone = done; r.start(host(), opts);
    r.skip();
    expect(inner.skip).toHaveBeenCalled(); expect(done).not.toHaveBeenCalled();
  });
  it('no WebGL ("unavailable") falls back to the drawn cat for this launch', () => {
    const flat = { name: 'flat', onDone: null, start: vi.fn(), skip: vi.fn() };
    const r = createSplash3dRenderer({ create: fake((s) => s.onDone('unavailable')), createFlat: () => flat });
    const done = vi.fn(); r.onDone = done; r.start(host(), opts);
    expect(flat.start).toHaveBeenCalledTimes(1);
    expect(flat.start.mock.calls[0][1]).toEqual(opts);
    flat.onDone(); expect(done).toHaveBeenCalledTimes(1);
    r.skip(); expect(flat.skip).toHaveBeenCalled();
  });
  it('a 3-D start that throws also falls back, once', () => {
    const flat = { name: 'flat', onDone: null, start: vi.fn(), skip() {} };
    const create = () => ({ onDone: () => {}, start: () => { throw new Error('context lost'); }, skip() {}, dispose() {} });
    const r = createSplash3dRenderer({ create, createFlat: () => flat });
    r.start(host(), opts);
    expect(flat.start).toHaveBeenCalledTimes(1);
  });
  it('dispose frees the 3-D scene and settles the "2"', () => {
    let inner; const r = createSplash3dRenderer({ create: () => { inner = fake()(); return inner; } });
    r.start(host(), opts); r.dispose();
    expect(inner.dispose).toHaveBeenCalledTimes(1);
  });
  it('the core disposes a renderer after the fade, and not before', () => {
    const timers = []; const h = { addEventListener() {}, removeEventListener() {} };
    const dispose = vi.fn(); let onDone;
    const renderer = { name: '3d', set onDone(f) { onDone = f; }, get onDone() { return onDone; }, start() {}, skip() {}, dispose };
    const win = { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, clearTimeout() {}, setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; } };
    runShow({ win, doc: { getElementById: () => h, readyState: 'complete' }, storage: store(), renderer, hide: vi.fn() });
    onDone();
    expect(dispose).not.toHaveBeenCalled();
    const t = timers.find((x) => x.ms === DISPOSE_MS); expect(t).toBeTruthy();
    t.f(); expect(dispose).toHaveBeenCalledTimes(1);
  });
  it('the "2" wobbles on a hit and settles after', () => {
    const el = { style: {} }; const w = letterWobble(el);
    w(0.1); expect(el.style.rotate).toBe('22deg');
    w(-1); expect(el.style.rotate).toBe('');
    w(1.2); expect(el.style.translate).toBe('');
    expect(() => letterWobble(null)(0.5)).not.toThrow();
  });
});

describe('index.html boot script knows the chosen style', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const script = html.split('<script>')[1].split('</script>')[0];
  function run(search, record) {
    const timers = []; const win = { location: { search }, addEventListener() {}, dispatchEvent() {} };
    const ls = { getItem: (k) => (k === 'ww.splash' ? record : null) };
    vm.runInNewContext(script, { window: win, location: win.location, localStorage: ls, document: { getElementById: () => ({ classList: { add() {} }, style: {} }) }, setTimeout: (f, ms) => { timers.push(ms); return 1; }, requestAnimationFrame() {}, Event: class {} });
    return { win, timers };
  }
  it('3-D splash with no switch and nothing chosen; ?splash=off gives today\'s splash', () => {
    expect(typeof run('', null).win.__splashHide).toBe('function');
    expect(typeof run('', JSON.stringify({ next: 1, style: null })).win.__splashHide).toBe('function');
    expect(run('?splash=off', null).win.__splashHide).toBeUndefined();
    expect(run('?splash=plain', JSON.stringify({ next: 1, style: null })).win.__splashHide).toBeUndefined();
    expect(typeof run('', 'not json').win.__splashHide).toBe('function');
  });
  it('hands the hide to the show for the 3-D default, ?splash=3d, ?splash=flat, or either stored choice', () => {
    expect(typeof run('', null).win.__splashHide).toBe('function');
    expect(typeof run('?splash=3d', null).win.__splashHide).toBe('function');
    expect(typeof run('', JSON.stringify({ style: '3d' })).win.__splashHide).toBe('function');
    const r = run('', JSON.stringify({ style: 'flat' }));
    expect(typeof r.win.__splashHide).toBe('function');
    expect(r.timers).toContain(12000); expect(r.timers).not.toContain(4000);
  });
  it('the inline script and the store agree: a splash always runs (default is 3D when nothing chosen)', () => {
    for (const style of ['flat', '3d', 'x', null, 3]) {
      const stored = JSON.stringify({ next: 1, style });
      expect(typeof run('', stored).win.__splashHide === 'function').toBe(true);
    }
  });
  it('writeSplash keeps a chosen style across the game rewriting the coat', () => {
    const s = rec('3d'); writeSplash(s, { coat: readSplash(s).coat });
    expect(readSplash(s).style).toBe('3d');
  });
});
