// The seams the living world map plugs into (wave 2, slice S0): the extras' host, the picture only when something changed, the
// contract the extras see (sceneapi.js), the windows and bulbs as their own mesh, the camera's new moves, how a place stands
// for a save, the extras' lazy chunks and the triangle allowances.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel, tripTo } from '../src/worldwalk/model.js';
import { createWalker } from '../src/worldwalk/walker.js';
import { PLAZA_R } from '../src/worldwalk/graph.js';
import { buildTerrain, createWorldScene, Soup } from '../src/worldwalk/scene.js';
import { drawLandmark } from '../src/worldwalk/places.js';
import { boardScene } from '../src/worldwalk/boardstyle.js';
import { createMapLoop } from '../src/worldwalk/loop.js';
import { createSway } from '../src/worldwalk/sway.js';
import { composeFeatures, createFeatureHost, featureLoaders, tableWanted } from '../src/worldwalk/features.js';
import { createCameraRig, NEAR, TILT_START, TILT_MAX, TILT_MIN } from '../src/worldwalk/camera.js';
import { placeStatus } from '../src/worldwalk/life/status.js';
import { createLife } from '../src/worldwalk/life/index.js';
import { createTable } from '../src/worldwalk/table/index.js';
import { JOB_SET } from '../src/jobs/jobset.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { setRoundupForced } from '../src/roundupflag.js';
import { setTeaselForced } from '../src/teaselflag.js';
import { setPocketForced } from '../src/pocketflag.js';
import { setRaftForced } from '../src/raftflag.js';
import { setLongDryForced } from '../src/longdryflag.js';
import * as bj from '../scripts/buildjson.mjs';
import { readSource } from './helpers/readsrc.js';
import { MAP_TRI_ALLOWANCE, MAP_TRI_CEILING } from './helpers/mapallowance.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal: { tngorgepark: 1 },
});
const fresh = () => ({ edition: 'canon', points: 0, area: 'neighborhood', walks: { neighborhood: 0 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } });
const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });
const makeScene = (make = createWorldScene, o = {}) => make({ landmarks: drawLandmark, ...o, createRenderer: () => /** @type {any} */ (fake()) });
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };

/** The real scene, walker and loop, stepped by hand; `renders` counts the pictures drawn. */
function rig({ reduced = false, make = createWorldScene, features = [], cat = null } = {}) {
  const model = walkMapModel(fresh(), CATALOG);
  const scene = makeScene(make, { reduced });
  scene.resize(800, 450);
  scene.setModel(model);
  if (cat) scene.setCat(cat);
  let renders = 0, placed = 0, first = 0, next = null, t = 0;
  const draw = scene.render;
  scene.render = (s) => { renders++; draw(s); };
  const walker = createWalker({ model, reduced });
  const host = createFeatureHost({ own: features, loaders: [] });
  const loop = createMapLoop({
    raf: (cb) => { next = cb; return 1; }, caf: () => { next = null; }, walker, features: host, getScene: () => scene, reduced: () => reduced,
    hand: () => {}, drawBar: () => {}, barStale: () => false, positionStops: () => { placed++; }, onFirstRender: () => { first++; },
  });
  loop.start();
  const step = (n = 1) => { for (let i = 0; i < n; i++) { const f = next; next = null; t += 1000 / 60; f?.(t); } };
  return { model, scene, walker, loop, host, step, get renders() { return renders; }, get placed() { return placed; }, get first() { return first; }, get pending() { return !!next; } };
}

