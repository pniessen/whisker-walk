// The walkable world map's pages (src/worldwalk/views.js): the picture card and the list start the right place, a shut place offers no Go,
// every name is escaped, the words are the same in both word sets, and nothing in start-up imports the chunk.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { globSync, readFileSync } from 'node:fs';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { stopHtml, barHtml, listHtml } from '../src/worldwalk/views.js';
import * as cards from '../src/worldwalk/card.js';
import { tallPhone, isNamed, nameRank, placeNames, liftOverCat } from '../src/worldwalk/names.js';
import { Group, Mesh, BoxGeometry } from 'three';
import { cardHtml, lockedStopHtml, shownLocks, LOCK_NEAR } from '../src/worldwalk/card.js';
import { createWalkMap } from '../src/worldwalk/index.js';
import { escapeHtml } from '../src/escapehtml.js';
import { LINES as MAP_LINES } from '../src/worldwalk/words.js';
import { CARD_LINES } from '../src/worldwalk/cardwords.js';
import { phrase } from '../src/clanphrases.js';
import { walkMapOn, walkMapLocks, walkMapListFirst, createWalkMapDoor } from '../src/ui/walkmaphook.js';
import { memoryStorage } from '../src/safestorage.js';
import { createSettings } from '../src/settings.js';
import { readSource } from './helpers/readsrc.js';
import { withOffWords, bannedLeaks } from './helpers/offwords.js';

const LINES = { ...MAP_LINES, ...CARD_LINES };

const fresh = () => ({
  edition: 'canon', points: 0, area: 'park', walks: { neighborhood: 6, park: 3, docks: 1, woods: 0, seaside: 0, den: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park', 'docks'] }, equipped: { cat: 'tabby' },
});
const rich = () => ({ ...fresh(), points: 500 });
const placeAttrs = (html) => [...html.matchAll(/data-dr-place="([^"]+)"/g)].map((m) => m[1]);

/** What a screen reader says for a button: its aria-label, or else its text outside every aria-hidden element (read tag by tag). */
function spokenName(/** @type {string} */ button) {
  const label = /^<button[^>]*\saria-label="([^"]+)"/.exec(button)?.[1];
  if (label) return label;
  const hidden = [false]; // one entry for each open element: is it, or anything around it, hidden?
  let text = '';
  for (const [part] of button.matchAll(/<[^>]*>|[^<]+/g)) {
    if (part.startsWith('</')) hidden.pop();
    else if (part.startsWith('<')) hidden.push(hidden[hidden.length - 1] || part.includes('aria-hidden="true"'));
    else if (!hidden[hidden.length - 1]) text += part;
  }
  return text.trim();
}

describe('the picture card', () => {
  it('Go is today\'s own place button, for the place on the card', () => {
    const m = walkMapModel(fresh(), CATALOG);
    for (const id of ['neighborhood', 'park', 'docks']) {
      const html = cardHtml(m, fresh(), id, (x) => `/places/${x}.jpg`);
      expect(placeAttrs(html), id).toEqual([id]);
      expect(html).toContain(phrase('wwm.go'));
      expect(html).toContain(`src="/places/${id}.jpg"`);
    }
  });
  it('a place behind a gate has no Go: its line says what it waits for, with a lock', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const html = cardHtml(m, fresh(), 'lighthouse');
    expect(html).not.toContain('data-dr-place=');
    expect(html).not.toContain('data-dr-place-buy');
    expect(html).toContain('🔒');
    expect(html).toMatch(/wwm-card-line">[^<]+</);
  });
  it('one she can pay for offers Open (the buy button), never Go', () => {
    const m = walkMapModel(rich(), CATALOG);
    const html = cardHtml(m, rich(), 'farm');
    expect(html).toContain('data-dr-place-buy="farm"');
    expect(html).not.toContain('data-dr-place="');
    expect(html).toContain(phrase('wwm.open', 75));
  });
  it('shows the story, jobs, finds and walks marks, with words and not colour alone', () => {
    const s = { ...fresh(), jobs: { done: { 'park-picnic': 2 }, album: {} } };
    const html = cardHtml(walkMapModel(s, CATALOG), s, 'park');
    expect(html).toContain(`${phrase('wwm.jobs')}: 1`);
    expect(html).toContain(phrase('wwm.walks', 3));
    expect(html).toContain('class="wwm-marks"');
  });
  it('is nothing for a place the map does not have', () => {
    expect(cardHtml(walkMapModel(fresh(), CATALOG), fresh(), 'atlantis')).toBe('');
  });
});

describe('the list', () => {
  it('has every place of the map, once', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const html = listHtml(m);
    expect((html.match(/<li>/g) ?? []).length).toBe(m.stops.length);
    for (const s of m.stops) expect(html).toContain(s.name.replace(/&/g, '&amp;'));
  });
  it('a place she can walk starts it straight from the list; a shut one shows its card', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const html = listHtml(m);
    const open = m.stops.filter((s) => s.open).map((s) => s.id);
    expect(placeAttrs(html).sort()).toEqual([...open].sort());
    for (const s of m.stops.filter((x) => !x.open)) expect(html).toContain(`data-wwm-show="${s.id}"`);
  });
  it('marks today\'s place', () => {
    const html = listHtml(walkMapModel(fresh(), CATALOG));
    expect(html).toMatch(/wwm-row here"[^>]*data-dr-place="park"/);
  });
});

