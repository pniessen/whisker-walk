import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { memoryStorage as memStorage } from './helpers/storage.js';

// Launch A ("Cat, place, go"): the top bar, the Menu and Change place doors,
// the clan moment, Enter-to-start and the Settings Advanced group, driven
// through createHomeBase over a no-DOM stand-in. The WebGL pieces and the
// dressing-room controller are stubbed (its own tests live elsewhere).
vi.mock('../src/thumbnails.js', () => ({ fillFoundThumbs: () => {}, menuThumbnails: () => ({ cats: {}, accessories: {} }) }));
vi.mock('../src/ui/catstage.js', () => ({ createCatStage: () => ({ setVisible() {} }) }));
const dressingMock = vi.hoisted(() => ({ opts: null, ui: { builder: null }, placesArgs: [], closeWardrobe: null }));
vi.mock('../src/ui/dressingroomview.js', () => ({
  createDressingRoom: (opts) => {
    dressingMock.opts = opts;
    dressingMock.ui = { builder: null };
    dressingMock.placesArgs = [];
    dressingMock.closeWardrobe = vi.fn();
    return {
      html: ({ headerHtml, startHtml, extrasHtml, promptHtml }) => `<header>${headerHtml}</header>${extrasHtml ?? ''}${promptHtml ?? ''}${startHtml}`,
      placesHtml: (o) => { dressingMock.placesArgs.push(o); return `<div class="dr-where">${o?.clanLineHtml ?? ''}${o?.denHtml ?? ''}</div>`; },
      closeWardrobe: () => dressingMock.closeWardrobe(),
      afterRender() {}, handleClick() { return false; }, clearPreview() {},
      handleInput() { return false; }, captureFocus() { return null; }, restoreFocus() {}, startAllowed() { return true; },
      get ui() { return dressingMock.ui; },
    };
  },
}));

const { createHomeBase } = await import('../src/ui/homebase.js');
const { createProgression } = await import('../src/progression.js');
const { MOMENT_SEEN_KEY, MOMENT_ATTR } = await import('../src/ui/clanpicker.js');
const { PICK_ATTR } = await import('../src/ui/clanpicker.js');
const { MENU_TILES, SHEET_NAME } = await import('../src/ui/dressingroom.js');
const { SKILLS } = await import('../src/skills.js');
const { readSplash } = await import('../src/splash/store.js');

function fakeEl(doc) {
  const el = {
    ownerDocument: doc, className: '', innerHTML: '', textContent: '', id: '', type: '',
    children: [], listeners: {}, attrs: {}, style: {}, removed: false, classes: new Set(),
    setAttribute(k, v) { el.attrs[k] = v; },
    appendChild(c) { el.children.push(c); c.parent = el; },
    append(...cs) { for (const c of cs) el.appendChild(c); },
    addEventListener(t, f) { el.listeners[t] = f; },
    remove() { el.removed = true; if (el.parent) el.parent.children = el.parent.children.filter((c) => c !== el); },
    querySelector() { return null; },
    focus() {},
    after(c) { doc.body.appendChild(c); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, bottom: 200 }; },
  };
  el.classList = {
    add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c), contains: (c) => el.classes.has(c),
  };
  return el;
}
function fakeDocument() {
  const doc = { defaultView: { innerWidth: 375, innerHeight: 812 } };
  doc.createElement = () => fakeEl(doc);
  doc.docListeners = [];
  doc.addEventListener = (t, f, o) => { doc.docListeners.push({ t, f, o }); };
  doc.removeEventListener = (t, f) => { doc.docListeners = doc.docListeners.filter((l) => !(l.t === t && l.f === f)); };
  doc.body = fakeEl(doc);
  doc.root = fakeEl(doc);
  doc.root.classList.add('hidden');
  doc.getElementById = (id) => (id === 'homebase' ? doc.root : null);
  return doc;
}

let doc;
let store;
beforeEach(() => {
  vi.useFakeTimers();
  doc = fakeDocument();
  globalThis.document = doc;
  // this device's memory of the clan moment (node may ship its own localStorage)
  store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, writable: true,
    value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  });
});
afterEach(() => {
  vi.useRealTimers();
  delete globalThis.document;
  delete globalThis.localStorage;
});

const settings = { get: () => null, set() {}, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
const OPEN_ROOMS = { available: true, getState: () => null, onChange() {} };
const IN_ROOM = { available: true, getState: () => ({ roster: [{ id: 'a' }, { id: 'b' }] }), onChange() {} };

function setup({ rooms = null, sync = null, colonySync = null, onVisitDen = () => {}, onOpenDen, state, getIsTouch } = {}) {
  const progression = createProgression(memStorage());
  if (state) state(progression.state);
  const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms, sync, cloud: null, settings, onSettingsChange: () => {}, onVisitDen, onOpenDen, colonySync, myId: 'me', toast: () => {}, getIsTouch });
  hb.show();
  return { progression, hb };
}
const openSheet = (id) => dressingMock.opts.onOpenSheet(id);
const html = () => doc.root.innerHTML;
const moment = () => doc.body.children.find((c) => c.id === 'clan-moment');
const celebration = () => doc.body.children.find((c) => String(c.className).startsWith('visit-cel'));
const tapCel = (el, vc) => el.listeners.click({ target: { closest: () => ({ dataset: { vc } }) } });
const clickRoot = (sels) => doc.root.listeners.click({ target: { id: '', dataset: {}, closest: (sel) => (sels[sel] ?? null) } });
const PLAIN = { milestone: null, visits: 2 };
// a Clan save whose Woods just opened, with no pick of her own
const woodsOpened = (st) => { st.walks.neighborhood = 2; };

describe('Skills opened from the home screen’s stats card', () => {
  it('goes back to the cat, and puts focus on the card’s own button', () => {
    setup();
    const button = { focus: vi.fn() };
    const card = { focus: vi.fn(), querySelector: (sel) => (sel === '.cs-open' ? button : null) };
    openSheet('skills');
    expect(html()).toContain('data-sheet="skills"');
    expect(html()).toContain('← Back to my cat');
    doc.root.querySelector = (sel) => (sel === '[data-dr-sheet="skills"]' ? card : null);
    openSheet(null); // what its Back does
    expect(html()).not.toContain('data-sheet=');
    expect(button.focus).toHaveBeenCalled();
    expect(card.focus).not.toHaveBeenCalled();
  });
});

describe('getting a place ready', () => {
  it('Explore reads "Getting ready…" and is disabled while the flag is on, and Explore again when off', () => {
    const { hb } = setup();
    expect(html()).not.toContain('Getting ready');
    hb.setGettingReady(true);
    expect(html()).toMatch(/<button id="btn-start" class="primary" disabled>Getting ready…<\/button>/);
    hb.show(); // coming home keeps it: the walk lifecycle clears it
    expect(html()).toContain('Getting ready…');
    hb.setGettingReady(false);
    expect(html()).not.toContain('Getting ready');
    expect(html()).toMatch(/<button id="btn-start" class="primary">Explore/);
  });
});

