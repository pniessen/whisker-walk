// Alpine Village on the maps and its way in (the map step): the spot, road, icon, land, catalog row, region, Snowville's signpost and the village's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?alpine=0 is in the address (on for everyone; the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} snowWalks */
const save = (CATALOG, snowWalks) => ({
  edition: 'canon', points: 500, area: 'snowville', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'snowville' ? snowWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Alpine Village on the maps: ?alpine=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model } = await load(alone('?alpine=0&aurora=0&fjord=0'));
    expect(gw.GATEWAY_ENDS.snowville).toBeUndefined();
    expect(gw.GATEWAY_ENDS.alpine).toBeUndefined();
    expect(wm.LAYOUT.alpine).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('alpine');
    expect(wm.STREET_LAND.alpine).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('snowville-alpine');
    expect(CATALOG.areas.alpine).toBeUndefined();
    expect(regions.regionOf('alpine')).toBeNull();
    expect(icons.STREET_ICON.alpine).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('alpine');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('alpine');
  });
});

describe('Alpine Village on the maps: on for everyone', () => {
  it('has a spot clear of every place, a land colour, an icon, a region and a road from Snowville; open after two Snowville walks', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?alpine=1'));
    const [x, y] = wm.LAYOUT.alpine;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'alpine' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.alpine).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.alpine).toBeTruthy();
    expect(CATALOG.areas.alpine).toMatchObject({ name: 'Alpine Village', price: 0, flag: 'alpine' });
    expect(regions.regionOf('alpine')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'snowville-alpine')).toMatchObject({ from: 'snowville', to: 'alpine' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'alpine');
    expect(open).toMatchObject({ kind: 'street', name: 'Alpine Village', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="alpine"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'alpine');
    expect(shut?.locked).toBe(true);
  });

  it('Snowville has a named signpost to it, the village a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?alpine=1&aurora=0&fjord=0'));
    expect(gw.liveEndsFor('snowville', CATALOG)).toMatchObject([{ id: 'snowville-alpine', to: 'alpine', look: 'signpost', sign: true, x: -36, z: 18, faces: 'west' }]);
    expect(gw.liveEndsFor('alpine', CATALOG)).toMatchObject([{ id: 'alpine-snowville', to: 'snowville', look: 'signpost', x: 44.5, z: 20, faces: 'east' }]);
    expect(gw.arrivalFor('snowville-alpine')?.areaId).toBe('alpine');
    expect(gw.arrivalFor('alpine-snowville')?.areaId).toBe('snowville');
    const sv = await import('../src/world/snowvilleplan.js');
    expect(sv.clearOf(-36, 18, 3)).toBe(true);
    const av = await import('../src/world/alpinevillageplan.js');
    for (const [x, z] of [[44.5, 20], [40.9, 20]]) {
      expect(x).toBeLessThan(av.ALPINEVILLAGE_BOUNDS.maxX);
      for (const c of av.alpineVillageColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
      for (const t of av.slopeTrees()) expect(Math.hypot(t.x - x, t.z - z)).toBeGreaterThan(0.45 * t.s + 1.5);
    }
  });

  it('is a stop of the 3-D map joined to Snowville; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?alpine=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'alpine');
    const snow = m.stops.find((s) => s.id === 'snowville');
    if (!stop || !snow) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Alpine Village', open: true });
    expect(m.blocked).not.toContain('alpine');
    expect(m.links.some((l) => (l.a === 'alpine' && l.b === 'snowville') || (l.a === 'snowville' && l.b === 'alpine'))).toBe(true);
    const dx = stop.x - snow.x, dz = stop.z - snow.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, 'snowville', dx / n, dz / n)).toBe('alpine');
    expect(graph.stepFrom(m.graph, 'alpine', -dx / n, -dz / n)).toBe('snowville');
    expect(model.tripTo(m, graph.atNode(m.graph, 'snowville'), 'alpine')?.to).toBe(model.targetNode(m, 'alpine'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'alpine'), 'snowville')?.to).toBe('snowville');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'snowville'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('alpine');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?alpine=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const village = draw('alpine');
    expect(village.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(village.tris).toBeLessThan(1500);
    expect(village.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Alpine Village: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?alpine=0, a forced value wins, off with no address bar', async () => {
    const { alpineOn, setAlpine } = await import('../src/alpineflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return alpineOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?alpine=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?alpine=0')).toBe(false);
      setAlpine(false); expect(at('')).toBe(false);
      setAlpine(true); expect(at('?alpine=0')).toBe(true);
    } finally { setAlpine(null); vi.unstubAllGlobals(); }
    expect(alpineOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });
});
