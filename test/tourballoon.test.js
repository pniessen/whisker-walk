// Juniper's tour balloon (?tour=1): off without the flag; the stops; the one-mesh balloon; the map's mark, the card and the flight
// by keyboard and touch; and a whole trip there and home again on the real walk lifecycle, with nothing new in the save.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { walkHarness, fakeDocument } from './helpers/walkharness.js';
import { tourOn, tourSeam } from '../src/tourflag.js';
import { STOPS, openStops, MAP_HIT_R } from '../src/tour/stops.js';
import { tourWords } from '../src/tour/words.js';
import { buildBalloon } from '../src/tour/balloon.js';
import { openCard, flight, markMap, FLIGHT_MS, FADE_MS } from '../src/tour/ui.js';
import { postcardArt } from '../src/tour/art.js';
import { HOME_NEAR, DROP_SECS } from '../src/tour/land.js';
import { install } from '../src/tour/index.js';
import { createTourBalloon } from '../src/worldwalk/tourballoon.js';
import { createLife } from '../src/worldwalk/life/index.js';
import { AREA_LOADERS } from '../src/world/areas.js';
import { bus } from '../src/events.js';

// A small page: elements with attributes, children and listeners; enough selectors for the tour's own code.
function page() {
  const listeners = () => {
    const map = new Map();
    return {
      add(type, fn) { (map.get(type) ?? map.set(type, new Set()).get(type)).add(fn); },
      remove(type, fn) { map.get(type)?.delete(fn); },
      fire(type, props = {}) {
        const ev = { type, target: null, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...props };
        for (const fn of [...(map.get(type) ?? [])]) fn(ev);
        return ev;
      },
    };
  };
  const matches = (el, sel) => {
    const attr = /^\[([\w-]+)\]$/.exec(sel);
    if (attr) return el.attrs.has(attr[1]);
    const [tag, cls] = sel.split('.');
    return el.tagName === tag && (!cls || (el.attrs.get('class') ?? '').split(' ').includes(cls));
  };
  const doc = { activeElement: null };
  function element(tag) {
    const on = listeners();
    const el = {
      tagName: tag, ownerDocument: doc, attrs: new Map(), children: [], parentNode: null, style: {}, textContent: '',
      setAttribute: (k, v) => el.attrs.set(k, String(v)),
      getAttribute: (k) => el.attrs.get(k) ?? null,
      set type(v) { el.attrs.set('type', v); },
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      remove() { if (el.parentNode) el.parentNode.children = el.parentNode.children.filter((c) => c !== el); el.parentNode = null; },
      addEventListener: on.add, removeEventListener: on.remove, fire: on.fire,
      focus() { doc.activeElement = el; },
      all() { return el.children.flatMap((c) => [c, ...c.all()]); },
      querySelectorAll: (sel) => el.all().filter((c) => matches(c, sel)),
      querySelector: (sel) => el.querySelectorAll(sel)[0] ?? null,
    };
    return el;
  }
  const keys = listeners(), winKeys = listeners();
  const win = {
    addEventListener: winKeys.add, removeEventListener: winKeys.remove, fire: winKeys.fire,
    setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (id) => clearTimeout(id),
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    navigator: { getGamepads: () => win.pads }, pads: [], matchMedia: () => ({ matches: false }),
  };
  Object.assign(doc, {
    createElement: element, createElementNS: (_ns, tag) => element(tag), body: element('body'), defaultView: win,
    getElementById: (id) => doc.body.all().find((c) => c.attrs.get('id') === id) ?? null,
    addEventListener: keys.add, removeEventListener: keys.remove, fire: keys.fire,
  });
  return { doc, win };
}
const byId = (doc, id) => doc.getElementById(id);
const pick = (doc, sel) => doc.body.querySelector(sel);
const go = (search) => vi.stubGlobal('location', { search });

