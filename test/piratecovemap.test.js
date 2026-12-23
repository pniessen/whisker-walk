// Pirate Cove on the maps and its way in (the map step): its own Sunlands slot, road, icon, land, catalog row, region, Dune Oasis's west signpost and the cove's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?piratecove=0 is in the address (the tables spread them in at load),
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

describe('Pirate Cove on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and the pan outline are as before', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?piratecove=0&dunes=1'));
    expect(gw.GATEWAY_ENDS.piratecove).toBeUndefined();
    expect((gw.GATEWAY_ENDS.dunes ?? []).map((e) => e.id)).toEqual(['dunes-river']);
    expect(wm.LAYOUT.piratecove).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('piratecove');
    expect(wm.STREET_LAND.piratecove).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('dunes-piratecove');
    expect(CATALOG.areas.piratecove).toBeUndefined();
    expect(regions.regionOf('piratecove')).toBeNull();
    expect(icons.STREET_ICON.piratecove).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('piratecove');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('piratecove');
  });

  it('is on in a browser address (no value, =1), off only with ?piratecove=0, a forced value wins, off with no address bar', async () => {
    const { piratecoveOn, setPiratecove } = await import('../src/piratecoveflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return piratecoveOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?piratecove=0')).toBe(false);
      expect(at('?piratecove=1')).toBe(true);
      setPiratecove(false); expect(at('?piratecove=1')).toBe(false);
      setPiratecove(true); expect(at('?piratecove=0')).toBe(true);
    } finally { setPiratecove(null); vi.unstubAllGlobals(); }
    expect(piratecoveOn()).toBe(false);
  });
});

describe('Pirate Cove on the maps: ?piratecove=1', () => {
  it('takes its own free Sunlands slot, clear of every place, with a land colour, an icon, a region and a road from Dune Oasis; open after two Dune Oasis walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?piratecove=1&dunes=1'));
    const [x, y] = wm.LAYOUT.piratecove;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[8]);
    expect(lands.MAPLANDS.sunlands.ids).toEqual(['piratecove']);
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'piratecove' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const land of Object.values(lands.MAPLANDS)) for (const [sx, sy] of land.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `${sx},${sy}`).toBeGreaterThanOrEqual(168); // (clear of every slot of every land)
    expect(wm.STREET_LAND.piratecove).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.piratecove).toBeTruthy();
    expect(CATALOG.areas.piratecove).toMatchObject({ name: 'Pirate Cove', price: 0, flag: 'piratecove' });
    expect(regions.regionOf('piratecove')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'dunes-piratecove')).toMatchObject({ from: 'dunes', to: 'piratecove' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'piratecove');
    expect(open).toMatchObject({ kind: 'street', name: 'Pirate Cove', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="piratecove"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'piratecove');
    expect(shut?.locked).toBe(true);
  });

  it('Dune Oasis has a named signpost to it (beside the River\'s way back), the cove a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?piratecove=1&dunes=1'));
    expect(gw.liveEndsFor('dunes', CATALOG).map((e) => e.id).sort()).toEqual(['dunes-piratecove', 'dunes-river']);
    expect(gw.liveEndsFor('dunes', CATALOG).find((e) => e.id === 'dunes-piratecove')).toMatchObject({ to: 'piratecove', look: 'signpost', sign: true, x: -45.5, z: 14, faces: 'west' });
    expect(gw.liveEndsFor('piratecove', CATALOG)).toMatchObject([{ id: 'piratecove-dunes', to: 'dunes', look: 'signpost', x: -20, z: 30.5, faces: 'south' }]);
    expect(gw.arrivalFor('dunes-piratecove')?.areaId).toBe('piratecove');
    expect(gw.arrivalFor('piratecove-dunes')?.areaId).toBe('dunes');
    const dp = await import('../src/world/dunesplan.js');
    for (const [x, z] of [[-45.5, 14], [-41.9, 14]]) {
      expect(x).toBeGreaterThanOrEqual(dp.DUNES_BOUNDS.minX);
      expect(dp.inPool(x, z, 1)).toBe(false);
      for (const c of dp.dunesColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
    const pp = await import('../src/world/piratecoveplan.js');
    const colliders = pp.pirateCoveColliders();
    for (const [x, z] of [[-20, 30.5], [-20, 26.9]]) {
      expect(z).toBeLessThanOrEqual(pp.PIRATECOVE_BOUNDS.maxZ);
      expect(pp.inWater(x, z)).toBe(false);
      for (const c of colliders) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
  });

  it('a signpost to it appears only while its own switch is on, and never when the place it leaves is off', async () => {
    const off = await load(alone('?piratecove=0&dunes=1'));
    expect(off.gw.liveEndsFor('dunes', off.CATALOG).map((e) => e.id)).toEqual(['dunes-river']);
    const on = await load(alone('?piratecove=1&dunes=0'));
    expect(on.gw.liveEndsFor('piratecove', on.CATALOG)).toEqual([]);
  });

  it('is a stop of the 3-D map joined to Dune Oasis on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?piratecove=1&dunes=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'piratecove');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Pirate Cove', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.piratecove[0] / 10, wm.LAYOUT.piratecove[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('piratecove');
    const link = m.links.find((l) => (l.a === 'dunes' && l.b === 'piratecove') || (l.a === 'piratecove' && l.b === 'dunes'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'dunes' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'dunes', dx, dz)).toBe('piratecove');
    expect(graph.stepFrom(m.graph, 'piratecove', bx, bz)).toBe('dunes');
    expect(model.tripTo(m, graph.atNode(m.graph, 'dunes'), 'piratecove')?.to).toBe(model.targetNode(m, 'piratecove'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'piratecove'), 'dunes')?.to).toBe('dunes');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'dunes'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('piratecove');
  });

  it('the land grid reaches the far-west island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?piratecove=1&dunes=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    expect(inside(terrain.PAN_LAND, wm.LAYOUT.piratecove[0] / 10, wm.LAYOUT.piratecove[1] / 10)).toBe(true);
    for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === 'dunes-piratecove').road)) expect(terrain.groundH(px, pz), `${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
  });

  it('shares the west sea with Hazel Halt (both switches): the islands stay apart, each above the sea, and both roads stand over land', async () => {
    const { terrain, wm } = await load(alone('?piratecove=1&railwayhalt=1&dunes=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    for (const id of ['railwayhalt', 'piratecove']) {
      const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
      expect(inside(terrain.PAN_LAND, x, z), id).toBe(true);
      expect(terrain.groundH(x, z), id).toBeGreaterThan(terrain.SEA_Y + 0.5);
    }
    for (const id of ['dunes-railwayhalt', 'dunes-piratecove']) {
      for (const [px, pz] of along(wm.GATEWAYS.find((g) => g.id === id).road)) expect(terrain.groundH(px, pz), `${id} ${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?piratecove=1&dunes=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const cove = draw('piratecove');
    expect(cove.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(cove.tris).toBeLessThan(1500);
    expect(cove.p.every(Number.isFinite)).toBe(true);
  });
});
