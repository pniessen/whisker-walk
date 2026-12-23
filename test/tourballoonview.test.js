// The World Tour's balloon view (?balloonview=1; src/tour/view/): off by default; the flight plan (lift-off about 4 s, the drift
// about 14 s, the cloud as long as the world takes, the landing about 6 s; home the same way, shorter); the land is the landscape
// map's own and stays under its triangle ceiling; the cat's back, her ears and the rim stay low in the view; the game's camera is
// moved for the draw only; Skip by key, button and pad; too slow or no 3-D: today's drawing; reduced motion: today's still card.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Scene, PerspectiveCamera, Vector3, Box3, Object3D, Fog } from 'three';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { CATALOG } from '../src/progression.js';
import { balloonViewMode, setBalloonView } from '../src/balloonviewflag.js';
import { tourSeam } from '../src/tourflag.js';
import { STOPS } from '../src/tour/stops.js';
import { tourWords } from '../src/tour/words.js';
import { install } from '../src/tour/index.js';
import {
  LIFT, DRIFT, CLOUD_MIN, LAND, RISE, HOME_CLOUD, GLIDE, OUT_SECS, HOME_SECS, EYE, CLEAR, ROUTE, ROUTE_LEN,
  outPose, outPhase, landingPose, risePose, homePose, homePhase, along,
} from '../src/tour/view/path.js';
import { createBelow } from '../src/tour/view/below.js';
import { createBasket, fovFor } from '../src/tour/view/basket.js';
import { worldView, hideWalkScreen } from '../src/tour/view/world.js';
import { flyOut, flyHome, tooSlow, SLOW_MS } from '../src/tour/view/index.js';
import { groundH, coastDist } from '../src/worldwalk/landscape/land.js';
import * as kit from '../src/worldwalk/landscape/index.js';
import { landscapeModel } from '../src/worldwalk/landscape/model.js';
import { landscapeTerrain } from '../src/worldwalk/landscape/draw.js';
import { drawLandmark } from '../src/worldwalk/places.js';
import { PLACES } from '../src/mapregions.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({ edition: 'canon', points: 5000, walks: Object.fromEntries(ids.map((id) => [id, 9])), area: 'fair', unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal: { tngorgepark: 1 } });
const tris = (/** @type {import('three').BufferGeometry} */ g) => g.getAttribute('position').count / 3;

