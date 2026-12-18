// TV mode: the one contract for its small tests (the test diet; docs/test-diet.md).
// A new TV rule adds rows here (a row in the matching describe, or a new describe at the end), not a new test file.
// Folded in: tvtoast, tvinput, tvclutter, tvclutter2, tvhints, tvscale, tvseam (each keeps its own describe,
// and the TV-state hooks they had stay scoped to their own rows).
// Not here, on purpose: tvcss, tvsettings, tvoffer (readSource / fake timers), tvchunk, tvoffline, tvglyphs.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { toastLifeMs } from '../src/ui/toastlife.js';
import { tvToastTiming } from '../src/tv/toasttime.js';
import { MAX_TOASTS, MIN_SHOWN_MS } from '../src/ui/hud.js';
import { createInputTracker } from '../src/tv/input.js';
import { createGamepad } from '../src/gamepad.js';
import { createSpin } from '../src/ui/spin.js';
import { setTv, resetTv, padTag, tvState, padText, padHtml, onTv } from '../src/tvseam.js';
import { glyphify, plainify } from '../src/tv/glyphs.js';
import { confirmCardHtml } from '../src/ui/confirmcard.js';
import { gateCardHtml } from '../src/gatecross.js';
import { crossCardHtml } from '../src/bordercross.js';
import { watchStrip, STRIP_FADE_MS } from '../src/tv/stripfade.js';
import { pauseCardHtml } from '../src/game/walk.js';
import { HINT_DOT } from '../src/game/walkcards.js';
import { padLine } from '../src/tv/padwords.js';
import { uiScale, applyScale, IDLE_CURSOR_MS } from '../src/tv/scale.js';
import { start } from '../src/tv/index.js';

// The TV style sheet, read once as text (layout itself needs a real browser; these pin the rules that make it hold).
const TV = readFileSync(new URL('../src/tv/tv.css', import.meta.url), 'utf8');

// ---------- toast timing (was tvtoast.test.js) ----------
describe('toast timing', () => {
  it('phones, tablets and desktops keep today\'s timing', () => {
    expect(toastLifeMs('Hi')).toBe(3000);
    expect(toastLifeMs(Array(30).fill('word').join(' '))).toBe(9000);
    expect(MAX_TOASTS).toBe(2);
    expect(MIN_SHOWN_MS).toBe(2500);
  });
  it('a TV: 2.2 s + 0.04 s a character, 2.5 to 5 s, one at a time, ripe after 1.5 s', () => {
    expect(tvToastTiming.cap).toBe(1);
    expect(tvToastTiming.ripe).toBe(1500);
    expect(tvToastTiming.life('Hi')).toBe(2500);
    expect(tvToastTiming.life('x'.repeat(40))).toBe(3800);
    expect(tvToastTiming.life('x'.repeat(200))).toBe(5000);
  });
  it('a goal or a discovery keeps the long end; a crowded queue shortens the rest', () => {
    expect(tvToastTiming.life('Errand done: Get a head scratch')).toBe(5000);
    expect(tvToastTiming.life('You spotted a butterfly')).toBe(5000);
    expect(tvToastTiming.life('Controller connected', 2)).toBe(1500);
    expect(tvToastTiming.life('Controller connected', 1)).toBeGreaterThan(2400);
  });
});

// ---------- the last-input tracker (was tvinput.test.js) ----------
function inputRig({ touchMode = false } = {}) {
  const listeners = {};
  const win = {
    addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
    removeEventListener: (t, f) => { listeners[t] = (listeners[t] || []).filter((x) => x !== f); },
  };
  const body = { dataset: {}, classList: { contains: (c) => touchMode && c === 'touch-mode' } };
  const hooks = { padUse: null, padConnect: null, padDisconnect: null };
  const fire = (t, e = {}) => (listeners[t] || []).forEach((f) => f({ isTrusted: true, ...e }));
  return { win, doc: { body }, body, hooks, fire, listeners };
}

