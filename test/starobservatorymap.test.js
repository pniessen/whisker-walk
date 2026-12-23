// The Star Observatory on the maps and its way in (the map step): its own sky slot, road, icon, land, catalog row, region, Bamboo Mist's signpost and its own way back,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist only with ?starobservatory=1 in the address (the tables spread them in at load),
// so each test imports fresh modules under its own address. Copied from the pattern of test/piratecovemap.test.js.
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
  const terrain = await import('../src/worldwalk/terrain.js');
  return { gw, wm, CATALOG, regions, icons, model, graph, lands, terrain };
}

/** @param {Record<string, any>} CATALOG @param {number} hostWalks */
const save = (CATALOG, hostWalks) => ({
  edition: 'canon', points: 500, area: 'bamboo', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'bamboo' ? hostWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

/** the points of a road (a cubic Bezier through its four controls, in map units) as scene x, z */
const along = (/** @type {number[][]} */ road) => Array.from({ length: 37 }, (_v, k) => {
  const t = (k + 4) / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10];
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('The Star Observatory on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and the pan outline are as before', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?starobservatory=0&bamboo=1'));
    expect(gw.GATEWAY_ENDS.starobservatory).toBeUndefined();
    expect((gw.GATEWAY_ENDS.bamboo ?? []).map((e) => e.id)).not.toContain('bamboo-starobservatory');
    expect(wm.LAYOUT.starobservatory).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('starobservatory');
    expect(wm.STREET_LAND.starobservatory).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('bamboo-starobservatory');
    expect(CATALOG.areas.starobservatory).toBeUndefined();
    expect(regions.regionOf('starobservatory')).toBeNull();
    expect(icons.STREET_ICON.starobservatory).toBeUndefined();
    expect(lands.MAPLANDS.sky.ids).not.toContain('starobservatory');
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, 176.0, -26.0), 'no spur to it').toBe(false);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('starobservatory');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('starobservatory');
  });

  it('is on in a browser address (no value, =1), off only with ?starobservatory=0, a forced value wins, off with no address bar', async () => {
    const { starobservatoryOn, setStarobservatory } = await import('../src/starobservatoryflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return starobservatoryOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?starobservatory=0')).toBe(false);
      expect(at('?starobservatory=1')).toBe(true);
      setStarobservatory(false); expect(at('?starobservatory=1')).toBe(false);
      setStarobservatory(true); expect(at('?starobservatory=0')).toBe(true);
    } finally { setStarobservatory(null); vi.unstubAllGlobals(); }
    expect(starobservatoryOn()).toBe(false);
  });
});

describe('The Star Observatory on the maps: ?starobservatory=1', () => {
  it('takes its own free sky slot, clear of every place and every other slot, with a land colour, an icon, a region and a road from Bamboo Mist; open after two Bamboo Mist walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?starobservatory=1&bamboo=1'));
    const [x, y] = wm.LAYOUT.starobservatory;
    expect([x, y]).toEqual(lands.MAPLANDS.sky.slots[1]);
    expect(lands.MAPLANDS.sky.ids).toContain('starobservatory');
    // (The Sky's bounds lie inside the Cold North's, which landAt names first: only the bounds are checked)
    const b = lands.MAPLANDS.sky.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'starobservatory' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const land of Object.values(lands.MAPLANDS)) for (const [sx, sy] of land.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `${sx},${sy}`).toBeGreaterThanOrEqual(168); // (clear of every slot of every land)
    expect(wm.STREET_LAND.starobservatory).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.starobservatory).toBeTruthy();
    expect(CATALOG.areas.starobservatory).toMatchObject({ name: 'The Star Observatory', price: 0, flag: 'starobservatory', requires: { area: 'bamboo', walks: 2 } });
    expect(regions.regionOf('starobservatory')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'bamboo-starobservatory')).toMatchObject({ from: 'bamboo', to: 'starobservatory' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'starobservatory');
    expect(open).toMatchObject({ kind: 'street', name: 'The Star Observatory', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="starobservatory"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'starobservatory');
    expect(shut?.locked).toBe(true);
  });

  it('Bamboo Mist has a named signpost to it, the place a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?starobservatory=1&bamboo=1'));
    expect(gw.liveEndsFor('bamboo', CATALOG).find((e) => e.id === 'bamboo-starobservatory')).toMatchObject({ to: 'starobservatory', look: 'signpost', sign: true, x: 0, z: -30, faces: 'north' });
    expect(gw.liveEndsFor('starobservatory', CATALOG)).toMatchObject([{ id: 'starobservatory-bamboo', to: 'bamboo', look: 'signpost', x: 6.5, z: 33, faces: 'south' }]);
    expect(gw.arrivalFor('bamboo-starobservatory')?.areaId).toBe('starobservatory');
    expect(gw.arrivalFor('starobservatory-bamboo')?.areaId).toBe('bamboo');
    const plan = await import('../src/world/starobservatoryplan.js');
    const bounds = plan.STAROBSERVATORY_BOUNDS;
    for (const [x, z] of [[6.5, 33]]) {
      expect(x).toBeGreaterThanOrEqual(bounds.minX); expect(x).toBeLessThanOrEqual(bounds.maxX);
      expect(z).toBeGreaterThanOrEqual(bounds.minZ); expect(z).toBeLessThanOrEqual(bounds.maxZ);
    }
  });

  it('a signpost to it appears only while its own switch is on, and never when the place it leaves is off', async () => {
    const off = await load(alone('?starobservatory=0&bamboo=1'));
    expect(off.gw.liveEndsFor('bamboo', off.CATALOG).map((e) => e.id)).not.toContain('bamboo-starobservatory');
    const on = await load(alone('?starobservatory=1&bamboo=0'));
    expect(on.gw.liveEndsFor('starobservatory', on.CATALOG)).toEqual([]);
  });

  it('is a stop of the 3-D map joined to Bamboo Mist on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?starobservatory=1&bamboo=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'starobservatory');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'The Star Observatory', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.starobservatory[0] / 10, wm.LAYOUT.starobservatory[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('starobservatory');
    const link = m.links.find((l) => (l.a === 'bamboo' && l.b === 'starobservatory') || (l.a === 'starobservatory' && l.b === 'bamboo'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'bamboo' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'bamboo', dx, dz)).toBe('starobservatory');
    expect(graph.stepFrom(m.graph, 'starobservatory', bx, bz)).toBe('bamboo');
    expect(model.tripTo(m, graph.atNode(m.graph, 'bamboo'), 'starobservatory')?.to).toBe(model.targetNode(m, 'starobservatory'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'starobservatory'), 'bamboo')?.to).toBe('bamboo');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'bamboo'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('starobservatory');
  });

  it('the land grid reaches the island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?starobservatory=1&bamboo=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, wm.LAYOUT.starobservatory[0] / 10, wm.LAYOUT.starobservatory[1] / 10)).toBe(true);
    for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === 'bamboo-starobservatory').road)) expect(terrain.groundH(px, pz), `${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?starobservatory=1&bamboo=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const mark = draw('starobservatory');
    expect(mark.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(mark.tris).toBeLessThan(1500);
    expect(mark.p.every(Number.isFinite)).toBe(true);
  });
});
