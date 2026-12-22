// Wattle Creek (Australia) on the maps and its way in (the map step): the spot, road, icon, land, catalog row, region, Sunset Savanna's signpost and the creek's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?wattle=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} savannaWalks */
const save = (CATALOG, savannaWalks) => ({
  edition: 'canon', points: 500, area: 'savanna', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'savanna' ? savannaWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Wattle Creek on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model } = await load(alone('?wattle=0'));
    expect(gw.GATEWAY_ENDS.wattle).toBeUndefined();
    expect(gw.GATEWAY_ENDS.savanna.map((e) => e.id)).toEqual(['savanna-river']);
    expect(wm.LAYOUT.wattle).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('wattle');
    expect(wm.STREET_LAND.wattle).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('savanna-wattle');
    expect(CATALOG.areas.wattle).toBeUndefined();
    expect(regions.regionOf('wattle')).toBeNull();
    expect(icons.STREET_ICON.wattle).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('wattle');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('wattle');
  });
});

describe('Wattle Creek on the maps: ?wattle=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a region and a road from Sunset Savanna; open after two Savanna walks', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?wattle=1'));
    const [x, y] = wm.LAYOUT.wattle;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'wattle' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.wattle).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.wattle).toBeTruthy();
    expect(CATALOG.areas.wattle).toMatchObject({ name: 'Wattle Creek', price: 0, flag: 'wattle' });
    expect(regions.regionOf('wattle')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'savanna-wattle')).toMatchObject({ from: 'savanna', to: 'wattle' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'wattle');
    expect(open).toMatchObject({ kind: 'street', name: 'Wattle Creek', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="wattle"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'wattle');
    expect(shut?.locked).toBe(true);
  });

  it('Sunset Savanna has a named signpost to it, the creek a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?wattle=1'));
    expect(gw.liveEndsFor('savanna', CATALOG).map((e) => e.id)).toContain('savanna-wattle');
    expect(gw.liveEndsFor('savanna', CATALOG).find((e) => e.id === 'savanna-wattle')).toMatchObject({ to: 'wattle', look: 'signpost', sign: true, faces: 'south' });
    expect(gw.liveEndsFor('wattle', CATALOG)).toMatchObject([{ id: 'wattle-savanna', to: 'savanna', look: 'signpost', faces: 'west' }]);
    expect(gw.arrivalFor('savanna-wattle')?.areaId).toBe('wattle');
    expect(gw.arrivalFor('wattle-savanna')?.areaId).toBe('savanna');
    const sign = gw.GATEWAY_ENDS.savanna.find((e) => e.id === 'savanna-wattle');
    const back = gw.GATEWAY_ENDS.wattle[0];
    if (!sign) throw new Error('missing signpost');
    const sp = await import('../src/world/savannaplan.js');
    // the sign and the 3.6 m-in landing both stand clear of every collider and of the trail
    for (const [x, z] of [[sign.x, sign.z], [sign.x, sign.z - 3.6]]) {
      expect(z).toBeLessThan(sp.SAVANNA_BOUNDS.maxZ);
      for (const c of sp.savannaColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.2);
    }
    const wp = await import('../src/world/wattleplan.js');
    for (const [x, z] of [[back.x, back.z], [back.x + 3.6, back.z]]) {
      expect(x).toBeGreaterThan(wp.WATTLE_BOUNDS.minX);
      for (const c of wp.wattleColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.2);
      expect(wp.inWater(x, z)).toBe(false);
    }
  });

  it('is a stop of the 3-D map joined to Sunset Savanna; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?wattle=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'wattle');
    const from = m.stops.find((s) => s.id === 'savanna');
    if (!stop || !from) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Wattle Creek', open: true });
    expect(m.blocked).not.toContain('wattle');
    expect(m.links.some((l) => (l.a === 'wattle' && l.b === 'savanna') || (l.a === 'savanna' && l.b === 'wattle'))).toBe(true);
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, 'savanna', dx / n, dz / n)).toBe('wattle');
    expect(graph.stepFrom(m.graph, 'wattle', -dx / n, -dz / n)).toBe('savanna');
    expect(model.tripTo(m, graph.atNode(m.graph, 'savanna'), 'wattle')?.to).toBe(model.targetNode(m, 'wattle'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'wattle'), 'savanna')?.to).toBe('savanna');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'savanna'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('wattle');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?wattle=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const place = draw('wattle');
    expect(place.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(place.tris).toBeLessThan(1500);
    expect(place.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Wattle Creek on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?wattle=0, a forced value wins, off with no address bar', async () => {
    const { wattleOn, setWattle } = await import('../src/wattleflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return wattleOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?wattle=0')).toBe(false);
      expect(at('?wattle=1')).toBe(true);
      setWattle(false); expect(at('?wattle=1')).toBe(false);
      setWattle(true); expect(at('?wattle=0')).toBe(true);
    } finally { setWattle(null); vi.unstubAllGlobals(); }
    expect(wattleOn()).toBe(false);
  });
});