describe('the picture only when something changed', () => {
  it('an idle map does not render, while the frames keep coming', () => {
    for (const reduced of [false, true]) {
      const r = rig({ reduced });
      r.scene.api.setCue(false);
      r.step(600); // (the camera comes to rest)
      const n = r.renders, p = r.placed;
      expect(n).toBeGreaterThan(0);
      r.step(600); // ten idle seconds
      expect(r.renders, `reduced ${reduced}`).toBe(n);
      expect(r.placed).toBe(p);
      expect(r.pending).toBe(true);
      expect(r.first).toBe(1);
    }
  });
  it('draws for a walk, the camera, a dirty mark and an extra that moved, then rests again', () => {
    let extra = false;
    const r = rig({ features: [{ tick: () => extra }] });
    r.scene.api.setCue(false);
    r.step(600);
    const drawsIn = (n, act) => { const was = r.renders; act(); r.step(n); return r.renders - was; };
    expect(drawsIn(1, () => r.loop.invalidate())).toBe(1);
    expect(drawsIn(30, () => r.walker.walk(tripTo(r.model, r.walker.pos, 'park')))).toBeGreaterThan(20);
    r.step(900);
    expect(drawsIn(30, () => r.scene.setOverview(true))).toBeGreaterThan(20);
    r.step(900);
    expect(drawsIn(60, () => {})).toBe(0);
    expect(drawsIn(5, () => { extra = true; })).toBe(5);
    extra = false;
    expect(drawsIn(60, () => {})).toBe(0);
  });
  it('a gate that opens is drawn to its end, and the frame after it has gone', () => {
    const r = rig();
    r.scene.api.setCue(false);
    r.step(600);
    const gate = [...r.model.graph.nodes.values()].find((n) => n.gate);
    r.scene.api.playGate(gate);
    expect(r.scene.opening).toBe(1);
    const was = r.renders;
    let frames = 0;
    while (r.scene.opening && frames < 300) { r.step(); frames++; }
    expect(frames).toBeGreaterThan(30);
    expect(r.renders - was).toBe(frames); // (the last of them is the one without the gate)
    r.step(60);
    expect(r.renders - was).toBe(frames);
  });
  it('stops asking for frames when the map is drawn over', () => {
    const r = rig();
    r.loop.stop();
    expect(r.pending).toBe(false);
  });
  it('the cat\'s idle pose and the gem still move, about 15 times a second, and never under reduced motion', () => {
    const scene = { catObject: null, cueShown: true };
    for (const reduced of [false, true]) {
      const sway = createSway({ scene: () => scene, reduced: () => reduced });
      let n = 0;
      for (let i = 0; i < 600; i++) if (sway.tick(1 / 60, i / 60)) n++;
      if (reduced) expect(n).toBe(0); else { expect(n).toBeGreaterThanOrEqual(120); expect(n).toBeLessThanOrEqual(160); }
    }
    scene.cueShown = false;
    expect(createSway({ scene: () => scene, reduced: () => false }).tick(0, 1)).toBe(false);
  });
});

