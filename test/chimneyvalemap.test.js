// Chimney Valley on the maps and its way in (the map step): its own slot in the Sunlands (a free position at the Sunlands' east end, src/maplands.js), road from the Seaside, icon, land, catalog row, region,
// the signposts at both ends, the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?chimneyvale=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} seasideWalks */
const save = (CATALOG, seasideWalks) => ({
  edition: 'canon', points: 500, area: 'seaside', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'seaside' ? seasideWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Chimney Valley on the maps: no switch (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?cenote=0&sunreed=0&hillpath=0')); // (Cenote Pueblo and Sunreed are on for everyone: off here so the Sunlands hold no island)
    expect(gw.GATEWAY_ENDS.chimneyvale).toBeUndefined();
    expect((gw.GATEWAY_ENDS.seaside ?? []).map((e) => e.id)).not.toContain('seaside-chimneyvale');
    expect(wm.LAYOUT.chimneyvale).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('chimneyvale');
    expect(wm.STREET_LAND.chimneyvale).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('seaside-chimneyvale');
    expect(CATALOG.areas.chimneyvale).toBeUndefined();
    expect(regions.regionOf('chimneyvale')).toBeNull();
    expect(icons.STREET_ICON.chimneyvale).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('chimneyvale');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('chimneyvale');
  });

  it('the 3-D map keeps today\'s land: the same grid and pan outline as without the island', async () => {
    await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone since main; off here so the pan outline is the coast's alone)
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND).toBe(t.COAST);
  });
});

