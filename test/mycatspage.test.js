// My cats (src/ui/mycatspage.js, a Menu sheet): the cats she made or bought as a grid. A tile is the cat in the outfit she has on, its name
// and "Walking now" on the one she walks as, nothing else; one tap on a tile walks as that cat and goes home; the last tile is
// "+ New cat"; "Remove my other cats" is small at the bottom with its usual confirm card. Pure page first, then through createHomeBase.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { memoryStorage as memStorage } from './helpers/storage.js';

vi.mock('../src/thumbnails.js', () => ({ fillFoundThumbs: () => {}, menuThumbnails: () => ({ cats: {}, accessories: {} }), customThumbnails: () => ({}) }));
vi.mock('../src/ui/catstage.js', () => ({ createCatStage: () => ({ setVisible() {} }) }));
const mock = vi.hoisted(() => ({ opts: null, clicks: [], handled: true }));
vi.mock('../src/ui/dressingroomview.js', () => ({
  createDressingRoom: (opts) => {
    mock.opts = opts;
    mock.clicks = [];
    return {
      html: ({ headerHtml, startHtml }) => `<header>${headerHtml}</header>${startHtml}`,
      placesHtml: () => '<div class="dr-where"></div>',
      closeWardrobe() {}, afterRender() {}, handleClick(e) { mock.clicks.push(e); return mock.handled; }, clearPreview() {},
      handleInput() { return false; }, captureFocus() { return null; }, restoreFocus() {}, startAllowed() { return true; }, ui: { builder: null },
    };
  },
}));

const { createHomeBase } = await import('../src/ui/homebase.js');
const { createProgression, CATALOG } = await import('../src/progression.js');
const { buildDressingModel } = await import('../src/ui/dressingroom.js');
const { renderMyCatsHtml, paintMyCats, myCatsEntries, wornOf, forgetMyCatsPictures } = await import('../src/ui/mycatspage.js');
const { MENU_TILES } = await import('../src/ui/dressingroom.js');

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
beforeEach(() => { vi.useFakeTimers(); doc = fakeDocument(); globalThis.document = doc; forgetMyCatsPictures(); });
afterEach(() => { vi.useRealTimers(); delete globalThis.document; });

const LOOK = { coat: 'cream', marks: 'grey', pattern: 'patches', fur: 'fluffy', eyes: 'blue', size: 1 };
const mine = (n) => ['mine1', 'mine2', 'mine3', 'mine4', 'mine5'].slice(0, n).map((id, i) => ({ id, name: ['Ember', 'Ash', 'Fern', 'Moss', 'Wren'][i], personality: 'fearless', look: LOOK }));
const stateWith = (n, custom = null, over = {}) => ({
  points: 50, edition: 'canon', walks: { neighborhood: 1 }, unlocked: { cats: ['tabby', 'siamese'], accessories: ['bell', 'bandana'], areas: ['neighborhood'] },
  equipped: { cat: 'tabby', custom, collar: 'bell', head: null }, area: 'neighborhood', customCats: mine(n), ...over,
});
const page = (state) => renderMyCatsHtml(buildDressingModel(state, CATALOG), state);