describe('what a child could be shown', () => {
  it('escapes a place name wherever it lands', () => {
    const m = walkMapModel(fresh(), CATALOG);
    m.stops[0].name = '<img src=x onerror=alert(1)>"Pines"';
    const region = m.wm.regions.find((r) => r.areaId === m.stops[0].id);
    region.name = m.stops[0].name;
    for (const html of [stopHtml(m.stops[0]), listHtml(m), cardHtml(m, fresh(), m.stops[0].id)]) {
      expect(html).not.toContain('<img src=x');
      expect(html).toContain('&lt;img');
    }
  });
  it('the stop button names the place and says when it is locked or today\'s', () => {
    const m = walkMapModel(fresh(), CATALOG);
    expect(stopHtml(m.stops.find((s) => s.id === 'farm'))).toContain(phrase('wwm.locked'));
    expect(stopHtml(m.stops.find((s) => s.id === 'park'))).toContain(phrase('wwm.today'));
  });
  it('the bar has the List button, and Whole map only when there is a picture', () => {
    expect(barHtml({ listOpen: false, whole: false, hasScene: false })).not.toContain('data-wwm-whole');
    const b = barHtml({ listOpen: false, whole: false, hasScene: true });
    expect(b).toContain('data-wwm-list');
    expect(b).toContain('data-wwm-whole');
  });
  it('every line is short, plain, and the same in the everyday word set', () => {
    const say = () => Object.fromEntries(Object.keys(LINES).map((id) => [id, phrase(id, 3)]));
    const on = say();
    for (const [id, t] of Object.entries(on)) { expect(typeof t, id).toBe('string'); expect(t.length, id).toBeLessThanOrEqual(90); expect(t, id).not.toMatch(/undefined|NaN|\[object/); }
    withOffWords(() => { const off = say(); expect(off).toEqual(on); expect(bannedLeaks(off)).toEqual([]); });
  });
  it('every line is used by the chunk', () => {
    const src = globSync('src/worldwalk/*.js').filter((f) => !f.endsWith('words.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(Object.keys(LINES).filter((id) => !src.includes(`'${id}'`))).toEqual([]);
  });
});

describe('the door', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('is the default map', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    expect(walkMapOn('', memoryStorage())).toBe(true);
    expect(walkMapOn('?x=1', memoryStorage())).toBe(true);
  });
  it('?map=old turns it off, and it stays off on later visits', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const store = memoryStorage();
    expect(walkMapOn('?map=old', store)).toBe(false);
    expect(walkMapOn('', store)).toBe(false);
    expect(createSettings(store).get('walkMap')).toBe(false);
  });
  it('a stored false that nobody chose (the old default, saved with some other setting) does not keep the flat map', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const store = memoryStorage();
    store.setItem('whisker-walk-settings', JSON.stringify({ volume: 0.3, walkMap: false }));
    expect(walkMapOn('', store)).toBe(true);
    createSettings(store).set('volume', 0.5);
    expect(walkMapOn('', store)).toBe(true);
  });
  it('the Settings switch off is kept through a reload and later changes', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const store = memoryStorage();
    createSettings(store).set('walkMap', false);
    createSettings(store).set('volume', 0.5);
    expect(walkMapOn('', store)).toBe(false);
  });
  it('follows the setting, read each time it is asked', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const store = memoryStorage(); const settings = createSettings(store);
    expect(walkMapOn('', store, settings)).toBe(true);
    settings.set('walkMap', false);
    expect(walkMapOn('', store, settings)).toBe(false);
    settings.set('walkMap', true);
    expect(walkMapOn('', store, settings)).toBe(true);
    settings.set('walkMap', false);
    expect(walkMapOn('', store, settings)).toBe(false);
  });
  it('?map=new and ?map=old write the setting and it is remembered', () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const store = memoryStorage();
    expect(walkMapOn('?map=new', store)).toBe(true);
    expect(createSettings(store).get('walkMap')).toBe(true);
    expect(walkMapOn('', store)).toBe(true);
    expect(walkMapOn('?a=1&map=old', store)).toBe(false);
    expect(walkMapOn('', store)).toBe(false);
  });
  it("carries the old 'ww-map' key over once, then removes it", () => {
    vi.stubGlobal('WebGLRenderingContext', class {});
    const a = memoryStorage(); a.setItem('ww-map', 'new');
    expect(walkMapOn('', a)).toBe(true);
    expect(a.getItem('ww-map')).toBe(null);
    const b = memoryStorage(); b.setItem('ww-map', 'old');
    expect(walkMapOn('', b)).toBe(false);
    expect(b.getItem('ww-map')).toBe(null);
  });
  it('keeps the pannable map where there is no WebGL to draw the walk', () => {
    vi.stubGlobal('WebGLRenderingContext', undefined);
    const s = memoryStorage(); createSettings(s).set('walkMap', true);
    expect(walkMapOn('', s)).toBe(false);
    expect(walkMapOn('?map=new', memoryStorage())).toBe(false);
  });
  it('the keeper loads the chunk on the first look, mounts nothing where there is no frame, and has no layers before a map exists', async () => {
    const mounted = [];
    const door = createWalkMapDoor({ root: { querySelector: () => { mounted.push('asked'); return null; } }, getState: () => fresh(), getIsTouch: () => false, reduced: () => false, live: () => true });
    expect(door.depth()).toBe(0);
    expect(door.back()).toBe(false);
    door.drop(false); // (nothing to let go)
    door.mount();
    await vi.waitFor(() => expect(mounted).toEqual(['asked']), { timeout: 8000 }); // it looked for the frame, found none
    expect(door.depth()).toBe(0);
    expect(door.html).toBe('🗺️');
  });
  it('is a lazy chunk: only the door imports it, and only with import()', () => {
    const hits = globSync('src/**/*.js').filter((f) => !f.startsWith('src/worldwalk/')).filter((f) => /^[^/\n]*(from|import\()\s*'[^']*worldwalk\//m.test(readFileSync(f, 'utf8')));
    expect(hits.map((f) => f.split('\\').join('/')).sort()).toEqual(['src/tour/view/index.js', 'src/ui/walkmaphook.js']); // (the World Tour's balloon view borrows the landscape through it)
    expect(readFileSync('src/tour/view/index.js', 'utf8')).toMatch(/import\('\.\.\/\.\.\/worldwalk\/index\.js'\)/);
    expect(readFileSync('src/tour/view/index.js', 'utf8')).not.toMatch(/^import .*worldwalk/m);
    expect(readFileSync('src/ui/walkmaphook.js', 'utf8')).toMatch(/import\('\.\.\/worldwalk\/index\.js'\)/);
    expect(readFileSync('src/ui/walkmaphook.js', 'utf8')).not.toMatch(/^import .*worldwalk/m);
  });
});

