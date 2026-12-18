// The loading screen's shared core (src/splash/): the ww.splash store, the ending rotation, tap to skip, reduced motion,
// the hand-off to index.html's boot script (splash-hidden and its fallback timer), and the coat the game writes.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SPLASH_KEY, LOGO_COAT, followingEnding, readSplash, writeSplash } from '../src/splash/store.js';
import { runShow } from '../src/splash/show.js';
import { CLICK_WAIT_MS, HOLD_MS } from '../src/splash/swallow.js';
import { createFlatRenderer } from '../src/splash/flat.js';
import { kittenCoat, CREAM_KIT, isDark } from '../src/splash/kitcoat.js';
import { coatFromState, syncSplashCoat, installSplashCoat } from '../src/splash/coatof.js';
import { bootSplash } from '../src/splash/boot.js';
import { sanitizeSave } from '../src/progression.js';
import { createSettings } from '../src/settings.js';

const store = (seed = {}) => {
  const m = new Map(Object.entries(seed));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, m };
};
const COAT = { base: '#e8923c', belly: '#f8e8cf', stripe: '#b35a18', pattern: 'stripes', eye: '#4e9440' };

function fakePage({ reduced = false, readyState = 'complete' } = {}) {
  const on = {};
  const hostOn = {};
  const timers = [];
  const classes = new Set();
  const stageAttrs = {};
  const stageStyle = {};
  const stage = {
    style: { setProperty: (k, v) => { stageStyle[k] = v; }, removeProperty: () => {} },
    classList: { add: (c) => classes.add('stage:' + c) },
    getBoundingClientRect: () => ({}),
    setAttribute: (k, v) => { stageAttrs[k] = v; },
  };
  const host = {
    ownerDocument: { getElementById: (id) => (id === 'splash-stage' ? stage : null) },
    classList: { add: (c) => classes.add(c) },
    addEventListener: (t, f) => { (hostOn[t] ||= []).push(f); },
    removeEventListener: (t, f) => { hostOn[t] = (hostOn[t] || []).filter((x) => x !== f); },
  };
  const win = {
    matchMedia: () => ({ matches: reduced }),
    addEventListener: (t, f) => { (on[t] ||= []).push(f); },
    removeEventListener: (t, f) => { on[t] = (on[t] || []).filter((x) => x !== f); },
    setTimeout: (f, ms) => { timers.push({ f, ms, live: true }); return timers.length - 1; },
    clearTimeout: (i) => { if (timers[i]) timers[i].live = false; },
  };
  const doc = { readyState, getElementById: (id) => (id === 'splash' ? host : null) };
  return { win, doc, host, classes, stageAttrs, stageStyle, on, hostOn, timers };
}
/** A promise a test settles by hand. */
const deferred = () => { let ok = () => {}; const p = new Promise((r) => { ok = () => r(undefined); }); return { p, ok }; };
/** A renderer whose "show" is ended by hand. */
const manual = () => {
  const r = { name: 'flat', onDone: null, started: null, skipped: 0, start(h, o) { r.started = o; }, skip() { r.skipped++; } };
  return r;
};

