// Clockbend on the maps (the map step): its spot (a World Tour stop above the north edge, no road, no signposts), icon, land, catalog row, region,
// the 3-D map's stop, landmark, and Juniper's balloon stop. On unless ?clockbend=0 is in the address (on for everyone); with ?clockbend=0 nothing of it is in any table.
// The tables spread it in at load (like Bonebrook Valley), so each test imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { STAR } from '../src/territories.js';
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
/** @param {Record<string, any>} CATALOG @param {number} riverWalks */
const save = (CATALOG, riverWalks) => ({
  edition: 'canon', points: 500, area: 'river', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, id === 'river' ? riverWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Clockbend on the maps: ?clockbend=0 (switched off)', () => {
  it('is in no table, road, sign, region or icon list, on neither map', async () => {
    const { wm, CATALOG, gw, regions, icons, model, stops } = await load(alone('?clockbend=0'));
    expect(wm.LAYOUT.clockbend).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('clockbend');
    expect(wm.STREET_LAND.clockbend).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id).filter((id) => id.includes('clockbend'))).toEqual([]);
    expect(CATALOG.areas.clockbend).toBeUndefined();
    expect(regions.regionOf('clockbend')).toBeNull();
    expect(icons.STREET_ICON.clockbend).toBeUndefined();
    expect(gw.GATEWAY_ENDS.clockbend).toBeUndefined();
    const s = save(CATALOG, 9);
    expect(wm.worldMapModel(s, CATALOG).regions.map((r) => r.id)).not.toContain('clockbend');
    expect(icons.renderWorldMapHtml(wm.worldMapModel(s, CATALOG))).not.toContain('clockbend');
    expect(model.walkMapModel(s, CATALOG).stops.map((x) => x.id)).not.toContain('clockbend');
    expect(stops.openStops({ hollow: () => {}, clockbend: () => {} }, '?tour=1&clockbend=0').map((x) => x.id)).not.toContain('clockbend');
  });
});

describe('Clockbend on the maps: on for everyone', () => {
  it('has a spot clear of every place, a land colour, an icon and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?clockbend=1&bonebrook=1&dunes=1&granite=1&greatwall=1'));
    const [x, y] = wm.LAYOUT.clockbend;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'clockbend') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(wm.PLACE_R * 2 + 20); // (test/worldmap.test.js: no two circles overlap, with a gap)
    expect(Math.hypot(x - STAR.x, y - STAR.y)).toBeGreaterThan(wm.PLACE_R + wm.ISLAND_HIT_R + 4);
    expect(x - wm.PLACE_R).toBeGreaterThanOrEqual(-20);
    expect(y + wm.PLACE_R).toBeLessThanOrEqual(wm.WORLD.h);
    expect(wm.STREET_PLACES.find((p) => p.id === 'clockbend')).toMatchObject({ areaId: 'clockbend', x, y, r: wm.PLACE_R });
    expect(wm.STREET_LAND.clockbend).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.clockbend).toBeTruthy();
    expect(CATALOG.areas.clockbend).toMatchObject({ name: 'Clockbend', price: 0, flag: 'clockbend' });
    expect(CATALOG.areas.clockbend.requires).toBeUndefined();
    expect(regions.regionOf('clockbend')).toBe('other');
  });

  it('shows on the 2-D map and in the place list, open from the start, even in a fresh save, with no road and no signpost', async () => {
    const { wm, CATALOG, icons, gw } = await load(alone('?clockbend=1'));
    const fresh = { ...save(CATALOG, 0), walks: {}, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } };
    const r = wm.worldMapModel(fresh, CATALOG).regions.find((x) => x.id === 'clockbend');
    expect(r).toMatchObject({ kind: 'street', areaId: 'clockbend', name: 'Clockbend', status: 'built', locked: false, price: 0 });
    expect(icons.renderWorldMapHtml(wm.worldMapModel(save(CATALOG, 2), CATALOG))).toContain('data-region="clockbend"');
    expect(wm.GATEWAYS.filter((g) => g.from === 'clockbend' || g.to === 'clockbend' || g.id.includes('clockbend'))).toEqual([]);
    expect(Object.values(gw.GATEWAY_ENDS).flat().filter((e) => e.id.includes('clockbend') || e.to === 'clockbend')).toEqual([]);
    expect(gw.endById('river-clockbend')).toBe(null);
  });

  it('is a stop of the 3-D map, open from the start, and not behind a gate', async () => {
    const { CATALOG, model } = await load(alone('?clockbend=1'));
    const m = model.walkMapModel(save(CATALOG, 0), CATALOG);
    const stop = m.stops.find((s) => s.id === 'clockbend');
    expect(stop).toMatchObject({ name: 'Clockbend', open: true });
    expect(m.blocked).not.toContain('clockbend');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const cb = draw('clockbend');
    expect(cb.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(cb.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(cb.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Clockbend as a stop of Juniper\'s balloon', () => {
  it('is offered unless ?clockbend=0, and only with a loader, in its own words', async () => {
    const { stops } = await load('');
    const { tourWords } = await import('../src/tour/words.js');
    const built = { hollow: () => {}, clockbend: () => {} };
    expect(stops.openStops(built, '?tour=1&clockbend=1').map((s) => s.id)).toEqual(['clockbend']);
    expect(stops.openStops(built, '?tour=1').map((s) => s.id)).toEqual(['clockbend']);
    expect(stops.openStops(built, '?tour=1&clockbend=0').map((s) => s.id)).not.toContain('clockbend');
    expect(stops.openStops({ hollow: () => {} }, '?clockbend=1').map((s) => s.id)).toEqual(['practice']);
    expect(tourWords('off').names.clockbend).toBe('Clockbend');
    expect(tourWords('on').names.clockbend).toBe('Clockbend');
  });

  it('sets the balloon down on the embankment path, clear of every collider and inside the bounds, the cat stepping out beside it', async () => {
    const { stops } = await load('');
    const { clockbendColliders, CLOCKBEND_BOUNDS: B } = await import('../src/world/clockbendplan.js');
    const { CLOCKBEND_SPAWN: S } = await import('../src/world/clockbendplan.js');
    const stop = /** @type {NonNullable<ReturnType<typeof stops.STOPS.find>>} */ (stops.STOPS.find((s) => s.id === 'clockbend'));
    for (const p of [stop.balloon, stop.arrive]) {
      expect(p.x).toBeGreaterThan(B.minX);
      expect(p.x).toBeLessThan(B.maxX);
      expect(p.z).toBeGreaterThan(B.minZ + 2);
      expect(p.z).toBeLessThan(B.maxZ - 1);
    }
    expect(Math.hypot(stop.balloon.x - S.x, stop.balloon.z - S.z)).toBeLessThan(15);
    for (const c of clockbendColliders()) {
      expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
      expect(Math.hypot(c.x - stop.arrive.x, c.z - stop.arrive.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
    }
  });
});

describe('Clockbend: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?clockbend=0, a forced value wins, off with no address bar', async () => {
    const { clockbendOn, setClockbend } = await import('../src/clockbendflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return clockbendOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?clockbend=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?clockbend=0')).toBe(false);
      setClockbend(false); expect(at('')).toBe(false);
      setClockbend(true); expect(at('?clockbend=0')).toBe(true);
    } finally { setClockbend(null); vi.unstubAllGlobals(); }
    expect(clockbendOn()).toBe(false);
  });
});
