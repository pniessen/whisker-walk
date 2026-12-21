// Sunreed on the maps and its way in (the map step): its own sea slot in the Sunlands, road, icon, land, catalog row, region, Seaside's signpost and the village's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist only with ?sunreed=1 in the address (the tables spread them in at load),
// so each test imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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
  return { gw, wm, CATALOG, regions, icons, model, graph, lands };
}

/** @param {Record<string, any>} CATALOG @param {number} seaWalks */
const save = (CATALOG, seaWalks) => ({
  edition: 'canon', points: 500, area: 'seaside', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'seaside' ? seaWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Sunreed on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load('');
    expect(gw.GATEWAY_ENDS.sunreed).toBeUndefined();
    expect((gw.GATEWAY_ENDS.seaside ?? []).map((e) => e.id)).not.toContain('seaside-sunreed');
    expect(wm.LAYOUT.sunreed).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('sunreed');
    expect(wm.STREET_LAND.sunreed).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('seaside-sunreed');
    expect(CATALOG.areas.sunreed).toBeUndefined();
    expect(regions.regionOf('sunreed')).toBeNull();
    expect(icons.STREET_ICON.sunreed).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('sunreed');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('sunreed');
  });
});

describe('Sunreed on the maps: ?sunreed=1', () => {
  it('takes the Sunlands\' second spare slot, clear of every place, with a land colour, an icon, a region and a road from Seaside; open after two Seaside walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load('?sunreed=1&canallock=0');
    const [x, y] = wm.LAYOUT.sunreed;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[5]);
    expect(lands.MAPLANDS.sunlands.ids).toEqual(['sunreed']);
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'sunreed' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.sunreed).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.sunreed).toBeTruthy();
    expect(CATALOG.areas.sunreed).toMatchObject({ name: 'Sunreed', price: 0, flag: 'sunreed' });
    expect(regions.regionOf('sunreed')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'seaside-sunreed')).toMatchObject({ from: 'seaside', to: 'sunreed' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'sunreed');
    expect(open).toMatchObject({ kind: 'street', name: 'Sunreed', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="sunreed"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'sunreed');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Wattle Creek)', async () => {
    const { wm } = await load('?sunreed=1&wattle=1');
    const road = wm.GATEWAYS.find((g) => g.id === 'seaside-sunreed')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['wattle', 'savanna']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('Seaside has a named signpost to it, the village a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load('?sunreed=1');
    expect(gw.liveEndsFor('seaside', CATALOG).find((e) => e.id === 'seaside-sunreed')).toMatchObject({ to: 'sunreed', look: 'signpost', sign: true, x: -12, z: 44.5, faces: 'south' });
    expect(gw.liveEndsFor('sunreed', CATALOG)).toMatchObject([{ id: 'sunreed-seaside', to: 'seaside', look: 'signpost', x: -40.5, z: 20, faces: 'west' }]);
    expect(gw.arrivalFor('seaside-sunreed')?.areaId).toBe('sunreed');
    expect(gw.arrivalFor('sunreed-seaside')?.areaId).toBe('seaside');
    const sea = await import('../src/world/seaside.js');
    for (const [x, z] of [...sea.SEASIDE_ROCKS, ...sea.SEASIDE_ROCKS_EXTRA, ...sea.SEASIDE_BUSHES, ...sea.SEASIDE_BUSHES_EXTRA, ...sea.SEASIDE_BOXES, ...sea.LAMPS, ...sea.BENCHES, [sea.BILLBOARD.x, sea.BILLBOARD.z]]) {
      expect(Math.hypot(x - -12, z - 44.5), `${x},${z}`).toBeGreaterThan(3);
    }
    const sp = await import('../src/world/sunreedplan.js');
    for (const [x, z] of [[-40.5, 20], [-36.9, 20]]) {
      expect(x).toBeGreaterThan(sp.SUNREED_BOUNDS.minX);
      expect(z).toBeGreaterThan(sp.SUNREED_BOUNDS.minZ);
      expect(z).toBeLessThan(sp.SUNREED_BOUNDS.maxZ);
    }
  });

  it('is a stop of the 3-D map joined to Seaside; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load('?sunreed=1&canallock=0');
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'sunreed');
    const sea = m.stops.find((s) => s.id === 'seaside');
    if (!stop || !sea) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Sunreed', open: true });
    expect(m.blocked).not.toContain('sunreed');
    const link = m.links.find((l) => (l.a === 'seaside' && l.b === 'sunreed') || (l.a === 'sunreed' && l.b === 'seaside'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'seaside' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'seaside', dx, dz)).toBe('sunreed');
    expect(graph.stepFrom(m.graph, 'sunreed', bx, bz)).toBe('seaside');
    expect(model.tripTo(m, graph.atNode(m.graph, 'seaside'), 'sunreed')?.to).toBe(model.targetNode(m, 'sunreed'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'sunreed'), 'seaside')?.to).toBe('seaside');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'seaside'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('sunreed');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load('?sunreed=1&canallock=0');
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const place = draw('sunreed');
    expect(place.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(place.tris).toBeLessThan(1500);
    expect(place.p.every(Number.isFinite)).toBe(true);
  });

  it('the land reaches south to its island and the pan outline is a simple spur (the cat can stand on the island)', async () => {
    await load('?sunreed=1');
    const t = await import('../src/worldwalk/terrain.js');
    const wm = await import('../src/worldmap.js');
    const [x, z] = [wm.LAYOUT.sunreed[0] * 0.1, wm.LAYOUT.sunreed[1] * 0.1];
    expect(t.groundH(x, z)).toBeGreaterThan(0.4);
    expect(t.PAN_LAND.length).toBeGreaterThan(t.COAST.length);
    expect(t.PAN_LAND.every((p) => p.every(Number.isFinite))).toBe(true);
  });

  it('with the switch off the pan outline is the coast itself', async () => {
    await load('?aurora=0'); // (Aurora Ice Bay is on for everyone since main; its spur is a separate thing)
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND).toBe(t.COAST);
  });
});