describe('ww.splash store', () => {
  it('rotates 1 to 5 and wraps', () => {
    expect([1, 2, 3, 4, 5].map(followingEnding)).toEqual([2, 3, 4, 5, 1]);
  });
  it('a missing key reads as the logo cat and ending 1', () => {
    expect(readSplash(store())).toMatchObject({ next: 1, coat: LOGO_COAT, known: false });
    expect(readSplash(null)).toMatchObject({ next: 1, coat: LOGO_COAT });
  });
  it.each([['not json', '{{'], ['a number', '7'], ['a null', 'null'], ['an array of nothing', '[]'], ['next out of range', JSON.stringify({ next: 9, coat: COAT })],
    ['next a string', JSON.stringify({ next: '2', coat: COAT })]])('a corrupt key (%s) falls back to ending 1', (_n, raw) => {
    const r = readSplash(store({ [SPLASH_KEY]: raw }));
    expect(r.next).toBe(1);
    if (!/9|"2"/.test(raw)) expect(r.coat).toEqual(LOGO_COAT);
  });
  it('a half-bad coat falls back whole to the logo cat, never a mixed one', () => {
    const r = readSplash(store({ [SPLASH_KEY]: JSON.stringify({ next: 3, coat: { ...COAT, belly: 'red' } }) }));
    expect(r).toMatchObject({ next: 3, coat: LOGO_COAT });
  });
  it('keeps a good record, and a write merges rather than replaces', () => {
    const s = store({ [SPLASH_KEY]: JSON.stringify({ next: 3, style: 'flat', coat: COAT }) });
    expect(readSplash(s)).toMatchObject({ next: 3, style: 'flat', coat: COAT });
    writeSplash(s, { next: 4 });
    expect(readSplash(s)).toMatchObject({ next: 4, style: 'flat', coat: COAT });
  });
  it('a store that throws on write is shrugged off', () => {
    expect(() => writeSplash({ getItem: () => null, setItem: () => { throw new Error('full'); } }, { next: 2 })).not.toThrow();
  });
});