describe('the top bar', () => {
  it('has the points pill and a Menu door, and no edition switch, no rank pill and no visit pill (owner, 2026-12-08)', () => {
    const { progression } = setup({ state: (st) => { st.points = 42; st.visits = 23; } });
    const h = html();
    expect(h).toMatch(/<div class="hb-pill hb-points" role="img" aria-label="42 paw points">/);
    expect(h).not.toContain('hb-rank');
    expect(h).not.toContain('dr-visit');
    expect(h).not.toContain('Visit 23');
    expect(h).toMatch(/<button class="hb-menu-btn" data-dr-sheet="menu" aria-label="Menu">/);
    expect(h).not.toContain('data-edition-toggle');
    expect(progression.state.points).toBe(42);
  });
  it('the pills come in order: points, then the Menu door', () => {
    setup({ state: (st) => { st.visits = 23; } });
    const h = html();
    const order = ['hb-points', 'hb-menu-btn'].map((c) => h.indexOf(c));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it('the home screen is the cat: no sheet is open and Start is handed to the dressing room', () => {
    setup();
    expect(html()).not.toContain('data-sheet=');
    expect(html().match(/id="btn-start"/g)).toHaveLength(1);
  });
});

describe('the Menu', () => {
  it('shows the kid tiles, the stats line, Sound & controls and the For grown-ups door, with only Menu\'s doors available', () => {
    setup({ rooms: OPEN_ROOMS, sync: { available: true } });
    openSheet('menu');
    const h = html();
    expect(h).toContain('data-sheet="menu"');
    for (const id of MENU_TILES) expect(h).toContain(`<button class="hb-tile" data-dr-sheet="${id}">`);
    expect(h.match(/class="hb-tile"/g)).toHaveLength(MENU_TILES.length);
    expect(h).toContain('class="hb-menu-stats"');
    expect(h).toContain('<button class="hb-row" data-dr-sheet="controls">');
    // no For grown-ups door any more (owner, 2026-12-07): the grown-ups' rows are under Settings > Advanced settings
    expect(h).not.toContain('data-dr-sheet="grownups"');
    for (const id of ['settings', 'code']) expect(h).not.toContain(`data-dr-sheet="${id}"`);
    // Friends folded into Play together and the Journal
    expect(h).not.toContain('data-dr-sheet="social"');
    expect(h).not.toContain('Friends');
    expect(SHEET_NAME.together).toBe('Play together');
  });
  it('leaves out the tiles that are not available (no multiplayer: no Play together; no cloud: no My cat)', () => {
    setup();
    openSheet('menu');
    const h = html();
    expect(h).not.toContain('data-dr-sheet="together"');
    expect(h).not.toContain('data-dr-sheet="sync"');
    expect(h.match(/class="hb-tile"/g)).toHaveLength(MENU_TILES.length - 2);
    for (const id of ['colony', 'journal', 'album', 'skills', 'controls']) expect(h).toContain(`data-dr-sheet="${id}"`);
  });
  it('has a My den tile after Skills that says go now, and a tap visits the den', () => {
    const onVisitDen = vi.fn();
    setup({ rooms: OPEN_ROOMS, onVisitDen });
    openSheet('menu');
    const h = html();
    const den = '<button class="hb-tile hb-tile-den" id="btn-visit-den" type="button"><span class="hb-tile-icon" aria-hidden="true">🏠</span><span class="hb-tile-name">My den</span><small>go now</small></button>';
    expect(h).toContain(den);
    expect(h.indexOf(den)).toBeGreaterThan(h.indexOf('data-dr-sheet="skills"'));
    expect(h.indexOf(den)).toBeLessThan(h.indexOf('data-dr-sheet="controls"'));
    clickRoot({ '#btn-visit-den': {} });
    expect(onVisitDen).toHaveBeenCalledTimes(1);
  });
  it('has no den tile in a room (the den never joins a room walk)', () => {
    setup({ rooms: IN_ROOM });
    openSheet('menu');
    expect(html()).not.toContain('btn-visit-den');
    expect(html()).toContain('data-dr-sheet="together"');
  });
  it('the Skills tile says how many are earned', () => {
    setup();
    openSheet('menu');
    expect(html()).toContain(`3 of ${SKILLS.length} earned`); // the tabby is born with Spring Paws, Twitchy Nose and Whisker Sense
  });
  it('is a door: Back to my cat, no Start dock', () => {
    setup();
    openSheet('menu');
    const h = html();
    expect(h).toContain('hb-sheet hb-door');
    expect(h).toContain('← Back to my cat');
    expect(h).not.toContain('id="btn-start"');
    expect(h).not.toContain('hb-sheet-dock');
  });
  it('sheets opened from the Menu say Back to the menu and go back to it; content sheets keep Start', () => {
    setup();
    openSheet('menu');
    openSheet('skills');
    let h = html();
    expect(h).toContain('data-sheet="skills"');
    expect(h).toContain('← Back to the menu');
    expect(h).not.toContain('← Back to my cat');
    expect(h).toContain('id="btn-start"');
    expect(h).toContain('hb-sheet-dock');
    clickRoot({ '#hb-back': {} });
    expect(html()).toContain('data-sheet="menu"');
    // and from the menu again, to For grown-ups as well
    openSheet('grownups');
    expect(html()).toContain('← Back to the menu');
  });
  it('a sheet opened from the Menu has a cat-face Home at the right of the Back row, which goes to the cat', () => {
    setup();
    openSheet('menu');
    openSheet('journal');
    const h = html();
    const row = '<div class="hb-sheet-head"><button id="hb-back" class="hb-back">← Back to the menu</button>'
      + '<button id="hb-home" class="hb-home" type="button" aria-label="Back to my cat"><span aria-hidden="true">🐱</span></button></div>';
    expect(h).toContain(row);
    clickRoot({ '#hb-home': {} });
    expect(html()).not.toContain('data-sheet=');
  });
  it('no Home button where Back already goes home (the Menu, Change place, a sheet opened directly)', () => {
    setup();
    for (const id of ['menu', 'places', 'settings']) {
      openSheet(null);
      openSheet(id);
      expect(html()).toContain('← Back to my cat');
      expect(html()).not.toContain('id="hb-home"');
    }
  });
  it('the Home button is at least 44px', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    const rule = css.slice(css.indexOf('.hb-sheet .hb-home {'), css.indexOf('}', css.indexOf('.hb-sheet .hb-home {')));
    expect(rule).toMatch(/width: 48px; height: 48px;/);
  });
  it('a sheet opened directly (not from the Menu) goes back to the cat', () => {
    setup();
    openSheet('settings');
    expect(html()).toContain('← Back to my cat');
    clickRoot({ '#hb-back': {} });
    expect(html()).not.toContain('data-sheet=');
  });
  it('Back from the Menu goes to the cat', () => {
    setup();
    openSheet('menu');
    clickRoot({ '#hb-back': {} });
    expect(html()).not.toContain('data-sheet=');
  });
  it('coming home from a walk lands on the cat, not the Menu', () => {
    const { hb } = setup();
    openSheet('menu');
    hb.hide();
    hb.show();
    expect(html()).not.toContain('data-sheet=');
  });
});

describe('Change place (the places sheet)', () => {
  it('hands the dressing room the clan line, and has no den card (the den is a Menu tile)', () => {
    setup();
    openSheet('places');
    const h = html();
    expect(h).toContain('data-sheet="places"');
    expect(h).toContain('Change place');
    expect(h).not.toContain('id="btn-visit-den"');
    expect(h).not.toContain('My den');
    expect(dressingMock.placesArgs.at(-1).denHtml).toBeUndefined();
    expect(h).toContain('hb-door');
    expect(h).toContain('← Back to my cat');
    expect(h).not.toContain('id="btn-start"');
  });
  // The map screen is Back, the title and the map: Day / Dusk and her clan's
  // line are in Settings (owner, 2026-12-10).
  it('has no Day / Dusk switch and no clan line, only the title in the Back row', () => {
    setup({ state: (st) => { woodsOpened(st); st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    openSheet('places');
    const h = html();
    expect(h).toMatch(/<div class="hb-sheet-head"><button id="hb-back" class="hb-back">[^<]*<\/button><h2 id="hb-places-title">Change place<\/h2><\/div>/);
    expect(h).not.toContain('dusk-toggle');
    expect(h).not.toContain('hb-dusk');
    expect(h).not.toContain('hb-pick');
    expect(h).not.toContain(MOMENT_ATTR);
    expect(dressingMock.placesArgs.at(-1).clanLineHtml).toBeUndefined();
  });
  it('Settings, before a pick: no clan line while the Woods is closed; a Choose button once it is open', () => {
    setup();
    openSheet('controls');
    expect(html()).not.toContain(MOMENT_ATTR);
    setup({ state: woodsOpened });
    openSheet('controls');
    expect(html()).toContain('class="hb-pick-choose"');
    expect(html()).toContain(MOMENT_ATTR);
  });
  it('Settings, after a pick: the clan line says who she is, and is the door to change it', () => {
    setup({ state: (st) => { st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    openSheet('controls');
    expect(html()).toContain('<button type="button" class="hb-pick-line"');
    expect(html()).toContain(MOMENT_ATTR);
  });
  it('closing the cards opened from Settings puts focus back on its row, not on Start', () => {
    setup({ state: (st) => { st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    openSheet('controls');
    const row = { focus: vi.fn() };
    const start = { focus: vi.fn() };
    doc.root.querySelector = (sel) => (sel === `[${MOMENT_ATTR}]` ? row : sel === '#btn-start' ? start : null);
    clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(row.focus).toHaveBeenCalled();
    expect(start.focus).not.toHaveBeenCalled();
  });
  it('a place she cannot open answers the tap: one line says what is missing, and the card wobbles', () => {
    const toast = vi.fn();
    const progression = createProgression(memStorage());
    progression.state.points = 21;
    progression.state.walks.neighborhood = 2;
    createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast }).show();
    openSheet('places');
    const card = fakeEl(doc);
    doc.root.querySelectorAll = (sel) => (sel === '[data-dr-place="park"]' ? [card] : []);
    dressingMock.opts.onPlaced('park', false);
    expect(toast).toHaveBeenCalledWith('29 more 🐾 to go');
    dressingMock.opts.onChange(); // the render the tap causes
    expect(card.classList.contains('nudge')).toBe(true);
    expect(html()).toContain('data-sheet="places"');
    // a gated one says what it waits for
    progression.state.walks.neighborhood = 0;
    dressingMock.opts.onPlaced('park', false);
    expect(toast).toHaveBeenLastCalledWith(expect.stringMatching(/^opens after you explore .+ · 0\/2$/));
  });
  it('no wobble when she asked for reduced motion (the line still comes)', () => {
    const toast = vi.fn();
    const progression = createProgression(memStorage());
    const calm = { ...settings, all: () => ({ ...settings.all(), reducedMotion: true }) };
    createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings: calm, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast }).show();
    openSheet('places');
    const card = fakeEl(doc);
    doc.root.querySelectorAll = () => [card];
    dressingMock.opts.onPlaced('park', false);
    dressingMock.opts.onChange();
    expect(toast).toHaveBeenCalledTimes(1);
    expect(card.classList.contains('nudge')).toBe(false);
  });
  it('the wobble CSS is skipped under the system reduced-motion setting', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(css).toContain('.hb-places .nudge { animation: hb-nudge');
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .hb-places .nudge { animation: none; } }');
  });
  it('a place she can walk (onPlaced with an outcome) takes her home; a refused one leaves the sheet', () => {
    setup();
    openSheet('places');
    dressingMock.opts.onPlaced('woods', false);
    expect(dressingMock.opts.onPlaced).toBeTypeOf('function');
    expect(html()).toContain('data-sheet="places"');
    dressingMock.opts.onPlaced('neighborhood', 'set');
    // the next render (any) shows the cat
    dressingMock.opts.onChange();
    expect(html()).not.toContain('data-sheet=');
  });
});

describe('the clan moment', () => {
  it('the boot show() alone brings nothing up: it waits for the greeting', () => {
    const { progression } = setup({ state: woodsOpened });
    expect(moment()).toBeUndefined();
    expect(progression.state.clanPick.mine).toBeNull();
  });
  it('shows after showVisit with a dialog of the five cards and Not yet', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    const el = moment();
    expect(el).toBeTruthy();
    expect(el.className).toContain('join-moment');
    expect(el.innerHTML).toContain('role="dialog"');
    expect(el.innerHTML.match(new RegExp(PICK_ATTR, 'g'))).toHaveLength(5);
    expect(el.innerHTML).toContain('Not yet');
  });
  it('does not show for a save that has picked, or one walk', () => {
    for (const state of [
      (st) => { woodsOpened(st); st.clanPick = { mine: 'moor', partner: null, partnerId: null }; },
      (st) => { st.walks.neighborhood = 1; },
    ]) {
      doc = fakeDocument(); globalThis.document = doc;
      const { hb } = setup({ state });
      hb.showVisit(PLAIN);
      expect(moment()).toBeUndefined();
    }
  });
  it('shows for a save that already owns the Woods, whatever its walks', () => {
    const { hb } = setup({ state: (st) => { st.unlocked.areas.push('woods'); } });
    hb.showVisit(PLAIN);
    expect(moment()).toBeTruthy();
  });
  it('waits for a celebration, and shows once it closes', () => {
    const { progression, hb } = setup({ state: woodsOpened });
    const visit = progression.recordVisit(); // visit 1: a milestone
    expect(hb.showVisit(visit, { onClosed: () => {} })).toBe(true);
    expect(moment()).toBeUndefined();
    tapCel(celebration(), 'open');
    vi.advanceTimersByTime(10000);
    expect(hb.visitOpen()).toBe(false);
    expect(moment()).toBeTruthy();
  });
  it('a walk starting over a celebration does not bring it up', () => {
    const { progression, hb } = setup({ state: woodsOpened });
    hb.showVisit({ visits: 2, milestone: null }, { onClosed: () => {} }); // a plain visit's greeting
    hb.hide();
    expect(moment()).toBeUndefined();
  });
  it('waits for the farewell notice and shows when it is closed', () => {
    const { hb } = setup({ state: woodsOpened });
    expect(hb.showNotice('Bye Rosa')).toBe(true);
    hb.showVisit(PLAIN);
    expect(moment()).toBeUndefined();
    const notice = doc.body.children.find((c) => c.id === 'home-notice');
    notice.children[0].children[1].listeners.click(); // its OK
    expect(moment()).toBeTruthy();
  });
  it('is not stacked over the cat builder', () => {
    const { hb } = setup({ state: woodsOpened });
    dressingMock.ui = { builder: { breed: 'tabby' } };
    hb.showVisit(PLAIN);
    expect(moment()).toBeUndefined();
  });
  it('showNews and showNotice refuse while it is up', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    expect(moment()).toBeTruthy();
    expect(hb.showNews('<div>news</div>', null)).toBe(false);
    expect(hb.showNotice('Bye Rosa')).toBe(false);
    expect(doc.body.children.find((c) => c.id === 'colony-news')).toBeUndefined();
  });
  it('the news card waits its turn and the moment follows its dismissal', () => {
    const { hb } = setup({ state: woodsOpened });
    expect(hb.showNews('<button id="colony-news-ok">ok</button>', null)).toBe(true);
    hb.showVisit(PLAIN);
    expect(moment()).toBeUndefined();
    doc.body.children.find((c) => c.id === 'colony-news').listeners.click({ target: { id: 'colony-news-ok' } });
    expect(moment()).toBeTruthy();
  });
  it('a card tap picks that clan, tells the sibling\'s sync, closes the moment and remembers it', () => {
    const noteOwnPick = vi.fn(() => Promise.resolve(true));
    const colonySync = { status: () => ({ mode: 'local' }), pull() {}, noteOwnPick };
    const { progression, hb } = setup({ state: woodsOpened, colonySync });
    hb.showVisit(PLAIN);
    const el = moment();
    const card = { getAttribute: (a) => (a === PICK_ATTR ? 'pines' : null) };
    el.listeners.click({ target: { closest: (sel) => (sel === `[${PICK_ATTR}]` ? card : null) } });
    expect(progression.state.clanPick.mine).toBe('pines');
    expect(noteOwnPick).toHaveBeenCalledTimes(1);
    expect(moment()).toBeUndefined();
    expect(store.get(MOMENT_SEEN_KEY)).toBe('2');
  });
  it('Not yet closes it, marks it seen on this device and picks nothing', () => {
    const noteOwnPick = vi.fn();
    const colonySync = { status: () => ({ mode: 'local' }), pull() {}, noteOwnPick };
    const { progression, hb } = setup({ state: woodsOpened, colonySync });
    hb.showVisit(PLAIN);
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(moment()).toBeUndefined();
    expect(store.get(MOMENT_SEEN_KEY)).toBe('2');
    expect(progression.state.clanPick.mine).toBeNull();
    expect(noteOwnPick).not.toHaveBeenCalled();
  });
  it('does not come back after Not yet: not on the next visit, not on the next show', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    hb.showVisit(PLAIN);
    expect(moment()).toBeUndefined();
    hb.hide();
    hb.show();
    expect(moment()).toBeUndefined();
  });
  it('Not yet is offered again after the next walk, once per walk, until she picks', () => {
    const { progression, hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(store.get(MOMENT_SEEN_KEY)).toBe('2');
    hb.hide(); hb.show(); // no walk in between: nothing
    expect(moment()).toBeUndefined();
    progression.state.walks.neighborhood += 1; // a walk is done
    hb.hide(); hb.show(); // home again
    expect(moment()).toBeTruthy();
    expect(moment().innerHTML).toContain('Not yet');
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(store.get(MOMENT_SEEN_KEY)).toBe('3');
    hb.hide(); hb.show();
    expect(moment()).toBeUndefined(); // one offer per walk
    progression.state.walks.park = 1;
    hb.hide(); hb.show();
    const card = { getAttribute: (a) => (a === PICK_ATTR ? 'moor' : null) };
    moment().listeners.click({ target: { closest: (sel) => (sel === `[${PICK_ATTR}]` ? card : null) } });
    expect(progression.state.clanPick.mine).toBe('moor');
    progression.state.walks.park += 1;
    hb.hide(); hb.show();
    expect(moment()).toBeUndefined(); // picked: no more offers
  });
  it('the card carries the help slot, and the lazy chunk is what fills it', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    expect(moment().innerHTML).toContain('join-moment-help');
  });
  it('Escape counts as Not yet', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    moment().listeners.keydown({ key: 'Escape' });
    expect(moment()).toBeUndefined();
    expect(store.get(MOMENT_SEEN_KEY)).toBe('2');
  });
  it('a walk starting closes it without marking it seen, so it comes back next time', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    hb.hide();
    expect(moment()).toBeUndefined();
    expect(store.has(MOMENT_SEEN_KEY)).toBe(false);
    hb.show(); // back from the walk: the greeting already ran
    expect(moment()).toBeTruthy();
  });
  it('changing her clan: the card says Tap on a touch screen, Click on a desktop; the dressing room gets the same getIsTouch', () => {
    for (const [touch, words] of [[true, 'Tap a clan to join it.'], [false, 'Click a clan to join it.']]) {
      doc = fakeDocument(); globalThis.document = doc;
      const isTouch = () => touch;
      setup({ getIsTouch: isTouch, state: (st) => { st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
      expect(dressingMock.opts.getIsTouch).toBe(isTouch);
      store.set(MOMENT_SEEN_KEY, '1');
      openSheet('places');
      clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
      expect(moment().innerHTML).toContain(words);
    }
  });
  it('Settings\' Choose button brings it back after Not yet', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    openSheet('controls');
    clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
    expect(moment()).toBeTruthy();
  });
  it('with a clan picked, Settings\' clan line opens the same five cards, and a card changes it', () => {
    const noteOwnPick = vi.fn(() => Promise.resolve(true));
    const colonySync = { status: () => ({ mode: 'local' }), pull() {}, noteOwnPick };
    // picked long ago, the moment seen, even with the Woods not open on this save
    const { progression } = setup({ colonySync, state: (st) => { st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    store.set(MOMENT_SEEN_KEY, '1');
    openSheet('controls');
    clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
    const el = moment();
    expect(el).toBeTruthy();
    expect(el.innerHTML.match(new RegExp(PICK_ATTR, 'g'))).toHaveLength(5);
    const card = { getAttribute: (a) => (a === PICK_ATTR ? 'moor' : null) };
    el.listeners.click({ target: { closest: (sel) => (sel === `[${PICK_ATTR}]` ? card : null) } });
    expect(progression.state.clanPick.mine).toBe('moor');
    expect(noteOwnPick).toHaveBeenCalledTimes(1);
    expect(moment()).toBeUndefined();
    expect(html()).toContain('data-sheet="controls"');
  });
  it('a picked clan never brings the moment up by itself, only from its line', () => {
    const { hb } = setup({ state: (st) => { woodsOpened(st); st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    hb.showVisit(PLAIN);
    hb.show({ sheet: 'places' });
    expect(moment()).toBeUndefined();
  });
  it('only one is ever up', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    hb.showVisit(PLAIN);
    hb.show();
    expect(doc.body.children.filter((c) => c.id === 'clan-moment')).toHaveLength(1);
  });
  it('review fix: Not yet tells main the cards are closed (the news may show now); a walk does not', () => {
    const progression = createProgression(memStorage());
    woodsOpened(progression.state);
    const onCardsClosed = vi.fn();
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {}, onCardsClosed });
    hb.show();
    hb.showVisit(PLAIN, { onClosed: () => {} });
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(onCardsClosed).toHaveBeenCalledTimes(1);
    // a walk starting under a fresh moment closes it without the hook
    store.clear();
    const p2 = createProgression(memStorage());
    woodsOpened(p2.state);
    const hook2 = vi.fn();
    const hb2 = createHomeBase({ progression: p2, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {}, onCardsClosed: hook2 });
    hb2.show();
    hb2.showVisit(PLAIN, { onClosed: () => {} });
    expect(moment()).toBeTruthy();
    hb2.hide();
    expect(hook2).not.toHaveBeenCalled();
    expect(hb).toBeTruthy();
  });
  it('review fix: focus goes to the card, never to a clan (a held Enter must not pick one)', () => {
    setup({ state: woodsOpened }).hb.showVisit(PLAIN, { onClosed: () => {} });
    expect(moment().innerHTML).toContain('class="join-moment-card" role="dialog" aria-modal="true" aria-labelledby="join-moment-title" tabindex="-1"');
  });
  it('review fix: Not yet is remembered for the session when storage throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true, writable: true,
      value: { getItem: () => null, setItem: () => { throw new Error('quota'); } },
    });
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN, { onClosed: () => {} });
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    hb.show();
    expect(moment()).toBeFalsy();
  });
  it('review fix: never over a content sheet (Change place is fine)', () => {
    const { hb } = setup({ state: woodsOpened });
    openSheet('settings');
    hb.showVisit(PLAIN, { onClosed: () => {} });
    expect(moment()).toBeFalsy();
    openSheet('places');
    hb.show({ sheet: 'places' });
    expect(moment()).toBeTruthy();
  });
  it('works without localStorage (a private window): it shows, and Not yet does not throw', () => {
    delete globalThis.localStorage;
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    expect(moment()).toBeTruthy();
    expect(() => moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } })).not.toThrow();
  });
});