describe('Chimney Valley on the maps: ?chimneyvale=1', () => {
  it('takes the Sunlands\' extra slot, clear of every place, with a land colour, an icon, a region and a road from the Seaside; open after two Seaside walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?chimneyvale=1&cenote=0&sunreed=0&hillpath=0')); // (Cenote Pueblo and Sunreed are on for everyone: off here so the Sunlands hold Chimney Valley alone)
    const [x, y] = wm.LAYOUT.chimneyvale;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[6]);
    expect(lands.MAPLANDS.sunlands.ids).toEqual(['chimneyvale']);
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'chimneyvale' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.chimneyvale).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.chimneyvale).toBeTruthy();
    expect(CATALOG.areas.chimneyvale).toMatchObject({ name: 'Chimney Valley', price: 0, flag: 'chimneyvale' });
    expect(regions.regionOf('chimneyvale')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'seaside-chimneyvale')).toMatchObject({ from: 'seaside', to: 'chimneyvale' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'chimneyvale');
    expect(open).toMatchObject({ kind: 'street', name: 'Chimney Valley', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="chimneyvale"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'chimneyvale');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (the Reef, the Lighthouse, the Docks, Cenote Pueblo)', async () => {
    const { wm } = await load(alone('?chimneyvale=1&cenote=1'));
    const road = wm.GATEWAYS.find((g) => g.id === 'seaside-chimneyvale')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['reef', 'lighthouse', 'docks', 'cenote']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
    const cenote = wm.GATEWAYS.find((g) => g.id === 'seaside-cenote')?.road ?? [];
    for (const [x, y] of road) for (const [cx, cy] of cenote) expect(Math.hypot(x - cx, y - cy)).toBeGreaterThan(60); // (the two roads out of the Seaside do not run together)
  });

  it('the Seaside has a named signpost to it (beside Cenote Pueblo\'s, in one list), the valley a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?chimneyvale=1&cenote=1'));
    const ends = gw.liveEndsFor('seaside', CATALOG);
    expect(ends.find((e) => e.id === 'seaside-chimneyvale')).toMatchObject({ to: 'chimneyvale', look: 'signpost', sign: true, x: -14, z: 45, faces: 'south' });
    expect(ends.map((e) => e.id).sort()).toEqual(['seaside-cenote', 'seaside-chimneyvale', 'seaside-docks', 'seaside-lighthouse']);
    for (const e of ends) if (e.id !== 'seaside-chimneyvale') expect(Math.hypot(e.x - -14, e.z - 45), e.id).toBeGreaterThan(8);
    expect(gw.liveEndsFor('chimneyvale', CATALOG)).toMatchObject([{ id: 'chimneyvale-seaside', to: 'seaside', look: 'signpost', x: -40, z: 38.4, faces: 'south' }]);
    expect(gw.arrivalFor('seaside-chimneyvale')?.areaId).toBe('chimneyvale');
    expect(gw.arrivalFor('chimneyvale-seaside')?.areaId).toBe('seaside');
    const cp = await import('../src/world/chimneyvaleplan.js');
    expect(38.4).toBeLessThan(cp.CHIMNEYVALE_BOUNDS.maxZ);
    for (const [x, z] of [[-40, 38.4], [-40, 34.8]]) {
      expect(x).toBeGreaterThan(cp.CHIMNEYVALE_BOUNDS.minX);
      for (const c of cp.cappadociaValleyColliders()) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan(c.r + 1.5);
    }
  });

  it('is gone with the switch: no signpost, no way back', async () => {
    const { gw, CATALOG } = await load(alone('?cenote=1'));
    expect(gw.liveEndsFor('seaside', CATALOG).map((e) => e.id).sort()).toEqual(['seaside-cenote', 'seaside-docks', 'seaside-lighthouse']);
  });

  it('is a stop of the 3-D map joined to the Seaside; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?chimneyvale=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'chimneyvale');
    const sav = m.stops.find((s) => s.id === 'seaside');
    if (!stop || !sav) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Chimney Valley', open: true });
    expect(m.blocked).not.toContain('chimneyvale');
    const link = m.links.find((l) => (l.a === 'seaside' && l.b === 'chimneyvale') || (l.a === 'chimneyvale' && l.b === 'seaside'));
    expect(link).toBeTruthy();
    // the stick follows the road's own heading out of each end (what a player sees)
    const pts = link?.a === 'seaside' ? link.pts : [...(link?.pts ?? [])].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'seaside', dx, dz)).toBe('chimneyvale');
    expect(graph.stepFrom(m.graph, 'chimneyvale', bx, bz)).toBe('seaside');
    expect(model.tripTo(m, graph.atNode(m.graph, 'seaside'), 'chimneyvale')?.to).toBe(model.targetNode(m, 'chimneyvale'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'chimneyvale'), 'seaside')?.to).toBe('seaside');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'seaside'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('chimneyvale');
  });

  it('the 3-D land reaches the island: the grid is longer, the pan outline has a spur south, the island stands above the sea and so does the causeway', async () => {
    const { wm } = await load(alone('?chimneyvale=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone: off here so the spur is Chimney Valley's alone)
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND.length).toBe(t.COAST.length + 4);
    const [cx, cz] = [wm.LAYOUT.chimneyvale[0] * 0.1, wm.LAYOUT.chimneyvale[1] * 0.1];
    expect(t.groundH(cx, cz)).toBeGreaterThan(t.SEA_Y + 0.5);
    const road = wm.GATEWAYS.find((g) => g.id === 'seaside-chimneyvale')?.road ?? [];
    for (const f of [0.55, 0.7, 0.85]) {
      const i = Math.floor(f * (road.length - 1)), p = road[i];
      expect(t.groundH(p[0] * 0.1, p[1] * 0.1), `the road at ${f}`).toBeGreaterThan(t.SEA_Y);
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?chimneyvale=1'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const v = draw('chimneyvale');
    expect(v.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(v.tris).toBeLessThan(1500);
    expect(v.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Chimney Valley on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?chimneyvale=0, a forced value wins, off with no address bar', async () => {
    const { chimneyvaleOn, setChimneyvale } = await import('../src/chimneyvaleflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return chimneyvaleOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?chimneyvale=0')).toBe(false);
      expect(at('?chimneyvale=1')).toBe(true);
      setChimneyvale(false); expect(at('?chimneyvale=1')).toBe(false);
      setChimneyvale(true); expect(at('?chimneyvale=0')).toBe(true);
    } finally { setChimneyvale(null); vi.unstubAllGlobals(); }
    expect(chimneyvaleOn()).toBe(false);
  });
});
