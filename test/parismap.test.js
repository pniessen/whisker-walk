// The Zinc Quays (Paris) on the maps and its way in (the map step): its own island slot in the East Sea (the atlas land is virtual), icon, land, catalog row, region,
// Juniper's balloon stop (no road), the 3-D map's stop, landmark and island. All exist only with ?paris=1 in the address (the tables spread them in at load),
// so each test imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
});

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  const lands = await import('../src/maplands.js');
  const terrain = await import('../src/worldwalk/terrain.js');
  const stops = await import('../src/tour/stops.js');
  return { wm, CATALOG, regions, icons, model, graph, lands, terrain, stops };
}

/** @param {Record<string, any>} CATALOG */
const save = (CATALOG) => ({
  edition: 'canon', points: 500, area: 'neighborhood', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('The Zinc Quays on the maps: switch off (nothing changes)', () => {
  it('is in no table, region, icon, land, stop or map model, and the land grid is the old size', async () => {
    const { wm, CATALOG, regions, icons, model, lands, terrain, stops } = await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone: off here, so only the Quays' absence is judged)
    expect(wm.LAYOUT.paris).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('paris');
    expect(wm.STREET_LAND.paris).toBeUndefined();
    expect(CATALOG.areas.paris).toBeUndefined();
    expect(regions.regionOf('paris')).toBeNull();
    expect(icons.STREET_ICON.paris).toBeUndefined();
    expect(lands.MAPLANDS.eastSea.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG), CATALOG).regions.map((r) => r.id)).not.toContain('paris');
    expect(model.walkMapModel(save(CATALOG), CATALOG).stops.map((s) => s.id)).not.toContain('paris');
    expect(stops.openStops({ paris: () => null }, '?paris=0').map((s) => s.id)).not.toContain('paris');
  });
});

describe('The Zinc Quays on the maps: ?paris=1', () => {
  it('takes a free East Sea slot, clear of every place and every claimed slot, with a land colour, an icon, a region and a catalog row; open from the start', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?paris=1&nightmarket=0&windisle=0')); // (Gull Crater Isle is on for everyone: off here so the East Sea holds the Quays alone)
    const [x, y] = wm.LAYOUT.paris;
    expect(lands.MAPLANDS.eastSea.slots).toContainEqual([x, y]);
    expect(lands.MAPLANDS.eastSea.ids).toEqual(['paris']);
    const b = lands.MAPLANDS.eastSea.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'paris' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const [sx, sy] of lands.MAPLANDS.eastSea.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy)).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.paris).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.paris).toBeTruthy();
    expect(CATALOG.areas.paris).toMatchObject({ name: 'Paris', price: 0, flag: 'paris' });
    expect(regions.regionOf('paris')).toBe('other');
    expect(wm.GATEWAYS.map((g) => g.to)).not.toContain('paris'); // (the balloon is its way in)
    const model = wm.worldMapModel(save(CATALOG), CATALOG);
    expect(model.regions.find((r) => r.id === 'paris')).toMatchObject({ kind: 'street', name: 'Paris', status: 'built' });
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="paris"');
  });

  it('is a stop of Juniper\'s balloon, only with the switch', async () => {
    const { stops } = await load(alone('?paris=1'));
    expect(stops.openStops({ paris: () => null }, '?paris=1').map((s) => s.id)).toEqual(['paris']);
    expect(stops.STOPS.find((s) => s.id === 'paris')).toMatchObject({ areaId: 'paris', balloon: { x: 0, z: 26 }, arrive: { x: 0, z: 31 } });
  });

  it('is a stop of the 3-D map on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?paris=1&nightmarket=0'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = m.stops.find((s) => s.id === 'paris');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Paris', open: true });
    expect(terrain.groundH(wm.LAYOUT.paris[0] / 10, wm.LAYOUT.paris[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('paris');
    const link = m.links.find((l) => l.a === 'paris' || l.b === 'paris');
    if (!link) throw new Error('not joined');
    const other = link.a === 'paris' ? link.b : link.a;
    const pts = link.a === 'paris' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'paris', dx, dz)).toBe(other);
    expect(graph.stepFrom(m.graph, other, bx, bz)).toBe('paris');
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'paris')?.to).toBe(model.targetNode(m, 'paris'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'paris'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('paris');
    expect(terrain.PAN_LAND.some((p) => p[0] >= 238)).toBe(true);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?paris=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const quays = draw('paris');
    expect(quays.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(quays.tris).toBeLessThan(1500);
    expect(quays.p.every(Number.isFinite)).toBe(true);
  });

  it('shares the East Sea with Night Market and Gull Crater Isle (all three switches): three slots, three islands', async () => {
    const { wm, lands, terrain } = await load(alone('?nightmarket=1&windisle=1&paris=1'));
    expect(lands.MAPLANDS.eastSea.ids).toEqual(['nightmarket', 'windisle', 'paris']);
    expect(lands.MAPLANDS.eastSea.slots).toHaveLength(4); // (three claimed here, and Tiny Town's own sea slot, 4th, which is unclaimed with its switch off)
    for (const id of ['nightmarket', 'windisle', 'paris']) expect(terrain.groundH(wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10), id).toBeGreaterThan(terrain.SEA_Y);
  });

  it('shares the south-east shore with Chimney Valley (both switches): one pan outline holds both islands, each above the sea', async () => {
    const { wm, terrain } = await load(alone('?paris=1&chimneyvale=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    for (const id of ['paris', 'chimneyvale']) {
      const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
      expect(inside(terrain.PAN_LAND, x, z), id).toBe(true);
      expect(terrain.groundH(x, z), id).toBeGreaterThan(terrain.SEA_Y + 0.5);
    }
    expect(terrain.PAN_LAND.some((p) => p[0] >= 238)).toBe(true);
  });
});