describe('Enter starts the walk from home', () => {
  const press = (over = {}) => {
    const e = { key: 'Enter', repeat: false, preventDefault: vi.fn(), ...over };
    for (const l of doc.docListeners.filter((x) => x.t === 'keydown')) l.f(e);
    return e;
  };
  function withStart() {
    const start = { disabled: false, click: vi.fn() };
    doc.root.querySelector = (sel) => (sel === '#btn-start' ? start : null);
    return start;
  }
  it('presses Start when nothing is focused and nothing is up, once the greeting has run', () => {
    const { hb, progression } = setup();
    const start = withStart();
    press(); // under the boot splash: no walk yet
    expect(start.click).not.toHaveBeenCalled();
    hb.showVisit({ visits: 2, milestone: null }, { onClosed: () => {} }); // a plain visit's greeting
    const e = press();
    expect(start.click).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalled();
  });
  it('does nothing in a sheet, over the moment or the builder, on a focused control, or for other keys', () => {
    const { hb } = setup({ state: woodsOpened });
    const start = withStart();
    press({ key: 'a' });
    press({ repeat: true });
    press({ shiftKey: true });
    doc.activeElement = { id: 'some-button' };
    press();
    doc.activeElement = undefined;
    dressingMock.ui = { builder: { breed: 'tabby' } };
    press();
    dressingMock.ui = { builder: null };
    openSheet('menu');
    press();
    openSheet(null);
    hb.showVisit(PLAIN); // the moment is up
    press();
    expect(start.click).not.toHaveBeenCalled();
  });
  it('does not press a disabled Start', () => {
    setup();
    const start = withStart();
    start.disabled = true;
    press();
    expect(start.click).not.toHaveBeenCalled();
  });
});

