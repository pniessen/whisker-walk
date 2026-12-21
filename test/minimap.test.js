import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, vi, afterEach, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';

// No DOM in this project's tests. One small fake serves both callers: the
// world builders (which only want a canvas whose 2D context answers
// everything, like test/grass.test.js's) and the map (which needs elements
// with listeners, a parent to bubble to, and a context that counts calls so
// "did not repaint" is assertable).
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.width = 0;
    this.height = 0;
    this.clientWidth = 0;
    this.style = {};
    this.attrs = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = {};
    this.cls = new Set();
    this.calls = {}; // 2D context method name -> call count
    this.arcs = []; // [x, y, r] of every arc() call
    this.fills = []; // the fillStyle in force at each fill() / fillRect()
    this.ops = []; // every context call in order: { op, args, fillStyle }
    this.focused = false;
    this.classList = {
      add: (c) => this.cls.add(c),
      remove: (c) => this.cls.delete(c),
      toggle: (c, on) => { if (on) this.cls.add(c); else this.cls.delete(c); },
      contains: (c) => this.cls.has(c),
    };
  }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  get firstChild() { return this.children[0] ?? null; }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c);
    c.parentNode = this;
    return c;
  }
  removeChild(c) {
    this.children = this.children.filter((k) => k !== c);
    c.parentNode = null;
    return c;
  }
  remove() { this.parentNode?.removeChild(this); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
  }
  getContext() {
    const state = {};
    return new Proxy({}, {
      get: (_t, key) => {
        if (key in state) return state[key];
        if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (key === 'createLinearGradient' || key === 'createRadialGradient') {
          return () => ({ addColorStop: () => {} });
        }
        return (...args) => {
          this.calls[key] = (this.calls[key] ?? 0) + 1;
          this.ops.push({ op: key, args, fillStyle: state.fillStyle });
          if (key === 'arc') this.arcs.push(args.slice(0, 3));
          if (key === 'fill' || key === 'fillRect') this.fills.push(state.fillStyle);
        };
      },
      set: (_t, key, v) => { state[key] = v; return true; },
    });
  }
}

vi.stubGlobal('document', { createElement: (tag) => new FakeEl(tag) });

const { buildMapLayer, createMinimap } = await import('../src/ui/minimap.js');
const { build: buildPark } = await import('../src/world/park.js');
const { build: buildNeighborhood } = await import('../src/world/neighborhood.js');
const { build: buildSeaside } = await import('../src/world/seaside.js');
const { build: buildDocks } = await import('../src/world/docks.js');
const { build: buildFarm } = await import('../src/world/farm.js');
const { build: buildFair } = await import('../src/world/fair.js');
const { build: buildRoofs } = await import('../src/world/roofs.js');
const { build: buildMarket } = await import('../src/world/market.js');
const { build: buildWoods } = await import('../src/world/woods.js');
const { build: buildRiver } = await import('../src/world/river.js');
const { build: buildMoor, TORS, MOOR_PATHS, MOOR_TRAIL, MOOR_GORGE_TRAIL } = await import('../src/world/moor.js');
const { build: buildPines, PINES_PATHS } = await import('../src/world/pines.js');
const { build: buildGorge, GORGE_PATHS, gorgeTors } = await import('../src/world/gorge.js');
const { mapShapes, LOOKOUT, GORGE_CAVES } = await import('../src/world/gorgeshape.js');
const { flatFootprints } = await import('../src/render/grass.js');
const { campLayout } = await import('../src/world/camp.js');
// The camp's den (r 1.1) is the one camp piece over the map's 1 m block cut;
// the leader's rock (r 0.6) is under it.
const denBlock = (a) => { const { x, z, r } = campLayout(a).den; return { x, z, r }; };

const BUILDS = { park: buildPark, neighborhood: buildNeighborhood, seaside: buildSeaside, docks: buildDocks, woods: buildWoods, river: buildRiver, moor: buildMoor, pines: buildPines, gorge: buildGorge, farm: buildFarm, fair: buildFair, roofs: buildRoofs, market: buildMarket };

function built(areaId) {
  const scene = new THREE.Scene();
  const areaData = BUILDS[areaId](scene);
  return { scene, areaData };
}

// Bubble an event from `el` up its parents, the way a real DOM would, until
// someone calls stopPropagation.
function dispatch(el, type, init = {}) {
  let stopped = false;
  const ev = { type, ...init, stopPropagation() { stopped = true; }, preventDefault() {} };
  for (let node = el; node && !stopped; node = node.parentNode) {
    for (const fn of node.listeners[type] ?? []) fn(ev);
  }
  return ev;
}

const EMPTY_FRAME = { race: null, quest: null, scenics: [], visitedScenics: new Set(), remotes: [] };
const LAYER = { ground: '#6cb058', edge: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, water: [], paths: [], blocks: [] };

function makeMap(opts = {}) {
  const parent = new FakeEl('div');
  const host = parent.appendChild(new FakeEl('div'));
  const map = createMinimap(host, { areaId: 'park', layer: LAYER, mode: 'north', onToggle: () => {}, ...opts });
  const canvas = host.children.find((c) => c.tagName === 'CANVAS');
  return { parent, host, map, canvas };
}

afterEach(() => { vi.restoreAllMocks(); });