describe('opening the map', () => {
  it('shows no card on open: the cat stands at the last place and the roads are clear; a card comes only from arriving or a tap', () => {
    const src = readFileSync('src/worldwalk/index.js', 'utf8');
    const attach = src.slice(src.indexOf('attach(/** @type {Element} */ host)'), src.indexOf('/** The sheet was drawn over'));
    expect(attach.length).toBeGreaterThan(200);
    expect(attach).not.toMatch(/showCard\(/);
    expect(src.match(/showCard\(/g)?.length).toBe(3); // the definition, arrival, a visit (a tap on a place or a list row)
  });
});

describe('the map for a keyboard, a screen reader and reduced motion (docs/a11y-audit.md, row 13)', () => {
  it('the whole-map button says its state in its name, not also with aria-pressed (a name that changes plus "pressed" reads twice)', () => {
    for (const whole of [false, true]) expect(barHtml({ listOpen: false, whole, hasScene: true })).not.toContain('aria-pressed');
    expect(barHtml({ listOpen: true, whole: false, hasScene: true })).toContain('aria-expanded="true"');
  });
  it('a button whose only text is hidden from a screen reader has no name (the check below can fail)', () => {
    for (const bare of ['<button><span aria-hidden="true">🐾</span></button>', '<button> <span class="x" aria-hidden="true"><b>Park</b></span> </button>']) expect(spokenName(bare)).toBe('');
    expect(spokenName('<button><span aria-hidden="true">🐾</span><span>Park</span></button>')).toBe('Park');
    expect(spokenName('<button aria-label="Close"><span aria-hidden="true">✕</span></button>')).toBe('Close');
  });
  it('every button the map draws has a name a screen reader can say', () => {
    const m = walkMapModel(rich(), CATALOG);
    const html = [...m.stops.map(stopHtml), barHtml({ listOpen: false, whole: false, hasScene: true, back: true }), cardHtml(m, rich(), 'park'), listHtml(m)].join('');
    const buttons = [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)];
    expect(buttons.length).toBeGreaterThan(20);
    for (const b of buttons) {
      expect(spokenName(b[0]), b[0].slice(0, 80)).not.toBe('');
    }
  });
  it('the picture is hidden from a screen reader (the place buttons and the list are the map), and a gate is gone at once under reduced motion', () => {
    expect(readSource('src/worldwalk/card.js')).toMatch(/\.wwm-canvas'\)\?\.setAttribute\('aria-hidden', 'true'\)/);
    expect(readSource('src/worldwalk/scene.js')).toMatch(/const fadeAt = reduced \? -GATE_FADE_S : GATE_OPEN_S;/);
  });
  it('closing a card gives focus back to its place without walking her there again (a mark the focusin hop skips)', () => {
    expect(readSource('src/worldwalk/input.js')).toMatch(/if \(t\.hasAttribute\('data-quiet'\)\) return;/);
    expect(readSource('src/worldwalk/card.js')).toMatch(/setAttribute\('data-quiet', ''\);[\s\S]{0,80}focusOn\(el\);[\s\S]{0,80}removeAttribute\('data-quiet'\)/);
    expect(readSource('src/worldwalk/index.js')).toMatch(/back = cards\?\.returnFocus\([\s\S]{0,200}back\?\.\(\);/);
  });
  it('a Tab or pad hop onto a place leaves the focus there: its card is up at once and must not pull the focus off the places', () => {
    expect(readSource('src/worldwalk/input.js')).toMatch(/if \(padded \|\| visible\) visit\([^;]*, true\);/);
    expect(readSource('src/worldwalk/index.js')).toMatch(/showCard\(id, hop\);/);
  });
});

describe('the locked-place look trial (?maplocks=)', () => {
  const m = walkMapModel(rich(), CATALOG);
  const shut = m.stops.filter((s) => !s.open), next = m.stops.find((s) => s.upNext);
  const here = { x: m.stops.find((s) => s.selected).x, z: m.stops.find((s) => s.selected).z };
  it('all (the default) is today\'s output, byte for byte', () => {
    const park = m.stops.find((s) => s.id === 'park');
    expect(stopHtml(park)).toBe('<button type="button" class="wwm-stop here" data-wwm-stop="park" aria-label="'
      + `${park.name}. ${phrase('wwm.today')}"><span class="wwm-pin" aria-hidden="true" style="--wwm-flag:${park.color}">🐾</span><span class="wwm-name" aria-hidden="true">${park.name}</span></button>`);
    for (const s of m.stops) expect(lockedStopHtml(s, 'all', shownLocks(m, 'all', here.x, here.z))).toBe(stopHtml(s));
    expect(stopHtml(shut[0])).toContain('🔒');
    expect(stopHtml(shut[0])).toContain(shut[0].name);
  });
  it('next names only the next place; the other shut ones say Locked on the map but keep their name for a screen reader', () => {
    expect(next).toBeTruthy(); // (the model marks the one place markNext picked; with paws to spare it can be a free, open one)
    const upNext = { ...shut[0], upNext: true };
    expect(lockedStopHtml(upNext, 'next')).toBe(stopHtml(upNext));
    const other = shut.find((s) => !s.upNext);
    const html = lockedStopHtml(other, 'next');
    expect(html).toContain(`<span class="wwm-name" aria-hidden="true">${phrase('wwm.locked')}</span>`);
    expect(html).toContain(`aria-label="${other.name}. ${phrase('wwm.locked')}"`);
    expect(html).toContain('🔒');
    for (const s of m.stops.filter((x) => x.open)) expect(lockedStopHtml(s, 'next')).toBe(stopHtml(s));
  });
  it('hidden draws a shut place only near the cat, and never hides an open one', () => {
    const far = shut.find((s) => Math.hypot(s.x - here.x, s.z - here.z) > LOCK_NEAR);
    expect(far).toBeTruthy();
    const shown = shownLocks(m, 'hidden', here.x, here.z);
    expect(shown.has(far.id)).toBe(false);
    expect(lockedStopHtml(far, 'hidden', shown)).toBe('');
    const set = shownLocks(m, 'hidden', far.x, far.z);
    expect(set.has(far.id)).toBe(true);
    expect(lockedStopHtml(far, 'hidden', set)).toBe(stopHtml(far));
    for (const s of m.stops.filter((x) => x.open)) expect(lockedStopHtml(s, 'hidden', shown)).toBe(stopHtml(s));
    expect(shownLocks(m, 'all', here.x, here.z).size).toBe(shut.length);
  });
  it('the list stays honest in every look: every place, shut ones with a lock', () => {
    const html = listHtml(m);
    for (const s of m.stops) expect(html).toContain(escapeHtml(s.name));
    expect(html.match(/🔒/g).length).toBe(shut.length);
  });
  it('the address reads into a per-device setting; anything else is all', () => {
    const settings = createSettings(memoryStorage());
    expect(walkMapLocks('', settings)).toBe('all');
    expect(walkMapLocks('?maplocks=next', settings)).toBe('next');
    expect(walkMapLocks('', settings)).toBe('next');
    expect(walkMapLocks('?a=1&maplocks=hidden', settings)).toBe('hidden');
    expect(walkMapLocks('?maplocks=bogus', settings)).toBe('hidden');
    expect(walkMapLocks('?maplocks=all', settings)).toBe('all');
    settings.set('mapLocks', 'nonsense');
    expect(settings.get('mapLocks')).toBe('all');
  });
  it('the map on screen draws a far shut place, and its gate, once the cat is near it (hidden)', async () => {
    const el = () => {
      const parts = new Map();
      return {
        innerHTML: '', textContent: '', className: '', childElementCount: 0, classList: { add() {}, toggle() {} }, setAttribute() {}, remove() {}, prepend() {},
        querySelector(sel) { if (!parts.has(sel)) parts.set(sel, el()); return parts.get(sel); },
        querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ width: 800, height: 600 }),
      };
    };
    let root = null, frame = null;
    const gates = [];
    const scene = {
      canvas: { addEventListener() {}, remove() {} }, cam: { panned: false, pan: { x: 0, z: 0 }, setReduced() {} }, camera: { updateMatrixWorld() {} },
      setModel() {}, resize() {}, putCat() {}, follow() {}, step: () => false, render() {}, anchor: () => null, project: () => null,
      showGatesOf: (ids) => gates.push(ids), dispose() {},
    };
    const map = createWalkMap({
      state: rich(), catalog: CATALOG, locks: () => 'hidden', createScene: () => scene, features: { loaders: [] }, cards: async () => cards,
      raf: (cb) => { frame = cb; return 1; }, caf() {}, doc: { createElement: () => (root = el()), addEventListener() {}, removeEventListener() {} },
    });
    map.attach({ replaceChildren() {} });
    await new Promise((r) => setTimeout(r, 0)); // (the trial's chunk)
    const far = map.model.stops.filter((s) => !s.open).find((s) => Math.hypot(s.x - map.walker.x, s.z - map.walker.z) > LOCK_NEAR);
    const drawn = () => root.querySelector('.wwm-stops').innerHTML.includes(`data-wwm-stop="${far.id}"`);
    frame(16);
    expect(drawn()).toBe(false);
    expect(gates.at(-1).has(far.id)).toBe(false);
    Object.defineProperties(map.walker, { x: { get: () => far.x }, z: { get: () => far.z } });
    frame(32);
    expect(drawn()).toBe(true);
    expect(gates.at(-1).has(far.id)).toBe(true);
    map.dispose();
  });
  describe('the hidden trial keeps the focus and allocates nothing', () => {
    afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); }); // (a failed expect leaves no spy or stub behind)
    /** A fake page: the stops' innerHTML is parsed into buttons, focus() sets activeElement, and the root has the focusin listener.
     * As on the real page, a new flag is hidden (worldwalk.css) until it is placed, and a hidden one cannot be focused. */
    const page = () => {
      const listeners = {}, attrs = new Set();
      const doc = { activeElement: null, body: { classList: { contains: (c) => c === 'pad-focus' } }, addEventListener() {}, removeEventListener() {} };
      const button = (id) => ({ id, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, focus() { if (this.style.visibility !== 'visible') return; doc.activeElement = this; let stopped = false; const ev = { target: this, stopPropagation() { stopped = true; } }; for (const f of stops.hear) f(ev); if (!stopped) listeners.focusin?.(ev); }, closest() { return this; }, getAttribute: (n) => (n === 'data-wwm-stop' ? id : null), hasAttribute: (n) => false, matches: () => true, setAttribute() {}, querySelector: () => null });
      const stops = { _html: '', buttons: [], hear: new Set(), childElementCount: 0, querySelectorAll: () => stops.buttons, addEventListener(t, f) { stops.hear.add(f); }, removeEventListener(t, f) { stops.hear.delete(f); } };
      Object.defineProperty(stops, 'innerHTML', { get: () => stops._html, set(h) { stops._html = h; doc.activeElement = null; stops.buttons = [...h.matchAll(/data-wwm-stop="([^"]+)"/g)].map((m) => button(m[1])); stops.childElementCount = stops.buttons.length; } });
      stops.querySelector = (sel) => stops.buttons.find((b) => sel.includes(`"${b.id}"`)) ?? null;
      const el = () => ({ innerHTML: '', textContent: '', className: '', childElementCount: 0, classList: { add() {}, toggle() {} }, setAttribute() {}, remove() {}, prepend() {}, querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ width: 800, height: 600 }) });
      const root = { ...el(), setAttribute: (n) => attrs.add(n), removeAttribute: (n) => attrs.delete(n), hasAttribute: (n) => attrs.has(n), addEventListener: (t, f) => { listeners[t] = f; },
        querySelector: (sel) => (sel === '.wwm-stops' ? stops : el()) };
      doc.createElement = () => root;
      return { doc, stops };
    };
    const open = async (lockMode, deliver = async () => cards) => {
      if (!globalThis.CSS) vi.stubGlobal('CSS', { escape: (/** @type {string} */ s) => s }); // (node has none)
      const p = page();
      let frame = null;
      const gates = [];
      const scene = { canvas: { addEventListener() {}, remove() {} }, cam: { panned: false, pan: { x: 0, z: 0 }, setReduced() {}, backToCat() {} }, camera: { updateMatrixWorld() {} }, setModel() {}, resize() {}, putCat() {}, follow() {}, step: () => false, render() {}, anchor: () => null, project: () => ({ x: 10, y: 10 }), showGatesOf: (ids) => gates.push(ids), dispose() {} };
      const map = createWalkMap({ state: rich(), catalog: CATALOG, locks: () => lockMode, createScene: () => scene, features: { loaders: [] }, cards: deliver, raf: (cb) => { frame = cb; return 1; }, caf() {}, doc: p.doc });
      map.attach({ replaceChildren() {} });
      await new Promise((r) => setTimeout(r, 0));
      let ms = 0;
      const tick = () => frame((ms += 50)); // (one clock, so no frame goes back in time)
      tick(); // (the first picture places the flags the card chunk drew)
      return { ...p, map, gates, frame: tick };
    };
    const dist = (map, s) => Math.hypot(s.x - map.walker.x, s.z - map.walker.z);
    const stopOf = (map, id) => map.model.stops.find((s) => s.id === id);
    const flag = (t, id) => t.stops.buttons.find((b) => b.id === id);
    const stand = (map, x, z) => Object.defineProperties(map.walker, { x: { configurable: true, get: () => x }, z: { configurable: true, get: () => z } });
    /** Frames until she stops; says how far from `s` she got and whether the focus was ever off its flag. */
    const walkOut = (t, s) => {
      let far = 0, lost = false;
      for (let i = 0; i < 2000 && (i < 2 || t.map.walker.moving); i++) {
        t.frame();
        far = Math.max(far, dist(t.map, s));
        if (t.doc.activeElement?.id !== s.id) lost = true;
      }
      return { far, lost };
    };
    for (const [id, from] of [['seaside', null], ['lighthouse', 'seaside#gate']]) {
      it(`a focused flag stays while the road to it winds out of range (${id})`, async () => {
        const t = await open('hidden');
        const s = stopOf(t.map, id);
        if (from) { // (she is there already, by the walker's own trip)
          t.map.visit('seaside');
          for (let i = 0; i < 2000 && (i < 2 || t.map.walker.moving); i++) t.frame();
          expect(t.map.walker.pos.node).toBe(from);
        }
        flag(t, id).focus(); // (the pad's hop: she walks there)
        expect(t.doc.activeElement?.id).toBe(id);
        const { far, lost } = walkOut(t, s);
        expect(far).toBeGreaterThan(LOCK_NEAR);
        expect(lost).toBe(false);
        t.map.dispose();
      });
    }
    it('a focused flag stays when she is walked away from it, and goes with its gate once the focus leaves', async () => {
      const t = await open('hidden');
      const s = stopOf(t.map, 'gorge');
      stand(t.map, s.x, s.z);
      t.frame(16);
      flag(t, s.id).focus();
      stand(t.map, s.x + LOCK_NEAR + 5, s.z);
      t.frame(32);
      expect(t.doc.activeElement?.id).toBe(s.id);
      expect(t.gates.at(-1).has(s.id)).toBe(true);
      t.doc.activeElement = null;
      t.frame(48);
      expect(flag(t, s.id)).toBeUndefined();
      expect(t.gates.at(-1).has(s.id)).toBe(false);
      t.map.dispose();
    });
    for (const mode of ['hidden', 'next', 'all']) {
      it(`a flag focused before the card chunk lands keeps the focus (${mode})`, async () => {
        let land;
        const t = await open(mode, () => new Promise((r) => { land = r; }));
        const id = t.map.model.stops.filter((s) => !s.open).sort((a, b) => dist(t.map, b) - dist(t.map, a))[0].id;
        flag(t, id).focus();
        const was = t.doc.activeElement, walk = vi.spyOn(t.map.walker, 'walk');
        expect(was?.id).toBe(id);
        land(cards);
        await new Promise((r) => setTimeout(r, 0));
        expect(t.doc.activeElement?.id).toBe(id);
        expect(t.doc.activeElement === was).toBe(mode === 'all'); // (only a trial look draws new flags)
        expect(walk).not.toHaveBeenCalled();
        t.map.dispose();
      });
    }
    const nearOf = (map) => map.model.stops.filter((s) => !s.open).find((s) => Math.hypot(s.x - map.walker.x, s.z - map.walker.z) > LOCK_NEAR);
    it('the focused place keeps the focus when a shut place comes into view, and the cat is not sent again', async () => {
      const t = await open('hidden');
      const shut = nearOf(t.map);
      t.frame(16);
      const focusId = t.map.model.stops.find((s) => s.open).id;
      const walk = vi.spyOn(t.map.walker, 'walk');
      t.stops.buttons.find((b) => b.id === focusId).focus();
      walk.mockClear();
      const was = t.doc.activeElement;
      Object.defineProperties(t.map.walker, { x: { get: () => shut.x }, z: { get: () => shut.z } });
      t.frame(32);
      expect(t.stops.innerHTML).toContain(`data-wwm-stop="${shut.id}"`);
      expect(t.doc.activeElement).not.toBe(was); // (a new button)
      expect(t.doc.activeElement.id).toBe(focusId);
      expect(walk).not.toHaveBeenCalled();
      t.map.dispose();
    });
    it('without the trial a redraw is not asked of the frame, and the focus is untouched', async () => {
      const t = await open('all');
      const before = t.stops.innerHTML;
      t.frame(16); t.frame(32);
      expect(t.stops.innerHTML).toBe(before);
      t.map.dispose();
    });
    it('locksMoved allocates nothing while nothing moved, and says so when the near set changes', async () => {
      const t = await open('hidden');
      const { map } = t;
      const shut = nearOf(map);
      const at = { x: map.walker.x, z: map.walker.z };
      t.frame(16);
      expect(cards.locksMoved(t.stops, map.model, at)).toBe(false);
      const RealSet = globalThis.Set, join = vi.spyOn(Array.prototype, 'join'), made = [];
      globalThis.Set = new Proxy(RealSet, { construct(...a) { made.push(1); return Reflect.construct(...a); } });
      try { for (let i = 0; i < 500; i++) cards.locksMoved(t.stops, map.model, at); } finally { globalThis.Set = RealSet; }
      expect(made.length).toBe(0);
      expect(join).not.toHaveBeenCalled();
      join.mockRestore();
      expect(cards.locksMoved(t.stops, map.model, { x: shut.x, z: shut.z })).toBe(true);
      map.dispose();
    });
  });
  it('the switch has its editions line and the controller passes it to the map', () => {
    const e = JSON.parse(readFileSync('features/editions.json', 'utf8'));
    const line = e.entries.find((f) => f.id === 'map-locks');
    expect(line.switches).toEqual(['?maplocks']);
  });
});