describe('Settings: Advanced', () => {
  it('has an Advanced settings fold, closed by default, before the performance readout and the quality select', () => {
    setup();
    openSheet('settings');
    const h = html();
    const adv = h.indexOf('<details class="settings-advanced-fold" id="settings-advanced">');
    expect(adv).toBeGreaterThan(0); // no `open` attribute: closed
    expect(h).toContain('>Advanced settings</summary>');
    expect(h.indexOf('id="set-perf-readout"')).toBeGreaterThan(adv);
    expect(h.indexOf('id="set-quality"')).toBeGreaterThan(adv);
    // (the edition row is gone: Legacy Edition is retired)
    expect(h.indexOf('id="set-edition"')).toBe(-1);
  });
  it('the game-maker fold sits inside Advanced, closed, and holds the readout, the speed log and the crash report copy', () => {
    setup();
    openSheet('settings');
    const h = html();
    const adv = h.indexOf('id="settings-advanced"');
    const fold = h.indexOf('<details class="settings-maker" id="settings-maker">');
    expect(fold).toBeGreaterThan(adv);
    expect(h).toContain('>For the game maker</summary>');
    const inside = h.slice(fold, h.indexOf('id="btn-reset"'));
    for (const id of ['set-perf-readout', 'set-perf-note', 'set-perf-show', 'set-perf-copy', 'set-perf-clear', 'set-crash-copy', 'hb-build']) expect(inside).toContain(`id="${id}"`);
    expect(inside).not.toContain('id="set-crash-upload"'); // the send-reports switch stays in Advanced, outside the maker fold
    expect(h.indexOf('id="set-crash-upload"')).toBeLessThan(fold);
  });
  it('Advanced holds exactly the rarely used rows, in order, and Start over is last', () => {
    setup();
    openSheet('settings');
    const h = html();
    const from = h.indexOf('id="settings-advanced"');
    const adv = h.slice(from);
    const order = ['set-quality', 'set-invert-y', 'set-tv-mode', 'set-tv-note', 'set-couch', 'set-split', 'set-crash-upload', 'set-crash-note', 'data-dr-sheet="code"', 'set-replay-first', 'id="settings-maker"', 'btn-reset', 'btn-fresh'];
    const at = order.map((id) => adv.indexOf(id));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const id of KIDS_MAIN) expect(h.slice(from)).not.toContain(`id="${id}"`);
  });
  it('the Menu\'s For grown-ups door opens Settings with Advanced open, and it stays open across a re-render', () => {
    setup();
    openSheet('menu');
    openSheet('grownups');
    expect(html()).toContain('<details class="settings-advanced-fold" id="settings-advanced" open>');
    openSheet('menu');
    expect(html()).not.toContain('settings-advanced');
    openSheet('settings');
    expect(html()).toContain('<details class="settings-advanced-fold" id="settings-advanced" open>'); // once opened, it stays open
  });
  it('the Gift code door inside Advanced goes back to Settings', () => {
    setup();
    openSheet('controls');
    openSheet('code');
    expect(html()).toContain('← Back');
    expect(html()).not.toContain('← Back to my cat');
  });
  it('the grown-ups sheets have no Start dock: nothing says Start under Start over', () => {
    setup();
    for (const id of ['settings', 'code']) {
      openSheet(id);
      expect(html()).toContain(`data-sheet="${id}"`);
      expect(html()).not.toContain('id="btn-start"');
      expect(html()).not.toContain('hb-sheet-dock');
    }
  });
  it('a children\'s sheet keeps a slim dock: where, and Start', () => {
    setup();
    openSheet('journal');
    const h = html();
    expect(h).toContain('hb-sheet-dock');
    expect(h).toContain('Going to <b>');
    expect(h).toContain('id="btn-start"');
    expect(h).not.toContain('id="dusk-toggle"');
  });
});