describe('the extras\' host', () => {
  afterEach(() => vi.restoreAllMocks());
  const ctx = () => /** @type {any} */ ({ getModel: () => 'model', getState: () => 'state', redraw: vi.fn() });
  const spy = () => ({ tick: vi.fn(() => true), update: vi.fn(), placed: vi.fn(), intents: vi.fn(), attach: vi.fn(), detach: vi.fn(), dispose: vi.fn() });
  it('fetches nothing until it is started, and then only when the page has a moment', async () => {
    const f = spy(), create = vi.fn(() => f), load = vi.fn(async () => create);
    let later = null;
    const host = createFeatureHost({ loaders: [load], idle: (fn) => { later = fn; } });
    host.attach();
    expect(load).not.toHaveBeenCalled();
    host.start(ctx());
    expect(load).not.toHaveBeenCalled();
    later(); await flush();
    expect(create).toHaveBeenCalledTimes(1);
    expect(f.update).toHaveBeenCalledWith('model', 'state'); // a late one is told the save as it is
    expect(f.attach).toHaveBeenCalledTimes(1); // and that the map is on screen
    expect(host.tick(0.016, 1)).toBe(true);
    host.placed(() => null); host.intents([{ zoom: 2 }]); host.update(/** @type {any} */ ('m2'), /** @type {any} */ ('s2'));
    expect(f.placed).toHaveBeenCalled(); expect(f.intents).toHaveBeenCalledWith([{ zoom: 2 }]); expect(f.update).toHaveBeenLastCalledWith('m2', 's2');
    host.detach(); host.dispose();
    expect(f.detach).toHaveBeenCalledTimes(1);
    expect(f.dispose).toHaveBeenCalledTimes(1);
    expect(host.size).toBe(0);
    host.start(ctx());
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('a failed fetch is logged and ignored, and the others still come', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const f = spy();
    const host = createFeatureHost({ loaders: [async () => { throw new Error('offline'); }, async () => () => f], idle: (fn) => fn() });
    host.start(ctx()); await flush();
    expect(warn).toHaveBeenCalled();
    expect(host.size).toBe(1);
  });
  it('a feature that throws is switched off, and the rest go on', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bad = { tick: () => { throw new Error('boom'); }, dispose: vi.fn() }, good = spy();
    const all = composeFeatures([bad, good]);
    expect(all.tick(0.016, 1)).toBe(true);
    expect(all.tick(0.016, 2)).toBe(true);
    expect(all.size).toBe(1);
    expect(bad.dispose).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(composeFeatures([{}]).tick(0, 0)).toBe(false);
  });
  it('one that arrives after the map was let go is never made', async () => {
    const create = vi.fn(() => ({}));
    const host = createFeatureHost({ loaders: [async () => create], idle: (fn) => fn() });
    host.start(ctx()); host.dispose(); await flush();
    expect(create).not.toHaveBeenCalled();
  });
  it('the living map comes to every device, the table only to the Board (or ?table=1)', async () => {
    expect(tableWanted('')).toBe(false);
    expect(tableWanted('?map=new&table=1')).toBe(true);
    expect(featureLoaders(false)).toHaveLength(1);
    const [life, table] = await Promise.all(featureLoaders(true).map((load) => load()));
    expect(life).toBe(createLife);
    expect(table).toBe(createTable);
  });
  it('the stubs change nothing: no movement, no triangles, nothing to say', () => {
    const f = createLife(/** @type {any} */ ({}));
    expect(f.tick(0.016, 1)).toBe(false);
    f.update(/** @type {any} */ (null), /** @type {any} */ (null)); f.attach(); f.placed(() => null); f.intents([]); f.detach(); f.dispose();
  });
});

describe('what the extras see of the picture', () => {
  it('today\'s look: lights, glow, parts and their rest, anchors, the coast, the gem and the camera', () => {
    setTele(true); setTreehouse(true); setJungle(true);
    try {
      const m = walkMapModel(full(), CATALOG);
      const scene = makeScene();
      const api = scene.api;
      scene.setModel(m);
      expect(api.style).toBeNull();
      expect(api.lights.hemi.intensity).toBe(1.25);
      expect(api.lights.sun.intensity).toBe(1.75);
      expect(api.lights.sky.getHex()).toBe(0xbfe6f5);
      expect(api.lights.seaMat.color.getHex()).toBe(0x5fb8e0);
      expect(api.glowMat.emissive.getHex()).toBe(0);
      const wheel = /** @type {import('three').Mesh} */ (api.parts.get('fair:wheel'));
      wheel.position.y += 3;
      expect(api.partRest('fair:wheel').y).toBeCloseTo(wheel.position.y - 3, 9);
      expect(api.partRest('no:such')).toBeNull();
      const park = m.stops.find((s) => s.id === 'park');
      expect(api.anchorOf('park')).toEqual({ x: park.x, z: park.z, h: park.h, r: PLAZA_R });
      expect(api.anchorOf('atlantis')).toBeNull();
      expect(api.coast.length).toBeGreaterThan(5);
      expect(api.cam).toBe(scene.cam);
      scene.dispose();
    } finally { setTele(null); setTreehouse(null); setJungle(null); }
  });
  it('setCue hides the gem, and a new model does not bring it back', () => {
    const m = walkMapModel({ ...fresh(), points: 500, walks: { neighborhood: 6, park: 3 } }, CATALOG);
    m.stops[1].next = true;
    const scene = makeScene();
    scene.setModel(m);
    expect(scene.cueShown).toBe(true);
    scene.api.setCue(false);
    scene.setModel(m);
    expect(scene.cueShown).toBe(false);
    scene.api.setCue(true);
    expect(scene.cueShown).toBe(true);
    scene.dispose();
  });
  it('under the board style: the same contract, with no coast, no parts and nothing glowing', () => {
    const scene = makeScene(boardScene(null));
    scene.setModel(walkMapModel(full(), CATALOG));
    expect(scene.api.style).toBe(scene.style);
    expect(scene.api.coast).toBeNull();
    expect(scene.api.parts.size).toBe(0);
    expect(scene.api.anchorOf('park')).not.toBeNull();
    scene.dispose();
  });
});

