// Bamboo Mist on the maps and its way in (the map step): the spot, road, icon, land, catalog row, region, Jungle Lodge's signpost and the village's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?bamboo=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} jungleWalks */
const save = (CATALOG, jungleWalks) => ({
  edition: 'canon', points: 500, area: 'jungle', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'jungle' ? jungleWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Bamboo Mist on the maps: ?bamboo=0 (switched off)', () => {
  it('is in no table, road, sign, region, icon or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model } = await load(alone('?bamboo=0'));
    expect(gw.GATEWAY_ENDS.jungle).toBeUndefined();
    expect(gw.GATEWAY_ENDS.bamboo).toBeUndefined();
    expect(wm.LAYOUT.bamboo).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('bamboo');
    expect(wm.STREET_LAND.bamboo).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('jungle-bamboo');
    expect(CATALOG.areas.bamboo).toBeUndefined();
    expect(regions.regionOf('bamboo')).toBeNull();
    expect(icons.STREET_ICON.bamboo).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('bamboo');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('bamboo');
  });
});

describe('Bamboo Mist on the maps: ?bamboo=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a region and a road from Jungle Lodge; open after two Jungle Lodge walks', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?bamboo=1'));
    const [x, y] = wm.LAYOUT.bamboo;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'bamboo' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.bamboo).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.bamboo).toBeTruthy();
    expect(CATALOG.areas.bamboo).toMatchObject({ name: 'Bamboo Mist', price: 0, flag: 'bamboo' });
    expect(regions.regionOf('bamboo')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'jungle-bamboo')).toMatchObject({ from: 'jungle', to: 'bamboo' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'bamboo');
    expect(open).toMatchObject({ kind: 'street', name: 'Bamboo Mist', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="bamboo"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'bamboo');
    expect(shut?.locked).toBe(true);
  });

  it('Jungle Lodge has a named signpost to it, the village a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?bamboo=1'));
    expect(gw.liveEndsFor('jungle', CATALOG).map((e) => e.id)).toContain('jungle-bamboo');
    expect(gw.liveEndsFor('jungle', CATALOG).find((e) => e.id === 'jungle-bamboo')).toMatchObject({ to: 'bamboo', look: 'signpost', sign: true, x: 0, z: -34.5, faces: 'north' });
    expect(gw.liveEndsFor('bamboo', CATALOG)).toMatchObject([{ id: 'bamboo-jungle', to: 'jungle', look: 'signpost', x: -34, z: 29.5, faces: 'south' }]);
    expect(gw.arrivalFor('jungle-bamboo')?.areaId).toBe('bamboo');
    expect(gw.arrivalFor('bamboo-jungle')?.areaId).toBe('jungle');
    const jp = await import('../src/world/jungleplan.js');
    expect(jp.clearOf(0, -34.5)).toBe(true);
    for (const t of jp.scatterTrees()) expect(Math.hypot(t.x, t.z + 34.5)).toBeGreaterThan(0.45 * t.s + 1.5);
    const bp = await import('../src/world/bambooplan.js');
    for (const [x, z] of [[-34, 29.5], [-34, 25.9]]) {
      expect(x).toBeGreaterThan(bp.BAMBOO_BOUNDS.minX);
      expect(z).toBeLessThan(bp.BAMBOO_BOUNDS.maxZ);
      for (const c of bp.bambooMistColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
      for (const s of bp.bambooStalks()) expect(Math.hypot(s.x - x, s.z - z)).toBeGreaterThan(0.3 * s.s + 1.2);
      expect(bp.inWater(x, z)).toBe(false);
    }
  });

  it('is a stop of the 3-D map joined to Jungle Lodge; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?bamboo=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'bamboo');
    const snow = m.stops.find((s) => s.id === 'jungle');
    if (!stop || !snow) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Bamboo Mist', open: true });
    expect(m.blocked).not.toContain('bamboo');
    expect(m.links.some((l) => (l.a === 'bamboo' && l.b === 'jungle') || (l.a === 'jungle' && l.b === 'bamboo'))).toBe(true);
    const dx = stop.x - snow.x, dz = stop.z - snow.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, 'jungle', dx / n, dz / n)).toBe('bamboo');
    expect(graph.stepFrom(m.graph, 'bamboo', -dx / n, -dz / n)).toBe('jungle');
    expect(model.tripTo(m, graph.atNode(m.graph, 'jungle'), 'bamboo')?.to).toBe(model.targetNode(m, 'bamboo'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'bamboo'), 'jungle')?.to).toBe('jungle');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'jungle'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('bamboo');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?bamboo=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const village = draw('bamboo');
    expect(village.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(village.tris).toBeLessThan(1500);
    expect(village.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Bamboo Mist: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?bamboo=0, a forced value wins, off with no address bar', async () => {
    const { bambooOn, setBamboo } = await import('../src/bambooflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return bambooOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?bamboo=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?bamboo=0')).toBe(false);
      setBamboo(false); expect(at('')).toBe(false);
      setBamboo(true); expect(at('?bamboo=0')).toBe(true);
    } finally { setBamboo(null); vi.unstubAllGlobals(); }
    expect(bambooOn()).toBe(false);
  });
});