// The walk-around map's place names (worldwalk.css .wwm-name, the pill behind each name): dark words on a near-opaque cream pill
// (shut places: a grey pill with dark grey words), WCAG AA 4.5:1 over the ground, the sand and the sea (look change: docs/pin-tests.md).
describe('place names read on the walk-around map (worldwalk.css)', () => {
  const css = readSource('src/worldwalk/worldwalk.css');
  const rule = (sel) => {
    const m = css.match(new RegExp(`\\n${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`));
    expect(m, sel).not.toBeNull();
    return m[1];
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lin = (v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const GROUND = [hex('#d4e3b1'), hex('#cbbfa6'), hex('#a9d3e3')]; // the meadow, the sand and the sea a name can sit on
  // the pill's colour over one of those, at its own alpha
  const pillOver = (sel, under) => {
    const [r, g, b, a] = rule(sel).match(/background: rgba\(([^)]+)\)/)[1].split(',').map(Number);
    return [r, g, b].map((v, i) => a * v + (1 - a) * under[i]);
  };
  const wordsOf = (sel) => hex(rule(sel).match(/color: (#[0-9a-f]{6})/)[1]);
  it('the words of a place she can walk to read on the pill over every ground: 4.5:1 or more', () => {
    for (const g of GROUND) expect(ratio(wordsOf('.wwm-name'), pillOver('.wwm-name', g))).toBeGreaterThanOrEqual(4.5);
  });
  it('a shut place keeps its own grey pill, and its words still read on it: 4.5:1 or more', () => {
    for (const g of GROUND) expect(ratio(wordsOf('.wwm-stop.shut .wwm-name'), pillOver('.wwm-stop.shut .wwm-name', g))).toBeGreaterThanOrEqual(4.5);
    expect(rule('.wwm-stop.shut .wwm-name')).not.toEqual(rule('.wwm-name'));
  });
  it('the pill is near-opaque (0.92 or more) and keeps a thin dark edge so it reads on pale ground', () => {
    expect(Number(rule('.wwm-name').match(/background: rgba\([^)]*, ([\d.]+)\)/)[1])).toBeGreaterThanOrEqual(0.92);
    expect(rule('.wwm-name')).toMatch(/box-shadow: 0 0 0 1px rgba\(/);
  });
});

describe('readable on a phone held upright (names.js)', () => {
  const phone = { w: 374, h: 690 };
  const overlap = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
  it('names her open places, the where-next one and the one she points at; the rest are icons', () => {
    expect(tallPhone(phone)).toBe(true);
    for (const v of [{ w: 1000, h: 700 }, { w: 840, h: 370 }, { w: 0, h: 0 }]) expect(tallPhone(v)).toBe(false);
    expect(isNamed({ id: 'a', open: true })).toBe(true);
    expect(isNamed({ id: 'a', next: true })).toBe(true);
    expect(isNamed({ id: 'a' })).toBe(false);
    expect(isNamed({ id: 'a' }, true)).toBe(true);
    expect(nameRank({ id: 'a' }, true)).toBeGreaterThan(nameRank({ id: 'b', selected: true }));
  });
  it('nine names crowded into one strip of land are all placed, on the screen, none over another or a flag', () => {
    const flags = Array.from({ length: 9 }, (_, i) => ({ x: 60 + i * 31, y: 340 + (i % 3) * 30, w: 24, h: 24 }));
    const items = flags.map((f, i) => ({ id: `p${i}`, rank: 1, w: 130, h: 22, x: f.x, below: f.y + 23, above: f.y - 23 }));
    const spots = placeNames(items, flags, phone);
    const boxes = items.map((it) => ({ ...spots.get(it.id), w: it.w, h: it.h }));
    for (const [i, a] of boxes.entries()) {
      expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w / 2).toBeLessThanOrEqual(phone.w);
      for (const b of [...flags, ...boxes.slice(i + 1)]) expect(overlap(a, b)).toBe(false);
    }
  });
  it('where she rests, the flag stands over the cat\'s head; walking on, it goes back', () => {
    const el = () => { const classes = new Set(); return { classes, style: { transform: '' }, classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } }; };
    const rig = new Group(), cat = new Mesh(new BoxGeometry(1, 4, 1));
    cat.position.y = 2; rig.add(cat); rig.position.y = 10;
    const flags = [{ el: el(), s: { id: 'park' }, x: 50, y: 60 }, { el: el(), s: { id: 'docks' }, x: 90, y: 60 }];
    const scene = /** @type {any} */ ({ style: null, catObject: cat, project: (x, z, h) => ({ x, y: 100 - h }) });
    const walker = /** @type {any} */ ({ moving: false, pos: { node: 'park' }, x: 50, z: 0, h: 10 });
    liftOverCat(flags, scene, walker);
    expect(flags.map((f) => f.el.classes.has('over-cat'))).toEqual([true, false]);
    expect(flags[0].y).toBeCloseTo(100 - (10 + 4 + 0.8));
    expect(flags[0].el.style.transform).toContain('-100%');
    liftOverCat(flags, scene, { ...walker, moving: true });
    expect(flags[0].el.classes.has('over-cat')).toBe(false);
  });
  it('a name with nowhere to go is left out, the more important one kept', () => {
    const items = [1, 2].map((rank) => ({ id: `r${rank}`, rank, w: 90, h: 20, x: 50, below: 15, above: 15 }));
    const spots = placeNames(items, [], { w: 100, h: 30 });
    expect(spots.get('r2')).toBeTruthy();
    expect(spots.get('r1')).toBeNull();
  });
});

describe('a place she can open now', () => {
  const m = walkMapModel(rich(), CATALOG);
  const can = m.stops.find((s) => !s.open && s.canOpen && !s.next), shut = m.stops.find((s) => !s.open && !s.canOpen);
  const button = (id) => {
    const pin = { textContent: '' }, attrs = {}, classes = new Set();
    return { pin, attrs, classes, classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) }, getAttribute: () => id, querySelector: () => pin, setAttribute: (k, v) => { attrs[k] = v; } };
  };
  it('is marked apart from a locked one: its own class, an open padlock and words for a screen reader', () => {
    expect(can && shut).toBeTruthy();
    const buttons = [button(can.id), button(shut.id)];
    cards.dressStops({ querySelectorAll: () => buttons }, m, rich(), CATALOG);
    expect(buttons.map((b) => b.classes.has('can'))).toEqual([true, false]);
    expect(buttons.map((b) => b.pin.textContent)).toEqual(['🔓', '🔒']);
    expect(buttons[0].attrs['aria-label']).toContain(phrase('wwm.canopen'));
    expect(buttons[1].attrs['aria-label']).not.toContain(phrase('wwm.canopen'));
    expect(cardHtml(m, rich(), can.id)).toContain('🔓 ');
  });
});