describe('the windows and bulbs', () => {
  it('are moved to their own geometry, and nothing is added, lost or changed', () => {
    const m = walkMapModel(full(), CATALOG);
    const tris = (/** @type {import('three').BufferGeometry[]} */ ...gs) => {
      const out = [];
      for (const g of gs) {
        const [p, c, n] = ['position', 'color', 'normal'].map((k) => g.getAttribute(k).array);
        for (let i = 0; i < p.length; i += 9) out.push([p, c, n].map((a) => Array.from(a.slice(i, i + 9), (v) => v.toFixed(4)).join()).join('|'));
      }
      return out.sort();
    };
    const lit = new Soup();
    const main = buildTerrain(m, null, lit, drawLandmark);
    expect(lit.tris).toBeGreaterThan(200);
    const whole = buildTerrain(m, null, null, drawLandmark);
    expect(main.getAttribute('position').count / 3 + lit.tris).toBe(whole.getAttribute('position').count / 3);
    expect(tris(main, lit.geometry())).toEqual(tris(whole));
  });
});

describe('the camera\'s new moves', () => {
  const LAND = [[12, 2], [184, 2], [184, 93], [12, 93]];
  const settle = (r) => { for (let t = 0; t < 5; t += 1 / 60) r.step(1 / 60); };
  const make = (o = {}) => { const r = createCameraRig({ land: LAND, ...o }); r.setRange(NEAR, 200); r.follow(60, 30, 0); settle(r); return r; };
  it('zoomT runs 0 at the close view to 1 at the whole map', () => {
    const r = make();
    expect(r.zoomT).toBe(0);
    r.setWhole(true); r.step(1 / 60);
    expect(r.zoomT).toBeGreaterThan(0); expect(r.zoomT).toBeLessThan(1);
    settle(r);
    expect(r.zoomT).toBeCloseTo(1, 6);
  });
  it('lookAtPoint glides to a point at a distance, as a pan "back to cat" lets go', () => {
    const r = make();
    r.lookAtPoint(140, 50, 120);
    r.step(1 / 60);
    expect(r.pose().look.x).toBeLessThan(140);
    settle(r);
    expect(r.dist).toBeCloseTo(120, 3);
    expect(r.pose().look.x).toBeCloseTo(140, 2);
    expect(r.pose().look.z).toBeCloseTo(50, 2);
    expect(r.panned).toBe(true);
    r.backToCat(); settle(r);
    expect(r.panned).toBe(false);
    r.lookAtPoint(100, 40); settle(r);
    expect(r.dist).toBeCloseTo(120, 3); // no distance given: stays
    r.lookAtPoint(999, 40); settle(r);
    expect(r.pose().look.x).toBeLessThanOrEqual(184 + 1e-6); // over the land only
    r.lookAtPoint(NaN, 0); expect(Number.isFinite(r.pose().look.x)).toBe(true);
    const still = make({ reduced: true });
    still.lookAtPoint(140, 50, 120);
    expect(still.pose().look.x).toBeCloseTo(140, 6);
  });
  it('lockTilt holds an angle against hands and frames, and null lets it go', () => {
    const r = make();
    r.lockTilt(5); settle(r);
    expect(r.tilt).toBeCloseTo(TILT_MAX, 6);
    r.tiltBy(-0.5, true);
    expect(r.tilt).toBeCloseTo(TILT_MAX, 6);
    r.setFrame({ centre: { x: 93, z: 36 }, lockTilt: true }); // (a style's own frame, drawn again on a resize)
    expect(r.tilt).toBeCloseTo(TILT_MAX, 6);
    r.lockTilt(null); settle(r);
    expect(r.tilt).toBeCloseTo(TILT_START, 6); // the frame's own lock again
    r.tiltBy(0.3, true);
    expect(r.tilt).toBeCloseTo(TILT_START, 6);
    const free = make();
    free.lockTilt(1.2); settle(free); free.lockTilt(null); free.tiltBy(-0.2, true);
    expect(free.tilt).toBeCloseTo(1.0, 3);
  });
  it('setTilting: a style may stop the tilt higher up, and free the frame\'s lock (the table), and the lock comes back without it', () => {
    const r = make();
    r.setFrame({ centre: { x: 93, z: 36 }, lockTilt: true });
    expect(r.tiltLocked).toBe(true);
    r.setTilting({ floor: 0.9, free: true, start: TILT_MAX });
    settle(r);
    expect(r.tiltLocked).toBe(false);
    expect(r.tilt).toBeCloseTo(TILT_MAX, 6);
    r.tiltBy(-5, true);
    expect(r.tilt).toBeCloseTo(0.9, 6);
    expect(r.atLow).toBe(true);
    r.setFrame({ centre: { x: 93, z: 36 }, lockTilt: true }); // (drawn again on a resize: still free, still low)
    expect(r.tilt).toBeCloseTo(0.9, 6);
    r.setTilting({ floor: TILT_MIN }); // (the frame's lock again, from its start)
    settle(r);
    expect(r.tiltLocked).toBe(true);
    expect(r.tilt).toBeCloseTo(TILT_START, 6);
    expect(r.atLow).toBe(false);
  });
});

