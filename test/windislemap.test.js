// Gull Crater Isle on the maps and its way in (the map step): its own island slot in the East Sea, road, icon, land, catalog row, region, Lake and Fen's east signpost and the jetty's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?windisle=0 is in the address (the tables spread them in at load),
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
  const lands = await import('../src/maplands.js');
  const terrain = await import('../src/worldwalk/terrain.js');
  return { gw, wm, CATALOG, regions, icons, model, graph, lands, terrain };
}

/** @param {Record<string, any>} CATALOG @param {number} lakeWalks */
const save = (CATALOG, lakeWalks) => ({
  edition: 'canon', points: 500, area: 'lakefen', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'lakefen' ? lakeWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Gull Crater Isle on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid is the old size', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0&lakefen=1')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone: ?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0 keep their spurs and places out, so only the isle's absence is judged)
    expect(gw.GATEWAY_ENDS.windisle).toBeUndefined();
    expect((gw.GATEWAY_ENDS.lakefen ?? []).map((e) => e.id)).not.toContain('lakefen-windisle');
    expect(wm.LAYOUT.windisle).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('windisle');
    expect(wm.STREET_LAND.windisle).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('lakefen-windisle');
    expect(CATALOG.areas.windisle).toBeUndefined();
    expect(regions.regionOf('windisle')).toBeNull();
    expect(icons.STREET_ICON.windisle).toBeUndefined();
    expect(lands.MAPLANDS.eastSea.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('windisle');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('windisle');
  });
});

