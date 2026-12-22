// Fjord Harbour on the maps and its way in (the map step): its own slot in the Cold North, road, icon, land, catalog row, region, Snowville's signpost and the bay's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?fjord=0 is in the address (the tables spread them in at load),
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

describe('Fjord Harbour on the maps: ?fjord=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?fjord=0&alpine=1'));
    expect(gw.GATEWAY_ENDS.fjord).toBeUndefined();
    expect((gw.GATEWAY_ENDS.snowville ?? []).map((e) => e.id)).not.toContain('snowville-fjord');
    expect(wm.LAYOUT.fjord).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('fjord');
    expect(wm.STREET_LAND.fjord).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('snowville-fjord');
    expect(CATALOG.areas.fjord).toBeUndefined();
    expect(regions.regionOf('fjord')).toBeNull();
    expect(icons.STREET_ICON.fjord).toBeUndefined();
    expect(lands.MAPLANDS.coldNorth.ids).not.toContain('fjord'); // (Aurora Ice Bay is on unless ?aurora=0, so the list may hold it)
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('fjord');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('fjord');
  });
});

describe('Fjord Harbour on the maps: ?fjord=1', () => {
  it('takes the second Cold North slot, clear of every place, with a land colour, an icon, a region and a road from Snowville; open after two Snowville walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?fjord=1&aurora=0&canallock=0&alpine=1'));
    const [x, y] = wm.LAYOUT.fjord;
    expect([x, y]).toEqual(lands.MAPLANDS.coldNorth.slots[1]);
    expect(lands.MAPLANDS.coldNorth.ids).toEqual(['fjord']);
    const b = lands.MAPLANDS.coldNorth.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'fjord' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.fjord).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.fjord).toBeTruthy();
    expect(CATALOG.areas.fjord).toMatchObject({ name: 'Fjord Harbour', price: 0, flag: 'fjord' });
    expect(regions.regionOf('fjord')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'snowville-fjord')).toMatchObject({ from: 'snowville', to: 'fjord' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'fjord');
    expect(open).toMatchObject({ kind: 'street', name: 'Fjord Harbour', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="fjord"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'fjord');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Clockbend, Skyreach, the Moon)', async () => {
    const { wm } = await load(alone('?fjord=1&clockbend=1&skyreach=1&alpine=1'));
    const { FLAG_PLACES } = await import('../src/flagplaces.js');
    const sky = FLAG_PLACES.find((p) => p.id === 'skyreach');
    const road = wm.GATEWAYS.find((g) => g.id === 'snowville-fjord')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['clockbend', 'moon']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
      expect(Math.hypot(px - (sky?.x ?? 0), py - (sky?.y ?? 0)), `skyreach at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('Snowville has a named signpost to it (beside Alpine\'s and Aurora\'s, in one list), the harbour a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?fjord=1&aurora=0&alpine=1'));
    expect(gw.liveEndsFor('snowville', CATALOG).find((e) => e.id === 'snowville-fjord')).toMatchObject({ to: 'fjord', look: 'signpost', sign: true, x: 14, z: -33, faces: 'north' });
    expect(gw.liveEndsFor('fjord', CATALOG)).toMatchObject([{ id: 'fjord-snowville', to: 'snowville', look: 'signpost', x: 6, z: 50, faces: 'south' }]);
    expect(gw.arrivalFor('snowville-fjord')?.areaId).toBe('fjord');
    expect(gw.arrivalFor('fjord-snowville')?.areaId).toBe('snowville');
    const sv = await import('../src/world/snowvilleplan.js');
    expect(sv.clearOf(14, -33, 3)).toBe(true);
    for (const c of sv.snowvilleColliders()) expect(Math.hypot(c.x - 14, c.z - -33), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    const ap = await import('../src/world/fjordharbourplan.js');
    for (const [x, z] of [[6, 50], [6, 46.4]]) {
      expect(Math.abs(x)).toBeLessThan(ap.FJORDHARBOUR_BOUNDS.maxX);
      expect(z).toBeLessThan(ap.FJORDHARBOUR_BOUNDS.maxZ); expect(ap.inWater(x, z)).toBe(false);
      for (const c of ap.fjordHarbourColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
  });

  it('with ?alpine=0 Snowville still has the Fjord signpost, and with Alpine and Aurora on too (Aurora is on unless ?aurora=0), all three', async () => {
    const off = await load(alone('?fjord=1&aurora=0&alpine=0'));
    expect(off.gw.liveEndsFor('snowville', off.CATALOG).map((e) => e.id)).toEqual(['snowville-fjord']);
    const both = await load(alone('?fjord=1&alpine=1&aurora=1'));
    expect(both.gw.liveEndsFor('snowville', both.CATALOG).map((e) => e.id).sort()).toEqual(['snowville-alpine', 'snowville-aurora', 'snowville-fjord']);
  });

  it('with Aurora Ice Bay on too, both take their own Cold North slots and both are stops of the 3-D map', async () => {
    const { wm, CATALOG, model, lands } = await load(alone('?fjord=1&canallock=0&alpine=1&aurora=1'));
    expect(lands.MAPLANDS.coldNorth.ids).toEqual(['aurora', 'fjord']);
    expect(wm.LAYOUT.aurora).toEqual(lands.MAPLANDS.coldNorth.slots[0]);
    expect(wm.LAYOUT.fjord).toEqual(lands.MAPLANDS.coldNorth.slots[1]);
    const ids = model.walkMapModel(save(CATALOG, 2), CATALOG).stops.map((s) => s.id);
    expect(ids).toContain('aurora');
    expect(ids).toContain('fjord');
  });

  it('is a stop of the 3-D map joined to Snowville; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?fjord=1&aurora=0&canallock=0&alpine=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'fjord');
    const snow = m.stops.find((s) => s.id === 'snowville');
    if (!stop || !snow) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Fjord Harbour', open: true });
    expect(m.blocked).not.toContain('fjord');
    expect(m.links.some((l) => (l.a === 'fjord' && l.b === 'snowville') || (l.a === 'snowville' && l.b === 'fjord'))).toBe(true);
    // Clockbend stands on the straight line between the two, so the stick follows the road's own heading out of each end (what a player sees)
    const link = m.links.find((l) => (l.a === 'snowville' && l.b === 'fjord') || (l.a === 'fjord' && l.b === 'snowville'));
    const pts = link?.a === 'snowville' ? link.pts : [...(link?.pts ?? [])].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'snowville', dx, dz)).toBe('fjord');
    expect(graph.stepFrom(m.graph, 'fjord', bx, bz)).toBe('snowville');
    expect(model.tripTo(m, graph.atNode(m.graph, 'snowville'), 'fjord')?.to).toBe(model.targetNode(m, 'fjord'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'fjord'), 'snowville')?.to).toBe('snowville');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'snowville'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('fjord');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?fjord=1&aurora=0&canallock=0&alpine=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const bay = draw('fjord');
    expect(bay.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(bay.tris).toBeLessThan(1500);
    expect(bay.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Fjord Harbour on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?fjord=0, a forced value wins, off with no address bar', async () => {
    const { fjordOn, setFjord } = await import('../src/fjordflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return fjordOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?fjord=0')).toBe(false);
      expect(at('?fjord=1')).toBe(true);
      setFjord(false); expect(at('?fjord=1')).toBe(false);
      setFjord(true); expect(at('?fjord=0')).toBe(true);
    } finally { setFjord(null); vi.unstubAllGlobals(); }
    expect(fjordOn()).toBe(false);
  });
});
