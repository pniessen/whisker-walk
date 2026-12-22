// Cenote Pueblo on the maps and its way in (the map step): its own slot in the Sunlands, road, icon, land, catalog row, region, the Seaside's signpost and the village's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?cenote=0 is in the address (the tables spread them in at load),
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
  return { gw, wm, CATALOG, regions, icons, model, graph, lands };
}

/** @param {Record<string, any>} CATALOG @param {number} seaWalks */
const save = (CATALOG, seaWalks) => ({
  edition: 'canon', points: 500, area: 'seaside', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'seaside' ? seaWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Cenote Pueblo on the maps: ?cenote=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?cenote=0&sunreed=0&hillpath=0'));
    expect(gw.GATEWAY_ENDS.cenote).toBeUndefined();
    expect((gw.GATEWAY_ENDS.seaside ?? []).map((e) => e.id)).not.toContain('seaside-cenote');
    expect(wm.LAYOUT.cenote).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('cenote');
    expect(wm.STREET_LAND.cenote).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('seaside-cenote');
    expect(CATALOG.areas.cenote).toBeUndefined();
    expect(regions.regionOf('cenote')).toBeNull();
    expect(icons.STREET_ICON.cenote).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(lands.landAt(1200, 1280)).toBe('sunlands'); // (the slot stays on the frame either way)
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('cenote');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('cenote');
  });
});

describe('Cenote Pueblo on the maps: ?cenote=1', () => {
  it('takes the last Sunlands slot, clear of every place, with a land colour, an icon, a region and a road from the Seaside; open after two Seaside walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?cenote=1&wattle=1&sunreed=0&hillpath=0'));
    const [x, y] = wm.LAYOUT.cenote;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[5]);
    expect(lands.MAPLANDS.sunlands.ids).toEqual(['cenote']);
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'cenote' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.cenote).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.cenote).toBeTruthy();
    expect(CATALOG.areas.cenote).toMatchObject({ name: 'Cenote Pueblo', price: 0, flag: 'cenote' });
    expect(regions.regionOf('cenote')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'seaside-cenote')).toMatchObject({ from: 'seaside', to: 'cenote' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'cenote');
    expect(open).toMatchObject({ kind: 'street', name: 'Cenote Pueblo', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="cenote"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'cenote');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Wattle Creek, Seaside, Reef, Lake and Fen)', async () => {
    const { wm } = await load(alone('?cenote=1&wattle=1'));
    const road = wm.GATEWAYS.find((g) => g.id === 'seaside-cenote')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['wattle', 'reef', 'lakefen', 'savanna']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('the Seaside has a named signpost to it, the village a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?cenote=1'));
    expect(gw.liveEndsFor('seaside', CATALOG).find((e) => e.id === 'seaside-cenote')).toMatchObject({ to: 'cenote', look: 'signpost', sign: true, x: -4, z: 45, faces: 'south' });
    expect(gw.liveEndsFor('cenote', CATALOG)).toMatchObject([{ id: 'cenote-seaside', to: 'seaside', look: 'signpost', x: -4, z: 27, faces: 'south' }]);
    expect(gw.arrivalFor('seaside-cenote')?.areaId).toBe('cenote');
    expect(gw.arrivalFor('cenote-seaside')?.areaId).toBe('seaside');
    // the Seaside's bounds run to z 48 and x -45..36; the signpost keeps 14 m from the Docks' promenade end (10, 45)
    expect(45).toBeLessThan(48);
    expect(Math.hypot(-4 - 10, 0)).toBeGreaterThan(10);
    const cp = await import('../src/world/cenoteplan.js');
    const cc = await import('../src/world/cenotepuebloplan.js');
    for (const [x, z] of [[-4, 27], [-4, 23.4]]) {
      expect(x).toBeGreaterThan(cp.CENOTE_BOUNDS.minX);
      expect(z).toBeLessThan(cp.CENOTE_BOUNDS.maxZ);
      expect(cc.inWater(x, z)).toBe(false);
      expect(cc.pathGap(x, z)).toBeGreaterThan(1); // (a signpost never stands on a path)
      for (const c of cc.cenotePuebloColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
    const land = gw.arrivalFor('seaside-cenote');
    expect(land).toMatchObject({ x: -4, z: 23.4 });
  });

  it('the cenote signposts are in no list without the switch, and the live list drops them', async () => {
    const off = await load(alone('?cenote=0&sunreed=0&hillpath=0'));
    expect(off.gw.liveEndsFor('seaside', off.CATALOG).map((e) => e.id)).toEqual(['seaside-docks', 'seaside-lighthouse']);
  });

  it('is a stop of the 3-D map joined to the Seaside; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?cenote=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'cenote');
    const sea = m.stops.find((s) => s.id === 'seaside');
    if (!stop || !sea) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Cenote Pueblo', open: true });
    expect(m.blocked).not.toContain('cenote');
    const link = m.links.find((l) => (l.a === 'seaside' && l.b === 'cenote') || (l.a === 'cenote' && l.b === 'seaside'));
    if (!link) throw new Error('no link');
    // the stick follows the road's own heading out of each end (what a player sees)
    const pts = link.a === 'seaside' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'seaside', dx, dz)).toBe('cenote');
    expect(graph.stepFrom(m.graph, 'cenote', bx, bz)).toBe('seaside');
    expect(model.tripTo(m, graph.atNode(m.graph, 'seaside'), 'cenote')?.to).toBe(model.targetNode(m, 'cenote'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'cenote'), 'seaside')?.to).toBe('seaside');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'seaside'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('cenote');
  });

  it('the 3-D land reaches the island: ground under the village, its causeway, and the pan outline with a spur; without the switch, none', async () => {
    await load(alone('?cenote=1&aurora=0&nightmarket=0&windisle=0&sunreed=0&hillpath=0'));
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.groundH(120, 128)).toBeGreaterThan(0.3); // (the island lifts the village out of the sea)
    expect(t.groundH(120, 148)).toBeLessThan(0.3);
    expect(t.PAN_LAND.length).toBeGreaterThan(t.COAST.length);
    await load(alone('?cenote=0&aurora=0&nightmarket=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Night Market's spur is on by default too; Aurora's own spur is on for everyone now: switch it off so only the cenote's is judged)
    const off = await import('../src/worldwalk/terrain.js');
    expect(off.groundH(120, 128)).toBeLessThan(0.3);
    expect(off.PAN_LAND).toBe(off.COAST);
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?cenote=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const village = draw('cenote');
    expect(village.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(village.tris).toBeLessThan(1500);
    expect(village.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Cenote Pueblo on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?cenote=0, a forced value wins, off with no address bar', async () => {
    const { cenoteOn, setCenote } = await import('../src/cenoteflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return cenoteOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?cenote=0')).toBe(false);
      expect(at('?cenote=1')).toBe(true);
      setCenote(false); expect(at('?cenote=1')).toBe(false);
      setCenote(true); expect(at('?cenote=0')).toBe(true);
    } finally { setCenote(null); vi.unstubAllGlobals(); }
    expect(cenoteOn()).toBe(false);
  });
});
