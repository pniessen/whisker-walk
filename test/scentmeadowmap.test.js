// Scent Meadow on the maps and its way in (the map step): its own slot of its land, road, icon, land, catalog row, region, Sunreed's signpost and its own way back,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist only with ?scentmeadow=1 in the address (the tables spread them in at load),
// so each test imports fresh modules under its own address. Copied from the pattern of test/piratecovemap.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
});

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const gw = await import('../src/gateways.js');
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  const lands = await import('../src/maplands.js');
  const terrain = await import('../src/worldwalk/terrain.js');
  return { gw, wm, CATALOG, regions, icons, model, graph, lands, terrain };
}

/** @param {Record<string, any>} CATALOG @param {number} hostWalks */
const save = (CATALOG, hostWalks) => ({
  edition: 'canon', points: 500, area: 'sunreed', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'sunreed' ? hostWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

/** the points of a road (a cubic Bezier through its four controls, in map units) as scene x, z */
const along = (/** @type {number[][]} */ road) => Array.from({ length: 37 }, (_v, k) => {
  const t = (k + 4) / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10];
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Scent Meadow on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and the pan outline are as before', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?scentmeadow=0&sunreed=1'));
    expect(gw.GATEWAY_ENDS.scentmeadow).toBeUndefined();
    expect((gw.GATEWAY_ENDS.sunreed ?? []).map((e) => e.id)).not.toContain('sunreed-scentmeadow');
    expect(wm.LAYOUT.scentmeadow).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('scentmeadow');
    expect(wm.STREET_LAND.scentmeadow).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('sunreed-scentmeadow');
    expect(CATALOG.areas.scentmeadow).toBeUndefined();
    expect(regions.regionOf('scentmeadow')).toBeNull();
    expect(icons.STREET_ICON.scentmeadow).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).not.toContain('scentmeadow');
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, 33.0, 161.0), 'no spur to it').toBe(false);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('scentmeadow');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('scentmeadow');
  });

  it('is on in a browser address (no value, =1), off only with ?scentmeadow=0, a forced value wins, off with no address bar', async () => {
    const { scentmeadowOn, setScentmeadow } = await import('../src/scentmeadowflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return scentmeadowOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?scentmeadow=0')).toBe(false);
      expect(at('?scentmeadow=1')).toBe(true);
      setScentmeadow(false); expect(at('?scentmeadow=1')).toBe(false);
      setScentmeadow(true); expect(at('?scentmeadow=0')).toBe(true);
    } finally { setScentmeadow(null); vi.unstubAllGlobals(); }
    expect(scentmeadowOn()).toBe(false);
  });
});

describe('Scent Meadow on the maps: ?scentmeadow=1', () => {
  it('takes its own free slot of its land, clear of every place and every other slot, with a land colour, an icon, a region and a road from Sunreed; open after two Sunreed walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?scentmeadow=1&sunreed=1'));
    const [x, y] = wm.LAYOUT.scentmeadow;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[14]);
    expect(lands.MAPLANDS.sunlands.ids).toContain('scentmeadow');
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'scentmeadow' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const land of Object.values(lands.MAPLANDS)) for (const [sx, sy] of land.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `${sx},${sy}`).toBeGreaterThanOrEqual(168); // (clear of every slot of every land)
    expect(wm.STREET_LAND.scentmeadow).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.scentmeadow).toBeTruthy();
    expect(CATALOG.areas.scentmeadow).toMatchObject({ name: 'Scent Meadow', price: 0, flag: 'scentmeadow', requires: { area: 'sunreed', walks: 2 } });
    expect(regions.regionOf('scentmeadow')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'sunreed-scentmeadow')).toMatchObject({ from: 'sunreed', to: 'scentmeadow' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'scentmeadow');
    expect(open).toMatchObject({ kind: 'street', name: 'Scent Meadow', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="scentmeadow"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'scentmeadow');
    expect(shut?.locked).toBe(true);
  });

  it('Sunreed has a named signpost to it, the place a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?scentmeadow=1&sunreed=1'));
    expect(gw.liveEndsFor('sunreed', CATALOG).find((e) => e.id === 'sunreed-scentmeadow')).toMatchObject({ to: 'scentmeadow', look: 'signpost', sign: true, x: 12, z: 35, faces: 'south' });
    expect(gw.liveEndsFor('scentmeadow', CATALOG)).toMatchObject([{ id: 'scentmeadow-sunreed', to: 'sunreed', look: 'signpost', x: 4, z: -31.5, faces: 'north' }]);
    expect(gw.arrivalFor('sunreed-scentmeadow')?.areaId).toBe('scentmeadow');
    expect(gw.arrivalFor('scentmeadow-sunreed')?.areaId).toBe('sunreed');
    const plan = await import('../src/world/scentmeadowplan.js');
    const bounds = plan.SCENTMEADOW_BOUNDS;
    for (const [x, z] of [[4, -31.5]]) {
      expect(x).toBeGreaterThanOrEqual(bounds.minX); expect(x).toBeLessThanOrEqual(bounds.maxX);
      expect(z).toBeGreaterThanOrEqual(bounds.minZ); expect(z).toBeLessThanOrEqual(bounds.maxZ);
    }
  });

  it('a signpost to it appears only while its own switch is on, and never when the place it leaves is off', async () => {
    const off = await load(alone('?scentmeadow=0&sunreed=1'));
    expect(off.gw.liveEndsFor('sunreed', off.CATALOG).map((e) => e.id)).not.toContain('sunreed-scentmeadow');
    const on = await load(alone('?scentmeadow=1&sunreed=0'));
    expect(on.gw.liveEndsFor('scentmeadow', on.CATALOG)).toEqual([]);
  });

  it('is a stop of the 3-D map joined to Sunreed on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?scentmeadow=1&sunreed=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'scentmeadow');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Scent Meadow', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.scentmeadow[0] / 10, wm.LAYOUT.scentmeadow[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('scentmeadow');
    const link = m.links.find((l) => (l.a === 'sunreed' && l.b === 'scentmeadow') || (l.a === 'scentmeadow' && l.b === 'sunreed'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'sunreed' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'sunreed', dx, dz)).toBe('scentmeadow');
    expect(graph.stepFrom(m.graph, 'scentmeadow', bx, bz)).toBe('sunreed');
    expect(model.tripTo(m, graph.atNode(m.graph, 'sunreed'), 'scentmeadow')?.to).toBe(model.targetNode(m, 'scentmeadow'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'scentmeadow'), 'sunreed')?.to).toBe('sunreed');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'sunreed'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('scentmeadow');
  });

  it('the land grid reaches the island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?scentmeadow=1&sunreed=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, wm.LAYOUT.scentmeadow[0] / 10, wm.LAYOUT.scentmeadow[1] / 10)).toBe(true);
    for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === 'sunreed-scentmeadow').road)) expect(terrain.groundH(px, pz), `${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?scentmeadow=1&sunreed=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const mark = draw('scentmeadow');
    expect(mark.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(mark.tris).toBeLessThan(1500);
    expect(mark.p.every(Number.isFinite)).toBe(true);
  });
});
