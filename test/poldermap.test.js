// Tulip Polder (Tulip Polder) on the maps, unless ?polder=0 is in the address (on for everyone; src/polderflag.js): the 2-D map, the walkable map and Juniper's balloon.
// The tables spread it in at load, so each half imports fresh modules under its own address (as test/greatwallmap.test.js).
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
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  const stops = await import('../src/tour/stops.js');
  const words = await import('../src/tour/words.js');
  return { wm, CATALOG, model, graph, regions, icons, stops, words };
}
const ids = (/** @type {Record<string, unknown>} */ o) => Object.keys(o);
/** @param {Record<string, any>} CATALOG */
const save = (CATALOG) => ({
  edition: 'canon', points: 500, area: 'neighborhood', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Tulip Polder on the maps: ?polder=0 (switched off; the default changed to on)', () => {
  it('is in no table, region, icon list, map model, stop list or tour', async () => {
    const { wm, CATALOG, regions, icons, model, stops } = await load(alone('?polder=0'));
    expect(wm.LAYOUT.polder).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('polder');
    expect(wm.STREET_LAND.polder).toBeUndefined();
    expect(CATALOG.areas.polder).toBeUndefined();
    expect(regions.regionOf('polder')).toBeNull();
    expect(icons.STREET_ICON.polder).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG), CATALOG).regions.map((r) => r.id)).not.toContain('polder');
    expect(model.walkMapModel(save(CATALOG), CATALOG).stops.map((s) => s.id)).not.toContain('polder');
    expect(stops.openStops({ hollow: () => {}, polder: () => {} }, '?tour=1&polder=0').map((s) => s.id)).not.toContain('polder');
  });
});

describe('Tulip Polder on the maps: on for everyone (an explicit ?polder=1 loads the same)', () => {
  it('has a spot clear of every place, a land colour, an icon, a free catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?polder=1'));
    const [x, y] = wm.LAYOUT.polder;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'polder' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.polder).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.polder).toBeTruthy();
    expect(CATALOG.areas.polder).toMatchObject({ name: 'Tulip Polder', price: 0, flag: 'polder' });
    expect(regions.regionOf('polder')).toBe('other');
  });

  it('shows on the 2-D map and in the place list, open from the start, even in a fresh save', async () => {
    const { wm, CATALOG, icons } = await load(alone('?polder=1'));
    const fresh = { ...save(CATALOG), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'polder');
    expect(r).toMatchObject({ kind: 'street', areaId: 'polder', name: 'Tulip Polder', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG), CATALOG))).toContain('data-region="polder"');
  });

  it('is a stop of the 3-D map joined by a road, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?polder=1'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'polder'));
    expect(stop).toMatchObject({ name: 'Tulip Polder', open: true });
    expect(m.blocked).not.toContain('polder');
    const link = m.links.find((l) => l.a === 'polder' || l.b === 'polder');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'polder' ? link?.b : link?.a);
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('polder');
    expect(graph.stepFrom(m.graph, 'polder', -dx / n, -dz / n)).toBe(other);
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'polder')?.to).toBe(model.targetNode(m, 'polder'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'polder'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('polder');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?polder=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const hill = draw('polder');
    expect(hill.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(hill.tris).toBeLessThan(1500);
    expect(hill.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Tulip Polder as a stop of Juniper\'s balloon', () => {
  it('is offered unless ?polder=0, and only with a loader, in its own words', async () => {
    const { stops, words } = await load('');
    const built = { hollow: () => {}, polder: () => {} };
    expect(stops.openStops(built, '?tour=1&polder=1').map((s) => s.id)).toEqual(['polder']);
    expect(stops.openStops(built, '?tour=1&polder=0').map((s) => s.id)).toEqual(['practice']);
    expect(stops.openStops({ hollow: () => {} }, '?polder=1').map((s) => s.id)).toEqual(['practice']);
    expect(words.tourWords('off').names.polder).toBe('Tulip Polder');
    expect(words.tourWords('on').names.polder).toBe('Tulip Polder');
  });

  it('sets the balloon down on the entry track, clear of every collider and of the water, the cat stepping out beside it', async () => {
    const { stops } = await load('');
    const { polderColliders, POLDER_BOUNDS, WATERS } = await import('../src/world/polderplan.js');
    const stop = /** @type {NonNullable<ReturnType<typeof stops.STOPS.find>>} */ (stops.STOPS.find((s) => s.id === 'polder'));
    for (const p of [stop.balloon, stop.arrive]) {
      expect(p.x).toBeGreaterThan(POLDER_BOUNDS.minX);
      expect(p.x).toBeLessThan(POLDER_BOUNDS.maxX);
      expect(p.z).toBeGreaterThan(POLDER_BOUNDS.minZ);
      expect(p.z).toBeLessThan(POLDER_BOUNDS.maxZ);
      for (const w of WATERS) expect(p.x < w.minX - 1 || p.x > w.maxX + 1 || p.z < w.minZ - 1 || p.z > w.maxZ + 1, w.id).toBe(true);
    }
    for (const c of polderColliders()) {
      expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
      expect(Math.hypot(c.x - stop.arrive.x, c.z - stop.arrive.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });
});
