// The Lantern Souk (Marrakech Souk) on the maps and its way in (the map step): the spot, road, icon, land, catalog row, region, the Market Square's signpost and the souk's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?souk=0 is in the address (the tables spread them in at load),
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
  const gw = await import('../src/gateways.js');
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  return { gw, wm, CATALOG, regions, icons, model, graph };
}

/** @param {Record<string, any>} CATALOG @param {number} marketWalks */
const save = (CATALOG, marketWalks) => ({
  edition: 'canon', points: 500, area: 'market', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'market' ? marketWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('The Lantern Souk on the maps: ?souk=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model } = await load(alone('?souk=0'));
    expect(gw.GATEWAY_ENDS.souk).toBeUndefined();
    expect(gw.GATEWAY_ENDS.market?.map((e) => e.id)).toEqual(['market-town']);
    expect(wm.LAYOUT.souk).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('souk');
    expect(wm.STREET_LAND.souk).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('market-souk');
    expect(CATALOG.areas.souk).toBeUndefined();
    expect(regions.regionOf('souk')).toBeNull();
    expect(icons.STREET_ICON.souk).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('souk');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('souk');
  });
});

describe('The Lantern Souk on the maps: ?souk=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a region and a road from the Market Square; open after two Market Square walks', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?souk=1'));
    const [x, y] = wm.LAYOUT.souk;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'souk' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.souk).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.souk).toBeTruthy();
    expect(CATALOG.areas.souk).toMatchObject({ name: 'The Lantern Souk', price: 0, flag: 'souk', requires: { area: 'market', walks: 2 } });
    expect(regions.regionOf('souk')).toBe('urban');
    const road = wm.GATEWAYS.find((g) => g.id === 'market-souk');
    expect(road).toMatchObject({ from: 'market', to: 'souk' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.market[0], a[1] - wm.LAYOUT.market[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - x, b[1] - y)).toBeCloseTo(wm.PLACE_R, -1);
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'souk');
    expect(open).toMatchObject({ kind: 'street', name: 'The Lantern Souk', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="souk"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'souk');
    expect(shut?.locked).toBe(true);
  });

  it('the Market Square has a named signpost to it, the souk a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?souk=1'));
    expect(gw.liveEndsFor('market', CATALOG).map((e) => e.id)).toEqual(['market-town', 'market-souk']);
    expect(gw.liveEndsFor('market', CATALOG).find((e) => e.id === 'market-souk')).toMatchObject({ to: 'souk', look: 'signpost', sign: true, x: 19.5, z: 0, faces: 'east' });
    expect(gw.liveEndsFor('souk', CATALOG)).toMatchObject([{ id: 'souk-market', to: 'market', look: 'signpost', x: 0, z: 25.4, faces: 'south' }]);
    expect(gw.arrivalFor('market-souk')?.areaId).toBe('souk');
    expect(gw.arrivalFor('souk-market')?.areaId).toBe('market');
    const mp = await import('../src/world/marketplan.js');
    for (const c of mp.MARKET_COLLIDERS) expect(Math.hypot(c.x - 19.5, c.z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    const sp = await import('../src/world/marrakechsoukplan.js');
    const [ax, az] = [0, 25.4 - 3.6];
    expect(az).toBeLessThan(sp.MARRAKECHSOUK_BOUNDS.maxZ);
    for (const c of sp.marrakechSoukColliders()) expect(Math.hypot(c.x - ax, c.z - az), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    expect(sp.inWater(ax, az)).toBe(false);
  });

  it('is a stop of the 3-D map joined to the Market Square; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?souk=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'souk');
    const mkt = m.stops.find((s) => s.id === 'market');
    if (!stop || !mkt) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'The Lantern Souk', open: true });
    expect(m.blocked).not.toContain('souk');
    expect(m.links.some((l) => (l.a === 'souk' && l.b === 'market') || (l.a === 'market' && l.b === 'souk'))).toBe(true);
    const dx = stop.x - mkt.x, dz = stop.z - mkt.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, 'market', dx / n, dz / n)).toBe('souk');
    expect(graph.stepFrom(m.graph, 'souk', -dx / n, -dz / n)).toBe('market');
    expect(model.tripTo(m, graph.atNode(m.graph, 'market'), 'souk')?.to).toBe(model.targetNode(m, 'souk'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'souk'), 'market')?.to).toBe('market');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'market'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('souk');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?souk=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const souk = draw('souk');
    expect(souk.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(souk.tris).toBeLessThan(1500);
    expect(souk.p.every(Number.isFinite)).toBe(true);
  });
});

describe('The Lantern Souk: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?souk=0, a forced value wins, off with no address bar', async () => {
    const { soukOn, setSouk } = await import('../src/soukflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return soukOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?souk=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?souk=0')).toBe(false);
      setSouk(false); expect(at('')).toBe(false);
      setSouk(true); expect(at('?souk=0')).toBe(true);
    } finally { setSouk(null); vi.unstubAllGlobals(); }
    expect(soukOn()).toBe(false);
  });
});
