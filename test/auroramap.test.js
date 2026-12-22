// Aurora Ice Bay on the maps and its way in (the map step): its own slot in the Cold North, road, icon, land, catalog row, region, Snowville's signpost and the bay's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?aurora=0 is in the address (the tables spread them in at load),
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
  return { gw, wm, CATALOG, regions, icons, model, graph, lands };
}

/** @param {Record<string, any>} CATALOG @param {number} snowWalks */
const save = (CATALOG, snowWalks) => ({
  edition: 'canon', points: 500, area: 'snowville', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'snowville' ? snowWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Aurora Ice Bay on the maps: ?aurora=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?aurora=0&fjord=0&alpine=1'));
    expect(gw.GATEWAY_ENDS.aurora).toBeUndefined();
    expect((gw.GATEWAY_ENDS.snowville ?? []).map((e) => e.id)).not.toContain('snowville-aurora');
    expect(wm.LAYOUT.aurora).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('aurora');
    expect(wm.STREET_LAND.aurora).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('snowville-aurora');
    expect(CATALOG.areas.aurora).toBeUndefined();
    expect(regions.regionOf('aurora')).toBeNull();
    expect(icons.STREET_ICON.aurora).toBeUndefined();
    expect(lands.MAPLANDS.coldNorth.ids).toEqual([]);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('aurora');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('aurora');
  });
});

describe('Aurora Ice Bay on the maps: ?aurora=1', () => {
  it('takes the first Cold North slot, clear of every place, with a land colour, an icon, a region and a road from Snowville; open after two Snowville walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?aurora=1&canallock=0&fjord=0&alpine=1'));
    const [x, y] = wm.LAYOUT.aurora;
    expect([x, y]).toEqual(lands.MAPLANDS.coldNorth.slots[0]);
    expect(lands.MAPLANDS.coldNorth.ids).toEqual(['aurora']);
    const b = lands.MAPLANDS.coldNorth.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'aurora' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.aurora).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.aurora).toBeTruthy();
    expect(CATALOG.areas.aurora).toMatchObject({ name: 'Aurora Ice Bay', price: 0, flag: 'aurora' });
    expect(regions.regionOf('aurora')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'snowville-aurora')).toMatchObject({ from: 'snowville', to: 'aurora' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'aurora');
    expect(open).toMatchObject({ kind: 'street', name: 'Aurora Ice Bay', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="aurora"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'aurora');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Clockbend, Skyreach, the Moon)', async () => {
    const { wm } = await load(alone('?aurora=1&clockbend=1&skyreach=1&alpine=1'));
    const { FLAG_PLACES } = await import('../src/flagplaces.js');
    const sky = FLAG_PLACES.find((p) => p.id === 'skyreach');
    const road = wm.GATEWAYS.find((g) => g.id === 'snowville-aurora')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['clockbend', 'moon']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
      expect(Math.hypot(px - (sky?.x ?? 0), py - (sky?.y ?? 0)), `skyreach at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('Snowville has a named signpost to it (beside Alpine\'s, in one list), the bay a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?aurora=1&alpine=1'));
    expect(gw.liveEndsFor('snowville', CATALOG).find((e) => e.id === 'snowville-aurora')).toMatchObject({ to: 'aurora', look: 'signpost', sign: true, x: -18, z: -33, faces: 'north' });
    expect(gw.liveEndsFor('aurora', CATALOG)).toMatchObject([{ id: 'aurora-snowville', to: 'snowville', look: 'signpost', x: -5, z: 29.5, faces: 'south' }]);
    expect(gw.arrivalFor('snowville-aurora')?.areaId).toBe('aurora');
    expect(gw.arrivalFor('aurora-snowville')?.areaId).toBe('snowville');
    const sv = await import('../src/world/snowvilleplan.js');
    expect(sv.clearOf(-18, -33, 3)).toBe(true);
    for (const c of sv.snowvilleColliders()) expect(Math.hypot(c.x - -18, c.z - -33), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    const ap = await import('../src/world/auroraplan.js');
    for (const [x, z] of [[-5, 29.5], [-5, 25.9]]) {
      expect(x).toBeGreaterThan(ap.AURORA_BOUNDS.minX);
      expect(z).toBeLessThan(ap.AURORA_BOUNDS.maxZ);
      for (const c of ap.auroraColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
  });

  it('with ?alpine=0 Snowville still has the Aurora signpost, and with both on, both', async () => {
    const off = await load(alone('?aurora=1&alpine=0&fjord=0'));
    expect(off.gw.liveEndsFor('snowville', off.CATALOG).map((e) => e.id)).toEqual(['snowville-aurora']);
    const both = await load(alone('?aurora=1&fjord=0&alpine=1'));
    expect(both.gw.liveEndsFor('snowville', both.CATALOG).map((e) => e.id).sort()).toEqual(['snowville-alpine', 'snowville-aurora']);
  });

  it('is a stop of the 3-D map joined to Snowville; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?aurora=1&canallock=0&alpine=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'aurora');
    const snow = m.stops.find((s) => s.id === 'snowville');
    if (!stop || !snow) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Aurora Ice Bay', open: true });
    expect(m.blocked).not.toContain('aurora');
    expect(m.links.some((l) => (l.a === 'aurora' && l.b === 'snowville') || (l.a === 'snowville' && l.b === 'aurora'))).toBe(true);
    // Clockbend stands on the straight line between the two, so the stick follows the road's own heading out of each end (what a player sees)
    const link = m.links.find((l) => (l.a === 'snowville' && l.b === 'aurora') || (l.a === 'aurora' && l.b === 'snowville'));
    const pts = link?.a === 'snowville' ? link.pts : [...(link?.pts ?? [])].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'snowville', dx, dz)).toBe('aurora');
    expect(graph.stepFrom(m.graph, 'aurora', bx, bz)).toBe('snowville');
    expect(model.tripTo(m, graph.atNode(m.graph, 'snowville'), 'aurora')?.to).toBe(model.targetNode(m, 'aurora'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'aurora'), 'snowville')?.to).toBe('snowville');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'snowville'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('aurora');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?aurora=1&canallock=0&alpine=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const bay = draw('aurora');
    expect(bay.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(bay.tris).toBeLessThan(1500);
    expect(bay.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Aurora Ice Bay: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?aurora=0, a forced value wins, off with no address bar', async () => {
    const { auroraOn, setAurora } = await import('../src/auroraflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return auroraOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?aurora=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?aurora=0')).toBe(false);
      setAurora(false); expect(at('')).toBe(false);
      setAurora(true); expect(at('?aurora=0')).toBe(true);
    } finally { setAurora(null); vi.unstubAllGlobals(); }
    expect(auroraOn()).toBe(false);
  });
});
