// Arches on the maps, unless ?arches=0 is in the address (src/archesflag.js): the 2-D map, the walkable map and the Pines' signpost.
// The tables spread it in at load, so each half imports fresh modules under its own address (as test/castlehillmap.test.js).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
});

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const gw = await import('../src/gateways.js');
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  const stops = await import('../src/tour/stops.js');
  return { wm, CATALOG, gw, model, graph, regions, icons, stops };
}
const ids = (/** @type {Record<string, unknown>} */ o) => Object.keys(o);
/** @param {Record<string, any>} CATALOG @param {number} pinesWalks */
const save = (CATALOG, pinesWalks) => ({
  edition: 'canon', points: 500, area: 'neighborhood', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, id === 'pines' ? pinesWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Arches on the maps: ?arches=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon list, map model or tour', async () => {
    const { wm, CATALOG, gw, regions, icons, model, stops } = await load(alone('?arches=0'));
    expect(wm.LAYOUT.arches).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('arches');
    expect(wm.STREET_LAND.arches).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('pines-arches');
    expect(CATALOG.areas.arches).toBeUndefined();
    expect(gw.GATEWAY_ENDS.pines).toBeUndefined();
    expect(gw.GATEWAY_ENDS.arches).toBeUndefined();
    expect(gw.endById('pines-arches')).toBe(null);
    expect(regions.regionOf('arches')).toBeNull();
    expect(icons.STREET_ICON.arches).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('arches');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('arches');
    expect(stops.STOPS.map((s) => s.id)).not.toContain('arches');
  });
});

describe('Arches on the maps: ?arches=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?arches=1'));
    const [x, y] = wm.LAYOUT.arches;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'arches' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 370, y - 360), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.arches).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.arches).toBeTruthy();
    expect(CATALOG.areas.arches).toMatchObject({ name: 'Arches', price: 0, flag: 'arches', requires: { area: 'pines', walks: 2 } });
    expect(regions.regionOf('arches')).toBe('other');
  });

  it('shows on the 2-D map and in the place list, open after two Pines walks, shut before, with a road to the Pines', async () => {
    const { wm, CATALOG, icons } = await load(alone('?arches=1'));
    const open = wm.worldMapModel(save(CATALOG, 2), CATALOG).regions.find((r) => r.id === 'arches');
    expect(open).toMatchObject({ kind: 'street', areaId: 'arches', name: 'Arches', status: 'built' });
    expect(open?.locked).toBeFalsy();
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'arches');
    expect(shut?.locked).toBe(true);
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG, 2), CATALOG))).toContain('data-region="arches"');
    const road = wm.GATEWAYS.find((g) => g.id === 'pines-arches');
    expect(road).toMatchObject({ from: 'pines', to: 'arches' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.pines[0], a[1] - wm.LAYOUT.pines[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.arches[0], b[1] - wm.LAYOUT.arches[1])).toBeCloseTo(wm.PLACE_R, -1);
  });

  it('is a stop of the 3-D map joined to the Pines, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?arches=1'));
    const m = model.walkMapModel(save(CATALOG, 3), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'arches'));
    expect(stop).toMatchObject({ name: 'Arches', open: true });
    expect(m.blocked).not.toContain('arches');
    const link = m.links.find((l) => l.a === 'arches' || l.b === 'arches');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'arches' ? link?.b : link?.a);
    expect(other).toBe('pines');
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('arches');
    expect(graph.stepFrom(m.graph, 'arches', -dx / n, -dz / n)).toBe(other);
    const there = model.tripTo(m, graph.atNode(m.graph, other), 'arches');
    expect(there?.to).toBe(model.targetNode(m, 'arches'));
    expect(graph.walkSeconds(there.len)).toBeLessThanOrEqual(graph.MAX_S);
    expect(model.tripTo(m, graph.atNode(m.graph, 'arches'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('arches');
    expect(graph.reachable(m.graph, 'neighborhood').has('arches')).toBe(true);
  });

  it('stands behind a gate on the map while she has not walked the Pines twice', async () => {
    const { CATALOG, model } = await load(alone('?arches=1'));
    const s = save(CATALOG, 0);
    s.unlocked.areas = ['neighborhood', 'park', 'pines'];
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('arches');
    expect(model.targetNode(m, 'arches')).toBe('arches#gate');
  });

  it('has a signpost at each end that points at the other, a name board on the Pines\', and the way back lands inside', async () => {
    const { CATALOG, gw } = await load(alone('?arches=1'));
    const out = gw.liveEndsFor('pines', CATALOG);
    expect(out.map((e) => e.id)).toEqual(['pines-arches']);
    expect(out[0]).toMatchObject({ to: 'arches', twin: 'arches-pines', sign: true });
    const back = gw.liveEndsFor('arches', CATALOG);
    expect(back.map((e) => e.id)).toEqual(['arches-pines']);
    expect(back[0]).toMatchObject({ to: 'pines', twin: 'pines-arches' });
    expect(gw.arrivalFor('pines-arches')).toMatchObject({ areaId: 'arches' });
    expect(gw.arrivalFor('arches-pines')).toMatchObject({ areaId: 'pines' });
    const b = { minX: -50, maxX: 50, minZ: -40, maxZ: 40 };
    const a = gw.arrivalFor('pines-arches');
    expect(a.x).toBeGreaterThan(b.minX); expect(a.x).toBeLessThan(b.maxX); expect(a.z).toBeGreaterThan(b.minZ); expect(a.z).toBeLessThan(b.maxZ);
    for (const e of [...back, ...out]) { expect(Math.abs(e.x)).toBeLessThanOrEqual(50); expect(Math.abs(e.z)).toBeLessThanOrEqual(50); }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?arches=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const rock = draw('arches');
    expect(rock.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(rock.tris).toBeLessThan(1500);
    expect(rock.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Arches: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?arches=0, a forced value wins, off with no address bar', async () => {
    const { archesOn, setArches } = await import('../src/archesflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return archesOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?arches=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?arches=0')).toBe(false);
      setArches(false); expect(at('')).toBe(false);
      setArches(true); expect(at('?arches=0')).toBe(true);
    } finally { setArches(null); vi.unstubAllGlobals(); }
    expect(archesOn()).toBe(false);
  });
});
