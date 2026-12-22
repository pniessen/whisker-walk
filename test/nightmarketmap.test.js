// Night Market on the maps and its way in (the map step): its own island slot in the East Sea, a causeway road from Lake and Fen, icon, land, catalog row, region,
// Lake and Fen's east signpost and the market's own way back, the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?nightmarket=0 is in the address
// (the tables spread them in at load), so each test imports fresh modules under its own address.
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
  return { gw, wm, CATALOG, regions, icons, model, graph, lands };
}

/** @param {Record<string, any>} CATALOG @param {number} lakeWalks */
const save = (CATALOG, lakeWalks) => ({
  edition: 'canon', points: 500, area: 'lakefen', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'lakefen' ? lakeWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Night Market on the maps: ?nightmarket=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    for (const search of [alone('?nightmarket=0&lakefen=1')]) {
      const { gw, wm, CATALOG, regions, icons, model, lands } = await load(search);
      expect(gw.GATEWAY_ENDS.nightmarket).toBeUndefined();
      expect((gw.GATEWAY_ENDS.lakefen ?? []).map((e) => e.id)).not.toContain('lakefen-nightmarket');
      expect(wm.LAYOUT.nightmarket).toBeUndefined();
      expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('nightmarket');
      expect(wm.STREET_LAND.nightmarket).toBeUndefined();
      expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('lakefen-nightmarket');
      expect(CATALOG.areas.nightmarket).toBeUndefined();
      expect(regions.regionOf('nightmarket')).toBeNull();
      expect(icons.STREET_ICON.nightmarket).toBeUndefined();
      expect(lands.MAPLANDS.eastSea.ids).toEqual([]);
      expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('nightmarket');
      expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('nightmarket');
    }
  });

  it('the land is the grid and the pan outline it was (no island, no spur)', async () => {
    await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0&lakefen=1'));
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND).toBe(t.COAST);
    expect(t.groundH(200, 40)).toBeLessThan(0);
  });
});

describe('Night Market on the maps: ?nightmarket=1', () => {
  it('takes the first East Sea slot, clear of every place, with a land colour, an icon, a region and a road from Lake and Fen; open after two Lake and Fen walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?nightmarket=1&windisle=0&lakefen=1'));
    const [x, y] = wm.LAYOUT.nightmarket;
    expect([x, y]).toEqual(lands.MAPLANDS.eastSea.slots[0]);
    expect(lands.MAPLANDS.eastSea.ids).toEqual(['nightmarket']);
    const b = lands.MAPLANDS.eastSea.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'nightmarket') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.nightmarket).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.nightmarket).toBeTruthy();
    expect(CATALOG.areas.nightmarket).toMatchObject({ name: 'Night Market', price: 0, flag: 'nightmarket' });
    expect(regions.regionOf('nightmarket')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'lakefen-nightmarket')).toMatchObject({ from: 'lakefen', to: 'nightmarket' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'nightmarket');
    expect(open).toMatchObject({ kind: 'street', name: 'Night Market', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="nightmarket"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'nightmarket');
    expect(shut?.locked).toBe(true);
  });

  it('Lake and Fen has a named signpost to it beside the Farm\'s, the market a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?nightmarket=1&windisle=0&lakefen=1'));
    expect(gw.liveEndsFor('lakefen', CATALOG).map((e) => e.id).sort()).toEqual(['lakefen-farm', 'lakefen-nightmarket']);
    expect(gw.liveEndsFor('lakefen', CATALOG).find((e) => e.id === 'lakefen-nightmarket')).toMatchObject({ to: 'nightmarket', look: 'signpost', sign: true, x: 33, z: -4, faces: 'east' });
    expect(gw.liveEndsFor('nightmarket', CATALOG)).toMatchObject([{ id: 'nightmarket-lakefen', to: 'lakefen', look: 'signpost', x: 8, z: 29, faces: 'south' }]);
    expect(gw.arrivalFor('lakefen-nightmarket')?.areaId).toBe('nightmarket');
    expect(gw.arrivalFor('nightmarket-lakefen')?.areaId).toBe('lakefen');
    const lp = await import('../src/world/lakefenplan.js');
    const lakes = lp.lakefenWaters();
    expect(lakes.length).toBeGreaterThan(0);
    for (const [x, z] of [[33, -4], [29.4, -4]]) {
      expect(x).toBeLessThan(lp.LAKEFEN_BOUNDS.maxX);
      for (const c of lp.lakefenColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
      expect(x).toBeGreaterThan(lp.LAKE.maxX + 6); // (east of the lake, on the bank)
    }
    const np = await import('../src/world/nightmarketplan.js');
    for (const [x, z] of [[8, 29], [8, 25.4]]) {
      expect(z).toBeLessThanOrEqual(np.NIGHTMARKET_BOUNDS.maxZ);
      for (const c of np.nightMarketColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.7);
      expect(np.onPath(x, z)).toBe(false);
    }
  });

  it('is a stop of the 3-D map joined to Lake and Fen; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?nightmarket=1&windisle=0&lakefen=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'nightmarket');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Night Market', open: true });
    expect(m.blocked).not.toContain('nightmarket');
    const link = m.links.find((l) => (l.a === 'lakefen' && l.b === 'nightmarket') || (l.a === 'nightmarket' && l.b === 'lakefen'));
    if (!link) throw new Error('missing link');
    const pts = link.a === 'lakefen' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'lakefen', dx, dz)).toBe('nightmarket');
    expect(graph.stepFrom(m.graph, 'nightmarket', bx, bz)).toBe('lakefen');
    expect(model.tripTo(m, graph.atNode(m.graph, 'lakefen'), 'nightmarket')?.to).toBe(model.targetNode(m, 'nightmarket'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'nightmarket'), 'lakefen')?.to).toBe('lakefen');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'lakefen'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('nightmarket');
  });

  it('the island lifts it out of the sea, with a causeway to it; the pan outline reaches east to it and stays a simple loop', async () => {
    await load(alone('?nightmarket=1&aurora=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0&lakefen=1'));
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.groundH(200, 40)).toBeGreaterThan(0.3);
    expect(t.groundH(188, 39)).toBeGreaterThan(0.3); // (the causeway, over the water between the coast and the island)
    expect(t.PAN_LAND.length).toBe(t.COAST.length + 2);
    expect(Math.max(...t.PAN_LAND.map((p) => p[0]))).toBeGreaterThan(220);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?nightmarket=1&windisle=0&lakefen=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const market = draw('nightmarket');
    expect(market.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(market.tris).toBeLessThan(1500);
    expect(market.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Night Market on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?nightmarket=0, a forced value wins, off with no address bar', async () => {
    const { nightmarketOn, setNightmarket } = await import('../src/nightmarketflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return nightmarketOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?nightmarket=0')).toBe(false);
      expect(at('?nightmarket=1')).toBe(true);
      setNightmarket(false); expect(at('?nightmarket=1')).toBe(false);
      setNightmarket(true); expect(at('?nightmarket=0')).toBe(true);
    } finally { setNightmarket(null); vi.unstubAllGlobals(); }
    expect(nightmarketOn()).toBe(false);
  });
});
