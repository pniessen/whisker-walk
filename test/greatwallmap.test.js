// The Great Wall on the maps (on for everyone since 2026-12-19; src/greatwallflag.js): the 2-D map, the walkable map and Juniper's balloon.
// The tables spread it in at load, so each half imports fresh modules under its own address (as test/lakefenmap.test.js).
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

describe('The Great Wall on the maps: on by default', () => {
  it('has a spot clear of every place, a land colour, an icon, a free catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('', 'greatwall'));
    const [x, y] = wm.LAYOUT.greatwall;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'greatwall' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.greatwall).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.greatwall).toBeTruthy();
    expect(CATALOG.areas.greatwall).toMatchObject({ name: 'The Great Wall', price: 0, flag: 'greatwall' });
    expect(regions.regionOf('greatwall')).toBe('other');
  });

  it('shows on the 2-D map, open from the start, even in a fresh save', async () => {
    const { wm, CATALOG, icons } = await load(alone('', 'greatwall'));
    const fresh = { ...save(CATALOG), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'greatwall');
    expect(r).toMatchObject({ kind: 'street', areaId: 'greatwall', name: 'The Great Wall', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG), CATALOG))).toContain('data-region="greatwall"');
  });

  it('is a stop of the 3-D map joined by a road, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('', 'greatwall'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'greatwall'));
    expect(stop).toMatchObject({ name: 'The Great Wall', open: true });
    expect(m.blocked).not.toContain('greatwall');
    const link = m.links.find((l) => l.a === 'greatwall' || l.b === 'greatwall');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'greatwall' ? link?.b : link?.a);
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('greatwall');
    expect(graph.stepFrom(m.graph, 'greatwall', -dx / n, -dz / n)).toBe(other);
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'greatwall')?.to).toBe(model.targetNode(m, 'greatwall'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'greatwall'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('greatwall');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('', 'greatwall'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const wall = draw('greatwall');
    expect(wall.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(wall.tris).toBeLessThan(1500);
    expect(wall.p.every(Number.isFinite)).toBe(true);
  });
});

describe('The Great Wall on the maps: ?greatwall=0 (off)', () => {
  it('is in no table, region, icon list, map model or stop list', async () => {
    const { wm, CATALOG, regions, icons, model, stops } = await load(alone('?greatwall=0'));
    expect(wm.LAYOUT.greatwall).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('greatwall');
    expect(wm.STREET_LAND.greatwall).toBeUndefined();
    expect(CATALOG.areas.greatwall).toBeUndefined();
    expect(regions.regionOf('greatwall')).toBeNull();
    expect(icons.STREET_ICON.greatwall).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG), CATALOG).regions.map((r) => r.id)).not.toContain('greatwall');
    expect(model.walkMapModel(save(CATALOG), CATALOG).stops.map((s) => s.id)).not.toContain('greatwall');
    expect(stops.openStops({ hollow: () => {}, greatwall: () => {} }, '?tour=1&greatwall=0').map((s) => s.id)).toEqual(['practice']);
  });
});

describe('The Great Wall on the maps: ?greatwall=1 (solo walk)', () => {
  it('has a spot clear of every place, a land colour, an icon, a free catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?greatwall=1'));
    const [x, y] = wm.LAYOUT.greatwall;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'greatwall' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.greatwall).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.greatwall).toBeTruthy();
    expect(CATALOG.areas.greatwall).toMatchObject({ name: 'The Great Wall', price: 0, flag: 'greatwall' });
    expect(regions.regionOf('greatwall')).toBe('other');
  });

  it('shows on the 2-D map, open from the start, even in a fresh save', async () => {
    const { wm, CATALOG, icons } = await load(alone('?greatwall=1'));
    const fresh = { ...save(CATALOG), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'greatwall');
    expect(r).toMatchObject({ kind: 'street', areaId: 'greatwall', name: 'The Great Wall', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG), CATALOG))).toContain('data-region="greatwall"');
  });

  it('is a stop of the 3-D map joined by a road, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?greatwall=1'));
    const m = model.walkMapModel(save(CATALOG), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'greatwall'));
    expect(stop).toMatchObject({ name: 'The Great Wall', open: true });
    expect(m.blocked).not.toContain('greatwall');
    const link = m.links.find((l) => l.a === 'greatwall' || l.b === 'greatwall');
    expect(link).toBeTruthy();
    const other = /** @type {string} */ (link?.a === 'greatwall' ? link?.b : link?.a);
    const from = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === other));
    const dx = stop.x - from.x, dz = stop.z - from.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, other, dx / n, dz / n)).toBe('greatwall');
    expect(graph.stepFrom(m.graph, 'greatwall', -dx / n, -dz / n)).toBe(other);
    expect(model.tripTo(m, graph.atNode(m.graph, other), 'greatwall')?.to).toBe(model.targetNode(m, 'greatwall'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'greatwall'), other)?.to).toBe(other);
    expect(model.tripToPoint(m, graph.atNode(m.graph, other), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('greatwall');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?greatwall=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const wall = draw('greatwall');
    expect(wall.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(wall.tris).toBeLessThan(1500);
    expect(wall.p.every(Number.isFinite)).toBe(true);
  });
});

describe('The Great Wall as a stop of Juniper\'s balloon', () => {
  it('is offered by default, hidden with ?greatwall=0, and needs a loader, in its own words', async () => {
    const { stops, words } = await load(alone('', 'greatwall'));
    const built = { hollow: () => {}, greatwall: () => {} };
    expect(stops.openStops(built, '?tour=1').map((s) => s.id)).toEqual(['greatwall']);
    expect(stops.openStops(built, '?tour=1&greatwall=0').map((s) => s.id)).toEqual(['practice']);
    expect(stops.openStops({ hollow: () => {} }, '').map((s) => s.id)).toEqual(['practice']);
    expect(words.tourWords('off').names.greatwall).toBe('The Great Wall');
    expect(words.tourWords('on').names.greatwall).toBe('The Great Wall');
  });

  it('sets the balloon down on the south shoulder, clear of every collider, the cat stepping out beside it', async () => {
    const { stops } = await load(alone('', 'greatwall'));
    const { createGreatwallGround, greatwallColliders, GREATWALL_BOUNDS } = await import('../src/world/greatwallplan.js');
    const stop = /** @type {NonNullable<ReturnType<typeof stops.STOPS.find>>} */ (stops.STOPS.find((s) => s.id === 'greatwall'));
    const ground = createGreatwallGround();
    for (const p of [stop.balloon, stop.arrive]) {
      expect(p.z).toBeGreaterThanOrEqual(0);
      expect(p.z).toBeLessThanOrEqual(GREATWALL_BOUNDS.maxZ);
      expect(ground.y(p.x, p.z)).toBeGreaterThan(-1); // on the shoulder, not the pit
    }
    for (const c of greatwallColliders()) {
      expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
      expect(Math.hypot(c.x - stop.arrive.x, c.z - stop.arrive.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });
});