describe('how a place stands', () => {
  const stop = (id, open = true) => ({ id, open });
  const recipes = (place) => JOB_SET.filter((r) => r.place === place && r.source === 'recipe').map((r) => r.id);
  const status = (state, id, open = true) => placeStatus(/** @type {any} */ (state), CATALOG, stop(id, open), { grow: true });
  it('counts the walk, the recipe jobs and the finds', () => {
    const [first] = recipes('park');
    const s = status({ walks: { park: 2 }, jobs: { done: { [first]: 3 }, album: {} } }, 'park');
    expect(s).toMatchObject({ open: true, walked: true, jobsDone: 1, jobsLeft: recipes('park').length - 1, story: 'new', complete: false });
    expect(status({}, 'park')).toMatchObject({ walked: false, jobsDone: 0, finds: null });
    expect(status({ jobs: { done: {}, album: { docks: 5 } } }, 'docks').finds).toBe(2);
    expect(status({}, 'park', false).open).toBe(false);
  });
  it('knows each kind of story: a step, a record and the Long Dry', () => {
    expect(status({}, 'moon').story).toBe('new');
    expect(status({ moon: { step: 2 } }, 'moon').story).toBe('begun');
    expect(status({ moon: { step: 8 } }, 'moon').story).toBe('done');
    expect(status({ placeStories: { park: { step: 1, done: 0 } } }, 'park').story).toBe('begun');
    expect(status({ placeStories: { park: { step: 3, done: 1 } } }, 'park').story).toBe('done');
    expect(status({ placeStories: { seaside: { step: 2, done: 0 } } }, 'seaside').story).toBe('done');
    expect(status({ placeStories: { longdry: { step: 1, done: 0 } } }, 'moor').story).toBe('begun');
    expect(status({ placeStories: { longdry: { step: 4, done: 1 } } }, 'gorge').story).toBe('done');
    expect(status({}, 'beach').story).toBeNull();
  });
  it.each([
    ['farm', setRoundupForced], ['greenhouse', setTeaselForced], ['seaside', setRaftForced],
  ])('flags no story at the %s while its switch is off, and a new one with it on', (place, force) => {
    force(false);
    expect(status({}, place).story).toBeNull();
    expect(status({ placeStories: { [place]: { step: 0, done: 0 } } }, place).story).toBeNull();
    expect(status({ placeStories: { [place]: { step: 1, done: 0 } } }, place).story).toBe('begun'); // (what is saved still shows)
    expect(status({ placeStories: { [place]: { step: 5, done: 1 } } }, place).story).toBe('done');
    force(true);
    expect(status({}, place).story).toBe('new');
    force(null);
  });
  it("counts Snowville's bonus story, after her own, only while its switch is on", () => {
    const told = { snowville: { step: 7 } }; // (her own story, which has no switch)
    setPocketForced(false);
    expect(status({}, 'snowville').story).toBe('new');
    expect(status(told, 'snowville').story).toBe('done');
    expect(status({ ...told, placeStories: { snowville: { step: 1, done: 0 } } }, 'snowville').story).toBe('begun');
    setPocketForced(true);
    expect(status(told, 'snowville').story).toBe('new');
    expect(status({ ...told, placeStories: { snowville: { step: 5, done: 1 } } }, 'snowville').story).toBe('done');
    setPocketForced(null);
  });
  it('flags no Long Dry at a clan territory with ?longdry=0, but keeps what is saved', () => {
    setLongDryForced(false);
    expect(status({}, 'moor').story).toBeNull();
    expect(status({ placeStories: { longdry: { step: 1, done: 0 } } }, 'moor').story).toBe('begun');
    setLongDryForced(null);
    expect(status({}, 'moor').story).toBe('new');
  });
  it('is complete only when open, with its story told and every recipe job done', () => {
    const done = Object.fromEntries(recipes('park').map((id) => [id, 1]));
    const s = { jobs: { done }, placeStories: { park: { done: 1, step: 3 } } };
    expect(status(s, 'park').complete).toBe(true);
    expect(status(s, 'park', false).complete).toBe(false);
    expect(status({ jobs: { done } }, 'park').complete).toBe(false);
    expect(status({}, 'atlantis')).toMatchObject({ story: null, jobsDone: 0, jobsLeft: 0, complete: false });
  });
});