afterEach(() => { tourSeam.close?.(); tourSeam.open = null; vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('the flag', () => {
  it('is on in a browser unless the address says ?tour=0', () => {
    for (const search of ['', '?detour=0', '?tour=11', '?x=1&tour=1']) { go(search); expect(tourOn(), search).toBe(true); }
    for (const search of ['?tour=0', '?x=1&tour=0']) { go(search); expect(tourOn(), search).toBe(false); }
    vi.unstubAllGlobals(); vi.stubGlobal('location', undefined);
    expect(tourOn(), 'no address bar: off').toBe(false);
  });
  it('adds the 3-D map balloon, with the map’s extras, only when on', async () => {
    const make = async (search, drop = false) => {
      go(search);
      const view = page().doc.createElement('div'), added = [], redraw = vi.fn();
      const life = createLife(/** @type {any} */ ({ view, redraw, reduced: () => false, lite: false, scene: { style: null, anchorOf: () => null, add: (o) => added.push(o), setCue: () => {}, parts: new Map(), coast: null } }));
      if (drop) life.dispose();
      await import('../src/worldwalk/tourballoon.js');
      await new Promise((done) => setTimeout(done, 20));
      return { added, view, redraw, life };
    };
    expect((await make('?tour=0')).view.children).toHaveLength(0);
    const on = await make('?tour=1');
    expect(on.added.map((o) => o.name)).toContain('tour-balloon');
    expect(on.view.querySelector('[data-tour-balloon]')).toBeTruthy();
    expect(on.redraw).toHaveBeenCalled();
    on.life.dispose();
    expect(on.view.querySelector('[data-tour-balloon]')).toBeNull();
    expect((await make('?tour=1', true)).view.children, 'the map left before the chunk came').toHaveLength(0);
  });
  it('start-up fetches the tour only behind the flag', () => {
    const main = readSource('src/main.js');
    expect(main.match(/tour\/index\.js/g)).toHaveLength(1);
    expect(main).toContain("if (tourOn()) import('./tour/index.js')");
  });
});

describe('the stops', () => {
  const real = { id: 'venice', areaId: 'venice', flag: (s) => s.includes('venice=1'), balloon: { x: 0, z: 0 }, arrive: { x: 0, z: 4, yaw: 0 } };
  it('offers the practice stop while no real stop is open', () => {
    expect(openStops(AREA_LOADERS, '?terraces=0&greatwall=0&castlehill=0&polder=0&clockbend=0&canallock=0&silverleaf=0&paris=0').map((s) => s.id)).toEqual(['practice']); // terraces, greatwall, castlehill, polder, clockbend, canallock and silverleaf are on by default: turn them off here
    expect(openStops({ hollow: 1 }, '?venice=1', [...STOPS, real]).map((s) => s.id)).toEqual(['practice']); // not built
    expect(openStops({ hollow: 1, venice: 1 }, '', [...STOPS, real]).map((s) => s.id)).toEqual(['practice']); // flag off
  });
  it('offers a real stop once its world is built and its flag is on', () => {
    expect(openStops({ hollow: 1, venice: 1 }, '?venice=1', [...STOPS, real]).map((s) => s.id)).toEqual(['venice']);
  });
  it('names every stop in both word sets, and Juniper speaks one plain line', () => {
    for (const mode of ['off', 'on']) {
      for (const s of STOPS) expect(tourWords(mode).names[s.id]).toBeTruthy();
      expect(tourWords(mode).arrive).toMatch(/^Juniper: /);
    }
  });
});

describe('the balloon', () => {
  it('is one mesh with one material, Juniper baked into it, and draws no random number', () => {
    const rnd = vi.spyOn(Math, 'random');
    const b = buildBalloon();
    expect(rnd).not.toHaveBeenCalled();
    rnd.mockRestore();
    expect(b.mesh.children).toHaveLength(0);
    expect(Array.isArray(b.mesh.material)).toBe(false);
    expect(b.mesh.castShadow).toBe(false);
    const g = b.mesh.geometry;
    expect(g.getAttribute('color').count).toBe(g.getAttribute('position').count);
    expect(g.getAttribute('position').count / 3).toBeLessThan(6000);
    g.computeBoundingBox();
    expect(g.boundingBox.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(g.boundingBox.max.y).toBeGreaterThan(4);
    expect(g.boundingBox.max.y).toBeLessThan(5.2);
    b.dispose();
  });
});

describe('the marks on the maps', () => {
  it('the 2-D map gets one keyboard button of its own, 44 px at the least zoom', () => {
    const { doc } = page();
    const map = doc.createElement('svg');
    map.setAttribute('class', 'territory-map world-map');
    doc.body.appendChild(map);
    const open = vi.fn();
    expect(markMap(doc.body, 'Juniper’s balloon', open)).toBe(true);
    expect(markMap(doc.body, 'Juniper’s balloon', open)).toBe(false);
    const mark = pick(doc, '[data-tour-balloon]');
    expect(mark.getAttribute('role')).toBe('button');
    expect(mark.getAttribute('tabindex')).toBe('0');
    expect(mark.getAttribute('data-dr-map-place')).toBeNull(); // not a place: no place card
    expect(MAP_HIT_R * 2).toBeGreaterThanOrEqual(92);
    mark.fire('click');
    mark.fire('keydown', { key: 'Enter' });
    mark.fire('keydown', { key: ' ' });
    mark.fire('keydown', { key: 'a' });
    expect(open).toHaveBeenCalledTimes(3);
  });
  it('the 3-D map gets the floating mesh and a named button; dispose takes both back', () => {
    const { doc } = page();
    const view = doc.createElement('div');
    const added = [];
    let reduced = false;
    const f = createTourBalloon(/** @type {any} */ ({ view, reduced: () => reduced, lite: false, scene: { style: null, anchorOf: () => null, add: (o) => added.push(o) } }));
    expect(added).toHaveLength(1);
    const label = view.querySelector('[data-tour-balloon]');
    expect(label.children[0].textContent).toBe('Juniper’s balloon');
    f.placed(() => ({ x: 10, y: 20 }));
    expect(label.style.visibility).toBe('visible');
    f.placed(() => null);
    expect(label.style.visibility).toBe('hidden');
    expect(f.tick(0.5, 0)).toBe(true);
    reduced = true;
    expect(f.tick(0.5, 0)).toBe(false);
    tourSeam.open = vi.fn();
    label.fire('click');
    expect(tourSeam.open).toHaveBeenCalled();
    f.dispose();
    expect(view.children).toHaveLength(0);
  });
});

// Each stop's postcard is its own flat picture (src/tour/art.js): the Andean Terraces, the Great Wall, and the default hills for the practice stop.
describe('the postcards: each stop its own picture', () => {
  const SHAPES = new Set(['svg', 'g', 'rect', 'circle', 'ellipse', 'path', 'line', 'polygon', 'polyline']);
  const tags = (/** @type {any} */ el) => [el.tagName, ...el.children.flatMap(tags)];
  const shape = (/** @type {any} */ el) => JSON.stringify([el.tagName, [...el.attrs].sort(), el.children.map(shape)]);
  const art = (/** @type {string} */ id) => postcardArt(page().doc, id);
  const ALL = ['practice', 'terraces', 'greatwall', 'silverleaf', 'castlehill', 'clockbend', 'polder', 'canallock', 'paris'];
  it.each(ALL)('%s: one 160 by 100 svg of shapes only, with no text', (id) => {
    const el = art(id);
    expect(el.tagName).toBe('svg');
    expect(el.attrs.get('viewBox')).toBe('0 0 160 100');
    expect(tags(el).every((t) => SHAPES.has(t)), 'only svg shapes').toBe(true);
    expect(tags(el).length).toBeGreaterThan(5);
    expect(tags(el)).not.toContain('text');
  });
  it('every stop is drawn apart from every other', () => {
    const drawn = new Set(ALL.map((id) => shape(art(id))));
    expect(drawn.size).toBe(ALL.length);
  });
  it('no stop at all gets the default hills', () => {
    expect(shape(art('constructor')), 'a prototype name is not a picture').toBe(shape(art('practice')));
    expect(shape(postcardArt(page().doc))).toBe(shape(art('practice')));
  });
  it('the stop card shows each open stop with its own picture', () => {
    const { doc } = page();
    openCard({ doc, words: tourWords('off'), stops: openStops({ hollow: 1, terraces: 1, greatwall: 1 }, ''), onPick: () => {} });
    const pics = doc.body.querySelectorAll('[data-tour-stop]').map((b) => shape(b.querySelector('svg')));
    expect(pics).toHaveLength(2);
    expect(new Set(pics).size).toBe(2);
    expect(pics).toContain(shape(art('terraces')));
    expect(pics).toContain(shape(art('greatwall')));
    tourSeam.close();
  });
});

// A stop must ask its own world's flag (src/<id>flag.js): the Paris stop once asked for ?paris=1 while the world was on for everyone.
describe('every stop asks its own world for its flag', () => {
  const ids = STOPS.map((s) => s.id).filter((id) => id !== 'practice');
  afterEach(() => { vi.unstubAllGlobals(); });
  it.each(ids)('%s: the stop and the world agree with no switch, =0 and =1', async (id) => {
    const mod = await import(`../src/${id}flag.js`);
    const stop = STOPS.find((s) => s.id === id);
    for (const search of ['', '?' + id + '=0', '?' + id + '=1']) {
      vi.stubGlobal('location', { search });
      expect(stop?.flag(search), id + ' ' + (search || 'no switch')).toBe(mod[id + 'On']());
    }
  });
});

describe('the atlas spots', () => {
  it('every stop has a spot, no spot has no stop, and no two pins are closer than a fingertip at 390 px', async () => {
    const { SPOTS, WORLD_VIEW, EUROPE_VIEW } = await import('../src/tour/spots.js');
    const ids = STOPS.map((s) => s.id).filter((id) => id !== 'practice').sort();
    expect(Object.keys(SPOTS).sort()).toEqual(ids);
    const px = 390 - 2 * 16 - 2 * 18 - 6; // the page's width on a 390 px phone, less padding and border
    const scale = { world: px / WORLD_VIEW.w, europe: px / EUROPE_VIEW.w };
    const list = Object.entries(SPOTS);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [a, p] = list[i], [b, q] = list[j];
      if (p.map !== q.map) continue;
      expect(Math.hypot(p.x - q.x, p.y - q.y) * scale[p.map], a + ' and ' + b).toBeGreaterThanOrEqual(44);
    }
  });
  it('the atlas keeps no second list of place names', () => {
    const src = readSource('src/tour/atlas.js') + readSource('src/tour/atlasart.js') + readSource('src/tour/spots.js');
    expect(src).not.toMatch(/Yosemite|Pyramids|Easter Island|ATLAS_COORDS/);
  });
});

describe('the card and the flight', () => {
  it('the card lists the stops with a picture; Escape and Back close it', () => {
    const { doc } = page();
    const onPick = vi.fn();
    openCard({ doc, words: tourWords('off'), stops: openStops(AREA_LOADERS, ''), onPick });
    const stop = pick(doc, '[data-tour-stop]');
    expect(stop.querySelector('svg')).toBeTruthy();
    expect(doc.activeElement).toBe(stop);
    doc.fire('keydown', { key: 'Escape' });
    expect(byId(doc, 'tour-card')).toBeNull();
    openCard({ doc, words: tourWords('off'), stops: openStops(AREA_LOADERS, ''), onPick });
    tourSeam.close();
    expect(byId(doc, 'tour-card')).toBeNull();
    expect(onPick).not.toHaveBeenCalled();
  });
  it('a room walk waiting: no stop to take', () => {
    const { doc } = page();
    openCard({ doc, words: tourWords('off'), stops: openStops(AREA_LOADERS, ''), blocked: true, onPick: () => {} });
    expect(pick(doc, '[data-tour-stop]')).toBeNull();
  });
  it('lands by itself, and a key or a pad button skips it; reduced motion is a short fade', () => {
    vi.useFakeTimers();
    const { doc, win } = page();
    const done = vi.fn();
    const trip = (reduced) => flight({ doc, words: tourWords('off'), line: 'x', reduced, done });
    expect(FLIGHT_MS).toBeGreaterThanOrEqual(3000);
    expect(FLIGHT_MS).toBeLessThanOrEqual(5000);
    trip(false);
    vi.advanceTimersByTime(FLIGHT_MS - 1);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
    trip(false);
    win.fire('keydown', { key: 'a' });
    expect(done).toHaveBeenCalledTimes(2);
    trip(true);
    vi.advanceTimersByTime(FADE_MS);
    expect(done).toHaveBeenCalledTimes(3);
    let frame = null;
    win.requestAnimationFrame = (fn) => { frame = fn; return 1; };
    trip(false);
    win.pads = [{ buttons: [{ pressed: true }] }];
    frame(16);
    expect(done).toHaveBeenCalledTimes(4);
  });
});

describe('a trip there and home', () => {
  it('flies to the stop, sets down, and Juniper flies her home; the save gains nothing', async () => {
    const { doc, win } = page();
    go('?terraces=0&greatwall=0&castlehill=0&polder=0&clockbend=0&canallock=0&silverleaf=0&paris=0&balloonview=0'); // the balloon view is on by default, this trip checks the drawing; terraces, greatwall, castlehill, polder, clockbend, canallock and silverleaf are on by default; this trip is to the practice stop (Harvest Hollow)
    vi.stubGlobal('document', fakeDocument()); // the walk's own
    const h = walkHarness();
    const before = structuredClone(h.progression.state);
    const said = [], events = [];
    const offs = ['tour:arrived', 'tour:finished'].map((name) => bus.on(name, (p) => events.push([name, p.stopId])));
    const tour = install({
      doc, getSession: h.getSession, startWalkWhenReady: h.w.startWalkWhenReady, endWalk: h.w.endWalk, getPendingRoom: h.getRoom,
      reduced: () => false, toast: (t) => said.push(t), engaged: () => true,
    });
    tourSeam.open();
    pick(doc, '[data-tour-stop]').fire('click');
    expect(byId(doc, 'tour-flight')).toBeTruthy();
    win.fire('keydown', { key: ' ' }); // skip
    await vi.waitFor(() => expect(h.getSession()?.areaId).toBe('hollow'), { timeout: 20000 });
    await vi.waitFor(() => expect(byId(doc, 'tour-home')).toBeTruthy());

    const session = h.getSession();
    const stop = STOPS[0];
    const balloon = () => session.scene.getObjectByName('tour-balloon');
    const step = (dt) => session.areaLife.update(dt, 0, session.cat.position, h.camera, session);
    expect(session.cat.position.z).toBeCloseTo(stop.arrive.z, 0);
    step(0.1);
    expect(session.cat.visible).toBe(false); // still in the basket
    expect(balloon().position.y).toBeGreaterThan(3);
    step(DROP_SECS);
    expect(session.cat.visible).toBe(true);
    expect(balloon().position.y).toBe(0);
    expect(said).toEqual([tourWords().arrive]);
    expect(events).toEqual([['tour:arrived', 'practice']]);
    expect(session.areaData.colliders).toContainEqual({ ...stop.balloon, r: 0.75 });

    const home = byId(doc, 'tour-home');
    step(0.1);
    expect(home.style.display).not.toBe('block'); // the cat stepped out a few metres off
    win.fire('keydown', { code: 'KeyE' });
    expect(h.getSession()).toBe(session);
    session.cat.position.set(stop.balloon.x, 0, stop.balloon.z + HOME_NEAR - 0.5);
    step(0.1);
    expect(home.style.display).toBe('block');
    expect(home.textContent).toBe('Fly home with Juniper');
    win.fire('keydown', { code: 'KeyE' }); // the keyboard's way home
    win.fire('keydown', { key: ' ' });
    expect(h.getSession()).toBeFalsy();
    expect(byId(doc, 'tour-home')).toBeNull();
    expect(events.at(-1)).toEqual(['tour:finished', 'practice']);
    const after = h.progression.state;
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    expect(Object.keys(after.walks).sort()).toEqual(Object.keys(before.walks).sort());
    expect(after.area).toBe(before.area);
    tour.dispose();
    for (const off of offs) off();
  }, 30000);

  it('does not leave while a room walk waits', async () => {
    const { doc } = page();
    const start = vi.fn();
    const tour = install({ doc, getSession: () => null, startWalkWhenReady: start, endWalk: () => {}, getPendingRoom: () => ({}), reduced: () => false, toast: () => {}, engaged: () => true });
    await tour.travel(STOPS[0]);
    expect(start).not.toHaveBeenCalled();
    expect(byId(doc, 'tour-flight')).toBeNull();
    tour.dispose();
  });
});
