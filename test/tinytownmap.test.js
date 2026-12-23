// Tiny Town on the maps and its way in (the map step): its own East Sea slot, causeway road, icon, land, catalog row, region, Lake and Fen's east signpost and the table's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?tinytown=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} lakefenWalks */
const save = (CATALOG, lakefenWalks) => ({
  edition: 'canon', points: 500, area: 'lakefen', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'lakefen' ? lakefenWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

const ON = alone('?tinytown=1&lakefen=1');

describe('Tiny Town on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and pan outline are the old ones', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?tinytown=0&lakefen=1&nightmarket=1&windisle=1&paris=1')); // (the neighbours on, so only the table's absence is judged)
    expect(gw.GATEWAY_ENDS.tinytown).toBeUndefined();
    expect((gw.GATEWAY_ENDS.lakefen ?? []).map((e) => e.id).sort()).toEqual(['lakefen-farm', 'lakefen-nightmarket', 'lakefen-windisle']);
    expect(wm.LAYOUT.tinytown).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('tinytown');
    expect(wm.STREET_LAND.tinytown).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('lakefen-tinytown');
    expect(CATALOG.areas.tinytown).toBeUndefined();
    expect(regions.regionOf('tinytown')).toBeNull();
    expect(icons.STREET_ICON.tinytown).toBeUndefined();
    expect(lands.MAPLANDS.eastSea.ids).not.toContain('tinytown');
    expect(terrain.PAN_LAND.some((p) => p[0] === 252 && p[1] === 47)).toBe(false);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('tinytown');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('tinytown');
  });

  it('with no address at all (a node test) it is off, and so is a bare ?tinytown', async () => {
    const { wm, CATALOG } = await load('?tinytown=0');
    expect(wm.LAYOUT.tinytown).toBeUndefined();
    expect(CATALOG.areas.tinytown).toBeUndefined();
  });
});