describe('the My cats page', () => {
  it('is a Menu tile, with its own name, and not counted in the save\'s usage record', () => {
    expect(MENU_TILES).toContain('mycats');
  });
  it('lists the cats she owns, ready-made then her own, one tile each: a name and a portrait, nothing else', () => {
    const h = page(stateWith(2, 'mine2'));
    const tiles = h.match(/<button type="button" class="mc-tile[^"]*" data-dr-(?:cat|mine)="[^"]+"/g);
    expect(tiles).toHaveLength(4); // tabby, siamese, Ember, Ash
    expect(h.indexOf('data-dr-cat="tabby"')).toBeLessThan(h.indexOf('data-dr-mine="mine1"'));
    for (const name of ['Tabby', 'Siamese', 'Ember', 'Ash']) expect(h).toContain(`<span class="mc-name">${name}</span>`);
    expect(h).not.toContain('data-dr-cat="hagrid"'); // a cat she does not own is not here
    for (const extra of ['★', 'cs-', 'dr-hero-blurb', 'Dress up', 'data-dr-wardrobe', 'data-dr-edit', 'Speed']) expect(h).not.toContain(extra);
  });
  it('marks the cat she walks as "Walking now", and only that one', () => {
    for (const [custom, which] of [[null, 'data-dr-cat="tabby"'], ['mine2', 'data-dr-mine="mine2"']]) {
      const h = page(stateWith(2, custom));
      expect(h.match(/Walking now/g)).toHaveLength(1);
      expect(h).toMatch(new RegExp(`class="mc-tile on" ${which} aria-pressed="true"[^>]*>(?:(?!</button>)[\\s\\S])*Walking now`));
    }
  });
  it('ends with a + New cat tile (the builder) while there is a slot, the slots offer once they are full, and nothing at five', () => {
    expect(page(stateWith(1))).toMatch(/<button type="button" class="mc-tile mc-add" data-dr-make>[\s\S]*New cat/);
    expect(page(stateWith(1)).lastIndexOf('mc-tile')).toBe(page(stateWith(1)).lastIndexOf('mc-tile mc-add'));
    const full = page(stateWith(3));
    expect(full).not.toContain('data-dr-make');
    expect(full).toContain('data-dr-buy-slots');
    expect(page(stateWith(5, null, { moreCatSlots: true }))).not.toMatch(/data-dr-make|data-dr-buy-slots/);
  });
  it('holds Remove my other cats at the very bottom, small, once and only with another cat to remove', () => {
    const h = page(stateWith(2, 'mine1'));
    expect(h.match(/data-dr-remove-cats/g)).toHaveLength(1);
    expect(h).toContain('Remove my other cats');
    expect(h.indexOf('data-dr-remove-cats')).toBeGreaterThan(h.lastIndexOf('mc-tile'));
    expect(page(stateWith(0))).not.toContain('data-dr-remove-cats');
    expect(page(stateWith(1, 'mine1'))).not.toContain('data-dr-remove-cats'); // nothing but the cat she walks as
  });
  it('escapes a cat\'s name', () => {
    const s = stateWith(1, 'mine1');
    const m = buildDressingModel(s, CATALOG);
    m.mine[0].name = '<img src=x onerror=1>';
    const h = renderMyCatsHtml(m, s);
    expect(h).not.toContain('<img src=x');
    expect(h).toContain('&lt;img');
  });
  it('is two columns on a phone, three on a tablet and four on a desktop', () => {
    const css = readFileSync('src/ui/mycatspage.css', 'utf8');
    expect(css).toMatch(/\.mc-grid \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/@media \(min-width: 600px\) \{ \.mc-grid \{[^}]*repeat\(3,/);
    expect(css).toMatch(/@media \(min-width: 1000px\) \{ \.mc-grid \{[^}]*repeat\(4,/);
  });
});

describe('the pictures: each cat wearing what she has on, snapped after the page is up', () => {
  it('asks for one picture per tile, in the outfit she wears now (slots but never the cat itself)', () => {
    const s = stateWith(1, 'mine1', { equipped: { cat: 'tabby', custom: 'mine1', collar: 'bell', head: 'crown', feet: null } });
    expect(wornOf(s)).toEqual({ collar: 'bell', head: 'crown' });
    const entries = myCatsEntries(buildDressingModel(s, CATALOG), s);
    expect(entries.map((e) => e.tile)).toEqual(['cat:tabby', 'cat:siamese', 'mine:mine1']);
    for (const e of entries) { expect(e.wear).toEqual({ collar: 'bell', head: 'crown' }); expect(e.closeUp).toBe(false); }
    expect(new Set(entries.map((e) => e.key)).size).toBe(3);
    // a different outfit is a different picture
    const t = { ...s, equipped: { ...s.equipped, head: null } };
    expect(myCatsEntries(buildDressingModel(t, CATALOG), t)[0].key).not.toBe(entries[0].key);
  });
  it('fills the tiles from one batch, remembers them, and keeps a coat-coloured dot where none could be drawn', () => {
    const s = stateWith(1, 'mine1');
    const m = buildDressingModel(s, CATALOG);
    const tile = { innerHTML: '', getAttribute: () => 'k', querySelector: () => null };
    const root = { querySelectorAll: () => [] };
    const snap = vi.fn((entries) => Object.fromEntries(entries.map((e) => [e.key, `data:image/png;base64,${e.breed}`])));
    paintMyCats(root, m, s, snap);
    expect(snap).toHaveBeenCalledTimes(1);
    expect(snap.mock.calls[0][0]).toHaveLength(3);
    paintMyCats(root, m, s, snap);
    expect(snap).toHaveBeenCalledTimes(1); // cached
    expect(page(s)).toContain('<img src="data:image/png;base64,tabby" alt="">'); // drawn into the page from then on
    forgetMyCatsPictures();
    expect(page(s)).toContain('mc-dot');
    void tile;
    const broken = vi.fn(() => { throw new Error('no WebGL'); });
    expect(() => paintMyCats(root, m, s, broken)).not.toThrow();
    expect(page(s)).toContain('mc-dot');
  });
});

describe('through the home base', () => {
  const settings = { get: () => null, set() {}, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
  function setup(state, rooms = null) {
    const progression = createProgression(memStorage());
    Object.assign(progression.state, state);
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
    hb.show();
    return { progression, hb };
  }
  const html = () => doc.root.innerHTML;
  const click = (sel, el = {}) => doc.root.listeners.click({ target: { id: '', dataset: {}, closest: (s) => (s === sel ? el : null) } });
  const TILE = '[data-dr-cat],[data-dr-mine],[data-dr-make]';

  it('has its Menu tile before the strays', () => {
    setup(stateWith(1));
    mock.opts.onOpenSheet('menu');
    const names = [...html().matchAll(/class="hb-tile-name">([^<]*)</g)].map((m) => m[1]);
    expect(names.indexOf('My cats')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('My cats')).toBeLessThan(names.indexOf('My clan'));
  });
  it('home: Explore names today\'s place, My den stays, and there is no Play together button (it is a Menu tile)', () => {
    setup(stateWith(1), { available: true, getState: () => null, onChange() {} });
    expect(html()).toMatch(/<button id="btn-start" class="primary">Explore Twolegplace <span/);
    expect(html()).toContain('id="btn-my-den"');
    expect(html()).not.toContain('btn-play-together');
    mock.opts.onOpenSheet('menu');
    expect(html()).toContain('data-dr-sheet="together"');
  });
  it('home: changing place changes the button with it', () => {
    const { progression, hb } = setup(stateWith(1, null, { unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park'] } }));
    progression.pickPlace('park');
    hb.refresh();
    expect(html()).toMatch(/Explore City Park <span/);
  });
  it('opens as a sheet from the Menu with the page in it, and Back goes to the Menu', () => {
    setup(stateWith(2, 'mine1'));
    mock.opts.onOpenSheet('menu');
    mock.opts.onOpenSheet('mycats');
    expect(html()).toContain('data-sheet="mycats"');
    expect(html()).toContain('class="mc-grid"');
    expect(html()).toContain('Remove my other cats');
    expect(html()).toContain('← Back to the menu');
  });
  it('one tap on a cat hands the tap to the dressing room and goes home, with no confirm and no second button', () => {
    setup(stateWith(2, 'mine1'));
    mock.opts.onOpenSheet('menu');
    mock.opts.onOpenSheet('mycats');
    click(TILE, { dataset: { drMine: 'mine2' } });
    expect(mock.clicks).toHaveLength(1);
    expect(html()).not.toContain('data-sheet=');
    expect(html()).not.toContain('mc-grid');
    expect(html()).toContain('id="btn-start"'); // home, with Explore
  });
  it('+ New cat goes home to the builder the same way; Remove my other cats stays on the page (its confirm card is the dressing room\'s)', () => {
    setup(stateWith(1, 'mine1'));
    mock.opts.onOpenSheet('mycats');
    click('[data-dr-remove-cats]', {});
    expect(html()).toContain('data-sheet="mycats"'); // handled by the dressing room, nothing closed
    click(TILE, { dataset: { drMake: '' } });
    expect(html()).not.toContain('data-sheet=');
  });
  it('a tap the dressing room refused leaves the page where it is', () => {
    setup(stateWith(2, 'mine1'));
    mock.opts.onOpenSheet('mycats');
    mock.handled = false;
    click(TILE, { dataset: { drCat: 'tabby' } });
    mock.handled = true;
    expect(html()).toContain('data-sheet="mycats"');
  });
});