// The main Settings rows, in order (what a child sees); Advanced settings holds the rest.
const KIDS_MAIN = ['set-muted', 'set-volume', 'set-music-volume', 'set-map-mode', 'set-show-tips', 'set-zoom-buttons', 'set-holiday', 'set-left-handed', 'set-reduced-motion', 'set-hide-chat'];
const ADVANCED = ['set-quality', 'set-invert-y', 'set-tv-mode', 'set-couch', 'set-split', 'set-crash-upload', 'set-perf-readout', 'btn-reset'];
describe('Settings: main rows and Advanced', () => {
  it('Settings is a slim Menu row holding the main rows, in order, with a slim dock; the rare rows come after', () => {
    setup();
    openSheet('menu');
    expect(html()).toMatch(/<button class="hb-row" data-dr-sheet="controls"><span class="hb-row-icon" aria-hidden="true">🔊<\/span><span class="hb-row-name">Settings<\/span>/);
    openSheet('controls');
    const h = html();
    expect(h).toContain('data-sheet="controls"');
    expect(h).toContain('← Back to the menu');
    expect(h).toContain('<h2>Settings ⚙️</h2>');
    const at = KIDS_MAIN.map((id) => h.indexOf(`id="${id}"`));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    const adv = h.indexOf('id="settings-advanced"');
    expect(at.every((i) => i < adv)).toBe(true);
    for (const id of ADVANCED) expect(h.indexOf(`id="${id}"`)).toBeGreaterThan(adv);
    expect(h).toContain('hb-sheet-dock');
    expect(h).toContain('id="btn-start"');
    // Day / Dusk stands at the top of the card, above the sound rows
    expect(h.indexOf('id="dusk-toggle"')).toBeGreaterThan(h.indexOf('<h2>Settings ⚙️</h2>'));
    expect(h.indexOf('id="dusk-toggle"')).toBeLessThan(at[0]);
  });
  it('the For grown-ups door, from the Menu, lands on the same card', () => {
    setup();
    openSheet('menu');
    openSheet('grownups');
    const h = html();
    expect(h).toContain('data-sheet="grownups"');
    expect(h).toContain('<h2>Settings ⚙️</h2>');
    for (const id of [...KIDS_MAIN, ...ADVANCED]) expect(h).toContain(`id="${id}"`);
    // Start over and Start a fresh cat close the sheet: nothing under them
    const reset = '<button id="btn-reset" class="danger">Start over</button>\n        <button id="btn-fresh" class="danger">Start a fresh cat</button>';
    expect(h).toContain(reset);
    expect(h.slice(h.indexOf(reset) + reset.length).replace(/<\/details>|<\/section>|<\/div>|\s/g, '')).toBe('');
  });
  it('the controls keep their wiring from the new sheet', () => {
    const set = vi.fn();
    const onChange = vi.fn();
    const progression = createProgression(memStorage());
    const s2 = { get: () => null, set, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
    createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings: s2, onSettingsChange: onChange, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} }).show();
    openSheet('controls');
    doc.root.listeners.click({ target: { id: 'set-left-handed', checked: true, dataset: {}, closest: () => null } });
    expect(set).toHaveBeenCalledWith('leftHanded', true);
    doc.root.listeners.input({ target: { id: 'set-volume', value: '40', dataset: {}, style: { setProperty() {} }, classList: { contains: () => true } } });
    expect(set).toHaveBeenCalledWith('volume', 0.4);
    doc.root.listeners.change({ target: { id: 'set-map-mode', value: 'turn', dataset: {} } });
    expect(progression.state.mapMode).toBe('turn');
    expect(onChange).toHaveBeenCalled();
  });
});