describe('list-first trial (?maplist=first)', () => {
  it('reads only the address, and only "first"', () => {
    expect(walkMapListFirst('')).toBe(false);
    expect(walkMapListFirst('?maplist=first')).toBe(true);
    expect(walkMapListFirst('?map=new&maplist=first')).toBe(true);
    expect(walkMapListFirst('?maplist=no')).toBe(false);
  });
  it('off: the list is today\'s, byte for byte', () => {
    const m = walkMapModel(fresh(), CATALOG);
    expect(listHtml(m, { first: false })).toBe(listHtml(m));
    expect(listHtml(m)).not.toContain('wwm-lastplace');
  });
  it('on: today\'s place is the first row and a big button goes straight back to it, through the same Go button', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const html = listHtml(m, { first: true });
    expect(html).toMatch(/class="wwm-lastplace" data-dr-place="park"/);
    expect(html).toContain(phrase('wwm.lastplace'));
    expect(html.indexOf('wwm-row here')).toBeLessThan(html.indexOf('wwm-row"'));
    expect((html.match(/<li>/g) ?? []).length).toBe(m.stops.length);
  });
  it('the bar calls the list button Map while the list is up, in the trial only', () => {
    expect(barHtml({ listOpen: true, hasScene: true, listFirst: true })).toContain(phrase('wwm.map'));
    expect(barHtml({ listOpen: true, hasScene: true })).toContain(phrase('wwm.list'));
    expect(barHtml({ listOpen: false, hasScene: true, listFirst: true })).toContain(phrase('wwm.list'));
  });
  it('the sheet opens on the list once, when the trial is on', () => {
    expect(readFileSync('src/worldwalk/index.js', 'utf8')).toMatch(/if \(listFirst && !firstShown\) \{ firstShown = true; setList\(true\); \}/);
  });
});
