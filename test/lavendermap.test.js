// Lavender Valley on the maps and its way in (the map step): its spare Wilds slot, road, icon, land, catalog row, region, Granite Valley's west signpost and the valley's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?lavender=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} graniteWalks */
const save = (CATALOG, graniteWalks) => ({
  edition: 'canon', points: 500, area: 'granite', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'granite' ? graniteWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Lavender Valley on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid is the old size', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands, terrain } = await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0&granite=1')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone: off here, so only the valley's absence is judged)
    expect(gw.GATEWAY_ENDS.lavender).toBeUndefined();
    expect((gw.GATEWAY_ENDS.granite ?? []).map((e) => e.id)).toEqual(['granite-river']);
    expect(wm.LAYOUT.lavender).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('lavender');
    expect(wm.STREET_LAND.lavender).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('granite-lavender');
    expect(CATALOG.areas.lavender).toBeUndefined();
    expect(regions.regionOf('lavender')).toBeNull();
    expect(icons.STREET_ICON.lavender).toBeUndefined();
    expect(lands.MAPLANDS.wilds.ids).toEqual([]);
    expect(terrain.PAN_LAND).toBe(terrain.COAST);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('lavender');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('lavender');
  });
});

describe('Lavender Valley on the maps: ?lavender=1', () => {
  it('takes the Wilds\' reserved Lavender Valley slot, clear of every place, with a land colour, an icon, a region and a road from Granite Valley; open after two Granite walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?lavender=1&hillpath=0&granite=1'));
    const [x, y] = wm.LAYOUT.lavender;
    expect([x, y]).toEqual(lands.MAPLANDS.wilds.slots[4]);
    expect(lands.MAPLANDS.wilds.ids).toEqual(['lavender']);
    const b = lands.MAPLANDS.wilds.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'lavender' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.lavender).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.lavender).toBeTruthy();
    expect(CATALOG.areas.lavender).toMatchObject({ name: 'Lavender Valley', price: 0, flag: 'lavender' });
    expect(regions.regionOf('lavender')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'granite-lavender')).toMatchObject({ from: 'granite', to: 'lavender' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'lavender');
    expect(open).toMatchObject({ kind: 'street', name: 'Lavender Valley', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="lavender"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'lavender');
    expect(shut?.locked).toBe(true);
  });

  it('Granite Valley has a named signpost to it (beside the River\'s way back), the valley a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?lavender=1&hillpath=0&granite=1'));
    expect(gw.liveEndsFor('granite', CATALOG).map((e) => e.id).sort()).toEqual(['granite-lavender', 'granite-river']);
    expect(gw.liveEndsFor('granite', CATALOG).find((e) => e.id === 'granite-lavender')).toMatchObject({ to: 'lavender', look: 'signpost', sign: true, x: -53.4, z: -14, faces: 'west' });
    expect(gw.liveEndsFor('lavender', CATALOG)).toMatchObject([{ id: 'lavender-granite', to: 'granite', look: 'signpost', x: 47.5, z: 30, faces: 'east' }]);
    expect(gw.arrivalFor('granite-lavender')?.areaId).toBe('lavender');
    expect(gw.arrivalFor('lavender-granite')?.areaId).toBe('granite');
    const gp = await import('../src/world/graniteplan.js');
    for (const [x, z] of [[-53.4, -14], [-49.8, -14]]) {
      expect(x).toBeGreaterThanOrEqual(gp.GRANITE_BOUNDS.minX);
      expect(gp.riverGap(x, z)).toBeGreaterThan(1);
      expect(gp.GRANITE_GROUND.y(x, z)).toBe(0);
      for (const c of gp.graniteColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
    const lp = await import('../src/world/lavenderplan.js');
    for (const [x, z] of [[47.5, 30], [43.9, 30]]) {
      expect(x).toBeLessThan(lp.LAVENDER_BOUNDS.maxX);
      expect(lp.inWater(x, z)).toBe(false);
      expect(lp.pathGap(x, z)).toBeGreaterThan(1); // (a signpost never stands on the cart track)
      for (const c of lp.lavenderColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.4);
    }
  });

  it('is a stop of the 3-D map joined to Granite Valley on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone('?lavender=1&hillpath=0&granite=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'lavender');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Lavender Valley', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.lavender[0] / 10, wm.LAYOUT.lavender[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('lavender');
    const link = m.links.find((l) => (l.a === 'granite' && l.b === 'lavender') || (l.a === 'lavender' && l.b === 'granite'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'granite' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'granite', dx, dz)).toBe('lavender');
    expect(graph.stepFrom(m.graph, 'lavender', bx, bz)).toBe('granite');
    expect(model.tripTo(m, graph.atNode(m.graph, 'granite'), 'lavender')?.to).toBe(model.targetNode(m, 'lavender'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'lavender'), 'granite')?.to).toBe('granite');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'granite'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('lavender');
  });

  it('the land grid reaches the west island and the pan outline has its spur; the whole road stands over land', async () => {
    const { terrain, wm } = await load(alone('?lavender=1&hillpath=0&granite=1'));
    expect(terrain.PAN_LAND.some((p) => p[0] <= -44)).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'granite-lavender').road;
    for (let k = 4; k <= 40; k++) {
      const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, pz = w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10;
      expect(terrain.groundH(px, pz), `t ${t}`).toBeGreaterThan(terrain.SEA_Y);
    }
  });

  it('shares the west shore with The Long Hill (both switches): one pan outline holds both islands, each above the sea, and both roads stand over land', async () => {
    const { terrain, wm } = await load(alone('?lavender=1&hillpath=1&granite=1'));
    const { inside } = await import('../src/worldwalk/camera.js');
    for (const id of ['lavender', 'hillpath']) {
      const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
      expect(inside(terrain.PAN_LAND, x, z), id).toBe(true);
      expect(terrain.groundH(x, z), id).toBeGreaterThan(terrain.SEA_Y + 0.5);
    }
    for (const id of ['granite-lavender', 'hollow-hillpath']) {
      const road = wm.GATEWAYS.find((g) => g.id === id).road;
      for (let k = 4; k <= 40; k++) {
        const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, pz = w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10;
        expect(terrain.groundH(px, pz), `${id} t ${t}`).toBeGreaterThan(terrain.SEA_Y);
      }
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?lavender=1&hillpath=0&granite=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const valley = draw('lavender');
    expect(valley.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(valley.tris).toBeLessThan(1500);
    expect(valley.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Lavender Valley on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?lavender=0, a forced value wins, off with no address bar', async () => {
    const { lavenderOn, setLavender } = await import('../src/lavenderflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return lavenderOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?lavender=0')).toBe(false);
      expect(at('?lavender=1')).toBe(true);
      setLavender(false); expect(at('?lavender=1')).toBe(false);
      setLavender(true); expect(at('?lavender=0')).toBe(true);
    } finally { setLavender(null); vi.unstubAllGlobals(); }
    expect(lavenderOn()).toBe(false);
  });
});
