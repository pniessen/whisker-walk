// Silverleaf (Greece) on the maps, on unless ?silverleaf=0 is in the address (src/silverleafflag.js): the 2-D map, the walkable map and Juniper's balloon.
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

describe('Silverleaf on the maps: ?silverleaf=0 (switched off)', () => {
  it('is in no table, region, icon list, map model, stop list or tour', async () => {
    const { wm, CATALOG, regions, icons, model, stops } = await load(alone('?silverleaf=0'));
    expect(wm.LAYOUT.silverleaf).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('silverleaf');
    expect(wm.STREET_LAND.silverleaf).toBeUndefined();
    expect(CATALOG.areas.silverleaf).toBeUndefined();
    expect(regions.regionOf('silverleaf')).toBeNull();
    expect(icons.STREET_ICON.silverleaf).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG), CATALOG).regions.map((r) => r.id)).not.toContain('silverleaf');
    expect(model.walkMapModel(save(CATALOG), CATALOG).stops.map((s) => s.id)).not.toContain('silverleaf');
    expect(stops.openStops({ hollow: () => {}, silverleaf: () => {} }, '?tour=1&silverleaf=0').map((s) => s.id)).not.toContain('silverleaf');
  });
});

describe('Silverleaf on the maps: ?silverleaf=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a free catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?silverleaf=1'));
    const [x, y] = wm.LAYOUT.silverleaf;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'silverleaf' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.silverleaf).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.silverleaf).toBeTruthy();
    expect(CATALOG.areas.silverleaf).toMatchObject({ name: 'Silverleaf', price: 0, flag: 'silverleaf' });
    expect(regions.regionOf('silverleaf')).toBe('other');
  });

  it('shows on the 2-D map and in the place list, open from the start, even in a fresh save', async () => {
    const { wm, CATALOG, icons } = await load(alone('?silverleaf=1'));
    const fresh = { ...save(CATALOG), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'silverleaf');
    expect(r).toMatchObject({ kind: 'street', areaId: 'silverleaf', name: 'Silverleaf', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG), CATALOG))).toContain('data-region="silverleaf"');
  });

  it('is a stop of the 3-D map joined by a road, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?silverleaf=1'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'silverleaf'));
    expect(stop).toMatchObject({ name: 'Silverleaf', open: true });
    expect(m.blocked).not.toContain('silverleaf');
    const link = m.links.find((l) => l.a === 'silverleaf' || l.b === 'silverleaf');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'silverleaf' ? link?.b : link?.a);
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('silverleaf');
    expect(graph.stepFrom(m.graph, 'silverleaf', -dx / n, -dz / n)).toBe(other);
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'silverleaf')?.to).toBe(model.targetNode(m, 'silverleaf'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'silverleaf'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('silverleaf');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?silverleaf=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const hill = draw('silverleaf');
    expect(hill.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(hill.tris).toBeLessThan(1500);
    expect(hill.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Silverleaf as a stop of Juniper\'s balloon', () => {
  it('is offered unless ?silverleaf=0, and only with a loader, in its own words', async () => {
    const { stops, words } = await load('');
    const built = { hollow: () => {}, silverleaf: () => {} };
    expect(stops.openStops(built, '?tour=1&silverleaf=1').map((s) => s.id)).toEqual(['silverleaf']);
    expect(stops.openStops(built, '?tour=1').map((s) => s.id)).toEqual(['silverleaf']);
    expect(stops.openStops(built, '?tour=1&silverleaf=0').map((s) => s.id)).not.toContain('silverleaf');
    expect(stops.openStops({ hollow: () => {} }, '?silverleaf=1').map((s) => s.id)).toEqual(['practice']);
    expect(words.tourWords('off').names.silverleaf).toBe('Silverleaf');
    expect(words.tourWords('on').names.silverleaf).toBe('Silverleaf');
  });

  it('sets the balloon down on the quay, clear of every collider and of the sea, the cat stepping out beside it', async () => {
    const { stops } = await load('');
    const { greeceColliders, GREECE_BOUNDS, QUAY } = await import('../src/world/greeceplan.js');
    const stop = /** @type {NonNullable<ReturnType<typeof stops.STOPS.find>>} */ (stops.STOPS.find((s) => s.id === 'silverleaf'));
    for (const p of [stop.balloon, stop.arrive]) {
      expect(p.x).toBeGreaterThan(GREECE_BOUNDS.minX);
      expect(p.x).toBeLessThan(GREECE_BOUNDS.maxX);
      expect(p.z).toBeGreaterThanOrEqual(QUAY.z0);
      expect(p.z).toBeLessThan(QUAY.z1 - 1); // on the quay, short of its sea rail
    }
    for (const c of greeceColliders()) {
      expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
      expect(Math.hypot(c.x - stop.arrive.x, c.z - stop.arrive.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });
});

describe('Silverleaf: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?silverleaf=0, a forced value wins, off with no address bar', async () => {
    const { silverleafOn, setSilverleaf } = await import('../src/silverleafflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return silverleafOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?silverleaf=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?silverleaf=0')).toBe(false);
      setSilverleaf(false); expect(at('')).toBe(false);
      setSilverleaf(true); expect(at('?silverleaf=0')).toBe(true);
    } finally { setSilverleaf(null); vi.unstubAllGlobals(); }
    expect(silverleafOn()).toBe(false);
  });
});