describe('the last-input tracker', () => {
  it('starts on the keyboard, or on touch in touch mode', () => {
    expect(inputRig().body.dataset.input).toBeUndefined();
    const a = inputRig(); createInputTracker({ ...a, setInput: () => {} });
    expect(a.body.dataset.input).toBe('keys');
    const b = inputRig({ touchMode: true }); createInputTracker({ ...b, setInput: () => {} });
    expect(b.body.dataset.input).toBe('touch');
  });

  it('follows real events: pad use, touch, keys, mouse', () => {
    const r = inputRig();
    const setInput = vi.fn();
    createInputTracker({ ...r, setInput });
    r.hooks.padUse();
    expect(r.body.dataset.input).toBe('pad');
    r.fire('touchstart');
    expect(r.body.dataset.input).toBe('touch');
    r.fire('keydown');
    expect(r.body.dataset.input).toBe('keys');
    r.hooks.padUse();
    r.fire('pointerdown', { pointerType: 'mouse' });
    expect(r.body.dataset.input).toBe('keys');
    r.hooks.padUse();
    r.fire('pointerdown', { pointerType: 'touch' });
    expect(r.body.dataset.input).toBe('touch');
    // told once per change, not per event
    const n = setInput.mock.calls.length;
    r.fire('pointerdown', { pointerType: 'touch' });
    expect(setInput.mock.calls.length).toBe(n);
  });

  it('an untrusted event does not change it (the pad\'s own synthetic Enter)', () => {
    const r = inputRig();
    createInputTracker({ ...r, setInput: () => {} });
    r.hooks.padUse();
    r.fire('keydown', { isTrusted: false });
    r.fire('pointerdown', { isTrusted: false });
    r.fire('touchstart', { isTrusted: false });
    expect(r.body.dataset.input).toBe('pad');
  });

  it('a pad that only connects leaves it unchanged', () => {
    const r = inputRig();
    createInputTracker({ ...r, setInput: () => {} });
    r.hooks.padConnect?.({ id: 'x' });
    expect(r.body.dataset.input).toBe('keys');
  });

  it('destroy removes the listeners and gives the hook back', () => {
    const r = inputRig();
    const t = createInputTracker({ ...r, setInput: () => {} });
    t.destroy();
    expect(r.hooks.padUse).toBeNull();
    expect(Object.values(r.listeners).every((l) => l.length === 0)).toBe(true);
    expect(r.body.dataset.input).toBeUndefined();
  });
});

// ---------- the TV type system and card rules, owner photos 2026-11-22 (was tvclutter.test.js) ----------
const block = (sel) => {
  const i = TV.indexOf(sel + ' {');
  expect(i, sel).toBeGreaterThan(-1);
  return TV.slice(i, TV.indexOf('}', i));
};

