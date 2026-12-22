// Castle Hill on the maps, unless ?castlehill=0 is in the address (on for everyone; src/castlehillflag.js): the 2-D map, the walkable map and Juniper's balloon.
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

describe('Castle Hill on the maps: ?castlehill=0 (switched off)', () => {
  it('is in no table, region, icon list, map model, stop list or tour', async () => {
    const { wm, CATALOG, regions, icons, model, stops } = await load(alone('?castlehill=0'));
    expect(wm.LAYOUT.castlehill).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('castlehill');
    expect(wm.STREET_LAND.castlehill).toBeUndefined();
    expect(CATALOG.areas.castlehill).toBeUndefined();
    expect(regions.regionOf('castlehill')).toBeNull();
    expect(icons.STREET_ICON.castlehill).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG), CATALOG).regions.map((r) => r.id)).not.toContain('castlehill');
    expect(model.walkMapModel(save(CATALOG), CATALOG).stops.map((s) => s.id)).not.toContain('castlehill');
    expect(stops.openStops({ hollow: () => {}, castlehill: () => {} }, '?tour=1&castlehill=0').map((s) => s.id)).not.toContain('castlehill');
  });
});

describe('Castle Hill on the maps: on for everyone', () => {
  it('has a spot clear of every place, a land colour, an icon, a free catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?castlehill=1'));
    const [x, y] = wm.LAYOUT.castlehill;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'castlehill' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(Math.hypot(x - 100, y - 150), 'the fixture world of test/newworld.test.js').toBeGreaterThan(2 * 84);
    expect(wm.STREET_LAND.castlehill).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.castlehill).toBeTruthy();
    expect(CATALOG.areas.castlehill).toMatchObject({ name: 'Castle Hill', price: 0, flag: 'castlehill' });
    expect(regions.regionOf('castlehill')).toBe('other');
  });

  it('shows on the 2-D map and in the place list, open from the start, even in a fresh save', async () => {
    const { wm, CATALOG, icons } = await load(alone('?castlehill=1'));
    const fresh = { ...save(CATALOG), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'castlehill');
    expect(r).toMatchObject({ kind: 'street', areaId: 'castlehill', name: 'Castle Hill', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG), CATALOG))).toContain('data-region="castlehill"');
  });

  it('is a stop of the 3-D map joined by a road, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?castlehill=1'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'castlehill'));
    expect(stop).toMatchObject({ name: 'Castle Hill', open: true });
    expect(m.blocked).not.toContain('castlehill');
    const link = m.links.find((l) => l.a === 'castlehill' || l.b === 'castlehill');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'castlehill' ? link?.b : link?.a);
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('castlehill');
    expect(graph.stepFrom(m.graph, 'castlehill', -dx / n, -dz / n)).toBe(other);
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'castlehill')?.to).toBe(model.targetNode(m, 'castlehill'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'castlehill'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('castlehill');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?castlehill=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const hill = draw('castlehill');
    expect(hill.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(hill.tris).toBeLessThan(1500);
    expect(hill.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Castle Hill as a stop of Juniper\'s balloon', () => {
  it('is offered unless ?castlehill=0, and only with a loader, in its own words', async () => {
    const { stops, words } = await load('');
    const built = { hollow: () => {}, castlehill: () => {} };
    expect(stops.openStops(built, '?tour=1&castlehill=1').map((s) => s.id)).toEqual(['castlehill']);
    expect(stops.openStops(built, '?tour=1').map((s) => s.id)).toEqual(['castlehill']);
    expect(stops.openStops(built, '?tour=1&castlehill=0').map((s) => s.id)).not.toContain('castlehill');
    expect(stops.openStops({ hollow: () => {} }, '?castlehill=1').map((s) => s.id)).toEqual(['practice']);
    expect(words.tourWords('off').names.castlehill).toBe('Castle Hill');
    expect(words.tourWords('on').names.castlehill).toBe('Castle Hill');
  });

  it('sets the balloon down in the meadow, clear of every collider, inside the bounds, the cat stepping out beside it', async () => {
    const { stops } = await load('');
    const { castleHillColliders, CASTLEHILL_BOUNDS: B } = await import('../src/world/castlehillplan.js');
    const stop = /** @type {NonNullable<ReturnType<typeof stops.STOPS.find>>} */ (stops.STOPS.find((s) => s.id === 'castlehill'));
    for (const p of [stop.balloon, stop.arrive]) {
      expect(p.x).toBeGreaterThan(B.minX);
      expect(p.x).toBeLessThan(B.maxX);
      expect(p.z).toBeGreaterThan(B.minZ + 2);
      expect(p.z).toBeLessThan(B.maxZ - 1);
    }
    for (const c of castleHillColliders()) {
      expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
      expect(Math.hypot(c.x - stop.arrive.x, c.z - stop.arrive.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });
});

describe('Castle Hill: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?castlehill=0, a forced value wins, off with no address bar', async () => {
    const { castlehillOn, setCastlehill } = await import('../src/castlehillflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return castlehillOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?castlehill=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?castlehill=0')).toBe(false);
      setCastlehill(false); expect(at('')).toBe(false);
      setCastlehill(true); expect(at('?castlehill=0')).toBe(true);
    } finally { setCastlehill(null); vi.unstubAllGlobals(); }
    expect(castlehillOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });
});