describe('The Zinc Quays on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?paris=0, a forced value wins, off with no address bar', async () => {
    const { parisOn, setParis } = await import('../src/parisflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return parisOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?paris=0')).toBe(false);
      expect(at('?paris=1')).toBe(true);
      setParis(false); expect(at('?paris=1')).toBe(false);
      setParis(true); expect(at('?paris=0')).toBe(true);
    } finally { setParis(null); vi.unstubAllGlobals(); }
    expect(parisOn()).toBe(false);
  });
});

describe('The Zinc Quays on the corner map: the tower’s lawn still fits the picture', () => {
  it('draws the old town and the lawn west of it in one edge, its walks inside it, the river’s water inside it, and every number finite', async () => {
    const { stubCanvasDocument } = await import('./helpers/canvas.js');
    stubCanvasDocument();
    const THREE = await import('three');
    const T = await import('../src/world/paristowerplan.js');
    await (await import('../src/world/parisstages.js')).loadParisStages();
    const sc = new THREE.Scene(), area = (await import('../src/world/paris.js')).build(sc);
    const layer = (await import('../src/ui/minimap.js')).buildMapLayer(area, sc);
    const e = layer.edge, inside = (x, z) => x >= e.minX - 0.01 && x <= e.maxX + 0.01 && z >= e.minZ - 0.01 && z <= e.maxZ + 0.01;
    expect(e).toEqual(T.PARIS_WALK_BOUNDS);
    expect(inside(T.TOWER.x - T.TOWER.half, T.TOWER.z - T.TOWER.half) && inside(T.TOWER.x + T.TOWER.half, T.TOWER.z + T.TOWER.half)).toBe(true);
    expect((e.maxX - e.minX) / (e.maxZ - e.minZ)).toBeLessThan(2.2); // still a picture that fits the round map, not a thin strip
    for (const w of layer.water) if (w.kind === 'rect') expect([w.minX, w.maxX, w.minZ, w.maxZ].every(Number.isFinite) && inside(w.minX, w.minZ) && inside(w.maxX, w.maxZ)).toBe(true);
    expect(JSON.stringify(layer)).not.toMatch(/null|NaN/);
    vi.unstubAllGlobals();
  });
});