describe('Tiny Town on the maps: ?tinytown=1', () => {
  it('takes the East Sea slot nobody else claims, clear of every place, with a land colour, an icon, a region and a road from Lake and Fen; open after two Lake and Fen walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(ON);
    const [x, y] = wm.LAYOUT.tinytown;
    const sea = lands.MAPLANDS.eastSea;
    expect(sea.slots).toContainEqual([x, y]);
    expect(sea.slots.filter((s) => s[0] === x && s[1] === y)).toHaveLength(1);
    expect(sea.ids).toEqual(['tinytown']);
    expect(lands.landAt(x, y)).toBe('eastSea');
    const b = sea.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'tinytown' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const [sx, sy] of sea.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy)).toBeGreaterThanOrEqual(250); // (no other slot of the land, taken or spare, is near)
    expect(wm.STREET_LAND.tinytown).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.tinytown).toBeTruthy();
    expect(CATALOG.areas.tinytown).toMatchObject({ name: 'Tiny Town', price: 0, flag: 'tinytown' });
    expect(regions.regionOf('tinytown')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'lakefen-tinytown')).toMatchObject({ from: 'lakefen', to: 'tinytown' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'tinytown');
    expect(open).toMatchObject({ kind: 'street', name: 'Tiny Town', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="tinytown"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'tinytown');
    expect(shut?.locked).toBe(true);
  });

  it('Lake and Fen has a named signpost to it (between Night Market\'s and Gull Crater Isle\'s), the table a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?tinytown=1&lakefen=1&nightmarket=1&windisle=1'));
    const ends = gw.liveEndsFor('lakefen', CATALOG);
    expect(ends.map((e) => e.id).sort()).toEqual(['lakefen-farm', 'lakefen-nightmarket', 'lakefen-tinytown', 'lakefen-windisle']);
    const mine = ends.find((e) => e.id === 'lakefen-tinytown');
    expect(mine).toMatchObject({ to: 'tinytown', look: 'signpost', sign: true, faces: 'east' });
    for (const o of ends.filter((e) => e.id === 'lakefen-nightmarket' || e.id === 'lakefen-windisle')) expect(Math.hypot((mine?.x ?? 0) - o.x, (mine?.z ?? 0) - o.z), o.id).toBeGreaterThan(8);
    expect(gw.liveEndsFor('tinytown', CATALOG)).toMatchObject([{ id: 'tinytown-lakefen', to: 'lakefen', look: 'signpost', faces: 'west' }]);
    expect(gw.arrivalFor('lakefen-tinytown')?.areaId).toBe('tinytown');
    expect(gw.arrivalFor('tinytown-lakefen')?.areaId).toBe('lakefen');
    const lp = await import('../src/world/lakefenplan.js');
    const tp = await import('../src/world/tinytownplan.js');
    const a = ends.find((e) => e.id === 'lakefen-tinytown');
    const lx = a?.x ?? 0, lz = a?.z ?? 0;
    for (const [x, z] of [[lx, lz], [lx - 3.6, lz]]) {
      expect(x).toBeLessThanOrEqual(lp.LAKEFEN_BOUNDS.maxX);
      expect(lp.pathGap(x, z)).toBeGreaterThan(0);
      for (const c of lp.lakefenColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
      expect(lp.lakefenWaters().every((w) => !(w.x !== undefined) || Math.hypot(w.x - x, w.z - z) > w.r), 'dry').toBe(true);
    }
    const b = gw.liveEndsFor('tinytown', CATALOG)[0];
    for (const [x, z] of [[b.x, b.z], [b.x + 3.6, b.z]]) {
      expect(x).toBeGreaterThanOrEqual(tp.TINYTOWN_BOUNDS.minX);
      expect(z).toBeLessThan(tp.TINYTOWN_BOUNDS.maxZ);
      expect(tp.inWater(x, z)).toBe(false);
      for (const c of tp.tinytownColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
  });

  it('is a stop of the 3-D map joined to Lake and Fen on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(ON);
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'tinytown');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Tiny Town', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.tinytown[0] / 10, wm.LAYOUT.tinytown[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('tinytown');
    const link = m.links.find((l) => (l.a === 'lakefen' && l.b === 'tinytown') || (l.a === 'tinytown' && l.b === 'lakefen'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'lakefen' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'lakefen', dx, dz)).toBe('tinytown');
    expect(graph.stepFrom(m.graph, 'tinytown', bx, bz)).toBe('lakefen');
    expect(model.tripTo(m, graph.atNode(m.graph, 'lakefen'), 'tinytown')?.to).toBe(model.targetNode(m, 'tinytown'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'tinytown'), 'lakefen')?.to).toBe('lakefen');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'lakefen'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('tinytown');
  });

  for (const [name, search] of [['alone', alone('?tinytown=1&lakefen=1')], ['with Night Market', alone('?tinytown=1&lakefen=1&nightmarket=1')], ['with Night Market and Gull Crater Isle', alone('?tinytown=1&lakefen=1&nightmarket=1&windisle=1')], ['with the Zinc Quays', alone('?tinytown=1&lakefen=1&paris=1')]]) {
    it(`the land grid reaches the island, the pan outline holds it and the whole road stands over land (${name})`, async () => {
      const { terrain, wm } = await load(search);
      const { inside } = await import('../src/worldwalk/camera.js');
      const [x, z] = [wm.LAYOUT.tinytown[0] / 10, wm.LAYOUT.tinytown[1] / 10];
      expect(inside(terrain.PAN_LAND, x, z)).toBe(true);
      const road = wm.GATEWAYS.find((g) => g.id === 'lakefen-tinytown').road;
      for (let k = 4; k <= 40; k++) {
        const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, pz = w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10;
        expect(terrain.groundH(px, pz), `t ${t}`).toBeGreaterThan(terrain.SEA_Y);
        if (k >= 24) expect(inside(terrain.PAN_LAND, px, pz), `pan at t ${t}`).toBe(true); // (the first third is Lake and Fen's own shore, as for every causeway)
      }
    });
  }

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(ON);
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const table = draw('tinytown');
    expect(table.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(table.tris).toBeLessThan(1500);
    expect(table.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Tiny Town on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?tinytown=0, a forced value wins, off with no address bar', async () => {
    const { tinytownOn, setTinytown } = await import('../src/tinytownflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return tinytownOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?tinytown=0')).toBe(false);
      expect(at('?tinytown=1')).toBe(true);
      setTinytown(false); expect(at('?tinytown=1')).toBe(false);
      setTinytown(true); expect(at('?tinytown=0')).toBe(true);
    } finally { setTinytown(null); vi.unstubAllGlobals(); }
    expect(tinytownOn()).toBe(false);
  });
});