// The Vibration switch (src/haptics.js): in Settings, right under
// Music, and only where something can buzz (main.js passes haptics.available:
// an iPhone in the app, or a touch browser with navigator.vibrate). Desktop,
// Safari and an iPad never see a switch that does nothing.
describe('the Vibration switch', () => {
  const controls = (opts) => {
    const set = vi.fn();
    const onChange = vi.fn();
    const progression = createProgression(memStorage());
    const s2 = { get: () => null, set, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto', haptics: opts?.on ?? true }) };
    createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings: s2, onSettingsChange: onChange, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {},
      ...(opts?.haptics === undefined ? {} : { haptics: opts.haptics }) }).show();
    openSheet('controls');
    return { set, onChange };
  };
  it('is not there where nothing can buzz, or when nobody says', () => {
    controls();
    expect(html()).not.toContain('set-haptics');
    controls({ haptics: false });
    expect(html()).not.toContain('set-haptics');
    expect(html()).not.toContain('Vibration');
  });
  it('is there, on, right under Mute, where something can', () => {
    controls({ haptics: true });
    const h = html();
    expect(h).toContain('<input type="checkbox" role="switch" id="set-haptics" checked />');
    expect(h).toContain('Vibration');
    expect(h.indexOf('id="set-music-volume"')).toBeLessThan(h.indexOf('id="set-haptics"'));
    expect(h.indexOf('id="set-haptics"')).toBeLessThan(h.indexOf('id="set-map-mode"'));
    controls({ haptics: true, on: false });
    expect(html()).toContain('<input type="checkbox" role="switch" id="set-haptics" />');
  });
  it('is wired like its neighbours', () => {
    const { set, onChange } = controls({ haptics: true });
    doc.root.listeners.click({ target: { id: 'set-haptics', checked: false, dataset: {}, closest: () => null } });
    expect(set).toHaveBeenCalledWith('haptics', false);
    expect(onChange).toHaveBeenCalled();
  });
  it('is on the one Settings card, in the main rows, above Advanced', () => {
    controls({ haptics: true });
    openSheet('settings');
    expect(html().indexOf('set-haptics')).toBeGreaterThan(0);
    expect(html().indexOf('set-haptics')).toBeLessThan(html().indexOf('id="settings-advanced"'));
  });
});

describe('Play together holds the friends (Friends folded in)', () => {
  const CLOUD = () => ({
    available: true, myId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    fetchFriendships: vi.fn(() => Promise.resolve([])), fetchProfiles: vi.fn(() => Promise.resolve([])),
  });
  function setupCloud({ state, colonySync = null } = {}) {
    const progression = createProgression(memStorage());
    if (state) state(progression.state);
    const cloud = CLOUD();
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: OPEN_ROOMS, sync: null, cloud, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync, myId: 'me', toast: () => {} });
    hb.show();
    return { progression, cloud };
  }
  it('in order: start or join a room, then her friend name, then the friend code', () => {
    setupCloud({ state: (st) => { st.petName = 'Mittens'; } });
    openSheet('together');
    const h = html();
    const order = ['id="wt-host"', 'id="wt-join-open"', '>Friends</h3>', 'id="wt-name-edit"', 'Your friend code:', 'id="friend-code-add"'].map((x) => h.indexOf(x));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(h).not.toContain('Stray cats');
    expect(h).not.toContain('Player pets');
  });
  it('the walk with her sibling comes after the room buttons and before her friend name', () => {
    const colony = { id: 'c1', partner: { playerId: 'p2', petName: 'Robin' } };
    const colonySync = { status: () => ({ mode: 'paired' }), pull() {} };
    setupCloud({ colonySync, state: (st) => { st.petName = 'Mittens'; st.colony = { ...st.colony, ...colony }; } });
    openSheet('together');
    const h = html();
    expect(h).toContain('id="wt-pair-walk"');
    expect(h).toContain('Explore with Robin');
    expect(h.indexOf('wt-pair')).toBeGreaterThan(h.indexOf('id="wt-join-open"'));
    expect(h.indexOf('wt-pair')).toBeLessThan(h.indexOf('id="wt-name-edit"'));
  });
  it('opening Play together does not load the Player pets (they live in My clan)', () => {
    const { cloud } = setupCloud();
    openSheet('together');
    expect(cloud.fetchFriendships).not.toHaveBeenCalled();
  });
  it('anything still opening the old Friends sheet lands on Play together', () => {
    setupCloud();
    openSheet('social');
    expect(html()).toContain('data-sheet="together"');
  });
  it('with no name yet, the friend code points up at the name box', () => {
    setupCloud();
    openSheet('together');
    expect(html()).toContain('Pick your friend name above to add friends by code.');
  });
  it('the stray cats are no longer in the Journal (they moved to My clan)', () => {
    const { progression } = setupCloud();
    progression.state.friends.Smudge = { breed: 'tabby', greets: 2 };
    openSheet('journal');
    expect(html()).not.toContain('Stray cats');
  });
});

describe('Day / Dusk in Settings', () => {
  function setupStart({ glow = true, rooms = null } = {}) {
    const progression = createProgression(memStorage());
    if (glow) { progression.state.unlocked.accessories.push('glow'); progression.state.equipped.collar = 'glow'; }
    const onStartWalk = vi.fn();
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk, rooms, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
    hb.show();
    return { progression, hb, onStartWalk };
  }
  const chooseDusk = (checked) => doc.root.listeners.change({ target: { id: 'dusk-toggle', checked, dataset: {} } });
  const pressStart = () => doc.root.listeners.click({ target: { id: 'btn-start', dataset: {}, closest: () => null } });
  it('is at the top of Settings, labelled Day and Dusk, the real control keeping its id; the map has none', () => {
    setupStart();
    openSheet('places');
    expect(html()).not.toContain('dusk-toggle');
    openSheet('controls');
    const h = html();
    expect(h).toContain('<span class="hb-dusk-day">☀️ Day</span><span class="hb-dusk-night">🌙 Dusk</span>');
    expect(h).toMatch(/<input type="checkbox" id="dusk-toggle" role="switch" aria-label="Explore at dusk"\s*\/>/);
    expect(h.indexOf('class="hb-dusk"')).toBeLessThan(h.indexOf('class="settings-grid"'));
    expect(h).not.toContain('Glow Collar</small>');
  });
  it('without the Glow Collar it is greyed and says why, instead of hiding', () => {
    setupStart({ glow: false });
    openSheet('controls');
    const h = html();
    expect(h).toContain('class="hb-dusk off"');
    expect(h).toMatch(/id="dusk-toggle"[^>]*aria-describedby="dusk-why" disabled/);
    expect(h).toContain('<small class="hb-dusk-why" id="dusk-why">wear the Glow Collar</small>');
  });
  it('home shows a small moon when dusk is chosen, and Start from home walks at dusk', () => {
    const { onStartWalk } = setupStart();
    expect(html()).not.toContain('dr-dusk-badge');
    openSheet('controls');
    chooseDusk(true);
    openSheet(null);
    expect(html()).toContain('<span class="dr-dusk-badge" role="img" aria-label="Explore at dusk">🌙</span>');
    expect(html()).not.toContain('id="dusk-toggle"'); // status, not a control
    pressStart();
    expect(onStartWalk).toHaveBeenLastCalledWith({ duskMode: true });
  });
  it('the choice stands when home is shown again (back from a walk)', () => {
    const { hb, onStartWalk } = setupStart();
    openSheet('controls');
    chooseDusk(true);
    hb.hide();
    hb.show();
    expect(html()).toContain('dr-dusk-badge');
    openSheet('controls');
    expect(html()).toMatch(/id="dusk-toggle"[^>]*checked/);
    openSheet(null);
    pressStart();
    expect(onStartWalk).toHaveBeenLastCalledWith({ duskMode: true });
  });
  it('dusk only counts while the Glow Collar is on', () => {
    const { progression, onStartWalk } = setupStart();
    openSheet('controls');
    chooseDusk(true);
    progression.state.equipped.collar = null;
    openSheet(null);
    expect(html()).not.toContain('dr-dusk-badge');
    pressStart();
    expect(onStartWalk).toHaveBeenLastCalledWith({ duskMode: false });
  });
  it('Play together has no copy of the switch, and a room start gets the dusk chosen', () => {
    const { onStartWalk } = setupStart({ rooms: OPEN_ROOMS });
    openSheet('controls');
    chooseDusk(true);
    openSheet('together');
    expect(html()).not.toContain('id="dusk-toggle"');
    expect(html()).toContain('id="btn-start"');
    pressStart();
    expect(onStartWalk).toHaveBeenLastCalledWith({ duskMode: true });
  });
});