describe('Gull Crater Isle on the maps: ?windisle=1', () => {
  it('takes the second East Sea slot (the first is Night Market), clear of every place, with a land colour, an icon, a region and a road from Lake and Fen; open after two Lake and Fen walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?windisle=1&nightmarket=0&lakefen=1')); // (Night Market is on for everyone: off here so the East Sea holds only the isle)
    const [x, y] = wm.LAYOUT.windisle;
    expect([x, y]).toEqual(lands.MAPLANDS.eastSea.slots[1]);
    expect(lands.MAPLANDS.eastSea.ids).toEqual(['windisle']);
    const b = lands.MAPLANDS.eastSea.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'windisle' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.windisle).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.windisle).toBeTruthy();
    expect(CATALOG.areas.windisle).toMatchObject({ name: 'Gull Crater Isle', price: 0, flag: 'windisle' });
    expect(regions.regionOf('windisle')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'lakefen-windisle')).toMatchObject({ from: 'lakefen', to: 'windisle' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'windisle');
    expect(open).toMatchObject({ kind: 'street', name: 'Gull Crater Isle', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="windisle"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'windisle');
    expect(shut?.locked).toBe(true);
  });

  it('Lake and Fen has a named signpost to it (beside the Farm\'s way, in one list), the jetty a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?windisle=1&nightmarket=0&lakefen=1')); // (Night Market's own Lake and Fen signpost is on for everyone: off here)
    expect(gw.liveEndsFor('lakefen', CATALOG).map((e) => e.id).sort()).toEqual(['lakefen-farm', 'lakefen-windisle']);
    expect(gw.liveEndsFor('lakefen', CATALOG).find((e) => e.id === 'lakefen-windisle')).toMatchObject({ to: 'windisle', look: 'signpost', sign: true, x: 36, z: 18, faces: 'east' });
    expect(gw.liveEndsFor('windisle', CATALOG)).toMatchObject([{ id: 'windisle-lakefen', to: 'lakefen', look: 'signpost', x: 2, z: 31.1, faces: 'south' }]);
    expect(gw.arrivalFor('lakefen-windisle')?.areaId).toBe('windisle');
    expect(gw.arrivalFor('windisle-lakefen')?.areaId).toBe('lakefen');
    const lf = await import('../src/world/lakefenplan.js');
    const lakeSpots = [[36, 18], [32.4, 18]];
    for (const [x, z] of lakeSpots) {
      expect(x).toBeLessThanOrEqual(lf.LAKEFEN_BOUNDS.maxX);
      for (const c of lf.lakefenColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
    const wp = await import('../src/world/windisleplan.js');
    const arrive = gw.arrivalFor('lakefen-windisle');
    expect(arrive).toMatchObject({ x: 2, z: 27.5 });
    for (const [x, z] of [[2, 31.1], [2, 27.5]]) {
      expect(x).toBeGreaterThan(wp.WINDISLE_BOUNDS.minX);
      expect(z).toBeLessThan(wp.WINDISLE_BOUNDS.maxZ);
      expect(wp.JETTY.deck.minX).toBeLessThanOrEqual(x);
      expect(wp.JETTY.deck.maxX).toBeGreaterThanOrEqual(x);
      expect(wp.JETTY.deck.minZ).toBeLessThanOrEqual(z);
      expect(wp.JETTY.deck.maxZ).toBeGreaterThanOrEqual(z);
      for (const c of wp.islandColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });

  it('with ?lakefen=0 the isle has no way in (and no stray end), and the signpost needs the isle\'s switch', async () => {
    const off = await load(alone('?windisle=1&lakefen=0&nightmarket=0'));
    expect(off.gw.GATEWAY_ENDS.windisle).toBeUndefined();
    expect(off.gw.liveEndsFor('lakefen', off.CATALOG)).toEqual([]);
    const none = await load(alone('?nightmarket=0&windisle=0&lakefen=1')); // (Night Market's signpost is on for everyone: off here so the list is the lake's own)
    expect(none.gw.liveEndsFor('lakefen', none.CATALOG).map((e) => e.id)).toEqual(['lakefen-farm']);
  });

  it('is a stop of the 3-D map joined to Lake and Fen on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?windisle=1&nightmarket=0&lakefen=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'windisle');
    const lake = m.stops.find((s) => s.id === 'lakefen');
    if (!stop || !lake) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Gull Crater Isle', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.windisle[0] / 10, wm.LAYOUT.windisle[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('windisle');
    const link = m.links.find((l) => (l.a === 'lakefen' && l.b === 'windisle') || (l.a === 'windisle' && l.b === 'lakefen'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'lakefen' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'lakefen', dx, dz)).toBe('windisle');
    expect(graph.stepFrom(m.graph, 'windisle', bx, bz)).toBe('lakefen');
    expect(model.tripTo(m, graph.atNode(m.graph, 'lakefen'), 'windisle')?.to).toBe(model.targetNode(m, 'windisle'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'windisle'), 'lakefen')?.to).toBe('lakefen');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'lakefen'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('windisle');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?windisle=1&lakefen=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const isle = draw('windisle');
    expect(isle.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(isle.tris).toBeLessThan(1500);
    expect(isle.p.every(Number.isFinite)).toBe(true);
  });

  it('shares the East Sea with Night Market (?nightmarket=1&windisle=1): two slots, two islands, two roads, a land grid that reaches both', async () => {
    const { wm, lands, terrain, gw, CATALOG } = await load(alone('?nightmarket=1&windisle=1&lakefen=1'));
    const [nx, ny] = wm.LAYOUT.nightmarket, [wx, wy] = wm.LAYOUT.windisle;
    expect([[nx, ny], [wx, wy]]).toEqual(lands.MAPLANDS.eastSea.slots.slice(0, 2)); // (the East Sea now has a third slot, The Zinc Quays', 2026-12-21: the two islands hold the first two)
    expect(lands.MAPLANDS.eastSea.ids).toEqual(['nightmarket', 'windisle']);
    expect(Math.hypot(nx - wx, ny - wy)).toBeGreaterThanOrEqual(168);
    expect(wm.GATEWAYS.map((g) => g.id)).toEqual(expect.arrayContaining(['lakefen-nightmarket', 'lakefen-windisle']));
    expect(gw.liveEndsFor('lakefen', CATALOG).map((e) => e.id).sort()).toEqual(['lakefen-farm', 'lakefen-nightmarket', 'lakefen-windisle']);
    // both islands stand out of the sea, and the sea lies between them
    expect(terrain.groundH(nx / 10, ny / 10 - 3)).toBeGreaterThan(terrain.SEA_Y);
    expect(terrain.groundH(wx / 10, wy / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(terrain.groundH((nx + wx) / 20, (ny + wy) / 20 + 8)).toBeLessThan(terrain.SEA_Y);
    // the road to Gull Crater Isle keeps clear of Night Market's island
    const road = wm.GATEWAYS.find((g) => g.id === 'lakefen-windisle').road;
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0), py = w.reduce((a, wk, q) => a + wk * road[q][1], 0);
      if (px > 1820) expect(Math.hypot(px - nx, py - ny), `t ${t}`).toBeGreaterThan(190);
    }
    expect(terrain.PAN_LAND.some((p) => p[0] >= 270)).toBe(true);
  });
});

describe('Gull Crater Isle on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?windisle=0, a forced value wins, off with no address bar', async () => {
    const { windisleOn, setWindisle } = await import('../src/windisleflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return windisleOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?windisle=0')).toBe(false);
      expect(at('?windisle=1')).toBe(true);
      setWindisle(false); expect(at('?windisle=1')).toBe(false);
      setWindisle(true); expect(at('?windisle=0')).toBe(true);
    } finally { setWindisle(null); vi.unstubAllGlobals(); }
    expect(windisleOn()).toBe(false);
  });
});
