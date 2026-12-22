// Geyser Basin on the maps and its way in (the map step): its own slot in the Cold North, road, icon, land, catalog row, region, Snowville's signpost and the basin's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?kettle=0 is in the address (the tables spread them in at load),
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

describe('Geyser Basin on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?kettle=0&alpine=1'));
    expect(gw.GATEWAY_ENDS.kettle).toBeUndefined();
    expect((gw.GATEWAY_ENDS.snowville ?? []).map((e) => e.id)).not.toContain('snowville-kettle');
    expect(wm.LAYOUT.kettle).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('kettle');
    expect(wm.STREET_LAND.kettle).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('snowville-kettle');
    expect(CATALOG.areas.kettle).toBeUndefined();
    expect(regions.regionOf('kettle')).toBeNull();
    expect(icons.STREET_ICON.kettle).toBeUndefined();
    expect(lands.MAPLANDS.coldNorth.ids).not.toContain('kettle'); // (Aurora Ice Bay is on unless ?aurora=0, so the list may hold it)
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('kettle');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('kettle');
  });
});

describe('Geyser Basin on the maps: ?kettle=1', () => {
  it('takes the third Cold North slot, clear of every place, with a land colour, an icon, a region and a road from Snowville; open after two Snowville walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?kettle=1&aurora=0&fjord=0&canallock=0&alpine=1')); // (Fjord Harbour is on for everyone: off here so the Cold North holds Geyser Basin alone)
    const [x, y] = wm.LAYOUT.kettle;
    expect([x, y]).toEqual(lands.MAPLANDS.coldNorth.slots[2]);
    expect(lands.MAPLANDS.coldNorth.ids).toEqual(['kettle']);
    const b = lands.MAPLANDS.coldNorth.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'kettle') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.kettle).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.kettle).toBeTruthy();
    expect(CATALOG.areas.kettle).toMatchObject({ name: 'Geyser Basin', price: 0, flag: 'kettle' });
    expect(regions.regionOf('kettle')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'snowville-kettle')).toMatchObject({ from: 'snowville', to: 'kettle' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'kettle');
    expect(open).toMatchObject({ kind: 'street', name: 'Geyser Basin', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="kettle"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'kettle');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Clockbend, Skyreach, the Moon, the Treehouse)', async () => {
    const { wm } = await load(alone('?kettle=1&clockbend=1&skyreach=1&alpine=1'));
    const { FLAG_PLACES } = await import('../src/flagplaces.js');
    const sky = FLAG_PLACES.find((p) => p.id === 'skyreach');
    const road = wm.GATEWAYS.find((g) => g.id === 'snowville-kettle')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['clockbend', 'moon', 'treehouse']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
      expect(Math.hypot(px - (sky?.x ?? 0), py - (sky?.y ?? 0)), `skyreach at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('Snowville has a named signpost to it (beside Alpine\'s and Aurora\'s, in one list), the basin a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?kettle=1&aurora=0&alpine=1'));
    expect(gw.liveEndsFor('snowville', CATALOG).find((e) => e.id === 'snowville-kettle')).toMatchObject({ to: 'kettle', look: 'signpost', sign: true, x: 34, z: -33, faces: 'north' });
    expect(gw.liveEndsFor('kettle', CATALOG)).toMatchObject([{ id: 'kettle-snowville', to: 'snowville', look: 'signpost', x: -26, z: 42, faces: 'south' }]);
    expect(gw.arrivalFor('snowville-kettle')?.areaId).toBe('kettle');
    expect(gw.arrivalFor('kettle-snowville')?.areaId).toBe('snowville');
    const sv = await import('../src/world/snowvilleplan.js');
    expect(sv.clearOf(34, -33, 3)).toBe(true);
    expect(sv.clearOf(34, -29.4, 3)).toBe(true); // (her arrival, 3.6 m in)
    for (const c of sv.snowvilleColliders()) expect(Math.hypot(c.x - 34, c.z - -33), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    const ap = await import('../src/world/geyserbasinplan.js');
    for (const [x, z] of [[-26, 42], [-26, 38.4]]) {
      expect(x).toBeGreaterThan(ap.GEYSERBASIN_BOUNDS.minX); expect(x).toBeLessThan(ap.GEYSERBASIN_BOUNDS.maxX);
      expect(z).toBeLessThanOrEqual(ap.GEYSERBASIN_BOUNDS.maxZ); expect(ap.inWater(x, z)).toBe(false);
      for (const c of ap.geyserBasinColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
  });

  it('with ?alpine=0 Snowville still has the Geyser Basin signpost, and with Alpine, Aurora and Fjord Harbour on too (Aurora and Fjord are on unless ?aurora=0 / ?fjord=0), all four', async () => {
    const off = await load(alone('?kettle=1&aurora=0&fjord=0&alpine=0'));
    expect(off.gw.liveEndsFor('snowville', off.CATALOG).map((e) => e.id)).toEqual(['snowville-kettle']);
    const both = await load(alone('?kettle=1&alpine=1&aurora=1&fjord=1'));
    expect(both.gw.liveEndsFor('snowville', both.CATALOG).map((e) => e.id).sort()).toEqual(['snowville-alpine', 'snowville-aurora', 'snowville-fjord', 'snowville-kettle']);
  });

  it('with Aurora Ice Bay and Fjord Harbour on too, each takes its own Cold North slot and all are stops of the 3-D map', async () => {
    const { wm, CATALOG, model, lands } = await load(alone('?kettle=1&fjord=1&canallock=0&alpine=1&aurora=1'));
    expect(lands.MAPLANDS.coldNorth.ids).toEqual(['aurora', 'fjord', 'kettle']);
    expect(wm.LAYOUT.aurora).toEqual(lands.MAPLANDS.coldNorth.slots[0]);
    expect(wm.LAYOUT.fjord).toEqual(lands.MAPLANDS.coldNorth.slots[1]);
    expect(wm.LAYOUT.kettle).toEqual(lands.MAPLANDS.coldNorth.slots[2]);
    const ids = model.walkMapModel(save(CATALOG, 2), CATALOG).stops.map((s) => s.id);
    expect(ids).toContain('aurora');
    expect(ids).toContain('fjord');
    expect(ids).toContain('kettle');
  });

  it('is a stop of the 3-D map joined to Snowville; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?kettle=1&aurora=0&canallock=0&alpine=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'kettle');
    const snow = m.stops.find((s) => s.id === 'snowville');
    if (!stop || !snow) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Geyser Basin', open: true });
    expect(m.blocked).not.toContain('kettle');
    expect(m.links.some((l) => (l.a === 'kettle' && l.b === 'snowville') || (l.a === 'snowville' && l.b === 'kettle'))).toBe(true);
    // the road bends (east, then north), so the stick follows the road's own heading out of each end (what a player sees)
    const link = m.links.find((l) => (l.a === 'snowville' && l.b === 'kettle') || (l.a === 'kettle' && l.b === 'snowville'));
    const pts = link?.a === 'snowville' ? link.pts : [...(link?.pts ?? [])].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'snowville', dx, dz)).toBe('kettle');
    expect(graph.stepFrom(m.graph, 'kettle', bx, bz)).toBe('snowville');
    expect(model.tripTo(m, graph.atNode(m.graph, 'snowville'), 'kettle')?.to).toBe(model.targetNode(m, 'kettle'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'kettle'), 'snowville')?.to).toBe('snowville');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'snowville'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('kettle');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?kettle=1&aurora=0&canallock=0&alpine=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const basin = draw('kettle');
    expect(basin.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(basin.tris).toBeLessThan(1500);
    expect(basin.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Geyser Basin on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?kettle=0, a forced value wins, off with no address bar', async () => {
    const { kettleOn, setKettle } = await import('../src/kettleflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return kettleOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?kettle=0')).toBe(false);
      expect(at('?kettle=1')).toBe(true);
      setKettle(false); expect(at('?kettle=1')).toBe(false);
      setKettle(true); expect(at('?kettle=0')).toBe(true);
    } finally { setKettle(null); vi.unstubAllGlobals(); }
    expect(kettleOn()).toBe(false);
  });
});