describe('the extras\' downloads', () => {
  it('each is its own lazy entry with its own ceiling, counted on top of the map\'s', () => {
    expect(bj.MAPLIFE_ENTRY_MODULES).toEqual({ maplife: ['src/worldwalk/life/index.js'] });
    expect(bj.MAPREVEAL_ENTRY_MODULES).toEqual({ mapreveal: ['src/worldwalk/reveal.js'] });
    expect(bj.MAPTABLE_ENTRY_MODULES).toEqual({ maptable: ['src/worldwalk/table/index.js'] });
    expect([bj.MAPLIFE_GZIP_CEILING_KB, bj.MAPREVEAL_GZIP_CEILING_KB, bj.MAPTABLE_GZIP_CEILING_KB]).toEqual([14, 4, 8]);
    const manifest = {
      'index.html': { file: 'main.js', isEntry: true, imports: [] },
      'src/worldwalk/index.js': { file: 'map.js', isDynamicEntry: true, imports: ['index.html'] },
      'src/worldwalk/life/index.js': { file: 'life.js', isDynamicEntry: true, imports: ['index.html', 'src/worldwalk/index.js'], css: ['life.css'] },
    };
    expect(bj.mapExtraDownloads(manifest, bj.MAPLIFE_ENTRY_MODULES)).toEqual(['life.js', 'life.css']);
    expect(bj.lazyProblems(manifest, bj.MAPLIFE_ENTRY_MODULES)).toEqual([]);
    expect(bj.lazyProblems(manifest, bj.MAPTABLE_ENTRY_MODULES)).toHaveLength(1);
    expect(bj.lazyProblems({ ...manifest, 'src/worldwalk/reveal.js': { file: 'main.js', isDynamicEntry: true } }, bj.MAPREVEAL_ENTRY_MODULES)).toHaveLength(1);
    const src = readSource('scripts/buildjson.mjs');
    for (const name of ['MAPLIFE', 'MAPREVEAL', 'MAPTABLE']) expect(src).toContain(`lazyProblems(manifest, ${name}_ENTRY_MODULES)`);
  });
  it('the places\' miniatures are a lazy entry with their own ceiling, not counted in the board map, and the map draws without them', () => {
    expect(bj.MAPLANDMARK_ENTRY_MODULES).toEqual({ maplandmarks: ['src/worldwalk/places.js'] });
    expect(bj.MAPLANDMARK_GZIP_CEILING_KB).toBe(14.1);
    const manifest = {
      'index.html': { file: 'main.js', isEntry: true, imports: [] },
      'src/worldwalk/index.js': { file: 'map.js', isDynamicEntry: true, imports: ['index.html'] },
      _art: { file: 'art.js', imports: ['src/worldwalk/index.js'] },
      'src/worldwalk/places.js': { file: 'places.js', isDynamicEntry: true, imports: ['_art'] },
      'src/worldwalk/boardstyle.js': { file: 'board.js', isDynamicEntry: true, imports: ['_art'] },
    };
    expect(bj.mapExtraDownloads(manifest, bj.MAPLANDMARK_ENTRY_MODULES)).toEqual(['places.js', 'art.js']);
    expect(bj.boardmapDownloads(manifest)).toEqual(['board.js']);
    expect(readSource('scripts/buildjson.mjs')).toContain('lazyProblems(manifest, MAPLANDMARK_ENTRY_MODULES)');
    for (const f of ['index.js', 'scene.js']) expect(readSource(`src/worldwalk/${f}`), f).not.toMatch(/from\s*'\.\/(landmarks2?|places)\.js'/);
    const m = walkMapModel(full(), CATALOG), parts = [];
    const bare = buildTerrain(m, parts).getAttribute('position').count;
    expect(parts).toEqual([]);
    expect(bare).toBeLessThan(buildTerrain(m, null, null, drawLandmark).getAttribute('position').count);
  });
  it('the map imports none of them statically', () => {
    for (const f of ['index.js', 'features.js', 'loop.js', 'input.js', 'sway.js', 'scene.js']) expect(readSource(`src/worldwalk/${f}`), f).not.toMatch(/from\s*'\.\/(life\/|table\/|reveal)/);
  });
});

describe('the triangle allowances', () => {
  afterEach(() => { setTele(null); setTreehouse(null); setJungle(null); });
  it('today\'s whole map plus every slice\'s allowance stays under the ceiling', () => {
    setTele(true); setTreehouse(true); setJungle(true);
    expect(MAP_TRI_ALLOWANCE).toEqual({ MOTION: 1500, MEMORY: 3000, INVITE: 600, TABLE: 400 });
    expect(MAP_TRI_CEILING).toBe(50000);
    const parts = [];
    const main = buildTerrain(walkMapModel(full(), CATALOG), parts, null, drawLandmark).getAttribute('position').count / 3;
    const moving = parts.reduce((n, p) => n + p.geometry.getAttribute('position').count / 3, 0);
    const added = Object.values(MAP_TRI_ALLOWANCE).reduce((a, b) => a + b, 0);
    expect(main + moving + added).toBeLessThanOrEqual(MAP_TRI_CEILING);
  });
});
