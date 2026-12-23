// Mangrove Boardwalk on the maps and its way in (the map step): its own sunlands slot, road, icon, land, catalog row, region, Kettle Quay's signpost and its own way back,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?mangroveboardwalk=0 is in the address (the tables spread them in at load),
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
  edition: 'canon', points: 500, area: 'kettlequay', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'kettlequay' ? hostWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

/** the points of a road (a cubic Bezier through its four controls, in map units) as scene x, z */
const along = (/** @type {number[][]} */ road) => Array.from({ length: 37 }, (_v, k) => {
  const t = (k + 4) / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10];
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Mangrove Boardwalk on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and the pan outline are as before', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?mangroveboardwalk=0&kettlequay=1'));
    expect(gw.GATEWAY_ENDS.mangroveboardwalk).toBeUndefined();
    expect((gw.GATEWAY_ENDS.kettlequay ?? []).map((e) => e.id)).not.toContain('kettlequay-mangroveboardwalk');
    expect(wm.LAYOUT.mangroveboardwalk).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('mangroveboardwalk');
    expect(wm.STREET_LAND.mangroveboardwalk).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('kettlequay-mangroveboardwalk');
    expect(CATALOG.areas.mangroveboardwalk).toBeUndefined();
    expect(regions.regionOf('mangroveboardwalk')).toBeNull();
    expect(icons.STREET_ICON.mangroveboardwalk).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).not.toContain('mangroveboardwalk');
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, 82.0, 161.0), 'no spur to it').toBe(false);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('mangroveboardwalk');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('mangroveboardwalk');
  });

  it('is on in a browser address (no value, =1), off only with ?mangroveboardwalk=0, a forced value wins, off with no address bar', async () => {
    const { mangroveboardwalkOn, setMangroveboardwalk } = await import('../src/mangroveboardwalkflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return mangroveboardwalkOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?mangroveboardwalk=0')).toBe(false);
      expect(at('?mangroveboardwalk=1')).toBe(true);
      setMangroveboardwalk(false); expect(at('?mangroveboardwalk=1')).toBe(false);
      setMangroveboardwalk(true); expect(at('?mangroveboardwalk=0')).toBe(true);
    } finally { setMangroveboardwalk(null); vi.unstubAllGlobals(); }
    expect(mangroveboardwalkOn()).toBe(false);
  });
});

describe('Mangrove Boardwalk on the maps: ?mangroveboardwalk=1', () => {
  it('takes its own free sunlands slot, clear of every place and every other slot, with a land colour, an icon, a region and a road from Kettle Quay; open after two Kettle Quay walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?mangroveboardwalk=1&kettlequay=1'));
    const [x, y] = wm.LAYOUT.mangroveboardwalk;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[10]);
    expect(lands.MAPLANDS.sunlands.ids).toContain('mangroveboardwalk');
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'mangroveboardwalk' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const land of Object.values(lands.MAPLANDS)) for (const [sx, sy] of land.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `${sx},${sy}`).toBeGreaterThanOrEqual(168); // (clear of every slot of every land)
    expect(wm.STREET_LAND.mangroveboardwalk).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.mangroveboardwalk).toBeTruthy();
    expect(CATALOG.areas.mangroveboardwalk).toMatchObject({ name: 'Mangrove Boardwalk', price: 0, flag: 'mangroveboardwalk', requires: { area: 'kettlequay', walks: 2 } });
    expect(regions.regionOf('mangroveboardwalk')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'kettlequay-mangroveboardwalk')).toMatchObject({ from: 'kettlequay', to: 'mangroveboardwalk' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'mangroveboardwalk');
    expect(open).toMatchObject({ kind: 'street', name: 'Mangrove Boardwalk', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="mangroveboardwalk"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'mangroveboardwalk');
    expect(shut?.locked).toBe(true);
  });

  it('Kettle Quay has a named signpost to it, the place a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?mangroveboardwalk=1&kettlequay=1'));
    expect(gw.liveEndsFor('kettlequay', CATALOG).find((e) => e.id === 'kettlequay-mangroveboardwalk')).toMatchObject({ to: 'mangroveboardwalk', look: 'signpost', sign: true, x: -45, z: -15, faces: 'west' });
    expect(gw.liveEndsFor('mangroveboardwalk', CATALOG)).toMatchObject([{ id: 'mangroveboardwalk-kettlequay', to: 'kettlequay', look: 'signpost', x: -57, z: 0, faces: 'west' }]);
    expect(gw.arrivalFor('kettlequay-mangroveboardwalk')?.areaId).toBe('mangroveboardwalk');
    expect(gw.arrivalFor('mangroveboardwalk-kettlequay')?.areaId).toBe('kettlequay');
    const plan = await import('../src/world/mangroveboardwalkplan.js');
    const bounds = plan.MANGROVEBOARDWALK_BOUNDS;
    for (const [x, z] of [[-57, 0]]) {
      expect(x).toBeGreaterThanOrEqual(bounds.minX); expect(x).toBeLessThanOrEqual(bounds.maxX);
      expect(z).toBeGreaterThanOrEqual(bounds.minZ); expect(z).toBeLessThanOrEqual(bounds.maxZ);
    }
  });

  it('a signpost to it appears only while its own switch is on, and never when the place it leaves is off', async () => {
    const off = await load(alone('?mangroveboardwalk=0&kettlequay=1'));
    expect(off.gw.liveEndsFor('kettlequay', off.CATALOG).map((e) => e.id)).not.toContain('kettlequay-mangroveboardwalk');
    const on = await load(alone('?mangroveboardwalk=1&kettlequay=0'));
    expect(on.gw.liveEndsFor('mangroveboardwalk', on.CATALOG)).toEqual([]);
  });

  it('is a stop of the 3-D map joined to Kettle Quay on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?mangroveboardwalk=1&kettlequay=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'mangroveboardwalk');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Mangrove Boardwalk', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.mangroveboardwalk[0] / 10, wm.LAYOUT.mangroveboardwalk[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('mangroveboardwalk');
    const link = m.links.find((l) => (l.a === 'kettlequay' && l.b === 'mangroveboardwalk') || (l.a === 'mangroveboardwalk' && l.b === 'kettlequay'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'kettlequay' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'kettlequay', dx, dz)).toBe('mangroveboardwalk');
    expect(graph.stepFrom(m.graph, 'mangroveboardwalk', bx, bz)).toBe('kettlequay');
    expect(model.tripTo(m, graph.atNode(m.graph, 'kettlequay'), 'mangroveboardwalk')?.to).toBe(model.targetNode(m, 'mangroveboardwalk'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'mangroveboardwalk'), 'kettlequay')?.to).toBe('kettlequay');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'kettlequay'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('mangroveboardwalk');
  });

  it('the land grid reaches the island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?mangroveboardwalk=1&kettlequay=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, wm.LAYOUT.mangroveboardwalk[0] / 10, wm.LAYOUT.mangroveboardwalk[1] / 10)).toBe(true);
    for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === 'kettlequay-mangroveboardwalk').road)) expect(terrain.groundH(px, pz), `${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?mangroveboardwalk=1&kettlequay=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const mark = draw('mangroveboardwalk');
    expect(mark.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(mark.tris).toBeLessThan(1500);
    expect(mark.p.every(Number.isFinite)).toBe(true);
  });
});