describe('buildMapLayer', () => {
  it('buildMapLayer for the park has ground, edge, water and at least one path', () => {
    const { scene, areaData } = built('park');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toBe('#5c9e4e'); // PARK_LAWN (polish-sheen)
    expect(layer.edge).toEqual(areaData.bounds);
    expect(layer.water.length).toBeGreaterThan(0);
    expect(layer.water[0]).toMatchObject({ kind: 'circle' });
    expect(layer.paths.length).toBeGreaterThan(0);
    for (const p of layer.paths) expect(p).toMatchObject({ kind: 'strip' });
  });

  it('buildMapLayer never includes collectibles, golden mice or secrets', () => {
    const areaData = {
      groundBounce: 0x7cb860,
      bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
      waters: [],
      colliders: [{ x: 1, z: 2, r: 1.5 }],
      collectibles: [{ x: 3, z: 3 }],
      goldMice: [{ x: 4, z: 4 }],
      secrets: [{ x: 5, z: 5 }],
      gifts: [{ x: 6, z: 6 }],
    };
    const layer = buildMapLayer(areaData, new THREE.Scene());
    expect(Object.keys(layer).sort()).toEqual(['blocks', 'caves', 'edge', 'ground', 'mapVersion', 'paths', 'refresh', 'rock', 'trees', 'water']); // (mapVersion and refresh: a floor plan that grows mid-walk, the Old House's wonder room)
    const text = JSON.stringify(layer);
    for (const n of ['3', '4', '5', '6']) expect(text).not.toContain(`"x":${n}`);
    expect(layer.blocks).toEqual([{ x: 1, z: 2, r: 1.5 }]);
  });

  // Raised decks are not flat strips, so without these the Docks canal reads
  // as an uncrossable band and the Seaside pier as open sea.
  it('buildMapLayer keeps the Docks bridge decks and the Seaside pier deck', () => {
    const docks = built('docks');
    const canal = buildMapLayer(docks.areaData, docks.scene).water
      .find((w) => w.kind === 'rect' && w.minX === -45 && w.maxX === 45);
    expect(canal.decks).toEqual([
      { minX: -2.5, maxX: 2.5, minZ: -6.5, maxZ: 6.5 },
      { minX: -25.1, maxX: -22.9, minZ: -5.5, maxZ: 5.5 },
    ]);
    const seaside = built('seaside');
    const sea = buildMapLayer(seaside.areaData, seaside.scene).water.find((w) => (w.decks ?? []).length);
    expect(sea.decks).toHaveLength(1);
    expect(sea.decks[0].maxX).toBeGreaterThan(sea.decks[0].minX);
  });

  it('buildMapLayer keeps a rect water\'s islands and a strip deck', () => {
    const areaData = {
      bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
      waters: [{
        id: 'w', kind: 'rect', minX: -20, maxX: 20, minZ: -20, maxZ: 20,
        islands: [{ x: 0, z: 0, r: 5 }],
        decks: [{ x1: -3, z1: -4, x2: -12, z2: -16, halfW: 0.9 }, { minX: 1, maxX: 2, minZ: 3, maxZ: 4 }],
      }],
    };
    const [w] = buildMapLayer(areaData, new THREE.Scene()).water;
    expect(w.islands).toEqual([{ x: 0, z: 0, r: 5 }]);
    expect(w.decks).toEqual([
      { kind: 'strip', x1: -3, z1: -4, x2: -12, z2: -16, halfW: 0.9 },
      { minX: 1, maxX: 2, minZ: 3, maxZ: 4 },
    ]);
  });

  it('buildMapLayer for the Woods has ground, edge, four waters with their decks, and paths', () => {
    const { scene, areaData } = built('woods');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(layer.edge).toEqual(areaData.bounds);
    expect(layer.water).toHaveLength(4);
    // The two rivers carry decks; the lake and pond have none of their own.
    expect(layer.water.filter((w) => w.decks.length > 0)).toHaveLength(2);
    expect(layer.paths.length).toBeGreaterThan(0);
    // Every Woods collider is a trunk or a stone under 1 m, below the map's
    // block cut, but the camp's den.
    expect(layer.blocks).toEqual([denBlock('woods')]);
  });

  it('buildMapLayer for the River has ground, edge, nine waters, two with decks, and paths, and the camp\'s den as its one block', () => {
    const { scene, areaData } = built('river');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(layer.edge).toEqual(areaData.bounds);
    expect(layer.water).toHaveLength(9);
    // river-west carries the log bridge, river-east the stepping stones.
    expect(layer.water.filter((w) => w.decks.length > 0)).toHaveLength(2);
    expect(layer.paths.length).toBeGreaterThan(0);
    // Every River collider is a trunk or a rock under 1 m, below the map's
    // block cut, so the corner map shows water, decks and paths, and the
    // camp's den.
    expect(layer.blocks).toEqual([denBlock('river')]);
  });

  it('buildMapLayer for the Moor has ground, edge, five waters, two with decks, eight paths, and the four tors and the camp\'s den as blocks', () => {
    const { scene, areaData } = built('moor');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(layer.edge).toEqual(areaData.bounds);
    expect(layer.water).toHaveLength(5);
    // river-west carries the log bridge, river-south the stepping stones.
    expect(layer.water.filter((w) => w.decks.length > 0)).toHaveLength(2);
    // The eight path segments, each a strip at its own midpoint. (A flat
    // water plane under the 50 m half-length cut reads as a strip too, so
    // lake-far, river-west and the mouth are in layer.paths as well, drawn
    // under the water; the paths are counted by where they lie.)
    const onPath = (f) => MOOR_PATHS.some(([x1, z1, x2, z2]) => Math.hypot(f.x - (x1 + x2) / 2, f.z - (z1 + z2) / 2) < 0.01);
    expect(layer.paths.filter(onPath)).toHaveLength(8);
    // The Pines trail's three segments are strips too (border-crossings Task 1).
    const onTrail = (f) => MOOR_TRAIL.some(([x1, z1, x2, z2]) => Math.hypot(f.x - (x1 + x2) / 2, f.z - (z1 + z2) / 2) < 0.01);
    expect(layer.paths.filter(onTrail)).toHaveLength(3);
    // And the trail to the Gorge's one segment (Gorge part 2, Task 12): 14 strips became 15.
    const onGorgeTrail = (f) => MOOR_GORGE_TRAIL.some(([x1, z1, x2, z2]) => Math.hypot(f.x - (x1 + x2) / 2, f.z - (z1 + z2) / 2) < 0.01);
    expect(layer.paths.filter(onGorgeTrail)).toHaveLength(1);
    expect(layer.paths).toHaveLength(8 + 3 + 1 + 3);
    // Every other Moor collider (a trunk, a chain boulder, the High Tor's
    // pillar, the hawthorn's root) is under the map's 1 m block cut; the
    // camp's den is over it.
    expect(layer.blocks).toEqual([...TORS.map(({ x, z, r }) => ({ x, z, r })), denBlock('moor')]);
  });

  it('buildMapLayer for the Pines has ground, edge, ten waters, three with decks, two with the island, 16 strips, and the Old Ash and the camp\'s den as its blocks', () => {
    const { scene, areaData } = built('pines');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toMatch(/^#[0-9a-f]{6}$/);
    expect(layer.edge).toEqual(areaData.bounds);
    expect(layer.water).toHaveLength(10);
    // mire-north carries the log bridge, mire-west the stepping stones, and
    // lake-bay the island bridge's strip deck.
    // The layer's waters keep the area's order (PINES_WATERS), without ids.
    const ids = areaData.waters.map((w) => w.id);
    const which = (pick) => layer.water.map((w, i) => (pick(w) ? ids[i] : null)).filter(Boolean);
    expect(which((w) => w.decks.length > 0)).toEqual(['lake-bay', 'mire-north', 'mire-west']);
    expect(layer.water[ids.indexOf('lake-bay')].decks).toEqual([
      expect.objectContaining({ kind: 'strip', halfW: expect.closeTo(0.9, 9) }),
    ]);
    // The island is cut out of both the lake and the bay, so the map fills it
    // like the land.
    expect(which((w) => w.islands?.length > 0)).toEqual(['lake', 'lake-bay']);
    // The twelve path segments, each a strip at its own midpoint, and three
    // rectangular water planes that flatFootprints (src/render/grass.js)
    // counts as strips because neither half-extent passes 50 m: mire-west
    // (93 m by 5 m, so 46.5 m at most), the Moor's river and its mouth, all
    // drawn under the water. The lake and the bay were two more until the
    // island was cut out of them: each is now a notched ShapeGeometry, which
    // flatFootprints doesn't read, so 17 became 15 (and grass now grows on
    // the island, which is ground). Mire-north runs 114 m north to south,
    // past the 50 m cut, and is skipped; the round bogs are discs, not strips.
    const onPath = (f) => PINES_PATHS.some(([x1, z1, x2, z2]) => Math.hypot(f.x - (x1 + x2) / 2, f.z - (z1 + z2) / 2) < 0.01);
    expect(layer.paths.filter(onPath)).toHaveLength(12);
    // Plus the one trail segment over the Moor border (border-crossings
    // Task 1): 15 strips became 16.
    expect(layer.paths).toHaveLength(12 + 1 + 3);
    // Every other Pines collider (a pine's trunk, a chain boulder, a pillar,
    // a truce stone, the fallen pine, a meeting stone, the Watch Rock at
    // 0.9) is under the map's 1 m block cut; the Old Ash's trunk is just on
    // it, and the camp's den is over it.
    expect(layer.blocks).toEqual([{ x: 28, z: 28, r: 1.0 }, denBlock('pines')]);
  });

  it('buildMapLayer for the Gorge has ground, edge, one water with one deck, its path strips, and the big colliders as blocks', () => {
    const { scene, areaData } = built('gorge');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.ground).toBe('#9a8a6a');
    expect(layer.edge).toEqual(areaData.bounds);
    // the stream, with the stepping stones' deck
    expect(layer.water).toEqual([{
      kind: 'rect', minX: -9.5, maxX: -8, minZ: -62, maxZ: 62,
      decks: [{ minX: -10.5, maxX: -7, minZ: -11.75, maxZ: -10.25 }],
    }]);
    // The seven path segments, each a strip at its own midpoint, and nothing
    // else: the stream's plane runs 124 m north to south, past the 50 m cut,
    // and is skipped; the ground plane is past it too; the rock, the scree,
    // the stones and the horizon are not flat planes.
    const onPath = (f) => GORGE_PATHS.some(([x1, z1, x2, z2]) => Math.hypot(f.x - (x1 + x2) / 2, f.z - (z1 + z2) / 2) < 0.01);
    expect(layer.paths.filter(onPath)).toHaveLength(7);
    expect(layer.paths).toHaveLength(7);
    // Every tor (r 1 and over) is a block. Every other Gorge collider (a
    // pine's trunk, the Summit Rock's boulder and its 0.9 m pillar) is under
    // the map's 1 m block cut. No camp here yet, so no den.
    expect(layer.blocks).toEqual(gorgeTors().map(({ x, z, r }) => ({ x, z, r })));
    expect(layer.blocks.length).toBeGreaterThanOrEqual(8);
    // and its pines, near and in the stand, are on the map as crowns
    expect(layer.trees.length).toBeGreaterThanOrEqual(38);
  });

  it('buildMapLayer for the Gorge copies its map shapes as the rock layer', () => {
    const { scene, areaData } = built('gorge');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.rock).toEqual(mapShapes());
    expect(new Set(layer.rock.map((r) => r.tone))).toEqual(new Set(['rock', 'ledge']));
  });

  it("buildMapLayer for the Gorge has its three cave mouths, drawn as dark arches near them", () => {
    const { scene, areaData } = built('gorge');
    const layer = buildMapLayer(areaData, scene);
    expect(layer.caves).toEqual(GORGE_CAVES.map((c) => ({ x: c.mouth.x, z: c.mouth.z })));
    expect(layer.caves).toHaveLength(3);
    // Standing at the Echo Cave's mouth, its arch is drawn at the map's
    // centre, over the world and before the cat.
    const { map, canvas } = makeMap({ areaId: 'gorge', layer });
    map.update({ cx: -18, cz: 23.5, heading: 0.3 }, EMPTY_FRAME);
    const arch = canvas.ops.findIndex((o) => o.op === 'fill' && o.fillStyle === '#3a3028');
    expect(arch).toBeGreaterThan(-1);
    const [c] = canvas.arcs[0];
    const archArc = canvas.ops.slice(0, arch).findLast((o) => o.op === 'arc');
    expect(archArc.args.slice(0, 3)).toEqual([c, c, 4]);
  });

  it('buildMapLayer reads path strips off the Gorge\'s own ground, so a strip on a ledge is a path', () => {
    const { scene, areaData } = built('gorge');
    // A 2 m flat strip on the Lookout Ledge (4 m up), lying on its ground.
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(5.6, LOOKOUT + 0.02, -5);
    scene.add(strip);
    const onLedge = (f) => Math.hypot(f.x - 5.6, f.z + 5) < 0.01;
    expect(buildMapLayer(areaData, scene).paths.filter(onLedge)).toHaveLength(1);
    // Measured from flat ground it would be a raised plane, and left off.
    expect(flatFootprints(scene).filter(onLedge)).toHaveLength(0);
  });

  it(`every map: buildMapLayer has no rock, the flat paths, and paints exactly as before`, () => eachRow(['park', 'neighborhood', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'farm', 'fair', 'roofs', 'market'], String, (areaId) => {
      const { scene, areaData } = built(areaId);
      const layer = buildMapLayer(areaData, scene);
      expect(layer.rock).toEqual([]);
      expect(layer.caves).toEqual([]);
      expect(layer.paths).toEqual(flatFootprints(scene).filter((f) => f.kind === 'strip'));
      // Painted, it has no rock: no fill in either rock tone, and no clip but
      // the map's round face and (where there are islands) the islands' two.
      const { map, canvas } = makeMap({ areaId, layer });
      map.update({ cx: areaData.spawn.x, cz: areaData.spawn.z, heading: 0.3 }, EMPTY_FRAME);
      const ROCK_FILLS = ['rgba(92,86,80,0.55)', 'rgba(214,198,170,0.85)'];
      expect(canvas.ops.some((o) => ROCK_FILLS.includes(o.fillStyle))).toBe(false);
      // and no cave mouth
      expect(canvas.ops.some((o) => o.fillStyle === '#3a3028')).toBe(false);
      const islands = layer.water.some((w) => (w.islands ?? []).length > 0);
      expect(canvas.ops.filter((o) => o.op === 'clip')).toHaveLength(islands ? 3 : 1);
    }), 120000);

  it(`every map: buildMapLayer returns blocks with r >= 1`, () => eachRow(['park', 'neighborhood', 'seaside', 'docks', 'farm', 'fair'], String, (areaId) => {
      const { scene, areaData } = built(areaId);
      const layer = buildMapLayer(areaData, scene);
      expect(layer.blocks.length).toBeGreaterThan(0);
      for (const b of layer.blocks) expect(b.r).toBeGreaterThanOrEqual(1);
      expect(layer.ground).toMatch(/^#[0-9a-f]{6}$/);
    }), 120000);
});

