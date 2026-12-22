// The Long Hill (Hill Path) on the maps and its way in (the map step): its reserved Wilds slot, road, icon, land, catalog row, region, Harvest Hollow's west signpost and the path foot's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?hillpath=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} hollowWalks */
const save = (CATALOG, hollowWalks) => ({
  edition: 'canon', points: 500, area: 'hollow', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'hollow' ? hollowWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('The Long Hill on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid is the old size', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone: off here, so only the hill's absence is judged)
    expect(gw.GATEWAY_ENDS.hillpath).toBeUndefined();
    expect((gw.GATEWAY_ENDS.hollow ?? []).map((e) => e.id)).toEqual(['hollow-river']);
    expect(wm.LAYOUT.hillpath).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('hillpath');
    expect(wm.STREET_LAND.hillpath).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('hollow-hillpath');
    expect(CATALOG.areas.hillpath).toBeUndefined();
    expect(regions.regionOf('hillpath')).toBeNull();
    expect(icons.STREET_ICON.hillpath).toBeUndefined();
    expect(lands.MAPLANDS.wilds.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('hillpath');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('hillpath');
  });
});

describe('The Long Hill on the maps: ?hillpath=1', () => {
  it('takes the Wilds\' reserved Hill Path slot, clear of every place, with a land colour, an icon, a region and a road from Harvest Hollow; open after two Hollow walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?hillpath=1'));
    const [x, y] = wm.LAYOUT.hillpath;
    expect([x, y]).toEqual(lands.MAPLANDS.wilds.slots[3]);
    expect(lands.MAPLANDS.wilds.ids).toEqual(['hillpath']);
    const b = lands.MAPLANDS.wilds.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'hillpath' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.hillpath).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.hillpath).toBeTruthy();
    expect(CATALOG.areas.hillpath).toMatchObject({ name: 'The Long Hill', price: 0, flag: 'hillpath' });
    expect(regions.regionOf('hillpath')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'hollow-hillpath')).toMatchObject({ from: 'hollow', to: 'hillpath' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'hillpath');
    expect(open).toMatchObject({ kind: 'street', name: 'The Long Hill', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="hillpath"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'hillpath');
    expect(shut?.locked).toBe(true);
  });

  it('the Hollow has a named signpost to it (beside the River\'s way back), the foot of the path a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?hillpath=1'));
    expect(gw.liveEndsFor('hollow', CATALOG).map((e) => e.id).sort()).toEqual(['hollow-hillpath', 'hollow-river']);
    expect(gw.liveEndsFor('hollow', CATALOG).find((e) => e.id === 'hollow-hillpath')).toMatchObject({ to: 'hillpath', look: 'signpost', sign: true, x: -27.5, z: 0, faces: 'west' });
    expect(gw.liveEndsFor('hillpath', CATALOG)).toMatchObject([{ id: 'hillpath-hollow', to: 'hollow', look: 'signpost', x: -3.5, z: 62.4, faces: 'south' }]);
    expect(gw.arrivalFor('hollow-hillpath')?.areaId).toBe('hillpath');
    expect(gw.arrivalFor('hillpath-hollow')?.areaId).toBe('hollow');
    const hp = await import('../src/world/hollowplan.js');
    for (const [x, z] of [[-27.5, 0], [-23.9, 0]]) {
      expect(x).toBeGreaterThanOrEqual(hp.HOLLOW_BOUNDS.minX);
      for (const c of hp.hollowColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
    const lp = await import('../src/world/hillpathplan.js');
    for (const [x, z] of [[-3.5, 62.4], [-3.5, 58.8]]) {
      expect(z).toBeLessThan(lp.HILLPATH_BOUNDS.maxZ);
      for (const c of [...lp.hillPathColliders(), ...lp.teahouseColliders()]) if ('r' in c) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
  });

  it('is a stop of the 3-D map joined to Harvest Hollow on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?hillpath=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'hillpath');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'The Long Hill', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.hillpath[0] / 10, wm.LAYOUT.hillpath[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('hillpath');
    const link = m.links.find((l) => (l.a === 'hollow' && l.b === 'hillpath') || (l.a === 'hillpath' && l.b === 'hollow'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'hollow' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'hollow', dx, dz)).toBe('hillpath');
    expect(graph.stepFrom(m.graph, 'hillpath', bx, bz)).toBe('hollow');
    expect(model.tripTo(m, graph.atNode(m.graph, 'hollow'), 'hillpath')?.to).toBe(model.targetNode(m, 'hillpath'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'hillpath'), 'hollow')?.to).toBe('hollow');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'hollow'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('hillpath');
  });

  it('the land grid reaches the west island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?hillpath=1'));
    expect(terrain.PAN_LAND.some((p) => p[0] <= -88)).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'hollow-hillpath').road;
    for (let k = 4; k <= 40; k++) {
      const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, pz = w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10;
      expect(terrain.groundH(px, pz), `t ${t}`).toBeGreaterThan(terrain.SEA_Y);
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?hillpath=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const hill = draw('hillpath');
    expect(hill.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(hill.tris).toBeLessThan(1500);
    expect(hill.p.every(Number.isFinite)).toBe(true);
  });
});

describe('The Long Hill on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?hillpath=0, a forced value wins, off with no address bar', async () => {
    const { hillpathOn, setHillpath } = await import('../src/hillpathflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return hillpathOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?hillpath=0')).toBe(false);
      expect(at('?hillpath=1')).toBe(true);
      setHillpath(false); expect(at('?hillpath=1')).toBe(false);
      setHillpath(true); expect(at('?hillpath=0')).toBe(true);
    } finally { setHillpath(null); vi.unstubAllGlobals(); }
    expect(hillpathOn()).toBe(false);
  });
});
