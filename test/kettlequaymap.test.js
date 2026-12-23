// Kettle Quay on the maps and its way in (the map step): its own slot in the Sunlands (the first spare one, src/maplands.js), road from the Docks, icon, land, catalog row, region,
// the signposts at both ends, the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?kettlequay=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} docksWalks */
const save = (CATALOG, docksWalks) => ({
  edition: 'canon', points: 500, area: 'docks', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'docks' ? docksWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Kettle Quay on the maps: no switch (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?cenote=0&sunreed=0&hillpath=0&nightmarket=0&windisle=0&fjord=0&aurora=0'));
    expect(gw.GATEWAY_ENDS.kettlequay).toBeUndefined();
    expect((gw.GATEWAY_ENDS.docks ?? []).map((e) => e.id)).not.toContain('docks-kettlequay');
    expect(wm.LAYOUT.kettlequay).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('kettlequay');
    expect(wm.STREET_LAND.kettlequay).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('docks-kettlequay');
    expect(CATALOG.areas.kettlequay).toBeUndefined();
    expect(regions.regionOf('kettlequay')).toBeNull();
    expect(icons.STREET_ICON.kettlequay).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('kettlequay');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('kettlequay');
  });

  it('the 3-D map keeps today\'s land: the same grid and pan outline as without the island', async () => {
    await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND).toBe(t.COAST);
  });
});

