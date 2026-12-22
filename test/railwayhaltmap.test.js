// Hazel Halt (Railway Halt) on the maps and its way in (the map step): its own Wilds slot, road, icon, land, catalog row, region, Dune Oasis's west signpost and the halt's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist only with ?railwayhalt=1 in the address (the tables spread them in at load),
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
  const lands = await import('../src/maplands.js');
  const terrain = await import('../src/worldwalk/terrain.js');
  return { gw, wm, CATALOG, regions, icons, model, graph, lands, terrain };
}

/** @param {Record<string, any>} CATALOG @param {number} dunesWalks */
const save = (CATALOG, dunesWalks) => ({
  edition: 'canon', points: 500, area: 'dunes', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'dunes' ? dunesWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

/** the points of a road (a cubic Bezier through its four controls, in map units) as scene x, z */
const along = (/** @type {number[][]} */ road) => Array.from({ length: 37 }, (_v, k) => {
  const t = (k + 4) / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10];
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Hazel Halt on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and the pan outline are as before', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?railwayhalt=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0&lavender=0&dunes=1'));
    expect(gw.GATEWAY_ENDS.railwayhalt).toBeUndefined();
    expect((gw.GATEWAY_ENDS.dunes ?? []).map((e) => e.id)).toEqual(['dunes-river']);
    expect(wm.LAYOUT.railwayhalt).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('railwayhalt');
    expect(wm.STREET_LAND.railwayhalt).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('dunes-railwayhalt');
    expect(CATALOG.areas.railwayhalt).toBeUndefined();
    expect(regions.regionOf('railwayhalt')).toBeNull();
    expect(icons.STREET_ICON.railwayhalt).toBeUndefined();
    expect(lands.MAPLANDS.wilds.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('railwayhalt');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('railwayhalt');
  });

  it('is off with no address bar and with no value, and on only with ?railwayhalt=1 (a forced value wins)', async () => {
    const { railwayhaltOn, setRailwayhalt } = await import('../src/railwayhaltflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return railwayhaltOn(); };
    try {
      expect(at('')).toBe(false);
      expect(at('?other=1')).toBe(false);
      expect(at('?railwayhalt=0')).toBe(false);
      expect(at('?railwayhalt=1')).toBe(true);
      setRailwayhalt(false); expect(at('?railwayhalt=1')).toBe(false);
      setRailwayhalt(true); expect(at('?railwayhalt=0')).toBe(true);
    } finally { setRailwayhalt(null); vi.unstubAllGlobals(); }
    expect(railwayhaltOn()).toBe(false);
  });
});

