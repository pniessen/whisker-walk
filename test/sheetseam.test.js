import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { memoryStorage as memStorage } from './helpers/storage.js';
import { readSource } from './helpers/readsrc.js';

// The Journal, the things-to-wear page, the gift-code form and the map's pan are one lazy chunk (src/ui/sheetkit.js,
// review E). Under vitest the kit is in its slot at once; here the slot is emptied to prove the late path.
let openSheet = null;
vi.mock('../src/thumbnails.js', () => ({ fillFoundThumbs: () => {}, menuThumbnails: () => ({ cats: {}, accessories: {} }) }));
vi.mock('../src/ui/catstage.js', () => ({ createCatStage: () => ({ setVisible() {} }) }));
const stub = {
  ui: { mapCard: null },
  html: ({ headerHtml }) => `<header>${headerHtml}</header>`,
  afterRender() {}, handleClick() { return false; }, clearPreview() {},
  placesHtml: () => '<div class="dr-where"></div>',
  closeWardrobe() {}, handleInput() { return false; }, captureFocus() { return null; }, startAllowed() { return true; },
  back: vi.fn(() => true), restoreFocus: vi.fn(), handleKeydown: vi.fn(() => false),
};
vi.mock('../src/ui/dressingroomview.js', () => ({ createDressingRoom: (opts) => { openSheet = opts.onOpenSheet; return stub; } }));

const { createHomeBase } = await import('../src/ui/homebase.js');
const { createProgression } = await import('../src/progression.js');
const seam = await import('../src/ui/sheetseam.js');

function fakeEl(doc) {
  const el = {
    ownerDocument: doc, className: '', innerHTML: '', textContent: '', id: '', type: '',
    children: [], listeners: {}, attrs: {}, style: {}, classes: new Set(),
    setAttribute(k, v) { el.attrs[k] = v; },
    appendChild(c) { el.children.push(c); c.parent = el; },
    append(...cs) { for (const c of cs) el.appendChild(c); },
    addEventListener(t, f) { el.listeners[t] = f; },
    remove() {}, querySelector() { return null; }, focus() {}, after(c) { doc.body.appendChild(c); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, bottom: 200 }; },
  };
  el.classList = { add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c), contains: (c) => el.classes.has(c) };
  return el;
}
let doc;
let kit;
beforeEach(() => {
  doc = { defaultView: { innerWidth: 375, innerHeight: 812 } };
  doc.createElement = () => fakeEl(doc);
  doc.body = fakeEl(doc);
  doc.root = fakeEl(doc);
  doc.getElementById = (id) => (id === 'homebase' ? doc.root : null);
  globalThis.document = doc;
  kit = seam.sheets.kit;
});
afterEach(() => { delete globalThis.document; seam.sheets.kit = kit; });

function make() {
  const progression = createProgression(memStorage());
  const settings = { get: () => null, set() {}, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
  const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: null, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
  hb.show();
  return hb;
}

describe('a sheet opened before its kit has arrived', () => {
  it('shows one line, then draws itself when the chunk lands (the Journal)', async () => {
    seam.sheets.kit = null;
    make();
    openSheet('journal');
    expect(doc.root.innerHTML).toContain('sheet-loading');
    expect(doc.root.innerHTML).not.toContain('journal-section');
    await vi.waitFor(() => expect(doc.root.innerHTML).toContain('journal-section'));
    expect(doc.root.innerHTML).not.toContain('sheet-loading');
    expect(seam.sheets.kit).toBeTruthy();
  });

  it('does the same for the Gift code', async () => {
    seam.sheets.kit = null;
    make();
    openSheet('code');
    expect(doc.root.innerHTML).toContain('sheet-loading');
    await vi.waitFor(() => expect(doc.root.innerHTML).toContain('redeem-form'));
  });

  it('does not draw a sheet she has left meanwhile', async () => {
    seam.sheets.kit = null;
    make();
    openSheet('journal');
    openSheet('settings');
    await seam.loadSheetKit();
    expect(doc.root.innerHTML).not.toContain('journal-section');
  });

  it('does not draw or wire anything once Start has hidden the home screen (Journal, Gift code)', async () => {
    seam.sheets.kit = null;
    const hb = make();
    openSheet('journal');
    const before = doc.root.innerHTML;
    hb.hide();
    await seam.loadSheetKit();
    await Promise.resolve();
    expect(doc.root.innerHTML).toBe(before);
    expect(doc.root.innerHTML).not.toContain('journal-section');
  });

  it('opening the Menu fetches the kit before she asks for a tile', async () => {
    seam.sheets.kit = null;
    make();
    openSheet('menu');
    await vi.waitFor(() => expect(seam.sheets.kit).toBeTruthy());
  });
});

describe('the idle prefetch of the kit', () => {
  beforeEach(() => seam.forgetPrefetch());
  afterEach(() => { delete globalThis.requestIdleCallback; });
  it('is asked for once after home is shown, fetches the kit when idle, and never again', async () => {
    seam.sheets.kit = null;
    const idle = vi.fn();
    globalThis.requestIdleCallback = idle;
    const hb = make();
    expect(idle).toHaveBeenCalledTimes(1);
    expect(idle.mock.calls[0][1]).toEqual({ timeout: 4000 });
    expect(seam.sheets.kit).toBeNull(); // not before the browser is idle
    idle.mock.calls[0][0]();
    await vi.waitFor(() => expect(seam.sheets.kit).toBeTruthy());
    hb.hide(); hb.show();
    expect(idle).toHaveBeenCalledTimes(1);
  });
  it('falls back to a timer, and does nothing if a walk has the screen by then', () => {
    vi.useFakeTimers();
    try {
      seam.sheets.kit = null;
      const hb = make();
      hb.hide();
      vi.advanceTimersByTime(2500);
      expect(seam.sheets.kit).toBeNull();
    } finally { vi.useRealTimers(); }
  });
});

describe('start-up never holds the lazy sheets', () => {
  it('sheetseam.js and homebase.js reach the kit only through import()', () => {
    const seamSrc = readSource('src/ui/sheetseam.js');
    expect(seamSrc).not.toMatch(/^import[^\n]*sheetkit\.js/m);
    const home = readSource('src/ui/homebase.js');
    for (const f of ['journal.js', 'foundwear/journal.js', 'redeem.js', 'mappan.js']) {
      expect(home, f).not.toMatch(new RegExp(`^import[^\\n]*${f.replace('.', '\\.')}'`, 'm'));
    }
  });
});

describe('a kit that cannot be fetched', () => {
  it('says so in one plain line instead of Opening... for ever, and the next draw tries again', async () => {
    vi.resetModules();
    vi.stubEnv('MODE', 'production'); // no eager kit in this copy of the seam
    vi.doMock('../src/ui/sheetkit.js', () => { throw new Error('offline'); });
    const s2 = await import('../src/ui/sheetseam.js');
    expect(s2.sheets.kit).toBeNull();
    let open = true;
    const render = vi.fn();
    expect(s2.lateSheetHtml(() => open, render)).toContain('Opening');
    await vi.waitFor(() => expect(render).toHaveBeenCalledTimes(1));
    const line = s2.lateSheetHtml(() => open, render);
    expect(line).toContain('Couldn’t open this just now');
    expect(line).not.toContain('Opening');
    open = false; // the draw after the message fetches afresh (the failed import was forgotten)
    expect(s2.lateSheetHtml(() => open, render)).toContain('Opening');
    vi.unstubAllEnvs();
    vi.doUnmock('../src/ui/sheetkit.js');
  });
});