// A small page: enough of the DOM for the stage (elements with style, dataset and listeners; a window whose frames the test runs).
function page() {
  const on = () => { const m = new Map(); return { add: (t, f) => (m.get(t) ?? m.set(t, new Set()).get(t)).add(f), remove: (t, f) => m.get(t)?.delete(f), fire: (t, p = {}) => { const ev = { type: t, target: null, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...p }; for (const f of [...(m.get(t) ?? [])]) f(ev); return ev; } }; };
  const doc = { activeElement: null };
  function element(tag) {
    const l = on();
    const el = {
      tagName: tag, attrs: new Map(), children: [], parentNode: null, style: {}, dataset: {}, textContent: '', clientWidth: 1280, clientHeight: 800,
      setAttribute: (k, v) => el.attrs.set(k, String(v)), getAttribute: (k) => el.attrs.get(k) ?? null,
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      remove() { if (el.parentNode) el.parentNode.children = el.parentNode.children.filter((c) => c !== el); el.parentNode = null; },
      addEventListener: l.add, removeEventListener: l.remove, fire: (t, p = {}) => l.fire(t, { target: el, ...p }),
      setPointerCapture() {}, focus() { doc.activeElement = el; },
      all() { return el.children.flatMap((c) => [c, ...c.all()]); },
      querySelector: (sel) => el.all().find((c) => c.attrs.has(sel.slice(1, -1))) ?? null,
    };
    return el;
  }
  const keys = on();
  /** @type {((now: number) => void)[]} */ let frames = [];
  const win = {
    addEventListener: keys.add, removeEventListener: keys.remove, fire: keys.fire,
    setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (id) => clearTimeout(id),
    requestAnimationFrame: (fn) => { frames.push(fn); return frames.length; }, cancelAnimationFrame: () => { frames = []; },
    navigator: { getGamepads: () => win.pads }, pads: [], devicePixelRatio: 2, innerWidth: 1280, innerHeight: 800, matchMedia: () => ({ matches: false }),
  };
  Object.assign(doc, { createElement: element, createElementNS: (_ns, tag) => element(tag), body: element('body'), defaultView: win, getElementById: (id) => doc.body.all().find((c) => c.attrs.get('id') === id) ?? null });
  let now = 0;
  /** Run n frames of `ms` each. */
  const run = (n, ms = 1000 / 60) => { for (let i = 0; i < n; i++) { now += ms; const f = frames; frames = []; for (const fn of f) fn(now); } };
  return { doc, win, run, element };
}
/** A renderer that draws nothing and remembers what it was asked to draw. */
function fakeRenderer(doc) {
  const drawn = /** @type {{ scene: Scene, at: number[] }[]} */ ([]);
  return {
    drawn, domElement: doc.createElement('canvas'), autoClear: true,
    setPixelRatio() {}, setSize() {}, setClearColor() {}, clear() {}, clearDepth() {}, dispose() {}, forceContextLoss() {},
    render(scene, cam) { drawn.push({ scene, at: cam.position.toArray() }); },
  };
}
const flight = (doc) => doc.getElementById('tour-flight');
const flush = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => { setBalloonView(null); tourSeam.close = null; tourSeam.open = null; vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('the switch', () => {
  it('is on unless the address says ?balloonview=0 (2: never handed to the drawing; no address bar: off)', () => {
    vi.stubGlobal('location', { search: '' }); expect(balloonViewMode()).toBe(1);
    vi.stubGlobal('location', undefined); expect(balloonViewMode()).toBe(0);
    vi.stubGlobal('location', { search: '?tour=1&balloonview=1' }); expect(balloonViewMode()).toBe(1);
    vi.stubGlobal('location', { search: '?balloonview=2' }); expect(balloonViewMode()).toBe(2);
    vi.stubGlobal('location', { search: '?balloonview=0' }); expect(balloonViewMode()).toBe(0);
  });
  it('has its line in features/editions.json, a flag everywhere it is built', () => {
    const { entries } = JSON.parse(readFileSync('features/editions.json', 'utf8'));
    const e = entries.find((x) => x.id === 'feature-balloon-view');
    expect(e?.switches).toEqual(['?balloonview']);
    expect(e?.status.web).toBe('on');
  });
  it('is lazy: start-up never names it; the tour fetches it only behind the switch; it brings no sound file and writes no save', () => {
    expect(readSource('src/main.js')).not.toMatch(/tour\/view/);
    const tour = readSource('src/tour/index.js');
    expect(tour).toContain("import('./view/index.js')");
    expect(tour).not.toMatch(/from '\.\/view\//);
    const view = ['index', 'below', 'basket', 'path', 'world'].map((f) => readSource(`src/tour/view/${f}.js`)).join('\n');
    expect(view).not.toMatch(/\.(mp3|ogg|wav|m4a)\b/);
    expect(view).not.toMatch(/localStorage|progression\.save|setItem/);
    expect(view).not.toMatch(/render\/grass\.js|natureplant\.js/);
    // the landscape map's chunk is fetched whole, never its modules one by one (that would re-cut the world map's own chunks)
    expect(view).not.toMatch(/from '\.\.\/\.\.\/worldwalk\//);
    expect(readSource('src/tour/view/index.js')).toContain("import('../../worldwalk/index.js')"); // (through the map's own chunk)
    expect(readSource('src/worldwalk/index.js')).toContain("balloonViewParts = () => import('./landscape/index.js');");
    expect(readSource('src/worldwalk/landscape/index.js')).toContain("balloonViewPlaces = () => import('../places.js');");
  });
});

describe('the flight plan', () => {
  it('lifts off for about 4 s, drifts about 14, waits in the cloud at least 2 and lands in about 6; home is shorter', () => {
    expect([LIFT, DRIFT, CLOUD_MIN, LAND]).toEqual([4, 14, 2, 6]);
    expect(HOME_SECS).toBeLessThan(OUT_SECS * 0.6);
    expect(RISE + HOME_CLOUD + GLIDE).toBe(HOME_SECS);
    expect(outPhase(1, Infinity).phase).toBe('lift');
    expect(outPhase(10, Infinity).phase).toBe('drift');
    expect(outPhase(19, 18).phase).toBe('cloud'); // (ready early: the cloud still lasts its 2 s)
    expect(outPhase(21, 18).phase).toBe('land');
    expect(outPhase(26.1, 18).phase).toBe('done');
    expect(homePhase(1).phase).toBe('rise');
    expect(homePhase(RISE + 0.5).phase).toBe('cloud');
    expect(homePhase(RISE + HOME_CLOUD + 1).phase).toBe('glide');
    expect(homePhase(HOME_SECS + 0.01).phase).toBe('done');
  });
  it('the cloud lasts as long as the world takes to load, and the landing follows it', () => {
    for (const t of [20, 40, 400]) expect(outPhase(t, Infinity).phase).toBe('cloud');
    expect(outPhase(45, 41).phase).toBe('land');
    expect(outPhase(47.1, 41).phase).toBe('done');
    expect(outPose(400, groundH).white).toBe(1); // (white the whole wait: the wisps and the basket still move)
  });
  it('moves smoothly, never through the land, and drifts over her home lands, the river and the hills to the cloud', () => {
    let was = outPose(0, groundH);
    for (let t = 1 / 60; t < LIFT + DRIFT + 1; t += 1 / 60) {
      const p = outPose(t, groundH);
      expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z), `t ${t.toFixed(2)}`).toBeLessThan(0.3);
      expect(Math.abs(p.yaw - was.yaw)).toBeLessThan(0.05);
      expect(p.y).toBeGreaterThan(groundH(p.x, p.z) + (t < 0.5 ? 0.9 : t > LIFT ? CLEAR - 0.5 : 0.5));
      was = p;
    }
    expect(outPose(0, groundH).y - groundH(ROUTE[0][0], ROUTE[0][1])).toBeCloseTo(EYE, 5); // in the basket on the ground
    const pass = (/** @type {string} */ id) => Math.min(...Array.from({ length: 200 }, (_, i) => { const [x, z] = along((i / 200) * ROUTE_LEN); return Math.hypot(x - PLACES[id][1] / 10, z - PLACES[id][2] / 10); }));
    for (const id of ['fair', 'roofs', 'gorge', 'moor', 'pines']) expect(pass(id), id).toBeLessThan(22); // (scene units: a place's miniature is about 12 across)
    for (let s = 0; s < ROUTE_LEN; s += 4) { const [x, z] = along(s); expect(coastDist(x, z), `s ${s}`).toBeGreaterThan(0); } // over the land, not the sea
  });
  it('lands by the balloon’s spot at her eye height, and goes home up from it; the cloud clears early in the landing', () => {
    const end = landingPose(1), start = risePose(0);
    for (const p of [end, start]) { expect(p.dy).toBeCloseTo(EYE, 5); expect(Math.hypot(p.dx, p.dz)).toBeLessThan(1e-9); }
    expect(landingPose(0).dy).toBeGreaterThan(25);
    expect(landingPose(0).white).toBe(1);
    expect(landingPose(0.2).white).toBe(0);
    expect(risePose(1).white).toBe(1);
    expect(homePose(0, groundH).white).toBe(1);
    expect(homePose(GLIDE, groundH).y - groundH(ROUTE[0][0], ROUTE[0][1])).toBeLessThan(EYE + 2); // down by the Fairground
    let was = homePose(0, groundH);
    for (let g = 1 / 60; g <= GLIDE; g += 1 / 60) { const p = homePose(g, groundH); expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(0.5); was = p; }
  });
});

describe('what she sees', () => {
  it('the land is the landscape map’s own, and land, clouds and birds stay under the map’s 50,000 triangles with every place open', () => {
    const state = /** @type {any} */ (full());
    const below = createBelow({ kit, state, catalog: CATALOG, landmarks: drawLandmark });
    const land = below.scene.children.find((o) => /** @type {any} */ (o).isMesh && /** @type {any} */ (o).material.vertexColors && o !== below.scene.children.at(-1));
    expect(tris(/** @type {any} */ (land).geometry)).toBe(tris(landscapeTerrain(landscapeModel(state, CATALOG), null, null, drawLandmark)));
    expect(below.tris()).toBeLessThanOrEqual(50000);
    expect(below.scene.children.filter((o) => /** @type {any} */ (o).isMesh)).toHaveLength(4); // land, sea, clouds, birds
    const src = readSource('src/tour/view/below.js');
    expect(src).toContain('kit.landscapeTerrain(model'); // (the map's own drawing of its land, roads and places)
    expect(src).not.toMatch(/function (drawLand|fieldH|coastDist|groundH)\b/); // (no second copy of the land)
    below.dispose();
  });
  it('the birds fly below the basket and the cloud shadows move with the wind', () => {
    const below = createBelow({ kit, state: /** @type {any} */ (full()), catalog: CATALOG });
    const p = outPose(9, groundH);
    below.update(9, p);
    const birds = /** @type {any} */ (below.scene.children.at(-1)).geometry.getAttribute('position');
    for (let i = 0; i < birds.count; i++) expect(birds.getY(i)).toBeLessThan(p.y - 5);
    below.dispose();
  });
  for (const [name, w, h] of [['a laptop', 1280, 800], ['a phone', 390, 844]]) {
    it(`on ${name}: her ears, her back and the rim stay in the lower part of the view, with Juniper beside her`, () => {
      const b = createBasket({ kit, state: /** @type {any} */ (full()), catalog: CATALOG });
      b.resize(w, h);
      b.scene.updateMatrixWorld(true); b.camera.updateMatrixWorld();
      const parts = b.her.userData.parts;
      const ndc = (/** @type {Object3D} */ o) => new Box3().setFromObject(o).getCenter(new Vector3()).project(b.camera);
      const body = new Box3().setFromObject(parts.body), back = new Vector3((body.min.x + body.max.x) / 2, body.max.y, (body.min.z + body.max.z) / 2).project(b.camera);
      for (const p of [ndc(parts.earL), ndc(parts.earR), ndc(parts.head), back]) {
        expect(p.y).toBeLessThan(0);
        expect(p.y).toBeGreaterThan(-1.05);
        expect(Math.abs(p.x)).toBeLessThan(1);
      }
      const ears = Math.max(ndc(parts.earL).y, ndc(parts.earR).y);
      expect(ears).toBeLessThan(-0.05); // (the upper part of the view is all land and sky)
      expect(new Vector3(0, 0.74, -1.1).project(b.camera).y).toBeLessThan(-0.2); // the rim's front edge
      const jun = ndc(b.juniper);
      expect(jun.x).toBeGreaterThan(0.1);
      expect(jun.x).toBeLessThan(1.4);
      expect(b.camera.fov).toBe(fovFor(w / h));
      expect(b.camera.fov).toBeLessThanOrEqual(88);
      b.dispose();
    });
  }
});

describe('the stop’s own world from the basket', () => {
  it('moves the game’s camera for its draw only, hides her (she is in the basket), and lets go cleanly', () => {
    const scene = new Scene(), camera = new PerspectiveCamera(70, 1.6, 0.1, 300), other = new PerspectiveCamera();
    scene.fog = new Fog(0xdddddd, 10, 40);
    camera.position.set(3, 2, 9); camera.lookAt(0, 0, 0);
    const cat = new Object3D(), grass = new Object3D();
    grass.name = 'grass'; scene.add(grass);
    const seen = [];
    scene.onBeforeRender = () => seen.push('before');
    const v = worldView({ scene, camera, spot: { x: 0, y: 1, z: 20 }, hide: [cat] });
    v.set(landingPose(0.5), { yaw: 0, pitch: 0 }, 60);
    scene.onBeforeRender(/** @type {any} */ (null), scene, camera, null);
    expect(seen).toEqual(['before']); // (what was there runs as well)
    expect(camera.position.y).toBeCloseTo(1 + landingPose(0.5).dy, 5);
    expect(camera.getWorldDirection(new Vector3()).z).toBeGreaterThan(0.5); // looking out over where she steps out
    expect(camera.fov).toBe(60);
    expect(cat.visible).toBe(false);
    expect(grass.visible).toBe(false); // (high up, the cat's-eye grass round the camera is not drawn)
    expect(scene.fog.far).toBeGreaterThan(40); // (the world's mist reaches further for the basket's view)
    scene.onAfterRender(/** @type {any} */ (null), scene, camera, null);
    expect([scene.fog.near, scene.fog.far]).toEqual([10, 40]);
    expect(camera.position.toArray()).toEqual([3, 2, 9]);
    expect(camera.fov).toBe(70);
    expect(cat.visible).toBe(true);
    expect(grass.visible).toBe(true);
    v.set(landingPose(1), { yaw: 0, pitch: 0 }, 60);
    scene.onBeforeRender(/** @type {any} */ (null), scene, camera, null);
    expect(grass.visible).toBe(true); // (down at her eye height it is drawn again)
    scene.onAfterRender(/** @type {any} */ (null), scene, camera, null);
    scene.onBeforeRender(/** @type {any} */ (null), scene, other, null);
    expect(other.position.toArray()).toEqual([0, 0, 0]); // another camera (a mirror, a corner map) is left alone
    v.release();
    scene.onBeforeRender(/** @type {any} */ (null), scene, camera, null);
    expect(camera.position.toArray()).toEqual([3, 2, 9]);
  });
  it('hides the walk’s buttons and cards while she is in the air, and shows them again', () => {
    const { doc, element } = page();
    for (const id of ['hud', 'overlay']) { const e = element('div'); e.setAttribute('id', id); e.style.visibility = ''; doc.body.appendChild(e); }
    const back = hideWalkScreen(/** @type {any} */ (doc));
    expect(doc.getElementById('hud').style.visibility).toBe('hidden');
    back();
    expect(doc.getElementById('overlay').style.visibility).toBe('');
  });
});

describe('a trip', () => {
  const stop = STOPS.find((s) => s.id === 'terraces');
  const walk = () => ({ scene: new Scene(), cat: new Object3D(), ground: { y: () => 0 } });
  it('out: the land drifts by, the cloud waits for the world, she lands in it and the balloon is set down', async () => {
    const { doc, run } = page();
    const r = fakeRenderer(doc), camera = new PerspectiveCamera(70, 1.6, 0.1, 300);
    /** @type {(s: unknown) => void} */ let ready = () => {};
    const start = vi.fn(() => new Promise((res) => { ready = res; }));
    const land = vi.fn();
    const done = flyOut({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Up', stop, state: /** @type {any} */ (full()), camera, start, land, createRenderer: () => /** @type {any} */ (r) });
    expect(flight(doc).dataset).toBeTruthy();
    run(60 * (LIFT + DRIFT - 1));
    expect(flight(doc).dataset.phase).toBe('drift');
    expect(start).not.toHaveBeenCalled();
    const a = r.drawn.at(-1).at, b = r.drawn.at(-3).at;
    run(60 * 12); // the world is slow to come: twelve seconds of cloud
    await flush();
    expect(start).toHaveBeenCalledTimes(1);
    expect(flight(doc).dataset.phase).toBe('cloud');
    const n = r.drawn.length;
    run(10);
    expect(r.drawn.length).toBeGreaterThan(n); // never a still picture: it goes on drawing
    expect(a).not.toEqual(b);
    const w = walk();
    ready(w);
    await flush();
    run(30);
    expect(flight(doc).dataset.phase).toBe('land');
    camera.position.set(5, 5, 5);
    w.scene.onBeforeRender(/** @type {any} */ (null), w.scene, camera, null);
    expect(camera.position.z).toBeLessThan(stop.balloon.z); // up and behind the spot, coming down
    w.scene.onAfterRender(/** @type {any} */ (null), w.scene, camera, null);
    run(60 * LAND + 5);
    expect(await done).toBe('landed');
    expect(land).toHaveBeenCalledWith(w);
    expect(camera.position.toArray()).toEqual([5, 5, 5]);
  });
  for (const how of ['the Skip button', 'a key', 'a pad button']) {
    it(`out: ${how} skips to the world as soon as it is there`, async () => {
      const { doc, win, run } = page();
      const r = fakeRenderer(doc), w = walk();
      const start = vi.fn(async () => w);
      const done = flyOut({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Up', stop, camera: new PerspectiveCamera(), start, land: () => {}, createRenderer: () => /** @type {any} */ (r) });
      run(30);
      if (how === 'a key') win.fire('keydown', { key: ' ' });
      else if (how === 'a pad button') { win.pads = [{ buttons: [{ pressed: true }], axes: [0, 0, 0, 0] }]; }
      else flight(doc).all().find((c) => c.attrs.has('data-tour-skip')).fire('click');
      run(3);
      await flush();
      run(3);
      expect(start).toHaveBeenCalledTimes(1);
      expect(await done).toBe('landed');
    });
  }
  it('out: dragging and the arrow keys look round, and do not skip', async () => {
    const { doc, win, run } = page();
    const r = fakeRenderer(doc);
    const start = vi.fn(async () => null);
    let over = false;
    flyOut({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Up', stop, start, land: () => {}, createRenderer: () => /** @type {any} */ (r) }).then(() => { over = true; });
    run(60);
    const f = flight(doc);
    f.fire('pointerdown', { pointerId: 1, clientX: 600, clientY: 400 });
    f.fire('pointermove', { pointerId: 1, clientX: 300, clientY: 400 });
    f.fire('pointerup', { pointerId: 1 });
    win.fire('keydown', { key: 'ArrowLeft' });
    run(2);
    win.fire('keyup', { key: 'ArrowLeft' });
    await flush();
    expect(over).toBe(false);
    expect(start).not.toHaveBeenCalled();
  });
  it('out: no 3-D, or too slow in the first second: nothing has started, so today’s drawing flies instead', async () => {
    const { doc, run } = page();
    const start = vi.fn();
    expect(await flyOut({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Up', stop, start, land: () => {}, createRenderer: () => { throw new Error('no WebGL'); } })).toBe('failed');
    const slow = flyOut({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Up', stop, start, land: () => {}, createRenderer: () => /** @type {any} */ (fakeRenderer(doc)) });
    run(40, SLOW_MS * 1.6);
    expect(await slow).toBe('slow');
    expect(start).not.toHaveBeenCalled();
    expect(tooSlow(Array(20).fill(16))).toBe(false);
    expect(tooSlow(Array(20).fill(SLOW_MS + 10))).toBe(true);
  });
  it('home: up out of the world, the walk ends in the cloud, down to the Fairground; shorter than the way out', async () => {
    const { doc, run } = page();
    const r = fakeRenderer(doc), w = walk(), camera = new PerspectiveCamera(70, 1.6, 0.1, 300);
    let live = true;
    const end = vi.fn(() => { live = false; });
    const done = flyHome({ kit, doc: /** @type {any} */ (doc), words: tourWords('off'), line: 'Home', stop, session: w, current: () => live, end, camera, createRenderer: () => /** @type {any} */ (r) });
    run(60 * (RISE - 0.5));
    expect(flight(doc).dataset.phase).toBe('rise');
    expect(end).not.toHaveBeenCalled();
    run(60);
    expect(end).toHaveBeenCalledTimes(1);
    run(60 * (GLIDE + 1));
    expect(await done).toBe('home');
    expect(flight(doc).style.opacity).toBe('0');
  });
});

describe('the tour chooses', () => {
  const pageDoc = () => page().doc;
  it('reduced motion: today’s still card, and the view is never fetched', async () => {
    vi.stubGlobal('location', { search: '?balloonview=1' });
    const doc = pageDoc(), view = vi.fn(async () => null);
    const tour = install({ doc: /** @type {any} */ (doc), getSession: () => null, startWalkWhenReady: async () => 'failed', endWalk: () => {}, getPendingRoom: () => null, reduced: () => true, toast: () => {}, engaged: () => true, view: /** @type {any} */ (view) });
    const trip = tour.travel(STOPS[0]);
    expect(flight(doc)).toBeTruthy(); // today's flight, at once
    expect(view).not.toHaveBeenCalled();
    tourSeam.close?.();
    await trip;
    tour.dispose();
  });
  it('the view says it failed: today’s drawing flies, and the walk starts as it does today', async () => {
    vi.stubGlobal('location', { search: '?balloonview=1' });
    const doc = pageDoc();
    const flyOutFn = vi.fn(async () => 'failed');
    const startWalkWhenReady = vi.fn(async () => 'failed');
    const tour = install({ doc: /** @type {any} */ (doc), getSession: () => null, startWalkWhenReady, endWalk: () => {}, getPendingRoom: () => null, reduced: () => false, toast: () => {}, engaged: () => true, view: /** @type {any} */ (async () => ({ flyOut: flyOutFn, flyHome: vi.fn(), loadLandmarks: async () => null, loadKit: async () => null })) });
    const trip = tour.travel(STOPS[0]);
    await vi.waitFor(() => expect(flight(doc)).toBeTruthy());
    expect(flyOutFn).toHaveBeenCalledTimes(1);
    tourSeam.close?.();
    await trip;
    expect(startWalkWhenReady).toHaveBeenCalledTimes(1);
    tour.dispose();
  });
});