describe('Hazel Halt on the maps: ?railwayhalt=1', () => {
  it('takes its own free Wilds slot, clear of every place, with a land colour, an icon, a region and a road from Dune Oasis; open after two Dune Oasis walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?railwayhalt=1&hillpath=0&dunes=1'));
    const [x, y] = wm.LAYOUT.railwayhalt;
    expect([x, y]).toEqual(lands.MAPLANDS.wilds.slots[6]);
    expect(lands.MAPLANDS.wilds.ids).toEqual(['railwayhalt']);
    const b = lands.MAPLANDS.wilds.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'railwayhalt' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const [sx, sy] of lands.MAPLANDS.wilds.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy)).toBeGreaterThanOrEqual(168); // (clear of every other slot of the land)
    expect(wm.STREET_LAND.railwayhalt).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.railwayhalt).toBeTruthy();
    expect(CATALOG.areas.railwayhalt).toMatchObject({ name: 'Hazel Halt', price: 0, flag: 'railwayhalt' });
    expect(regions.regionOf('railwayhalt')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'dunes-railwayhalt')).toMatchObject({ from: 'dunes', to: 'railwayhalt' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'railwayhalt');
    expect(open).toMatchObject({ kind: 'street', name: 'Hazel Halt', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="railwayhalt"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'railwayhalt');
    expect(shut?.locked).toBe(true);
  });

  it('shares the land with Lavender Valley and The Long Hill (all three switches): three slots, three ids', async () => {
    const { lands, wm } = await load(alone('?railwayhalt=1&hillpath=1&lavender=1&dunes=1'));
    expect(lands.MAPLANDS.wilds.ids).toEqual(['hillpath', 'lavender', 'railwayhalt']);
    for (const id of ['hillpath', 'lavender', 'railwayhalt']) expect(lands.MAPLANDS.wilds.slots.some(([x, y]) => x === wm.LAYOUT[id][0] && y === wm.LAYOUT[id][1]), id).toBe(true);
  });

  it('Dune Oasis has a named signpost to it (beside the River\'s way back), the halt a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?railwayhalt=1&dunes=1'));
    expect(gw.liveEndsFor('dunes', CATALOG).map((e) => e.id).sort()).toEqual(['dunes-railwayhalt', 'dunes-river']);
    expect(gw.liveEndsFor('dunes', CATALOG).find((e) => e.id === 'dunes-railwayhalt')).toMatchObject({ to: 'railwayhalt', look: 'signpost', sign: true, x: -45.5, z: 0, faces: 'west' });
    expect(gw.liveEndsFor('railwayhalt', CATALOG)).toMatchObject([{ id: 'railwayhalt-dunes', to: 'dunes', look: 'signpost', x: -39, z: -12, faces: 'west' }]);
    expect(gw.arrivalFor('dunes-railwayhalt')?.areaId).toBe('railwayhalt');
    expect(gw.arrivalFor('railwayhalt-dunes')?.areaId).toBe('dunes');
    const dp = await import('../src/world/dunesplan.js');
    for (const [x, z] of [[-45.5, 0], [-41.9, 0]]) {
      expect(x).toBeGreaterThanOrEqual(dp.DUNES_BOUNDS.minX);
      expect(dp.inPool(x, z, 1)).toBe(false);
      for (const c of dp.dunesColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
    const rp = await import('../src/world/railwayhaltplan.js');
    const colliders = [...rp.fencePosts()];
    for (const [x, z] of [[-39, -12], [-35.4, -12]]) {
      expect(x).toBeGreaterThan(rp.RAILWAYHALT_BOUNDS.minX);
      expect(rp.pathGap(x, z)).toBeGreaterThan(1); // (a signpost never stands on a path)
      for (const c of colliders) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
      for (const w of rp.WATERS) expect(x < w.minX - 1 || x > w.maxX + 1 || z < w.minZ - 1 || z > w.maxZ + 1).toBe(true);
    }
  });

  it('a signpost to it appears only while its own switch is on, and never when the place it leaves is off', async () => {
    const off = await load(alone('?railwayhalt=0&dunes=1'));
    expect(off.gw.liveEndsFor('dunes', off.CATALOG).map((e) => e.id)).toEqual(['dunes-river']);
    const on = await load(alone('?railwayhalt=1&dunes=0'));
    expect(on.gw.liveEndsFor('railwayhalt', on.CATALOG)).toEqual([]);
  });

  it('is a stop of the 3-D map joined to Dune Oasis on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?railwayhalt=1&hillpath=0&dunes=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'railwayhalt');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Hazel Halt', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.railwayhalt[0] / 10, wm.LAYOUT.railwayhalt[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('railwayhalt');
    const link = m.links.find((l) => (l.a === 'dunes' && l.b === 'railwayhalt') || (l.a === 'railwayhalt' && l.b === 'dunes'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'dunes' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'dunes', dx, dz)).toBe('railwayhalt');
    expect(graph.stepFrom(m.graph, 'railwayhalt', bx, bz)).toBe('dunes');
    expect(model.tripTo(m, graph.atNode(m.graph, 'dunes'), 'railwayhalt')?.to).toBe(model.targetNode(m, 'railwayhalt'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'railwayhalt'), 'dunes')?.to).toBe('dunes');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'dunes'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('railwayhalt');
  });

  it('the land grid reaches the south-west island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?railwayhalt=1&hillpath=0&dunes=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(terrain.PAN_LAND.some((p) => p[0] <= -88)).toBe(true);
    expect(inside(terrain.PAN_LAND, wm.LAYOUT.railwayhalt[0] / 10, wm.LAYOUT.railwayhalt[1] / 10)).toBe(true);
    for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === 'dunes-railwayhalt').road)) expect(terrain.groundH(px, pz), `${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
  });

  it('shares the west shore with Lavender Valley and The Long Hill (all switches): the islands stay apart, each above the sea, and every road stands over land', async () => {
    const { terrain, wm } = await load(alone('?railwayhalt=1&hillpath=1&lavender=1&granite=1&dunes=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    for (const id of ['lavender', 'hillpath', 'railwayhalt']) {
      const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
      expect(inside(terrain.PAN_LAND, x, z), id).toBe(true);
      expect(terrain.groundH(x, z), id).toBeGreaterThan(terrain.SEA_Y + 0.5);
    }
    for (const id of ['granite-lavender', 'hollow-hillpath', 'dunes-railwayhalt']) {
      for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === id).road)) expect(terrain.groundH(px, pz), `${id} ${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?railwayhalt=1&hillpath=0&dunes=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const halt = draw('railwayhalt');
    expect(halt.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(halt.tris).toBeLessThan(1500);
    expect(halt.p.every(Number.isFinite)).toBe(true);
  });
});