describe('createMinimap', () => {
  it('createMinimap adds one canvas to the host and dispose removes it', () => {
    const { host, map, canvas } = makeMap();
    expect(host.children.filter((c) => c.tagName === 'CANVAS')).toHaveLength(1);
    // A button whose label says what a tap or key press on it does.
    expect(canvas.getAttribute('role')).toBe('button');
    expect(canvas.getAttribute('tabindex')).toBe('0');
    expect(canvas.getAttribute('aria-pressed')).toBe('false');
    expect(canvas.getAttribute('aria-label')).toBe('Map, north up. Click to make it turn with you.');
    expect(canvas.style.pointerEvents).toBe('auto');
    map.dispose();
    expect(host.children.filter((c) => c.tagName === 'CANVAS')).toHaveLength(0);
  });

  it('on a touch screen the label says Tap, and it reads the walk\'s touch flag each time it changes', () => {
    let touch = true;
    const { map, canvas } = makeMap({ getIsTouch: () => touch });
    expect(canvas.getAttribute('aria-label')).toBe('Map, north up. Tap to make it turn with you.');
    map.setMode('turn');
    expect(canvas.getAttribute('aria-label')).toBe('Map, turns with you. Tap to keep north up.');
    touch = false;
    map.setMode('north');
    expect(canvas.getAttribute('aria-label')).toBe('Map, north up. Click to make it turn with you.');
    map.dispose();
  });

  it("the label follows the map's mode, so it always says what the next tap does", () => {
    const { map, canvas } = makeMap({ mode: 'turn' });
    expect(canvas.getAttribute('aria-label')).toBe('Map, turns with you. Click to keep north up.');
    map.setMode('north');
    expect(canvas.getAttribute('aria-label')).toBe('Map, north up. Click to make it turn with you.');
    map.setMode('turn');
    expect(canvas.getAttribute('aria-label')).toBe('Map, turns with you. Click to keep north up.');
    map.dispose();
  });

  it("aria-pressed tracks the map's mode (north=false, turn=true)", () => {
    const { map, canvas } = makeMap({ mode: 'north' });
    expect(canvas.getAttribute('aria-pressed')).toBe('false');
    map.setMode('turn');
    expect(canvas.getAttribute('aria-pressed')).toBe('true');
    map.setMode('north');
    expect(canvas.getAttribute('aria-pressed')).toBe('false');
    map.dispose();
  });

  it('Enter key on the focused map calls onToggle once and does not propagate', () => {
    const onToggle = vi.fn();
    const { parent, canvas } = makeMap({ onToggle });
    const spy = vi.fn();
    parent.addEventListener('keydown', spy);
    canvas.focused = true;
    dispatch(canvas, 'keydown', { code: 'Enter' });
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it('Space key on the focused map calls onToggle once and does not propagate', () => {
    const onToggle = vi.fn();
    const { parent, canvas } = makeMap({ onToggle });
    const spy = vi.fn();
    parent.addEventListener('keydown', spy);
    canvas.focused = true;
    dispatch(canvas, 'keydown', { code: 'Space' });
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it('a tap still toggles the map once', () => {
    const onToggle = vi.fn();
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { canvas } = makeMap({ onToggle });
    dispatch(canvas, 'pointerdown', { clientX: 50, clientY: 50 });
    now.mockReturnValue(1100);
    dispatch(canvas, 'pointerup', { clientX: 50, clientY: 50 });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('sizes the canvas backing store for devicePixelRatio', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    try {
      const { map, canvas } = makeMap();
      map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
      expect(canvas.width).toBe(300); // 150 css px on desktop
      expect(canvas.height).toBe(300);
    } finally {
      vi.unstubAllGlobals();
      vi.stubGlobal('document', { createElement: (tag) => new FakeEl(tag) });
    }
  });

  it('a tap calls onToggle once; a drag of 20 px does not', () => {
    const onToggle = vi.fn();
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { canvas } = makeMap({ onToggle });
    dispatch(canvas, 'pointerdown', { clientX: 50, clientY: 50 });
    now.mockReturnValue(1100);
    dispatch(canvas, 'pointerup', { clientX: 53, clientY: 52 });
    expect(onToggle).toHaveBeenCalledTimes(1);

    now.mockReturnValue(2000);
    dispatch(canvas, 'pointerdown', { clientX: 50, clientY: 50 });
    now.mockReturnValue(2100);
    dispatch(canvas, 'pointerup', { clientX: 70, clientY: 50 });
    expect(onToggle).toHaveBeenCalledTimes(1);

    // too slow to be a tap
    now.mockReturnValue(3000);
    dispatch(canvas, 'pointerdown', { clientX: 50, clientY: 50 });
    now.mockReturnValue(3400);
    dispatch(canvas, 'pointerup', { clientX: 50, clientY: 50 });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('pointer events on the map do not propagate', () => {
    const { parent, canvas } = makeMap();
    const spy = vi.fn();
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) parent.addEventListener(t, spy);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
      dispatch(canvas, t, { clientX: 0, clientY: 0 });
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it('update with an unchanged view and frame does not repaint', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { map, canvas } = makeMap();
    map.update({ cx: 1, cz: 2, heading: 0.3 }, EMPTY_FRAME);
    const painted = canvas.calls.clearRect ?? 0;
    expect(painted).toBeGreaterThan(0);
    now.mockReturnValue(2000);
    map.update({ cx: 1.01, cz: 2, heading: 0.305 }, { ...EMPTY_FRAME, visitedScenics: new Set() });
    expect(canvas.calls.clearRect).toBe(painted);
  });

  it('repaints when the view moves, the markers change or the mode changes', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { map, canvas } = makeMap();
    const count = () => canvas.calls.clearRect ?? 0;
    map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
    const a = count();
    now.mockReturnValue(1100);
    map.update({ cx: 0.2, cz: 0, heading: 0 }, EMPTY_FRAME);
    expect(count()).toBe(a + 1);
    now.mockReturnValue(1200);
    map.update({ cx: 0.2, cz: 0, heading: 0 }, { ...EMPTY_FRAME, scenics: [{ id: 's', x: 3, z: 3 }] });
    expect(count()).toBe(a + 2);
    now.mockReturnValue(1300);
    map.setMode('turn');
    expect(map.mode).toBe('turn');
    map.update({ cx: 0.2, cz: 0, heading: 0 }, { ...EMPTY_FRAME, scenics: [{ id: 's', x: 3, z: 3 }] });
    expect(count()).toBe(a + 3);
  });

  it('repaints at most 30 times a second', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { map, canvas } = makeMap();
    const count = () => canvas.calls.clearRect ?? 0;
    map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
    const a = count();
    now.mockReturnValue(1010); // 10 ms later: too soon
    map.update({ cx: 1, cz: 0, heading: 0 }, EMPTY_FRAME);
    expect(count()).toBe(a);
    now.mockReturnValue(1040); // the change is still pending and now due
    map.update({ cx: 1, cz: 0, heading: 0 }, EMPTY_FRAME);
    expect(count()).toBe(a + 1);
  });

  it('paints a deck over its water in the path tone', () => {
    const layer = {
      ...LAYER,
      water: [{ kind: 'rect', minX: -10, maxX: 10, minZ: -2, maxZ: 2, decks: [{ minX: -1, maxX: 1, minZ: -3, maxZ: 3 }] }],
    };
    const { map, canvas } = makeMap({ layer });
    map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
    const water = canvas.fills.indexOf('#86bcdc');
    expect(water).toBeGreaterThan(-1);
    expect(canvas.fills.slice(water + 1)).toContain('rgba(250,244,228,0.85)');
  });

  it('paints an island like the land, over its water', () => {
    const layer = {
      ...LAYER,
      ground: '#5a8a4a',
      water: [{
        kind: 'rect', minX: -10, maxX: 10, minZ: -10, maxZ: 10,
        islands: [{ x: 0, z: 0, r: 3 }],
        decks: [{ kind: 'strip', x1: 1, z1: 1, x2: 6, z2: 6, halfW: 0.5 }],
      }],
    };
    const { map, canvas } = makeMap({ layer });
    map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
    const water = canvas.fills.indexOf('#86bcdc');
    expect(water).toBeGreaterThan(-1);
    const island = canvas.fills.indexOf('#5a8a4a', water + 1);
    expect(island).toBeGreaterThan(water);
    const deck = canvas.fills.indexOf('rgba(250,244,228,0.85)', island + 1);
    expect(deck).toBeGreaterThan(island);
  });

  // Polish 3: the island's land fill stays inside the map's edge, and a path
  // across the island is drawn over it, not hidden under it.
  const ISLAND_LAYER = {
    ...LAYER,
    ground: '#5a8a4a',
    edge: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    water: [{ kind: 'rect', minX: 30, maxX: 60, minZ: -10, maxZ: 10, islands: [{ x: 45, z: 0, r: 8 }] }],
    paths: [{ kind: 'strip', x: 45, z: 0, ux: 1, uz: 0, halfW: 1, halfL: 6 }],
  };
  const islandFill = (canvas) => canvas.ops.findIndex((o, i) => o.op === 'fill' && o.fillStyle === '#5a8a4a'
    && canvas.ops.slice(0, i).some((p) => p.op === 'arc' && p.args[0] === 45 && p.args[2] === 8));

  it('clips an island to the map edge', () => {
    const { map, canvas } = makeMap({ layer: ISLAND_LAYER });
    map.update({ cx: 40, cz: 0, heading: 0 }, EMPTY_FRAME);
    const at = islandFill(canvas);
    expect(at).toBeGreaterThan(-1);
    const before = canvas.ops.slice(0, at);
    const edge = before.findLastIndex((o) => o.op === 'rect' && o.args.join() === '-50,-50,100,100');
    expect(edge).toBeGreaterThan(-1);
    expect(before.slice(edge).some((o) => o.op === 'clip')).toBe(true);
    // ...and the clip is lifted again: the restore comes after the island.
    expect(canvas.ops.slice(at).some((o) => o.op === 'restore')).toBe(true);
  });

  it('draws a path across an island over the island', () => {
    const { map, canvas } = makeMap({ layer: ISLAND_LAYER });
    map.update({ cx: 40, cz: 0, heading: 0 }, EMPTY_FRAME);
    const at = islandFill(canvas);
    expect(at).toBeGreaterThan(-1);
    expect(canvas.ops.slice(at + 1).some((o) => o.op === 'fillRect' && o.fillStyle === 'rgba(250,244,228,0.85)'
      && o.args.join() === '-1,-6,2,12')).toBe(true);
  });

  it('paints the Gorge\'s rock in its two tones, under the paths and clipped to the edge', () => {
    const layer = {
      ...LAYER,
      paths: [{ kind: 'strip', x: 0, z: 0, ux: 0, uz: 1, halfW: 1, halfL: 5 }],
      rock: [
        { minX: 40, maxX: 62, minZ: -10, maxZ: 10, tone: 'rock' },
        { minX: 5, maxX: 8, minZ: -4, maxZ: 4, tone: 'ledge' },
      ],
    };
    const { map, canvas } = makeMap({ layer });
    map.update({ cx: 0, cz: 0, heading: 0 }, EMPTY_FRAME);
    const ops = canvas.ops;
    const rockAt = ops.findIndex((o) => o.op === 'fillRect' && o.fillStyle === 'rgba(92,86,80,0.55)');
    const ledgeAt = ops.findIndex((o) => o.op === 'fillRect' && o.fillStyle === 'rgba(214,198,170,0.85)');
    expect(ops[rockAt].args).toEqual([40, -10, 22, 20]);
    expect(ops[ledgeAt].args).toEqual([5, -4, 3, 8]);
    // clipped to the map's edge, and the clip lifted before the paths
    const before = ops.slice(0, rockAt);
    const edge = before.findLastIndex((o) => o.op === 'rect' && o.args.join() === '-50,-50,100,100');
    expect(edge).toBeGreaterThan(-1);
    expect(before.slice(edge).some((o) => o.op === 'clip')).toBe(true);
    const restore = ops.findIndex((o, i) => i > ledgeAt && o.op === 'restore');
    const path = ops.findIndex((o) => o.op === 'fillRect' && o.fillStyle === 'rgba(250,244,228,0.85)');
    expect(restore).toBeGreaterThan(ledgeAt);
    expect(path).toBeGreaterThan(restore);
  });

  it("keeps a border post's arrow out from under the N badge (Polish 3)", () => {
    const { map, canvas } = makeMap();
    // The Twolegplace's post for the Moor, due north and off the map.
    map.update({ cx: 0, cz: 0, heading: 0 }, { ...EMPTY_FRAME, posts: [{ x: 3.6, z: -52, faces: 'north' }] });
    const [c, , radiusPx] = canvas.arcs[0];
    const arrow = canvas.ops.findIndex((o) => o.op === 'fill' && o.fillStyle === '#8a6a48');
    expect(arrow).toBeGreaterThan(-1);
    const t = canvas.ops.slice(0, arrow).findLast((o) => o.op === 'translate');
    const [x, y] = t.args;
    const badge = { x: c, y: c - (radiusPx - 9) };
    expect(Math.hypot(x - badge.x, y - badge.y)).toBeGreaterThanOrEqual(8 + 5);
    // Still on the rim, on its own (east) side of north.
    expect(Math.hypot(x - c, y - c)).toBeCloseTo(radiusPx - 6, 3);
    expect(x).toBeGreaterThan(c);
  });

  it('two markers slid out from under the badge do not land on each other (Polish 3)', () => {
    const { map, canvas } = makeMap();
    // The town's Moor post and a scenic star, both due north and off the map.
    map.update({ cx: 0, cz: 0, heading: 0 }, {
      ...EMPTY_FRAME, posts: [{ x: 3.6, z: -52, faces: 'north' }], scenics: [{ id: 's', x: 2, z: -60 }],
    });
    const [c, , radiusPx] = canvas.arcs[0];
    const arrow = canvas.ops.findIndex((o) => o.op === 'fill' && o.fillStyle === '#8a6a48');
    const post = canvas.ops.slice(0, arrow).findLast((o) => o.op === 'translate').args;
    // the star's first vertex is its top point, 5 px above its centre
    const starAt = canvas.ops.findIndex((o, i) => i > arrow && o.op === 'moveTo');
    const [sx, sy] = canvas.ops[starAt].args;
    const star = [sx, sy + 5];
    const badge = [c, c - (radiusPx - 9)];
    expect(Math.hypot(star[0] - badge[0], star[1] - badge[1])).toBeGreaterThanOrEqual(13 - 1e-6);
    expect(Math.hypot(star[0] - post[0], star[1] - post[1])).toBeGreaterThanOrEqual(10);
  });

  // coatColor hands back a number (0x2a2a30); a canvas ignores a number
  // fillStyle and keeps the previous one, which drew every co-walker white.
  it('fills a co-walker dot with a numeric coat colour as a CSS colour', () => {
    const { map, canvas } = makeMap();
    map.update({ cx: 0, cz: 0, heading: 0 }, { ...EMPTY_FRAME, remotes: [{ x: 5, z: 5, color: 0x2a2a30 }] });
    expect(canvas.fills).toContain('#2a2a30');
  });

  it('draws a camp past the rim at the rim, in its colour with a white outline', () => {
    const { map, canvas } = makeMap();
    map.update({ cx: 0, cz: 0, heading: 0 }, { ...EMPTY_FRAME, camp: { x: 900, z: 0, color: '#3f7d3a' } });
    expect(canvas.fills).toContain('#3f7d3a');
    // The first arc is the rim disc (centre c, radius radiusPx); the camp's
    // dome is the arc of radius 6, pinned 6 px inside the rim, due east.
    const [c, , radiusPx] = canvas.arcs[0];
    const dome = canvas.arcs.find((a) => a[2] === 6);
    expect(dome).toBeTruthy();
    expect(Math.hypot(dome[0] - c, dome[1] - 4 - c)).toBeCloseTo(radiusPx - 6, 3);
    expect(dome[0]).toBeGreaterThan(c);
  });

  it('draws markers past the rim without throwing, and hide/show toggle the canvas', () => {
    const { map, canvas } = makeMap();
    const frame = {
      race: { state: 'running', currentRing: 1, rings: [{ x: 500, z: 0 }, { x: 4, z: 4 }] },
      quest: { state: 'active', target: { x: 0, z: -900 } },
      scenics: [{ id: 'a', x: 2, z: 2 }, { id: 'b', x: -2, z: 2 }],
      visitedScenics: new Set(['a']),
      remotes: [{ x: 5, z: 5, color: '#4a90d9' }],
    };
    map.update({ cx: 0, cz: 0, heading: 1 }, frame);
    map.setMode('turn');
    map.update({ cx: 0, cz: 0, heading: 1 }, frame);
    map.hide();
    expect(canvas.classList.contains('hidden')).toBe(true);
    map.show();
    expect(canvas.classList.contains('hidden')).toBe(false);
  });
});

// ---- Folded from test/minimaptrees.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
const { buildMapLayer, createMinimap } = await import('../src/ui/minimap.js');
const { build: buildWoods } = await import('../src/world/woods.js');
const { build: buildRiver } = await import('../src/world/river.js');
const { build: buildPark } = await import('../src/world/park.js');
const { build: buildPines } = await import('../src/world/pines.js');
const { build: buildSeaside } = await import('../src/world/seaside.js');
describe('folded from minimaptrees: the map and the trees', () => {
// No DOM in this project's tests. One small fake serves both callers: the
// world builders (which only want a canvas whose 2D context answers
// everything, like test/grass.test.js's) and the map (which needs elements
// with listeners, a parent to bubble to, and a context that counts calls so
// "did not repaint" is assertable).
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.width = 0;
    this.height = 0;
    this.clientWidth = 0;
    this.style = {};
    this.attrs = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = {};
    this.cls = new Set();
    this.calls = {}; // 2D context method name -> call count
    this.arcs = []; // [x, y, r] of every arc() call
    this.fills = []; // the fillStyle in force at each fill() / fillRect()
    this.classList = {
      add: (c) => this.cls.add(c),
      remove: (c) => this.cls.delete(c),
      toggle: (c, on) => { if (on) this.cls.add(c); else this.cls.delete(c); },
      contains: (c) => this.cls.has(c),
    };
  }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  get firstChild() { return this.children[0] ?? null; }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c);
    c.parentNode = this;
    return c;
  }
  removeChild(c) {
    this.children = this.children.filter((k) => k !== c);
    c.parentNode = null;
    return c;
  }
  remove() { this.parentNode?.removeChild(this); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
  }
  getContext() {
    const state = {};
    return new Proxy({}, {
      get: (_t, key) => {
        if (key in state) return state[key];
        if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (key === 'createLinearGradient' || key === 'createRadialGradient') {
          return () => ({ addColorStop: () => {} });
        }
        return (...args) => {
          this.calls[key] = (this.calls[key] ?? 0) + 1;
          if (key === 'arc') this.arcs.push(args.slice(0, 3));
          if (key === 'fill' || key === 'fillRect') this.fills.push(state.fillStyle);
        };
      },
      set: (_t, key, v) => { state[key] = v; return true; },
    });
  }
}

// scoped to this block: the rest of the file has its own fake document
beforeAll(() => vi.stubGlobal('document', { createElement: (tag) => new FakeEl(tag) }));
afterAll(() => vi.unstubAllGlobals());


// The corner map showed the Woods as bare grass: every one of its 71 trees
// has a trunk collider under the map's 1 m block cut, so none reached
// `blocks`. Trees now come from the scene (every builder.tree(), read off its
// `userData.canopy`, as render/ambient.js's findTrees does) into their own
// `trees` list, drawn as soft green crowns in ONE path and ONE fill, so even
// the Woods costs the map a single fill call per paint.
const TREE_FILL = 'rgba(46,88,42,0.55)';

function layerOf(build) {
  const scene = new THREE.Scene();
  const areaData = build(scene);
  return buildMapLayer(areaData, scene);
}

describe('trees on the corner map', () => {
  it('the Woods and the River list their trees', () => {
    expect(layerOf(buildWoods).trees.length).toBeGreaterThanOrEqual(60);
    expect(layerOf(buildRiver).trees.length).toBeGreaterThanOrEqual(30);
  });

  it('each tree is a crown: x, z and a radius, nothing else', () => {
    for (const t of layerOf(buildWoods).trees) {
      expect(Object.keys(t).sort()).toEqual(['r', 'x', 'z']);
      expect(t.r).toBeGreaterThan(0.5);
      expect(t.r).toBeLessThanOrEqual(2.5);
    }
  });

  it('a tree already drawn as a block (the Pines Old Ash) is not drawn twice', () => {
    const layer = layerOf(buildPines);
    for (const b of layer.blocks) {
      expect(layer.trees.some((t) => Math.hypot(t.x - b.x, t.z - b.z) < 0.5)).toBe(false);
    }
  });

  // Polish 2: the Pines' pines are builder.pine Groups and one merged
  // pineStand, neither of which carries `canopy` (a pine sheds no leaves, so
  // the ambient leaf-fall must not find them). They say where their crowns
  // are for the map alone, and every one of them is drawn.
  it('the Pines list every pine, near and in the stand', async () => {
    const { pinesTrees } = await import('../src/world/pines.js');
    const { near, stand } = pinesTrees();
    const trees = layerOf(buildPines).trees;
    expect(trees.length).toBeGreaterThanOrEqual(near.length + stand.length);
    for (const p of [...near, ...stand]) {
      const t = trees.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 0.01);
      expect(t).toBeDefined();
      expect(t.r).toBeGreaterThan(0.5);
      expect(t.r).toBeLessThanOrEqual(2.5);
    }
  });

  it('pines still give the ambient leaf-fall nothing', async () => {
    const { findTrees } = await import('../src/render/ambient.js');
    const scene = new THREE.Scene();
    buildPines(scene);
    const { pinesTrees } = await import('../src/world/pines.js');
    const { near } = pinesTrees();
    const leafy = findTrees(scene);
    for (const p of near) expect(leafy.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 0.01)).toBe(false);
  });

  // The Seaside has no trees at all (seaside.js: "There is not a tree in the
  // area"), only six beach-grass tufts, which are not trees on a map.
  it('an area with no trees has an empty list', () => {
    expect(layerOf(buildSeaside).trees).toEqual([]);
    expect(layerOf(buildPark).trees.length).toBeGreaterThan(0);
  });

  it('paints every crown in a single fill, under the blocks', () => {
    const layer = layerOf(buildWoods);
    const parent = new FakeEl('div');
    const host = parent.appendChild(new FakeEl('div'));
    const map = createMinimap(host, { areaId: 'woods', layer, mode: 'north' });
    const canvas = host.children.find((c) => c.tagName === 'CANVAS');
    map.update({ cx: 0, cz: 0, heading: 0 }, { race: null, quest: null, scenics: [], visitedScenics: new Set(), remotes: [] });
    expect(canvas.fills.filter((f) => f === TREE_FILL)).toHaveLength(1);
    const block = canvas.fills.indexOf('rgba(70,60,52,0.45)');
    expect(canvas.fills.indexOf(TREE_FILL)).toBeLessThan(block);
    // and one arc per crown went into it
    expect(canvas.arcs.length).toBeGreaterThanOrEqual(layer.trees.length);
  });
});
});
}