describe('TV type system', () => {
  it('has three sizes only for the cards: title 52, body 28, small 24 (x --tv-s)', () => {
    const sec = TV.slice(TV.indexOf('The TV type system'), TV.indexOf('The boot splash'));
    const sizes = new Set([...sec.matchAll(/font-size:\s*calc\((\d+)px \* var\(--tv-s, 1\)\)/g)].map((m) => Number(m[1])));
    expect([...sizes].sort((a, b) => a - b)).toEqual([24, 28, 52]);
  });
  it('body text is weight 500 and 1.4 line height; only titles and buttons are 700', () => {
    expect(TV).toMatch(/\.screen-panel[^{]*\{ font-weight: 500; line-height: 1\.4; text-wrap: pretty; \}/);
  });
});

describe('the pause card on a TV', () => {
  it('chips are as wide as their text and never wrap or overlap', () => {
    expect(block('html.tv .pause-view-chips')).toContain('repeat(4, max-content)');
    expect(block('html.tv .pause-view-chip')).toContain('white-space: nowrap');
    expect(block('html.tv .pause-view-chips')).toMatch(/gap: var\(--tv-gap\)/);
  });
  it('the card is wide, and its key list is a two-column grid', () => {
    expect(block('html.tv .pause-card .screen-panel')).toMatch(/width: min\(calc\(980px/);
    expect(block('html.tv .screen-panel .controls-hint')).toContain('grid-template-columns: repeat(2');
  });
  it('a card hides every walking-HUD layer behind it, with a solid scrim', () => {
    const rule = TV.slice(TV.indexOf('html.tv body:has(#overlay:not(.hidden)'));
    for (const c of ['.hud-controls', '.hud-hint', '.hud-prompt', '.hud-toasts', '.hud-goals', '.hud-objective', '.hud-top', '.hud-map']) expect(rule.slice(0, rule.indexOf('}'))).toContain(c);
    expect(block('html.tv .pause-card, html.tv .summary-card')).toMatch(/rgba\(14, 19, 29, 0\.88\)/);
  });
  it('the key strip gives way to a tip, a toast and a context pill', () => {
    expect(block('html.tv #hud.hinting .hud-controls')).toContain('display: none');
    expect(TV).toMatch(/html\.tv #hud:has\(\.toast, \.hud-prompt:not\(\.hidden\)\) \.hud-controls \{ display: none; \}/);
  });
  it('a card never grows past the safe area', () => {
    expect(block('html.tv .screen-panel')).toMatch(/max-height: calc\(100vh - 2 \* var\(--tv-safe-y/);
  });
});

describe('the splash on a TV', () => {
  it('is about a third of the width, with the edition line at the floor, and the card waits for it', () => {
    expect(TV).toMatch(/html\.tv \.splash-word \{ font-size: calc\(75px/);
    expect(TV).toMatch(/html\.tv \.splash-edition \{ font-size: calc\(30px/);
    expect(TV).toMatch(/html\.tv body:has\(#splash:not\(\[style\*="none"\]\)\) #overlay \{ visibility: hidden; \}/);
  });
});

// ---------- TV clutter, round 2, owner photos 2026-11-22 (was tvclutter2.test.js) ----------
const R2 = TV.slice(TV.lastIndexOf('/*', TV.indexOf('Round 2 (owner photos of round 1)')));
const rule = (sel) => {
  const i = R2.indexOf(sel + ' {');
  expect(i, sel).toBeGreaterThan(-1);
  return R2.slice(i, R2.indexOf('}', i));
};

describe('round 2 CSS is TV only', () => {
  it('every rule after the round-2 banner is under html.tv (or inside a media rule of such rules)', () => {
    const body = R2.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '');
    const selectors = [...body.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map((m) => m[2].trim()).filter(Boolean);
    expect(selectors.length).toBeGreaterThan(40);
    for (const sel of selectors) for (const part of sel.replace(/\([^)]*\)/g, '()').split(',')) expect(part.trim().startsWith('html.tv'), part).toBe(true);
  });
});

describe('the clan pick', () => {
  it('is five tiles in a row, three and two on a narrow window, on a solid scrim inside the safe margins', () => {
    expect(rule('html.tv .join-moment .dr-homes')).toContain('repeat(5, minmax(0, 1fr))');
    expect(R2).toMatch(/@media \(max-width: 1500px\) \{ html\.tv \.join-moment \.dr-homes \{ grid-template-columns: repeat\(3/);
    expect(rule('html.tv .join-moment')).toMatch(/rgba\(14, 19, 29, 0\.96\)/);
    expect(rule('html.tv .join-moment')).toContain('var(--tv-safe-x');
  });
  it('the clan name is body size, the place and note are the small size, Not yet is a big button', () => {
    expect(rule('html.tv .join-moment .dr-home .dr-home-name')).toContain('var(--tv-body)');
    expect(rule('html.tv .join-moment-note')).toContain('var(--tv-small)');
    expect(rule('html.tv .join-moment-later')).toMatch(/min-height: calc\(64px/);
  });
});

describe('yes / no dialogs', () => {
  it('buttons are at least 84 px tall at 1080p, body-size words that never wrap, and fill the row equally', () => {
    const r = R2.slice(R2.indexOf('html.tv :is(.nearby-card-btns button'));
    const b = r.slice(0, r.indexOf('}'));
    expect(b).toMatch(/min-height: calc\(84px/);
    expect(b).toContain('font-size: var(--tv-body)');
    expect(b).toContain('white-space: nowrap');
    expect(b).toContain('flex: 1 1 0');
    expect(b).toContain('.cross-card button');
  });
  it('the question is the title size on a solid scrim inside the safe margins', () => {
    expect(rule('html.tv .colony-notice-line')).toContain('var(--tv-title)');
    expect(rule('html.tv .colony-news')).toContain('var(--tv-safe-x');
    expect(rule('html.tv .colony-news')).toMatch(/rgba\(14, 19, 29, 0\.92\)/);
  });
  it('the crossing card gets a scrim, hides the walking HUD behind it, and the glyph never takes the click', () => {
    expect(R2).toMatch(/html\.tv body:has\(#overlay:not\(\.hidden\) \.cross-card\) #hud :is\([^)]*\.hud-controls[^)]*\.hud-prompt/);
    expect(rule('html.tv button .pad-glyph')).toContain('pointer-events: none');
    expect(rule('html.tv .cross-card #btn-cross-yes')).toContain('#f2c14e');
    // no far-off grid row: it would stretch the card by a hundred gaps
    expect(R2).not.toMatch(/grid-row: \d{2}/);
    expect(R2).toContain('grid-auto-flow: row dense');
    expect(R2).toContain('grid-template-columns: repeat(2, minmax(0, calc(490px');
  });
  it('the fight ask has big buttons', () => {
    expect(rule('html.tv .fight-ask-go, html.tv .fight-ask-off')).toMatch(/min-height: calc\(72px/);
  });
});

describe('pad pictures on the dialogs', () => {
  beforeEach(() => resetTv());
  afterEach(() => resetTv());
  const padOn = () => setTv({ input: 'pad', html: (s) => glyphify(s, 'ps') });
  it('padTag is empty with TV mode off or the keyboard as the input', () => {
    expect(padTag('⟦back⟧')).toBe('');
    setTv({ html: (s) => glyphify(s, 'ps') });
    expect(tvState.input).toBe('keys');
    expect(padTag('⟦back⟧')).toBe('');
  });
  it('with the pad on, Not now carries Circle and Yes carries Cross', () => {
    padOn();
    const h = confirmCardHtml({ text: 'Open City Park for 50?', yes: 'Yes, open it', no: 'Not now' });
    const no = h.slice(h.indexOf('id="confirm-card-no"'), h.indexOf('</button>', h.indexOf('id="confirm-card-no"')));
    const yes = h.slice(h.indexOf('id="confirm-card-yes"'), h.indexOf('</button>', h.indexOf('id="confirm-card-yes"')));
    expect(no).toContain('pad-glyph');
    expect(no).toContain('<circle cx="12" cy="12" r="4.6"');
    expect(yes).toContain('pad-glyph');
    expect(yes).toContain('M8 8l8 8M16 8l-8 8');
  });
  it('the keyboard and touch cards are unchanged', () => {
    const h = confirmCardHtml({ text: 'Open City Park for 50?', yes: 'Yes, open it', no: 'Not now' });
    expect(h).not.toContain('pad-glyph');
    expect(gateCardHtml({ name: 'The Farm' })).not.toContain('pad-glyph');
    expect(crossCardHtml({ name: 'The Farm' })).not.toContain('pad-glyph');
  });
  it('the gateway and border cards carry the same two pictures', () => {
    padOn();
    for (const h of [gateCardHtml({ name: 'The Farm' }), crossCardHtml({ name: 'The Farm' })]) {
      expect((h.match(/pad-glyph/g) || []).length).toBe(2);
      expect(h).toContain('id="btn-cross-yes"');
    }
  });
});

describe('Home again!', () => {
  it('has tiles of one height in one row, with labels on one line, and two text sizes under the title', () => {
    expect(rule('html.tv .summary-stats, html.tv .summary-stats.five')).toContain('grid-auto-rows: 1fr');
    expect(rule('html.tv .summary-stats .stat-label')).toContain('white-space: nowrap');
    expect(rule('html.tv .summary-card .summary-cheer, html.tv .summary-card .best-line, html.tv .summary-card .record-banner')).toContain('var(--tv-body)');
  });
  it('Continue is a big button', () => {
    expect(rule('html.tv .summary-card .primary')).toMatch(/min-height: calc\(76px/);
  });
});

describe('Change place', () => {
  it('is a wide card with a fixed side panel for the picked place, and no close X', () => {
    expect(rule('html.tv .homebase-scroll.hb-sheet[data-sheet="places"]')).toMatch(/1760px/);
    expect(rule('html.tv .wm-frame:has(.wm-card) .world-map')).toContain('width: 66%');
    expect(rule('html.tv .wm-card')).toContain('width: 32%');
    expect(rule('html.tv .dr-where .wm-card .wm-card-close')).toContain('display: none');
  });
  it('the map keeps names only: every place line is hidden (today\'s place has its ring, the picked one its panel)', () => {
    expect(rule('html.tv .world-map .tm-line, html.tv .world-map .tm-line-small')).toContain('display: none');
  });
  it('the map\'s words are in plain user units (never --tv-s), at least 34 for the small ones', () => {
    for (const sel of ['html.tv .world-map .tm-name[font-size="28"]', 'html.tv .world-map .tm-small']) {
      const r = rule(sel);
      expect(r).not.toContain('--tv-s');
      expect(Number(r.match(/font-size:\s*(\d+)px/)[1])).toBeGreaterThanOrEqual(34);
    }
  });
  it('zoom buttons are big', () => {
    expect(rule('html.tv .wm-frame .wm-zoom button')).toMatch(/width: calc\(76px/);
  });
});

describe('the home base', () => {
  it('pills and the Menu button share a height; cat slots are big', () => {
    expect(rule('html.tv .dr-top :is(.hb-pill, .hb-points, .hb-menu-btn)')).toMatch(/min-height: calc\(64px/);
    expect(rule('html.tv .dr .dr-portrait')).toMatch(/width: calc\(84px/);
  });
  it('Today\'s place fills the right column (no empty row)', () => {
    expect(R2).toContain('grid-template-areas: "header header" "hero wearing" "hero today" "hero dock"');
    expect(rule('html.tv .dr-view-home .dr-today-frame .dr-today-card')).toContain('aspect-ratio: auto');
    expect(rule('html.tv .dr-view-home .dr-today-frame')).toContain('flex: 1 1 0');
  });
  it('one focus ring for every control, the map\'s: thick white with a dark halo, scaled; never on a card itself (tabindex -1)', () => {
    expect(R2).toContain('html.tv .pad-focus :focus:not([tabindex="-1"]), html.tv .pad-focus :focus-visible:not([tabindex="-1"]) { outline: calc(5px * var(--tv-s, 1)) solid #fff !important;');
    expect(R2).toContain('box-shadow: 0 0 0 calc(10px * var(--tv-s, 1)) rgba(20, 16, 30, 0.7)');
  });
});

describe('the key strip fades after the first minute of a walk', () => {
  function rig(hiddenAtStart = true) {
    const cls = new Set(hiddenAtStart ? ['hidden'] : []);
    const bodyCls = new Set();
    const hud = { classList: { contains: (c) => cls.has(c), add: (c) => cls.add(c), remove: (c) => cls.delete(c) } };
    const doc = { getElementById: (id) => (id === 'hud' ? hud : null), body: { classList: { contains: (c) => bodyCls.has(c), add: (c) => bodyCls.add(c), remove: (c) => bodyCls.delete(c) } } };
    let cb = null;
    class MO { constructor(f) { cb = f; } observe() {} disconnect() { cb = null; } }
    const timers = [];
    const win = { MutationObserver: MO, setTimeout: (f, ms) => { const t = { f, ms, live: true }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.live = false; } };
    const toggle = (hidden) => { if (hidden) cls.add('hidden'); else cls.delete('hidden'); cb?.(); };
    return { doc, win, bodyCls, timers, toggle };
  }
  it('is a minute', () => { expect(STRIP_FADE_MS).toBe(60000); });
  it('waits for a walk (the HUD shown), then switches the strip off after a minute', () => {
    const r = rig();
    const w = watchStrip(r.doc, r.win);
    expect(r.timers.filter((t) => t.live)).toHaveLength(0);
    r.toggle(false);
    const live = r.timers.filter((t) => t.live);
    expect(live).toHaveLength(1);
    expect(live[0].ms).toBe(60000);
    live[0].f();
    expect(r.bodyCls.has('tv-strip-off')).toBe(true);
    w.stop();
    expect(r.bodyCls.has('tv-strip-off')).toBe(false);
  });
  it('a new walk brings the strip back and starts the minute again; the same state again does nothing', () => {
    const r = rig();
    watchStrip(r.doc, r.win);
    r.toggle(false);
    const first = r.timers.filter((t) => t.live)[0];
    first.f(); first.live = false;
    expect(r.bodyCls.has('tv-strip-off')).toBe(true);
    r.toggle(true);
    expect(r.bodyCls.has('tv-strip-off')).toBe(false);
    r.toggle(false);
    expect(r.timers.filter((t) => t.live)).toHaveLength(1);
    const n = r.timers.length;
    r.toggle(false);
    expect(r.timers.length).toBe(n);
  });
  it('the CSS fades it', () => {
    expect(R2).toContain('html.tv body.tv-strip-off .hud-controls { opacity: 0; pointer-events: none; }');
  });
});

describe('the pad\'s right stick turns the cat on the home screen', () => {
  const ID = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
  const pad = (axes) => ({ index: 0, connected: true, mapping: 'standard', id: ID, axes, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
  function rig(onLook) {
    const listeners = {};
    const win = { addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, removeEventListener() {} };
    let current = pad([0, 0, 0, 0]);
    const menuNav = { enter() {}, step() {}, alt() {}, press() {}, scroll: vi.fn(), settle() {} };
    const g = createGamepad({ win, nav: { getGamepads: () => [current] }, doc: null, menuNav, getEngaged: () => false, toast() {}, onLook });
    (listeners.gamepadconnected || []).forEach((f) => f({ gamepad: current }));
    return { g, menuNav, set: (axes) => { current = pad(axes); } };
  }
  it('createSpin.nudge turns it without a coast', () => {
    const s = createSpin();
    const a = s.angle;
    s.nudge(0.25);
    expect(s.angle).toBeCloseTo(a + 0.25);
    expect(s.step(0.1).moving).toBe(false);
  });
  it('a push to the right turns by a positive angle, a push to the left by a negative one, and the page does not scroll when the cat took it', () => {
    const look = vi.fn(() => true);
    const r = rig(look);
    r.g.poll(0.016);
    r.set([0, 0, 1, 0]);
    r.g.poll(0.1);
    expect(look).toHaveBeenCalledTimes(1);
    expect(look.mock.calls[0][0]).toBeGreaterThan(0.2);
    r.set([0, 0, -1, 0]);
    r.g.poll(0.1);
    expect(look.mock.calls[1][0]).toBeLessThan(-0.2);
    expect(r.menuNav.scroll).not.toHaveBeenCalled();
  });
  it('with no cat to turn the stick scrolls as before', () => {
    const r = rig(() => false);
    r.g.poll(0.016);
    r.set([0, 0, 0, 1]);
    r.g.poll(0.1);
    expect(r.menuNav.scroll).toHaveBeenCalled();
  });
  it('a stick at rest asks for no turn', () => {
    const look = vi.fn(() => true);
    const r = rig(look);
    r.g.poll(0.016);
    r.g.poll(0.1);
    expect(look).not.toHaveBeenCalled();
  });
});

// ---------- the Ready? and pause cards, pad and keyboard (was tvhints.test.js) ----------
describe('TV hints (afterEach resetTv, as in its own file)', () => {
  afterEach(() => resetTv());
  const KEYS_LIST = ['Arrows/WASD move', 'Shift creep', 'Space jump/climb/pounce', 'E do it/sniff', 'V meow', 'C photo', '+/− or wheel zoom', 'M sound', 'Esc pause'];
  const seg = (t) => `<span class="hint-seg">${t}</span>`;
  const padOn = () => setTv({ on: true, input: 'pad', padLine, text: (s) => plainify(s, 'ps'), html: (s) => glyphify(s, 'ps') });

  describe('the Ready? and pause cards', () => {
    it('with TV mode off they are exactly today\'s words', () => {
      const ready = pauseCardHtml({ welcome: null, touch: false, mode: 'ready' });
      expect(ready).toContain('<button id="btn-resume" class="primary">Start exploring (click)</button>');
      expect(ready).toContain(`<p class="controls-hint">${KEYS_LIST.map(seg).join(HINT_DOT)}</p>`);
      const paused = pauseCardHtml({ welcome: null, touch: false, mode: 'paused' });
      expect(paused).toContain('Keep exploring (click)</button>');
      expect(pauseCardHtml({ welcome: null, touch: false, mode: 'ready', oneLine: true })).toContain(`<p class="controls-hint">${seg('Arrow keys to walk')}</p>`);
    });

    it('with the keyboard as the input (TV mode on) they are still today\'s words', () => {
      setTv({ on: true, input: 'keys', padLine, text: (s) => plainify(s, 'ps'), html: (s) => glyphify(s, 'ps') });
      expect(pauseCardHtml({ welcome: null, touch: false, mode: 'ready' })).toContain('Start exploring (click)');
    });

    it('with the pad as the input the controls list is the pad list, in pictures, and no key is named', () => {
      padOn();
      const h = pauseCardHtml({ welcome: null, touch: false, mode: 'ready' });
      const hint = h.slice(h.indexOf('<p class="controls-hint">'));
      expect(hint).toContain('<svg');
      expect(hint).toMatch(/<\/svg> jump<\/span>/);
      expect(hint).not.toContain(' · '); // a grid of glyph + word pairs, no dots
      expect(hint.match(/hint-seg/g)).toHaveLength(7); // walk look jump do-it meow photo zoom; pause is the card you are on
      expect(hint).not.toMatch(/WASD|Shift|Space|Esc|⟦/);
      const paused = pauseCardHtml({ welcome: null, touch: false, mode: 'paused' });
      expect(paused).toMatch(/<button id="btn-resume" class="choice choice-stay">Keep exploring <svg [^]*<\/svg><\/button>/);
      expect(paused).not.toContain('(click)');
      expect(paused).not.toContain('controls-hint'); // the paused card no longer lists the controls
    });

    it('the Ready? card says to start with the confirm button, and its one-liner is the stick', () => {
      padOn();
      const h = pauseCardHtml({ welcome: null, touch: false, mode: 'ready', oneLine: true });
      expect(h).toMatch(/Start exploring <svg /);
      expect(h).toMatch(/<span class="hint-seg">Push <svg [^]*<\/svg> to walk<\/span>/);
      expect(h).not.toContain('Arrow keys');
    });

    it('a touch card is not changed by a pad that was used earlier on the same device only when it is still the input', () => {
      padOn();
      setTv({ input: 'touch' });
      expect(pauseCardHtml({ welcome: null, touch: true, mode: 'ready' })).toContain('Tap to explore');
    });
  });
});

// ---------- the UI scale and the chunk start (was tvscale.test.js) ----------
describe('uiScale', () => {
  it('is 1 up to 1920, grows to 2 at 3840 and stays there', () => {
    expect(uiScale(1280)).toBe(1);
    expect(uiScale(1440)).toBe(1);
    expect(uiScale(1920)).toBe(1);
    expect(uiScale(2560)).toBeCloseTo(1.3333, 3);
    expect(uiScale(3840)).toBe(2);
    expect(uiScale(5000)).toBe(2);
  });
  it('junk gives 1', () => {
    for (const j of [undefined, null, NaN, 0, -5, 'wide', Infinity]) expect(uiScale(j)).toBe(1);
  });
});

function scaleRig(width = 1920) {
  const props = {};
  const cls = new Set();
  const listeners = {};
  let timers = [];
  const doc = {
    documentElement: {
      style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } },
      classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) },
    },
    body: { classList: { add: (c) => cls.add(`body:${c}`), remove: (c) => cls.delete(`body:${c}`), contains: (c) => cls.has(`body:${c}`) } },
  };
  const win = {
    innerWidth: width,
    addEventListener: (t, f) => { (listeners[t] ||= new Set()).add(f); },
    removeEventListener: (t, f) => listeners[t]?.delete(f),
    requestAnimationFrame: (f) => { f(); return 1; },
    setTimeout: (f, ms) => { const t = { f, ms }; timers.push(t); return t; },
    clearTimeout: (t) => { timers = timers.filter((x) => x !== t); },
  };
  const fire = (t) => listeners[t]?.forEach((f) => f({}));
  return { doc, win, props, cls, listeners, fire, timers: () => timers };
}

describe('applyScale', () => {
  it('sets the three variables and follows a resize', () => {
    const r = scaleRig(1920);
    const s = applyScale(r.doc, r.win);
    expect(r.props).toEqual({ '--tv-s': '1', '--tv-safe-x': '5vw', '--tv-safe-y': '5vh' });
    r.win.innerWidth = 3840;
    r.fire('resize');
    expect(r.props['--tv-s']).toBe('2');
    s.destroy();
    expect(r.props).toEqual({});
    expect(r.listeners.resize.size).toBe(0);
  });
  it('hides the cursor after it has been still, and shows it again on a move', () => {
    const r = scaleRig();
    applyScale(r.doc, r.win);
    expect(r.timers()[0].ms).toBe(IDLE_CURSOR_MS);
    r.timers()[0].f();
    expect(r.cls.has('body:tv-idle')).toBe(true);
    r.fire('pointermove');
    expect(r.cls.has('body:tv-idle')).toBe(false);
    expect(r.timers().at(-1).ms).toBe(IDLE_CURSOR_MS);
  });
});

describe('the chunk start', () => {
  it('adds html.tv with the scale, and stop() takes everything away', async () => {
    const r = scaleRig(2560);
    const h = await start({ doc: r.doc, win: r.win, padInfo: () => null });
    expect(r.cls.has('tv')).toBe(true);
    expect(r.props['--tv-s']).toBe('1.333');
    h.stop();
    expect(r.cls.has('tv')).toBe(false);
    expect(r.props).toEqual({});
  });

  it('gives the seam its button pictures, by the pad in use, and takes them away on stop', async () => {
    resetTv();
    const r = scaleRig();
    let info = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', vendor: '054c' };
    const h = await start({ doc: r.doc, win: r.win, padInfo: () => info });
    expect(padText('⟦jump⟧ go')).toBe('✕ go');
    expect(padHtml('⟦jump⟧')).toMatch(/^<svg /);
    info = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', vendor: '045e' };
    expect(padText('⟦jump⟧')).toBe('A');
    h.stop();
    expect(padText('⟦jump⟧')).toBe('⟦jump⟧');
    expect(padHtml('x')).toBeNull();
    expect(tvState.input).toBe('keys');
  });
});

// ---------- the TV seam, start-up side (was tvseam.test.js) ----------
describe('TV seam (beforeEach resetTv, as in its own file; afterEach so nothing leaks to later rows)', () => {
  beforeEach(() => resetTv());
  afterEach(() => resetTv());
  describe('the TV seam (start-up side)', () => {
    it('starts off, with the keyboard as the last input', () => {
      expect(tvState.on).toBe(false);
      expect(tvState.input).toBe('keys');
    });

    it('padText is the identity until the chunk replaces it', () => {
      expect(padText('Press Space')).toBe('Press Space');
      expect(padText('')).toBe('');
    });

    it('setTv fires the listeners once per real change', () => {
      const fn = vi.fn();
      onTv(fn);
      setTv({ on: true });
      expect(fn).toHaveBeenCalledTimes(1);
      expect(tvState.on).toBe(true);
      setTv({ on: true });
      expect(fn).toHaveBeenCalledTimes(1);
      setTv({ input: 'pad' });
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('does not throw with no listeners, and a listener can be removed', () => {
      expect(() => setTv({ on: true })).not.toThrow();
      const fn = vi.fn();
      const off = onTv(fn);
      off();
      setTv({ on: false });
      expect(fn).not.toHaveBeenCalled();
    });

    it('a throwing listener does not stop the others', () => {
      const ok = vi.fn();
      onTv(() => { throw new Error('boom'); });
      onTv(ok);
      expect(() => setTv({ on: true })).not.toThrow();
      expect(ok).toHaveBeenCalled();
    });

    it('padText follows a replacement set on the state', () => {
      setTv({ text: (s) => s.toUpperCase() });
      expect(padText('a')).toBe('A');
    });
  });
});