describe('coming home', () => {
  it('show() lands on the cat, whatever sheet the walk was started from', () => {
    const { hb } = setup();
    openSheet('menu');
    openSheet('journal');
    expect(html()).toContain('data-sheet="journal"');
    hb.hide();
    hb.show(); // back from the walk
    expect(html()).not.toContain('data-sheet=');
    expect(html()).not.toContain('← Back to the menu');
  });
  it('hide() puts the wardrobe away', () => {
    const { hb } = setup();
    hb.hide();
    expect(dressingMock.closeWardrobe).toHaveBeenCalled();
  });
});

// The browser's Back and Escape (src/ui/backstack.js asks depth() and back()).
describe('Back: depth() and back()', () => {
  it('bare home is depth 0 and back() closes nothing', () => {
    const { hb } = setup();
    expect(hb.depth()).toBe(0);
    expect(hb.back()).toBe(false);
  });
  it('the Menu is one layer, a sheet it opened is two; back() is the sheet\'s own Back', () => {
    const { hb } = setup();
    openSheet('menu');
    expect(hb.depth()).toBe(1);
    openSheet('journal');
    expect(hb.depth()).toBe(2);
    expect(hb.back()).toBe(true);
    expect(html()).toContain('data-sheet="menu"');
    expect(hb.depth()).toBe(1);
    expect(hb.back()).toBe(true);
    expect(html()).not.toContain('data-sheet=');
    expect(hb.depth()).toBe(0);
  });
  it('Change place from the Menu, or a sheet opened directly, is one layer: back() goes to the cat', () => {
    const { hb } = setup();
    openSheet('menu');
    openSheet('places');
    expect(hb.depth()).toBe(1);
    hb.back();
    expect(html()).not.toContain('data-sheet=');
    openSheet('settings');
    expect(hb.depth()).toBe(1);
    hb.back();
    expect(hb.depth()).toBe(0);
  });
  it('the cat-face Home from two layers down leaves depth 0', () => {
    const { hb } = setup();
    openSheet('menu');
    openSheet('journal');
    clickRoot({ '#hb-home': {} });
    expect(hb.depth()).toBe(0);
  });
  it('Dress up and the cat builder are layers, closed by the dressing room\'s own back()', () => {
    const { hb } = setup();
    dressingMock.ui = { builder: null, wardrobe: true };
    expect(hb.depth()).toBe(1);
    dressingMock.ui = { builder: { breed: 'tabby' }, wardrobe: true };
    expect(hb.depth()).toBe(2);
    expect(hb.back()).toBe(false); // the stub has no back(): nothing closed, nothing thrown
  });
  it('a card over home is a layer; back() is its own dismissal (the clan moment follows the notice)', () => {
    const { hb } = setup({ state: woodsOpened });
    expect(hb.showNotice('Bye Rosa')).toBe(true);
    hb.showVisit(PLAIN);
    expect(hb.depth()).toBe(1);
    expect(hb.back()).toBe(true);
    expect(doc.body.children.find((c) => c.id === 'home-notice')).toBeUndefined();
    expect(moment()).toBeTruthy(); // it waited for the notice
    expect(hb.depth()).toBe(1);
    expect(hb.back()).toBe(true);
    expect(moment()).toBeUndefined();
    expect(store.get(MOMENT_SEEN_KEY)).toBe('2'); // as "Not yet" does
    expect(hb.depth()).toBe(0);
  });
  it('the news card: back() marks it read, as OK does', () => {
    const { hb, progression } = setup();
    const seen = vi.spyOn(progression, 'markColonySeen');
    expect(hb.showNews('<button id="colony-news-ok">ok</button>', null)).toBe(true);
    expect(hb.depth()).toBe(1);
    hb.back();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(hb.depth()).toBe(0);
  });
  it('a question is answered "Not now" first, and the sheet under it stays', () => {
    const { hb, progression } = setup();
    progression.addPoints(40);
    openSheet('menu');
    openSheet('grownups');
    openSheet('settings');
    doc.root.listeners.click({ target: { id: 'btn-reset', dataset: {}, closest: () => null }, detail: 1 });
    expect(hb.depth()).toBe(4);
    expect(hb.back()).toBe(true);
    expect(doc.body.children.find((c) => c.id === 'confirm-card')).toBeUndefined();
    expect(progression.state.points).toBe(40);
    expect(html()).toContain('data-sheet="settings"');
    expect(hb.depth()).toBe(3);
  });
  it('during a walk (home hidden) there is no depth and back() does nothing', () => {
    const { hb } = setup();
    openSheet('menu');
    hb.hide();
    expect(hb.depth()).toBe(0);
    expect(hb.back()).toBe(false);
  });
});

