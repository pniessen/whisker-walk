// Settings > Map style takes effect: the keeper rebuilds a kept map made in the other style, and the address speaks once per page.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createSettings } from '../src/settings.js';
import { memoryStorage } from '../src/safestorage.js';
import { walkMapStyle, walkMapLocks, createWalkMapDoor } from '../src/ui/walkmaphook.js';

const made = vi.hoisted(() => /** @type {string[]} */ ([]));
const fakeScene = () => ({
  canvas: { addEventListener() {}, remove() {} }, cam: { panned: false, pan: { x: 0, z: 0 }, setReduced() {} }, camera: { updateMatrixWorld() {} },
  setModel() {}, resize() {}, putCat() {}, follow() {}, step: () => false, render() {}, anchor: () => null, project: () => null,
  showGatesOf() {}, setCat() {}, dispose() {},
});
vi.mock('../src/worldwalk/boardstyle.js', () => ({ boardScene: () => () => { made.push('board'); return fakeScene(); } }));
vi.mock('../src/worldwalk/scene.js', async (orig) => ({ ...(await orig()), createWorldScene: () => { made.push('diorama'); return fakeScene(); } }));

const el = () => {
  const parts = new Map();
  return {
    innerHTML: '', textContent: '', className: '', childElementCount: 0, classList: { add() {}, toggle() {}, remove() {} }, setAttribute() {}, remove() {}, prepend() {},
    querySelector(/** @type {string} */ sel) { if (!parts.has(sel)) parts.set(sel, el()); return parts.get(sel); },
    querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ width: 800, height: 600 }),
  };
};
const state = () => ({ cats: [], paws: 0, unlockedAreas: ['neighborhood'], currentArea: 'neighborhood' });
const stubDom = () => {
  vi.stubGlobal('document', { createElement: () => el(), addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', () => {});
};

afterEach(() => { vi.unstubAllGlobals(); made.length = 0; });

function setup(search = '') {
  stubDom();
  vi.stubGlobal('location', { search });
  const settings = createSettings(memoryStorage());
  const host = { replaceChildren() {} };
  const door = createWalkMapDoor({ root: { querySelector: () => host }, getState: state, getIsTouch: () => false, reduced: () => false, settings, live: () => true });
  const open = async (/** @type {number} */ n) => { door.mount(); await vi.waitFor(() => expect(made.length).toBe(n), { timeout: 8000 }); };
  return { settings, door, open };
}

describe('Settings > Map style', () => {
  it('Board in Settings gives the board scene; switching back gives the diorama (the map was let go in between)', async () => {
    const { settings, door, open } = setup();
    settings.set('mapStyle', 'board'); await open(1); expect(made).toEqual(['board']);
    door.drop(false); settings.set('mapStyle', 'diorama'); await open(2); expect(made).toEqual(['board', 'diorama']);
  });
  it('a map KEPT while the page was drawn over is made again when the style changed meanwhile', async () => {
    const { settings, door, open } = setup();
    await open(1); expect(made).toEqual(['diorama']);
    door.drop(true); settings.set('mapStyle', 'board'); await open(2); expect(made).toEqual(['diorama', 'board']);
    door.drop(true); door.mount(); await new Promise((r) => setTimeout(r, 30));
    expect(made).toEqual(['diorama', 'board']); // the style did not change: the kept map is reused
  });
  it('?mapstyle=diorama in the address does not undo a later Settings change', async () => {
    const { settings, door, open } = setup('?mapstyle=diorama&maplocks=hidden');
    await open(1); expect(made).toEqual(['diorama']);
    settings.set('mapStyle', 'board'); settings.set('mapLocks', 'next');
    door.drop(false); await open(2);
    expect(made).toEqual(['diorama', 'board']);
    expect(settings.get('mapStyle')).toBe('board'); expect(settings.get('mapLocks')).toBe('next');
  });
  it('the plain functions still let a given address set the style and the locks', () => {
    const s = createSettings(memoryStorage());
    expect(walkMapStyle('?mapstyle=board', s)).toBe('board');
    expect(walkMapLocks('?maplocks=next', s)).toBe('next');
  });
});

describe('a board chunk that fails to load', () => {
  it('is logged through note(), and today\'s look shows', async () => {
    vi.resetModules();
    vi.doMock('../src/worldwalk/boardstyle.js', () => { throw new Error('chunk gone'); });
    const diag = await import('../src/diagnostics.js');
    const spy = vi.spyOn(diag, 'note').mockImplementation(() => {});
    const { createDoor } = await import('../src/worldwalk/index.js');
    stubDom();
    const host = { replaceChildren() {} };
    const door = createDoor({ root: { querySelector: () => host }, getState: state, getIsTouch: () => false, reduced: () => false, live: () => true, style: () => 'board' });
    door.mount();
    await vi.waitFor(() => expect(made).toEqual(['diorama']), { timeout: 8000 });
    expect(spy).toHaveBeenCalled();
    vi.doUnmock('../src/worldwalk/boardstyle.js');
  });
  it('keeps the plain map it built until the Settings choice changes, then may try Board again', async () => {
    vi.resetModules();
    vi.doMock('../src/worldwalk/boardstyle.js', () => { throw new Error('chunk gone'); });
    const diag = await import('../src/diagnostics.js');
    const spy = vi.spyOn(diag, 'note').mockImplementation(() => {});
    spy.mockClear();
    const { createDoor } = await import('../src/worldwalk/index.js');
    stubDom();
    let want = 'board';
    const host = { replaceChildren() {} };
    const door = createDoor({ root: { querySelector: () => host }, getState: state, getIsTouch: () => false, reduced: () => false, live: () => true, style: () => want });
    const redraw = async () => { door.drop(true); door.mount(); await new Promise((r) => setTimeout(r, 30)); };
    door.mount();
    await vi.waitFor(() => expect(made).toEqual(['diorama']), { timeout: 8000 });
    await redraw();
    expect(made).toEqual(['diorama']); // mounted twice, built once
    expect(spy).toHaveBeenCalledTimes(1);
    want = 'diorama';
    await redraw();
    await vi.waitFor(() => expect(made).toEqual(['diorama', 'diorama']), { timeout: 8000 });
    vi.doUnmock('../src/worldwalk/boardstyle.js');
    vi.resetModules(); // (the download works this time)
    vi.doMock('../src/worldwalk/boardstyle.js', () => ({ boardScene: () => () => { made.push('board'); return fakeScene(); } }));
    want = 'board';
    await redraw();
    await vi.waitFor(() => expect(made).toEqual(['diorama', 'diorama', 'board']), { timeout: 8000 });
    vi.doUnmock('../src/worldwalk/boardstyle.js');
  });
});
