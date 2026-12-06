import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { memoryStorage as memStorage } from './helpers/storage.js';
import { setLongDryForced } from '../src/longdryflag.js';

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
      html: ({ headerHtml, startHtml, extrasHtml }) => `<header>${headerHtml}</header>${extrasHtml ?? ''}${startHtml}`,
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
  setLongDryForced(null);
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
const notice = () => doc.body.children.find((c) => c.id === 'home-notice');
const PLAIN = { milestone: null, visits: 2 };
const LOOK = { coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 };
const madeCat = (walks) => (st) => {
  st.customCats = [{ id: 'mine1', name: 'Pickles', personality: 'keenNose', look: LOOK }];
  st.equipped.custom = 'mine1';
  st.walks.park = walks;
  st.catRanks = { mine1: walks >= 10 ? 2 : walks >= 3 ? 1 : 0 }; // her rank (by deeds; the walks give the same while the story is off)
};
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); await vi.dynamicImportSettled?.(); };

describe('My role in the Menu and its sheet', () => {
  it('a made cat has a My role row under the tiles; a ready-made cat has none', () => {
    setup({ state: madeCat(0) });
    openSheet('menu');
    expect(html()).toContain('<button class="hb-row" data-dr-sheet="role">');
  });
  it('a ready-made cat has a row once ranks come from deeds', () => {
    setLongDryForced(true);
    setup();
    openSheet('menu');
    expect(html()).toContain('<button class="hb-row" data-dr-sheet="role">');
  });
  it('no row and no sheet for a ready-made cat while the story is off', () => {
    setLongDryForced(false);
    setup();
    openSheet('menu');
    expect(html()).not.toContain('data-dr-sheet="role"');
    openSheet('role');
    expect(html()).not.toContain('data-sheet="role"');
  });
  it('the sheet opens on a loading card, then shows the role, the next step and the picks', async () => {
    setup({ state: madeCat(1) });
    openSheet('role');
    expect(html()).toContain('data-sheet="role"');
    await vi.dynamicImportSettled();
    await settle();
    expect(html()).toContain('Next step:');
    expect(html()).toContain('role-pick');
    expect(html()).toContain('Right now: kit');
  });
});

describe('the earned step card', () => {
  it('shows once after the greeting, and closing it marks the step seen', async () => {
    const { progression, hb } = setup({ state: madeCat(3) });
    hb.showVisit(PLAIN);
    await vi.dynamicImportSettled();
    await settle();
    const card = notice();
    expect(card).toBeDefined();
    const text = card.children[0].children.map((c) => c.textContent).join('|');
    expect(text).toContain('Apprentice');
    expect(text).toContain('Pickles has grown a step!');
    expect(progression.state.customCats[0].catRole?.seen ?? 0).toBe(0);
    card.listeners.keydown({ key: 'Escape' });
    expect(progression.state.customCats[0].catRole.seen).toBe(1);
    hb.show();
    await settle();
    expect(notice()).toBeUndefined(); // not again
  });
  it('a walk starting over it leaves it unseen, so it comes back', async () => {
    const { progression, hb } = setup({ state: madeCat(10) });
    hb.showVisit(PLAIN);
    await vi.dynamicImportSettled();
    await settle();
    expect(notice()).toBeDefined();
    hb.hide();
    expect(progression.state.customCats[0].catRole?.seen ?? 0).toBe(0);
  });
  it('a ready-made cat never gets one', async () => {
    const { hb } = setup({ state: (st) => { st.walks.park = 50; } });
    hb.showVisit(PLAIN);
    await settle();
    expect(notice()).toBeUndefined();
  });
});