// 2026-11-15, guided-first-walk design, sections 6 and 7: the first pick opening its land. The "next thing" row above Start is
// gone (owner, 2026-12-08: home's story line, under Today's place, took its job); the pick itself still works from its cards.
describe('the first pick (the "next thing" row is gone from home)', () => {
  const pickCard = (id) => {
    const card = { getAttribute: (a) => (a === PICK_ATTR ? id : null) };
    moment().listeners.click({ target: { closest: (sel) => (sel === `[${PICK_ATTR}]` ? card : null) } });
  };

  it('home has no row above Explore: not for a new save, after a walk, with a present, nor on a sheet or in a room', () => {
    const { progression, hb } = setup();
    expect(html()).not.toContain('hb-next');
    expect(html()).not.toContain('data-next');
    progression.addPoints(55);
    progression.completeWalk('neighborhood');
    hb.refresh();
    expect(html()).not.toContain('hb-next');
    openSheet('menu');
    expect(html()).not.toContain('hb-next');
    setup({ rooms: IN_ROOM });
    expect(html()).not.toContain('hb-next');
  });

  it('the two lines that must not be lost take the story line\'s place: first walk, then pick your home, then the story line', () => {
    const fresh = setup();
    const first = html();
    expect(first).toContain('A friend is waiting outside. Click Explore!');
    expect(first).toContain('data-prompt="start"');
    const start = { click: vi.fn() };
    doc.root.querySelector = (sel) => (sel === '#btn-start' ? start : null);
    doc.root.listeners.click({ target: { id: '', dataset: {}, closest: (sel) => (sel === '[data-prompt]' ? { getAttribute: () => 'start' } : null) } });
    expect(start.click).toHaveBeenCalledTimes(1);
    fresh.progression.addPoints(55);
    fresh.progression.completeWalk('neighborhood'); fresh.progression.completeWalk('neighborhood'); // two walks, no pick: pick your home
    fresh.hb.refresh();
    const pick = html();
    expect(pick).toContain('Pick your home!');
    expect(pick).toContain('data-prompt="pick"');
    expect(pick).not.toContain('A friend is waiting outside');
    expect(moment()).toBeUndefined();
    doc.root.listeners.click({ target: { id: '', dataset: {}, closest: (sel) => (sel === '[data-prompt]' ? { getAttribute: () => 'pick' } : null) } });
    expect(moment()).toBeTruthy(); // the five clan cards
    fresh.progression.state.clanPick = { mine: 'moor', partner: null, partnerId: null };
    fresh.hb.refresh();
    expect(html()).not.toContain('data-prompt');
  });

  it('the first pick opens that land at once and makes it today\'s walk', () => {
    const { progression, hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    expect(progression.isUnlocked('areas', 'pines')).toBe(false); // four of the five are locked after walk two
    pickCard('pines');
    expect(progression.state.clanPick.mine).toBe('pines');
    expect(progression.isUnlocked('areas', 'pines')).toBe(true);
    expect(progression.state.area).toBe('pines');
  });

  it('a later change of group does not move today\'s walk or open anything', () => {
    const { progression } = setup({ state: (st) => { st.walks.neighborhood = 2; st.clanPick = { mine: 'river', partner: null, partnerId: null }; } });
    openSheet('places');
    clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
    pickCard('moor');
    expect(progression.state.clanPick.mine).toBe('moor');
    expect(progression.state.area).toBe('neighborhood');
    expect(progression.isUnlocked('areas', 'moor')).toBe(false);
  });

  it('Change place\'s clan line still brings the cards up after "Not yet"', () => {
    setup({ state: woodsOpened });
    store.set(MOMENT_SEEN_KEY, '1');
    expect(moment()).toBeUndefined();
    openSheet('places');
    clickRoot({ [`[${MOMENT_ATTR}]`]: {} });
    expect(moment()).toBeTruthy();
  });
});

describe('pad layers: the cards carry data-pad-layer', () => {
  const byId = (id) => doc.body.children.find((c) => c.id === id);
  it('the news card', () => {
    const { hb } = setup({ state: woodsOpened });
    expect(hb.showNews('<button id="colony-news-ok">ok</button>', null)).toBe(true);
    expect(byId('colony-news').attrs['data-pad-layer']).toBe('');
  });
  it('the notice card', () => {
    const { hb } = setup({ state: woodsOpened });
    expect(hb.showNotice('Bye Rosa')).toBe(true);
    expect(byId('home-notice').attrs['data-pad-layer']).toBe('');
  });
  it('the clan moment', () => {
    const { hb } = setup({ state: woodsOpened });
    hb.showVisit(PLAIN);
    expect(moment().attrs['data-pad-layer']).toBe('');
  });
});

describe('My den on the home screen (den shop UX M4)', () => {
  it('a My den button sits in the start row beside Explore; it opens the sheet and never walks', () => {
    const onVisitDen = vi.fn();
    const onOpenDen = vi.fn();
    setup({ onVisitDen, onOpenDen });
    const h = html();
    expect(h).toContain('id="btn-my-den"');
    expect(h.indexOf('id="btn-my-den"')).toBeLessThan(h.indexOf('id="btn-start"'));
    clickRoot({ '#btn-my-den': {} });
    expect(onOpenDen).toHaveBeenCalledTimes(1);
    expect(onVisitDen).not.toHaveBeenCalled();
  });
  it('Walk in (the callback the sheet is given) is the old walk, and notes the visit', () => {
    const onVisitDen = vi.fn();
    const onOpenDen = vi.fn();
    setup({ onVisitDen, onOpenDen });
    clickRoot({ '#btn-my-den': {} });
    onOpenDen.mock.calls[0][0].onWalkIn();
    expect(onVisitDen).toHaveBeenCalledTimes(1);
    expect(store.get('whisker-walk-den-day')).toBeTruthy();
  });
  it('the Menu tile opens the same sheet and says how many things are placed', () => {
    const onVisitDen = vi.fn();
    const onOpenDen = vi.fn();
    setup({ onVisitDen, onOpenDen, state: (st) => { st.den.owned = ['bed', 'lamp']; st.den.placed = { window: 'lamp' }; } });
    openSheet('menu');
    expect(html()).toContain('<small>1 placed</small>');
    clickRoot({ '#btn-visit-den': {} });
    expect(onOpenDen).toHaveBeenCalledTimes(1);
    expect(onVisitDen).not.toHaveBeenCalled();
  });
  it('is hidden in a room, with the Menu tile; and with no sheet wired the old walk-in stays', () => {
    setup({ rooms: IN_ROOM, onOpenDen: () => {} });
    expect(html()).not.toContain('btn-my-den');
    const onVisitDen = vi.fn();
    setup({ onVisitDen });
    clickRoot({ '#btn-my-den': {} });
    expect(onVisitDen).toHaveBeenCalledTimes(1);
  });
});

describe('a save that came from Legacy Edition (retired)', () => {
  const noticeEl = () => doc.body.children.find((c) => c.id === 'home-notice');
  const ownSettings = () => {
    const kept = { legacyMoveWalks: null };
    return { kept, get: (k) => kept[k] ?? null, set(k, v) { kept[k] = v; }, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
  };
  const boot = (own, state) => {
    const progression = createProgression(memStorage());
    state(progression.state);
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings: own, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
    hb.show();
    hb.showVisit(PLAIN);
    return { progression, hb };
  };
  const moved = (st) => { st.movedFromLegacy = true; st.walks.neighborhood = 3; };

  it('shows the kind card once, with no series word in it, and stores that this device has seen it', () => {
    const own = ownSettings();
    boot(own, moved);
    const card = noticeEl();
    expect(card).toBeTruthy();
    const text = JSON.stringify(card.children[0].children.map((c) => c.textContent));
    expect(text).toContain('Legacy Edition has moved on');
    expect(text).toContain('Nothing is lost');
    expect(own.kept.legacyMoveWalks).toBe(null); // not until she closes it
    card.children[0].children.find((c) => c.className === 'colony-news-btn').listeners.click();
    expect(own.kept.legacyMoveWalks).toBe(3);
  });
  it('is not shown again on this device, nor for a save that never was Legacy', () => {
    const seen = ownSettings(); seen.kept.legacyMoveWalks = 3;
    boot(seen, moved);
    expect(noticeEl()).toBeUndefined();
    boot(ownSettings(), (st) => { st.walks.neighborhood = 3; });
    expect(noticeEl()).toBeUndefined();
  });
  it('holds the pick-your-crew card until her next walk after the notice (default 7)', () => {
    const seen = ownSettings(); seen.kept.legacyMoveWalks = 3;
    boot(seen, moved);
    expect(moment()).toBeUndefined();
    const after = ownSettings(); after.kept.legacyMoveWalks = 3;
    const { hb, progression } = boot(after, (st) => { moved(st); st.walks.neighborhood = 4; });
    expect(moment()).toBeTruthy();
    expect(progression.state.clanPick.mine).toBe(null);
    hb.hide();
  });
  it('with the notice still up, the card is not stacked behind it', () => {
    boot(ownSettings(), moved);
    expect(noticeEl()).toBeTruthy();
    expect(moment()).toBeUndefined();
  });
});

describe('Settings: the loading screen row, from a fresh save', () => {
  afterEach(() => { delete globalThis.window; });
  // what a browser has picked, and so what it will not report a change for
  const picked = () => /<select id="set-splash">.*?<option value="([^"]*)"[^>]* selected>/.exec(html())?.[1];
  const choose = (value) => doc.root.listeners.change({ target: { id: 'set-splash', value } });
  const chosen = () => readSplash(globalThis.localStorage).style;
  it('has neither picked, so choosing Drawn is a real change that is kept', () => {
    globalThis.window = { localStorage: globalThis.localStorage };
    setup();
    openSheet('settings');
    expect(chosen()).toBeNull();
    expect(picked()).toBe('');
    expect(html()).toContain('<option value="" disabled selected>Choose…</option><option value="flat">Drawn</option>');
    choose('flat');
    expect(chosen()).toBe('flat');
    expect(picked()).toBe('flat');
    expect(html()).not.toContain('Choose…');
  });
});