describe('runShow', () => {
  it('plays the stored ending, writes the next one, and hands over her coat', () => {
    const p = fakePage(); const s = store({ [SPLASH_KEY]: JSON.stringify({ next: 5, coat: COAT }) }); const r = manual();
    runShow({ ...p, storage: s, renderer: r, hide: vi.fn() });
    expect(r.started).toEqual({ ending: 5, coat: COAT, reducedMotion: false });
    expect(readSplash(s)).toMatchObject({ next: 1, style: null }); // 5 wraps to 1; a show never writes the player's loading-screen choice
  });
  it('a missing or corrupt key plays ending 1 with the logo cat', () => {
    for (const s of [store(), store({ [SPLASH_KEY]: '%%%' })]) {
      const r = manual(); runShow({ ...fakePage(), storage: s, renderer: r, hide: vi.fn() });
      expect(r.started).toEqual({ ending: 1, coat: LOGO_COAT, reducedMotion: false });
    }
  });
  it('plays the record boot.js read first, not what the game wrote since (a first launch shows the logo cat)', () => {
    const s = store({ [SPLASH_KEY]: JSON.stringify({ next: 1, coat: COAT }) }); const r = manual();
    runShow({ ...fakePage(), storage: s, renderer: r, hide: vi.fn(), record: readSplash(store()) });
    expect(r.started.coat).toEqual(LOGO_COAT);
  });
  it('five launches in a row play 1, 2, 3, 4, 5 and then 1 again', () => {
    const s = store(); const seen = [];
    for (let i = 0; i < 6; i++) { const r = manual(); runShow({ ...fakePage(), storage: s, renderer: r, hide: vi.fn() }); seen.push(r.started.ending); }
    expect(seen).toEqual([1, 2, 3, 4, 5, 1]);
  });
  it('a tap skips: the renderer stops and the splash is handed off at once', () => {
    const p = fakePage({ readyState: 'loading' }); const r = manual(); const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: r, hide });
    p.hostOn.pointerdown[0]();
    expect(r.skipped).toBe(1);
    expect(hide).toHaveBeenCalledTimes(1);
    p.hostOn.pointerdown?.[0]?.();
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('a key press skips too', () => {
    const p = fakePage(); const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: manual(), hide });
    p.on.keydown[0]();
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('ends when the show is over and the page has loaded, and not before', () => {
    const p = fakePage({ readyState: 'loading' }); const r = manual(); const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: r, hide });
    r.onDone();
    expect(hide).not.toHaveBeenCalled(); // her last pose is held until the game is ready
    p.on.load[0]();
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('never delays a game that is ready by more than the show itself', () => {
    const p = fakePage(); const r = manual(); const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: r, hide });
    expect(hide).not.toHaveBeenCalled();
    r.onDone();
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('the fallback timer lets go even when the show and the page never finish', () => {
    const p = fakePage({ readyState: 'loading' }); const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: manual(), hide });
    const cap = p.timers.find((t) => t.ms === 12000);
    expect(cap).toBeTruthy();
    cap.f();
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('a renderer that throws on start never holds the game', () => {
    const hide = vi.fn(); const r = manual(); r.start = () => { throw new Error('no'); };
    runShow({ ...fakePage(), storage: store(), renderer: r, hide });
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('without a #splash it just hands over', () => {
    const hide = vi.fn();
    expect(runShow({ win: fakePage().win, doc: { getElementById: () => null }, storage: store(), renderer: manual(), hide })).toBeNull();
    expect(hide).toHaveBeenCalled();
  });
  it('reduced motion: she sits, no ending is used up', () => {
    const p = fakePage({ reduced: true }); const s = store({ [SPLASH_KEY]: JSON.stringify({ next: 3, coat: COAT }) }); const r = manual();
    runShow({ ...p, storage: s, renderer: r, hide: vi.fn() });
    expect(r.started.reducedMotion).toBe(true);
    expect(readSplash(s).next).toBe(3);
  });
  // The game's own Settings switch, written by the real settings module so a renamed key or field shows up here.
  const launch = (s, { reduced = false, name = 'flat' } = {}) => {
    const r = manual(); r.name = name;
    runShow({ ...fakePage({ reduced }), storage: s, renderer: r, hide: vi.fn() });
    return r.started;
  };
  const seeded = () => store({ [SPLASH_KEY]: JSON.stringify({ next: 3, coat: COAT }) });
  it.each(['flat', '3d'])('the game\'s Reduced motion switch sits her too, and takes no ending (%s)', (name) => {
    const s = seeded();
    createSettings(s, { quiet: false }).set('reducedMotion', true);
    expect(launch(s, { name }).reducedMotion).toBe(true);
    expect(readSplash(s).next).toBe(3);
  });
  it.each(['flat', '3d'])('with the switch off the device setting alone still sits her, and otherwise the show plays (%s)', (name) => {
    const s = seeded();
    createSettings(s, { quiet: false }).set('reducedMotion', false);
    expect(launch(s, { name, reduced: true }).reducedMotion).toBe(true);
    expect(readSplash(s).next).toBe(3);
    expect(launch(s, { name }).reducedMotion).toBe(false);
    expect(readSplash(s).next).toBe(4);
  });
  it.each([['not json', '{{'], ['a null', 'null'], ['a number', '7'], ['a string', '"reducedMotion"'], ['the word true', JSON.stringify({ reducedMotion: 'true' })], ['a one', JSON.stringify({ reducedMotion: 1 })]])('junk in the settings (%s) neither throws nor turns it on', (_n, raw) => {
    const s = seeded();
    s.setItem('whisker-walk-settings', raw);
    expect(launch(s).reducedMotion).toBe(false);
  });
  it('a store that will not be read, or none at all, plays the show', () => {
    expect(launch({ getItem: () => { throw new Error('blocked'); }, setItem: () => {} }).reducedMotion).toBe(false);
    expect(launch(null).reducedMotion).toBe(false);
  });
});

describe('the flat renderer', () => {
  const timers = [];
  const make = () => createFlatRenderer({ setT: (f, ms) => { timers.push({ f, ms }); return timers.length - 1; }, clearT: (i) => { if (timers[i]) timers[i].dead = true; } });
  it('sets her coat, starts the ending, and is done after about 4 s', () => {
    const p = fakePage(); const r = make(); const done = vi.fn(); r.onDone = done; timers.length = 0;
    r.start(p.host, { ending: 2, coat: COAT, reducedMotion: false });
    expect(p.classes.has('flat')).toBe(true);
    expect(p.stageAttrs['data-e']).toBe('2');
    expect(p.stageStyle).toMatchObject({ '--base': '#e8923c', '--belly': '#f8e8cf', '--stripe': '#b35a18', '--eye': '#4e9440', '--pat': '1' });
    expect(timers[0].ms).toBe(4000);
    timers[0].f();
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('lifts only a dark coat off the navy with a rim', () => {
    const pale = fakePage(); make().start(pale.host, { ending: 1, coat: COAT, reducedMotion: false });
    expect(pale.stageStyle['--rim']).toBeUndefined();
    const dark = fakePage(); make().start(dark.host, { ending: 1, coat: { ...COAT, base: '#2a2a30', belly: '#f4f1ea' }, reducedMotion: false });
    expect(dark.stageStyle['--rim']).toContain('drop-shadow');
  });
  it('reduced motion: sits for about a second, no ending runs', () => {
    const p = fakePage(); const r = make(); timers.length = 0;
    r.start(p.host, { ending: 3, coat: COAT, reducedMotion: true });
    expect(p.stageAttrs['data-e']).toBeUndefined();
    expect(p.classes.has('stage:rm')).toBe(true);
    expect(timers[0].ms).toBe(1000);
  });
  it('skip stops its timer', () => {
    const p = fakePage(); const r = make(); timers.length = 0; r.start(p.host, { ending: 1, coat: COAT, reducedMotion: false });
    r.skip();
    expect(timers[0].dead).toBe(true);
  });
});

describe('boot (the switch)', () => {
  const win = (search, extra = {}) => ({ location: { search }, setTimeout: (f) => { f(); return 1; }, ...extra });
  it('does nothing without ?splash=flat, so today\'s splash is untouched', () => {
    const load = vi.fn(() => Promise.resolve({}));
    bootSplash({ win: win(''), doc: {}, load });
    bootSplash({ win: win('?splash=nope'), doc: {}, load });
    expect(load).not.toHaveBeenCalled();
  });
  it('with ?splash=flat it loads the flat renderer', () => {
    const load = vi.fn(() => new Promise(() => {}));
    bootSplash({ win: win('?x=1&splash=flat'), doc: {}, load });
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('a renderer that fails to load hands the splash over rather than trapping the player', async () => {
    const hide = vi.fn();
    bootSplash({ win: win('?splash=flat', { __splashHide: hide }), doc: {}, load: () => Promise.reject(new Error('offline')) });
    await new Promise((r) => setTimeout(r, 0));
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('a drawn chunk that fails keeps the old logo (never hidden) and still ends the splash', async () => {
    const pg = fakePage(); pg.win.__splashHide = vi.fn();
    const p = bootSplash({ win: { ...pg.win, location: { search: '?splash=flat' } }, doc: pg.doc, storage: store(), load: () => Promise.reject(new Error('offline')) });
    pg.timers[0].f();
    await p;
    expect(pg.classes.has('flat-pending')).toBe(false);
    expect(pg.win.__splashHide).toHaveBeenCalledTimes(1);
  });
  it('in the iOS app the show starts a moment after the cover, not at once', () => {
    const delays = [];
    bootSplash({ win: { location: { search: '?splash=flat' }, webkit: { messageHandlers: { launch: {} } }, setTimeout: (f, ms) => { delays.push(ms); return 1; } }, doc: {}, load: () => new Promise(() => {}) });
    expect(delays[0]).toBeGreaterThan(0);
  });
});

describe('index.html boot script (splash-hidden stays)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  // The first attribute-less <script> is the boot script; sliced, not regex-matched (CodeQL js/bad-tag-filter).
  const open = html.indexOf('<script>');
  const close = html.indexOf('</script>', open);
  const script = html.slice(open + '<script>'.length, close);
  it('runs the real inline boot script from index.html', () => {
    expect(open).toBeGreaterThan(-1);
    expect(close).toBeGreaterThan(open);
    expect(script).toContain('__splashHide');
    expect(script).toContain('splash-hidden');
  });
  function run(search) {
    const timers = []; const fired = []; const listeners = {};
    const s = { classList: { add: vi.fn() }, style: {} };
    const win = {
      location: { search },
      addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
      dispatchEvent: (e) => fired.push(e.type),
    };
    vm.runInNewContext(script, { window: win, location: win.location, document: { getElementById: () => s }, setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, requestAnimationFrame: () => {}, Event: class { constructor(t) { this.type = t; } } });
    return { win, timers, fired, listeners, s };
  }
  it('3-D is the default without the switch: hides with a 12 s fallback; ?splash=off gives old behaviour', () => {
    const r = run('');
    expect(typeof r.win.__splashHide).toBe('function');
    expect(r.timers.map((t) => t.ms)).toEqual([12000]);
    const r2 = run('?splash=off');
    expect(r2.win.__splashHide).toBeUndefined();
    expect(r2.timers.some((t) => t.ms === 4000)).toBe(true);
    expect(r2.listeners.load).toHaveLength(1);
  });
  it('with ?splash=flat it waits for the show: no load hide, __splashHide fires splash-hidden, a 12 s fallback remains', () => {
    const r = run('?splash=flat');
    expect(r.listeners.load).toBeUndefined();
    expect(r.timers.map((t) => t.ms)).toEqual([12000]);
    r.win.__splashHide();
    expect(r.s.classList.add).toHaveBeenCalledWith('hide');
    expect(r.win.__splashDone).toBe(true);
    expect(r.fired).toEqual(['splash-hidden']);
    r.win.__splashHide(); r.timers[0].f();
    expect(r.fired).toEqual(['splash-hidden']); // once only
  });
  it('the fallback alone fires splash-hidden', () => {
    const r = run('?splash=flat');
    r.timers.find((t) => t.ms === 12000).f();
    expect(r.fired).toEqual(['splash-hidden']);
  });
});

describe('her cat\'s colours (what the game writes)', () => {
  const stateFor = (equipped, extra = {}) => ({ ...sanitizeSave({}), equipped: { ...sanitizeSave({}).equipped, ...equipped }, ...extra });
  it('a ready-made cat gives her breed\'s coat', () => {
    const c = coatFromState(stateFor({ cat: 'black' }));
    expect(c).toMatchObject({ base: '#2a2a30', pattern: 'solid' });
    expect(coatFromState(stateFor({ cat: 'tabby' })).pattern).toBe('stripes');
  });
  it('a made cat gives her own look', () => {
    const look = { coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'blue', size: 1 };
    const st = stateFor({ custom: 'mine1' }, { customCats: [{ id: 'mine1', name: 'Pip', personality: 'keenNose', look }] });
    expect(coatFromState(st)).toEqual({ base: '#c8743a', belly: '#eac39a', stripe: '#7a3f1c', pattern: 'stripes', eye: '#68a8d8' });
  });
  it('no cat chosen reads as the logo cat; and a name never reaches the key', () => {
    expect(coatFromState(null)).toEqual(LOGO_COAT);
    const s = store();
    syncSplashCoat(s, stateFor({ cat: 'siamese' }, { petName: 'Secret Name' }));
    expect(s.m.get(SPLASH_KEY)).not.toMatch(/Secret|Pip/);
    expect(Object.keys(JSON.parse(s.m.get(SPLASH_KEY))).sort()).toEqual(['coat', 'next', 'style']);
  });
  it('is written at once and after every save, keeping the rotation', () => {
    const s = store({ [SPLASH_KEY]: JSON.stringify({ next: 3, style: 'flat', coat: LOGO_COAT }) });
    const prog = { state: stateFor({ cat: 'persian' }), onSaved: null };
    installSplashCoat(prog, s);
    expect(readSplash(s)).toMatchObject({ next: 3, style: 'flat', coat: { base: '#cfcfd4' } });
    prog.state = stateFor({ cat: 'black' });
    prog.onSaved(prog.state);
    expect(readSplash(s).coat.base).toBe('#2a2a30');
  });
  it('does not rewrite an unchanged coat', () => {
    const s = store(); const set = vi.spyOn(s, 'setItem');
    syncSplashCoat(s, stateFor({ cat: 'black' })); syncSplashCoat(s, stateFor({ cat: 'black' }));
    expect(set).toHaveBeenCalledTimes(1);
  });
});

describe('every coat the builder can make (the flat coat layers)', () => {
  const stateFor = (equipped, extra = {}) => ({ ...sanitizeSave({}), equipped: { ...sanitizeSave({}).equipped, ...equipped }, ...extra });
  const made = (pattern, marks = 'seal') => stateFor({ custom: 'mine1' }, { customCats: [{ id: 'mine1', name: 'Pip', personality: 'keenNose', look: { coat: 'cream', marks, pattern, fur: 'short', eyes: 'gold', size: 1 } }] });
  it('a made cat keeps her pattern, her marks colour and her eyes', () => {
    for (const p of ['solid', 'stripes', 'points', 'patches', 'socks']) expect(coatFromState(made(p)).pattern).toBe(p);
    expect(coatFromState(made('points'))).toMatchObject({ stripe: '#4a3b32', eye: '#d8b830' });
  });
  it('ready-made cats draw the way the game does: points, calico with its second colour, plain', () => {
    expect(coatFromState(stateFor({ cat: 'siamese' })).pattern).toBe('points');
    expect(coatFromState(stateFor({ cat: 'calico' }))).toMatchObject({ pattern: 'calico', stripe: '#d88030', patch2: '#2e2a2a' });
    expect(coatFromState(stateFor({ cat: 'black' })).patch2).toBeUndefined();
  });
  it('the record keeps the new patterns and a plain second colour, and drops anything else', () => {
    const rec = (coat) => readSplash(store({ [SPLASH_KEY]: JSON.stringify({ next: 1, style: 'flat', coat }) })).coat;
    const base = { base: '#f0ead8', belly: '#f8f4e8', stripe: '#d88030', eye: '#4e9440' };
    expect(rec({ ...base, pattern: 'calico', patch2: '#2e2a2a' })).toMatchObject({ pattern: 'calico', patch2: '#2e2a2a' });
    for (const p of ['points', 'patches', 'socks']) expect(rec({ ...base, pattern: p }).pattern).toBe(p);
    expect(rec({ ...base, pattern: 'zebra' }).pattern).toBe('solid');
    expect(rec({ ...base, pattern: 'calico', patch2: 'url(x)' }).patch2).toBeUndefined();
  });
  it('the renderer picks the layers by data-pat and gives the second patch colour', () => {
    const p = fakePage(); createFlatRenderer().start(p.host, { ending: 1, coat: { ...COAT, pattern: 'calico', patch2: '#2e2a2a' }, reducedMotion: false });
    expect(p.stageAttrs['data-pat']).toBe('calico');
    expect(p.stageStyle['--patch2']).toBe('#2e2a2a');
    const q = fakePage(); createFlatRenderer().start(q.host, { ending: 1, coat: { ...COAT, pattern: 'points' }, reducedMotion: false });
    expect(q.stageStyle['--patch2']).toBe(COAT.stripe);
  });
  it('the drawing has a layer for each pattern, shown by flat.css only for its own pattern', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../src/splash/flat.css', import.meta.url), 'utf8');
    for (const k of ['lay-pts', 'lay-pch', 'lay-sox']) expect(html).toContain(k);
    expect((html.match(/class="lay lay-sox"/g) ?? []).length).toBeGreaterThanOrEqual(5); // four paws and the chin
    expect(css).toContain('#splash-stage .lay { display: none; }');
    expect(css).toMatch(/data-pat="calico"\] \.pa2 \{ fill: var\(--patch2\)/);
  });
});

describe('the edition line and the pounce on the 2 (flat)', () => {
  it('the edition line is blank until the game names it, then follows .splash-edition', () => {
    const p = fakePage();
    const from = { textContent: '' }; const to = { textContent: 'x' };
    let observed = null;
    p.host.ownerDocument.querySelector = (sel) => (sel === '#splash .splash-edition' ? from : null);
    p.host.ownerDocument.getElementById = ((orig) => (id) => (id === 'splash-edition-flat' ? to : orig(id)))(p.host.ownerDocument.getElementById);
    const RealMO = globalThis.MutationObserver;
    globalThis.MutationObserver = class { constructor(f) { this.f = f; observed = this; } observe() {} disconnect() {} };
    try {
      createFlatRenderer().start(p.host, { ending: 1, coat: COAT, reducedMotion: false });
      expect(to.textContent).toBe('');
      from.textContent = ' Canon Edition '; observed.f();
      expect(to.textContent).toBe('Canon Edition');
    } finally { globalThis.MutationObserver = RealMO; }
  });
  it('the stage carries the edition text and the puff, and the fade is 650 ms', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../src/splash/flat.css', import.meta.url), 'utf8');
    expect(html).toContain('id="splash-edition-flat"');
    expect(html).toContain('id="puff"');
    expect(css).toContain('transition-duration: .65s');
  });
  it('the logo is the Peekaboo lockup: the k of Walk is its own group, and the splash says Whisker Walk', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../src/splash/flat.css', import.meta.url), 'utf8');
    expect(html).toContain('id="letterK"');
    expect(html).toContain('id="logocat"'); // the logo's own peeking tabby (the name-only lettering is design/logo/src/stage.mjs --name-only)
    expect(html).not.toContain('id="letter2"');
    expect(html).toContain('<div class="splash-word">Whisker Walk</div>');
    expect(css).toContain('#splash-stage[data-e="2"] #letterK { animation: wobble');
  });
  it('the kitten wears her coat lightened, or the cream tabby when hers is dark', () => {
    const k = kittenCoat(COAT);
    expect(k.base).not.toBe(COAT.base);
    expect(isDark(k.base)).toBe(false);
    expect(parseInt(k.base.slice(1, 3), 16)).toBeGreaterThan(parseInt(COAT.base.slice(1, 3), 16)); // lighter, not a new colour
    expect(k.eye).toBe(COAT.eye);
    expect(kittenCoat({ ...COAT, base: '#2e2a2a' })).toEqual(CREAM_KIT);
  });
  it('the flat show sets the kitten\'s colours, and the stage carries a kitten with an animation for each ending', () => {
    const p = fakePage();
    createFlatRenderer().start(p.host, { ending: 3, coat: COAT, reducedMotion: false });
    expect(p.stageStyle['--kbase']).toBe(kittenCoat(COAT).base);
    expect(p.stageStyle['--keye']).toBe(COAT.eye);
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../src/splash/flatkitten.css', import.meta.url), 'utf8');
    expect(html).toContain('id="kwalker"');
    for (const e of [1, 2, 3, 4]) expect(css).toContain(`#splash-stage[data-e="${e}"] `);
    expect(css).toContain('#splash-stage.rm #kwalker'); // reduced motion: it sits beside her
  });
  // Changed 2026-12-12 (splash-wait-keeps-logo): the old logo used to be hidden as the chunk was requested, leaving bare navy until it
  // arrived. It now stays up while the chunk loads and is hidden in the same task that starts the drawn show (see the boot rows above).
  it('boot keeps the old logo up while the drawn screen loads, and hides it once the show starts', async () => {
    const pg = fakePage(); const rend = manual();
    const ready = deferred();
    const w = { ...pg.win, location: { search: '?splash=flat' } };
    const p = bootSplash({ win: w, doc: pg.doc, storage: store(), load: () => ready.p.then(() => ({ createFlatRenderer: () => rend })) });
    pg.timers[0].f(); // the splash's start: the chunk is asked for
    expect(pg.classes.has('flat-pending')).toBe(false);
    expect(rend.started).toBeNull();
    ready.ok();
    await p;
    expect(pg.classes.has('flat-pending')).toBe(true);
    expect(rend.started).not.toBeNull();
  });
});

describe('a skip only skips (nothing underneath is pressed)', () => {
  const skipPage = () => {
    const p = fakePage(); p.host.style = {};
    const hide = vi.fn();
    runShow({ ...p, storage: store(), renderer: manual(), hide });
    return { ...p, hide };
  };
  const event = (extra = {}) => ({ preventDefault: vi.fn(), stopImmediatePropagation: vi.fn(), ...extra });
  const send = (p, type, e = event()) => { for (const f of [...(p.on[type] ?? [])]) f(e); return e; };
  const run = (p, ms) => p.timers.filter((t) => t.ms === ms && t.live).forEach((t) => { t.live = false; t.f(); });
  const tapped = () => { const p = skipPage(); p.hostOn.pointerdown[0](event()); return p; };
  const swallowed = (e) => e.preventDefault.mock.calls.length > 0 && e.stopImmediatePropagation.mock.calls.length > 0;

  it('the splash keeps taking the pointer until the click of that touch has gone by', () => {
    const p = tapped();
    expect(p.hide).toHaveBeenCalledTimes(1);
    expect(p.host.style.pointerEvents).toBe('auto'); // beats #splash.hide's none
    send(p, 'pointerup');
    expect(p.host.style.pointerEvents).toBe('auto'); // the click is still to come
    expect(swallowed(send(p, 'click'))).toBe(true); // a held finger outlasts the splash's display: none
    expect(p.host.style.pointerEvents).toBe('');
    expect(swallowed(send(p, 'click'))).toBe(false); // the next tap is the player's
  });
  it('a lift with no click (a drag) lets go on a timer', () => {
    const p = tapped();
    send(p, 'pointerup');
    run(p, CLICK_WAIT_MS);
    expect(p.host.style.pointerEvents).toBe('');
    expect(swallowed(send(p, 'click'))).toBe(false);
  });
  it('a cancelled touch lets go at once', () => {
    const p = tapped();
    send(p, 'pointercancel');
    expect(p.host.style.pointerEvents).toBe('');
    expect(swallowed(send(p, 'click'))).toBe(false);
  });
  it('a lift that is never reported lets go on the long fallback', () => {
    const p = tapped();
    run(p, HOLD_MS);
    expect(p.host.style.pointerEvents).toBe('');
    expect(swallowed(send(p, 'click'))).toBe(false);
  });
  it('a fresh touch is never swallowed', () => {
    const p = tapped();
    send(p, 'pointerdown');
    expect(swallowed(send(p, 'click'))).toBe(false);
  });
  it('the skipping key does nothing else: its default, its repeats and its lift are stopped', () => {
    const p = skipPage();
    const down = send(p, 'keydown', event({ key: ' ' }));
    expect(p.hide).toHaveBeenCalledTimes(1);
    expect(swallowed(down)).toBe(true);
    expect(swallowed(send(p, 'keydown', event({ key: ' ', repeat: true })))).toBe(true);
    expect(swallowed(send(p, 'keyup', event({ key: ' ' })))).toBe(true); // Space presses a button as it comes up
    expect(swallowed(send(p, 'keydown', event({ key: ' ' })))).toBe(false);
    expect(swallowed(send(p, 'keyup', event({ key: ' ' })))).toBe(false);
  });
  it('a browser shortcut skips but is left to the browser', () => {
    const p = skipPage();
    const e = send(p, 'keydown', event({ key: 'r', metaKey: true }));
    expect(p.hide).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });
  it('a show that ends by itself holds nothing', () => {
    const p = fakePage(); p.host.style = {}; const r = manual();
    runShow({ ...p, storage: store(), renderer: r, hide: vi.fn() });
    r.onDone();
    expect(p.host.style.pointerEvents).toBeUndefined();
    expect(p.on.click ?? []).toHaveLength(0);
  });
});