describe('Kettle Quay on the maps: ?kettlequay=1', () => {
  it('takes its own free Sunlands slot in the middle of the south sea, east of Sunreed\'s causeway, clear of every place, with a land colour, an icon, a region and a road from the Docks; open after two Docks walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?kettlequay=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const [x, y] = wm.LAYOUT.kettlequay;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[7]);
    expect(lands.MAPLANDS.sunlands.ids).toEqual(['kettlequay']);
    expect(lands.landAt(x, y)).toBe('sunlands');
    const b = lands.MAPLANDS.sunlands.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(x + 84).toBeLessThanOrEqual(b.x + b.w);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'kettlequay' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.kettlequay).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.kettlequay).toBeTruthy();
    expect(CATALOG.areas.kettlequay).toMatchObject({ name: 'Kettle Quay', price: 0, flag: 'kettlequay' });
    expect(regions.regionOf('kettlequay')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'docks-kettlequay')).toMatchObject({ from: 'docks', to: 'kettlequay' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'kettlequay');
    expect(open).toMatchObject({ kind: 'street', name: 'Kettle Quay', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="kettlequay"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'kettlequay');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Rock Canyon, the Seaside, the Docks) and of Sunreed\'s causeway', async () => {
    const { wm } = await load(alone('?kettlequay=1&canyon=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const road = wm.GATEWAYS.find((g) => g.id === 'docks-kettlequay')?.road ?? [];
    expect(Math.hypot(road[0][0] - wm.LAYOUT.docks[0], road[0][1] - wm.LAYOUT.docks[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(road[3][0] - wm.LAYOUT.kettlequay[0], road[3][1] - wm.LAYOUT.kettlequay[1])).toBeCloseTo(wm.PLACE_R, -1);
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    const sunreed = (await load(alone('?sunreed=1&kettlequay=1'))).wm.GATEWAYS.find((g) => g.id === 'docks-sunreed')?.road ?? [];
    const bz = (/** @type {number[][]} */ rd, /** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * rd[0][i] + 3 * u * u * t * rd[1][i] + 3 * u * t * t * rd[2][i] + t ** 3 * rd[3][i]); };
    for (let t = 0.1; t <= 1; t += 0.05) for (let q = 0; q <= 1; q += 0.02) expect(Math.hypot(bz(road, t)[0] - bz(sunreed, q)[0], bz(road, t)[1] - bz(sunreed, q)[1]), `Sunreed\'s causeway at ${t.toFixed(2)}`).toBeGreaterThan(t < 0.15 ? 40 : 60);
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['seaside', 'market', 'canyon', 'crystal', 'house']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('the Docks have a named signpost to it (beside Rock Canyon\'s, in one list), the quay a way back, both live, each on open ground inside its bounds and reachable on foot', async () => {
    const { gw, CATALOG } = await load(alone('?kettlequay=1&canyon=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    expect(gw.liveEndsFor('docks', CATALOG).find((e) => e.id === 'docks-kettlequay')).toMatchObject({ to: 'kettlequay', look: 'signpost', sign: true, faces: 'south' });
    expect(gw.liveEndsFor('docks', CATALOG).map((e) => e.id).sort()).toEqual(['docks-canyon', 'docks-kettlequay', 'docks-seaside', 'docks-town']);
    expect(gw.liveEndsFor('kettlequay', CATALOG)).toMatchObject([{ id: 'kettlequay-docks', to: 'docks', look: 'signpost', x: 48, z: 29, faces: 'east' }]);
    expect(gw.arrivalFor('docks-kettlequay')?.areaId).toBe('kettlequay');
    expect(gw.arrivalFor('kettlequay-docks')?.areaId).toBe('docks');
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }) });
    const THREE = await import('three');
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const docks = await import('../src/world/docks.js');
    const kq = await import('../src/world/kettlequay.js');
    const kp = await import('../src/world/kettlequayplan.js');
    await (await import('../src/world/kettlequaystages.js')).loadKettlequayStages?.();
    for (const [id, mod, spawn] of /** @type {const} */ ([['docks', docks, docks.SPAWN], ['kettlequay', kq, kp.KETTLEQUAY_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id).find((/** @type {{ id: string }} */ x) => x.id === (id === 'docks' ? 'docks-kettlequay' : 'kettlequay-docks'));
      const [px, pz] = e.faces === 'west' || e.faces === 'east' ? [0, gw.GATE_HALF] : [gw.GATE_HALF, 0];
      for (const q of [[e.x, e.z], [e.x - px, e.z - pz], [e.x + px, e.z + pz]]) {
        for (const c of area.colliders) expect(Math.hypot(q[0] - c.x, q[1] - c.z) - c.r, `${e.id} post vs collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(0.5);
      }
      for (const t of [...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? [])]) expect(Math.hypot(e.x - t.x, e.z - t.z), `${e.id} vs (${t.x}, ${t.z})`).toBeGreaterThanOrEqual(3);
      let spots = 0;
      for (let dx = -gw.GATE_REACH; dx <= gw.GATE_REACH; dx += 0.2) for (let dz = -gw.GATE_REACH; dz <= gw.GATE_REACH; dz += 0.2) {
        const x = e.x + dx, z = e.z + dz;
        if (Math.hypot(dx, dz) <= gw.GATE_REACH - 0.05 && isWalkableAt(area, x, z) && fl.reaches(x, z)) spots++;
      }
      expect(spots, `${e.id}: walkable spots in reach`).toBeGreaterThan(0);
      const arrive = gw.arrivalFor(e.twin);
      expect(arrive && isWalkableAt(area, arrive.x, arrive.z) && fl.reaches(arrive.x, arrive.z), `${e.twin} lands on reachable ground`).toBe(true);
    }
  });

  it('is gone with the switch: no signpost, no way back', async () => {
    const { gw, CATALOG } = await load(alone('?canyon=1&sunreed=0&hillpath=0'));
    expect(gw.liveEndsFor('docks', CATALOG).map((e) => e.id).sort()).toEqual(['docks-canyon', 'docks-seaside', 'docks-town']);
  });

  it('is a stop of the 3-D map joined to the Docks; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?kettlequay=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'kettlequay');
    const sav = m.stops.find((s) => s.id === 'docks');
    if (!stop || !sav) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Kettle Quay', open: true });
    expect(m.blocked).not.toContain('kettlequay');
    const link = m.links.find((l) => (l.a === 'docks' && l.b === 'kettlequay') || (l.a === 'kettlequay' && l.b === 'docks'));
    expect(link).toBeTruthy();
    // the stick follows the road's own heading out of each end (what a player sees)
    const pts = link?.a === 'docks' ? link.pts : [...(link?.pts ?? [])].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'docks', dx, dz)).toBe('kettlequay');
    expect(graph.stepFrom(m.graph, 'kettlequay', bx, bz)).toBe('docks');
    expect(model.tripTo(m, graph.atNode(m.graph, 'docks'), 'kettlequay')?.to).toBe(model.targetNode(m, 'kettlequay'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'kettlequay'), 'docks')?.to).toBe('docks');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'docks'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('kettlequay');
  });

  it('the 3-D land reaches the island: the grid is longer, the pan outline has a spur south, the island stands above the sea and so does the causeway', async () => {
    const { wm } = await load(alone('?kettlequay=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND.length).toBe(t.COAST.length + 3);
    const [cx, cz] = [wm.LAYOUT.kettlequay[0] * 0.1, wm.LAYOUT.kettlequay[1] * 0.1];
    expect(t.groundH(cx, cz)).toBeGreaterThan(t.SEA_Y + 0.5);
    const road = wm.GATEWAYS.find((g) => g.id === 'docks-kettlequay')?.road ?? [];
    const bez = (/** @type {number} */ f) => { const u = 1 - f; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * f * road[1][i] + 3 * u * f * f * road[2][i] + f ** 3 * road[3][i]); };
    for (const f of [0.25, 0.4, 0.55, 0.7, 0.85]) {
      const p = bez(f);
      expect(t.groundH(p[0] * 0.1, p[1] * 0.1), `the road at ${f}`).toBeGreaterThan(t.SEA_Y);
    }
  });

  it('with Cenote Pueblo\'s and the East Sea islands on too, the island, its causeway and the other islands all still stand above the sea', async () => {
    const { wm } = await load(alone('?kettlequay=1&cenote=1&nightmarket=1&windisle=1&aurora=0&fjord=0&sunreed=0&hillpath=0'));
    const t = await import('../src/worldwalk/terrain.js');
    for (const id of ['kettlequay', 'cenote', 'nightmarket', 'windisle']) expect(t.groundH(wm.LAYOUT[id][0] * 0.1, wm.LAYOUT[id][1] * 0.1), id).toBeGreaterThan(t.SEA_Y + 0.5);
    expect(t.PAN_LAND.some((p) => p[0] === 58 && p[1] === 150)).toBe(true);
  });

  it('shares the south sea with Sunreed (both switches, Sunreed\'s rectangle holds both islands) and with Cenote Pueblo (both switches): one pan outline holds each island, each above the sea, the islands apart, and both roads stand over land', async () => {
    const { inside } = await import('../src/worldwalk/camera.js');
    for (const [others, ids] of /** @type {const} */ ([['sunreed=1&cenote=0&piratecove=0', ['kettlequay', 'sunreed']], ['sunreed=0&cenote=1&piratecove=0', ['kettlequay', 'cenote']], ['sunreed=1&cenote=1&piratecove=0', ['kettlequay', 'sunreed', 'cenote']]])) {
      const { terrain, wm } = await load(`?kettlequay=1&${others}&aurora=0&fjord=0&nightmarket=0&windisle=0`);
      for (const id of ids) {
        const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
        expect(inside(terrain.PAN_LAND, x, z), `${others} ${id}`).toBe(true);
        expect(terrain.groundH(x, z), `${others} ${id}`).toBeGreaterThan(terrain.SEA_Y + 0.5);
      }
      const k = wm.LAYOUT.kettlequay;
      for (const id of ids.slice(1)) expect(Math.hypot(k[0] - wm.LAYOUT[id][0], k[1] - wm.LAYOUT[id][1]), id).toBeGreaterThan(300);
      for (const id of ['docks-kettlequay', ...(others.includes('sunreed=1') ? ['docks-sunreed'] : []), ...(others.includes('cenote=1') ? ['seaside-cenote'] : [])]) {
        const road = wm.GATEWAYS.find((/** @type {{ id: string }} */ g) => g.id === id).road;
        for (let q = 4; q <= 40; q++) {
          const t = q / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          const px = w.reduce((a, wk, i) => a + wk * road[i][0], 0) / 10, pz = w.reduce((a, wk, i) => a + wk * road[i][1], 0) / 10;
          expect(terrain.groundH(px, pz), `${others} ${id} t ${t}`).toBeGreaterThan(terrain.SEA_Y);
        }
      }
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?kettlequay=1&aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const v = draw('kettlequay');
    expect(v.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(v.tris).toBeLessThan(1500);
    expect(v.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Kettle Quay: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?kettlequay=0, a forced value wins, off with no address bar', async () => {
    const { kettlequayOn, setKettlequay } = await import('../src/kettlequayflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return kettlequayOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?kettlequay=0')).toBe(false);
      expect(at('?kettlequay=1')).toBe(true);
      setKettlequay(false); expect(at('?kettlequay=1')).toBe(false);
      setKettlequay(true); expect(at('?kettlequay=0')).toBe(true);
    } finally { setKettlequay(null); vi.unstubAllGlobals(); }
    expect(kettlequayOn()).toBe(false);
  });
});
