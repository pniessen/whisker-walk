// Sunreed on the maps and its way in (the map step): its own sea slot in the Sunlands, road, icon, land, catalog row, region, the Docks' signpost and the village's own,
// the 3-D map's stop, landmark and way (stick, pad and tap). All exist only with ?sunreed=1 in the address (the tables spread them in at load),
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
  edition: 'canon', points: 500, area: 'docks', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'docks' ? seaWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Sunreed on the maps: ?sunreed=0 (switched off, nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model', async () => {
    const { gw, wm, CATALOG, regions, icons, model, lands } = await load(alone('?cenote=0&sunreed=0&hillpath=0'));
    expect(gw.GATEWAY_ENDS.sunreed).toBeUndefined();
    expect((gw.GATEWAY_ENDS.docks ?? []).map((e) => e.id)).not.toContain('docks-sunreed');
    expect(wm.LAYOUT.sunreed).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('sunreed');
    expect(wm.STREET_LAND.sunreed).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('docks-sunreed');
    expect(CATALOG.areas.sunreed).toBeUndefined();
    expect(regions.regionOf('sunreed')).toBeNull();
    expect(icons.STREET_ICON.sunreed).toBeUndefined();
    expect(lands.MAPLANDS.sunlands.ids).toEqual([]);
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('sunreed');
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('sunreed');
  });
});

describe('Sunreed on the maps: ?sunreed=1', () => {
  it('takes the Sunlands\' first spare slot, clear of every place, with a land colour, an icon, a region and a road from the Docks; open after two Docks walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone('?sunreed=1&canallock=0&cenote=0'));
    const [x, y] = wm.LAYOUT.sunreed;
    expect([x, y]).toEqual(lands.MAPLANDS.sunlands.slots[4]);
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
    expect(wm.GATEWAYS.find((g) => g.id === 'docks-sunreed')).toMatchObject({ from: 'docks', to: 'sunreed' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'sunreed');
    expect(open).toMatchObject({ kind: 'street', name: 'Sunreed', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="sunreed"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'sunreed');
    expect(shut?.locked).toBe(true);
  });

  it('the road keeps clear of the places it passes (Wattle Creek, Rock Canyon, the Docks)', async () => {
    const { wm } = await load(alone('?sunreed=1&wattle=1&cenote=0'));
    const road = wm.GATEWAYS.find((g) => g.id === 'docks-sunreed')?.road ?? [];
    const bez = (/** @type {number} */ t) => { const u = 1 - t; return [0, 1].map((i) => u ** 3 * road[0][i] + 3 * u * u * t * road[1][i] + 3 * u * t * t * road[2][i] + t ** 3 * road[3][i]); };
    for (let t = 0.1; t < 0.9; t += 0.05) {
      const [px, py] = bez(t);
      for (const id of ['wattle', 'savanna', 'canyon']) if (wm.LAYOUT[id]) expect(Math.hypot(px - wm.LAYOUT[id][0], py - wm.LAYOUT[id][1]), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(84);
    }
  });

  it('the Docks has a named signpost to it, the village a way back, both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone('?sunreed=1&cenote=0'));
    expect(gw.liveEndsFor('docks', CATALOG).find((e) => e.id === 'docks-sunreed')).toMatchObject({ to: 'sunreed', look: 'signpost', sign: true, x: -35.5, z: 18, faces: 'west' });
    expect(gw.liveEndsFor('sunreed', CATALOG)).toMatchObject([{ id: 'sunreed-docks', to: 'docks', look: 'signpost', x: -40.5, z: 20, faces: 'west' }]);
    expect(gw.arrivalFor('docks-sunreed')?.areaId).toBe('sunreed');
    expect(gw.arrivalFor('sunreed-docks')?.areaId).toBe('docks');
    const sp = await import('../src/world/sunreedplan.js');
    for (const [x, z] of [[-40.5, 20], [-36.9, 20]]) {
      expect(x).toBeGreaterThan(sp.SUNREED_BOUNDS.minX);
      expect(z).toBeGreaterThan(sp.SUNREED_BOUNDS.minZ);
      expect(z).toBeLessThan(sp.SUNREED_BOUNDS.maxZ);
    }
  });

  it('the Docks signpost stands on ground she can reach, clear of the colliders and props, 12 m from the canyon\'s', async () => {
    const { gw } = await load(alone('?sunreed=1&canyon=1&cenote=0'));
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
    });
    const THREE = await import('three');
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const docks = await import('../src/world/docks.js');
    setGrow(false);
    const area = docks.build(new THREE.Scene(), { gateEnds: gw.endsFor('docks') });
    const fl = floodFrom(area, docks.SPAWN, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
    const e = gw.endsFor('docks').find((/** @type {{ id: string }} */ x) => x.id === 'docks-sunreed');
    for (const p of [[e.x, e.z], [e.x, e.z - gw.GATE_HALF], [e.x, e.z + gw.GATE_HALF]]) {
      for (const c of area.colliders) expect(Math.hypot(p[0] - c.x, p[1] - c.z) - c.r, `post vs collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(0.5);
    }
    for (const t of [...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? [])]) expect(Math.hypot(e.x - t.x, e.z - t.z), `vs (${t.x}, ${t.z})`).toBeGreaterThanOrEqual(3);
    let spots = 0;
    for (let dx = -gw.GATE_REACH; dx <= gw.GATE_REACH; dx += 0.2) for (let dz = -gw.GATE_REACH; dz <= gw.GATE_REACH; dz += 0.2) {
      if (Math.hypot(dx, dz) <= gw.GATE_REACH - 0.05 && isWalkableAt(area, e.x + dx, e.z + dz) && fl.reaches(e.x + dx, e.z + dz)) spots++;
    }
    expect(spots).toBeGreaterThan(0);
    const arrive = gw.arrivalFor('sunreed-docks');
    expect(arrive && isWalkableAt(area, arrive.x, arrive.z) && fl.reaches(arrive.x, arrive.z)).toBe(true);
  }, 120000);

  it('is a stop of the 3-D map joined to the Docks; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?sunreed=1&canallock=0&cenote=0'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'sunreed');
    const sea = m.stops.find((s) => s.id === 'docks');
    if (!stop || !sea) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Sunreed', open: true });
    expect(m.blocked).not.toContain('sunreed');
    const link = m.links.find((l) => (l.a === 'docks' && l.b === 'sunreed') || (l.a === 'sunreed' && l.b === 'docks'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'docks' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'docks', dx, dz)).toBe('sunreed');
    expect(graph.stepFrom(m.graph, 'sunreed', bx, bz)).toBe('docks');
    expect(model.tripTo(m, graph.atNode(m.graph, 'docks'), 'sunreed')?.to).toBe(model.targetNode(m, 'sunreed'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'sunreed'), 'docks')?.to).toBe('docks');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'docks'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('sunreed');
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone('?sunreed=1&canallock=0&cenote=0'));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const place = draw('sunreed');
    expect(place.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(place.tris).toBeLessThan(1500);
    expect(place.p.every(Number.isFinite)).toBe(true);
  });

  it('the land reaches south to its island and the pan outline is a simple spur (the cat can stand on the island)', async () => {
    await load(alone('?sunreed=1&cenote=0'));
    const t = await import('../src/worldwalk/terrain.js');
    const wm = await import('../src/worldmap.js');
    const [x, z] = [wm.LAYOUT.sunreed[0] * 0.1, wm.LAYOUT.sunreed[1] * 0.1];
    expect(t.groundH(x, z)).toBeGreaterThan(0.4);
    expect(t.PAN_LAND.length).toBeGreaterThan(t.COAST.length);
    expect(t.PAN_LAND.every((p) => p.every(Number.isFinite))).toBe(true);
  });

  it('with ?cenote=1, ?sunreed=1 and ?nightmarket=1 in every mix: two separate islands, a simple pan outline holding both, and a road each that stays over the pan', async () => {
    /** @param {number[][]} poly @param {number} x @param {number} z */
    const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > z) !== (poly[j][1] > z) && x < ((poly[j][0] - poly[i][0]) * (z - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
    /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} d */
    const cross = (a, b, c, d) => { const o = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    for (const q of ['?sunreed=1', '?sunreed=1&cenote=1', '?sunreed=1&cenote=1&nightmarket=1', '?sunreed=1&nightmarket=1']) {
      const { wm, CATALOG } = await load(`${q}&piratecove=0`);
      const t = await import('../src/worldwalk/terrain.js');
      const pan = t.PAN_LAND;
      for (let i = 0; i < pan.length; i++) for (let j = i + 2; j < pan.length; j++) {
        if (i === 0 && j === pan.length - 1) continue;
        expect(cross(pan[i], pan[i + 1], pan[j], pan[(j + 1) % pan.length]), `${q}: pan edges ${i} and ${j} cross`).toBe(false);
      }
      const spots = ['sunreed', ...(q.includes('cenote') ? ['cenote'] : [])].map((id) => [wm.LAYOUT[id][0] * 0.1, wm.LAYOUT[id][1] * 0.1]);
      for (const [x, z] of spots) {
        expect(t.groundH(x, z), q).toBeGreaterThan(0.4);
        expect(inside(pan, x, z), `${q}: island in pan`).toBe(true);
      }
      if (spots.length === 2) {
        expect(Math.hypot(spots[0][0] - spots[1][0], spots[0][1] - spots[1][1])).toBeGreaterThan(40); // (islands 18 wide each: well apart)
        expect(t.groundH((spots[0][0] + spots[1][0]) / 2, spots[0][1] + 6), `${q}: open water between`).toBeLessThan(0);
      }
      const road = wm.GATEWAYS.find((g) => g.id === 'docks-sunreed')?.road ?? [];
      for (let k = 0; k <= 20; k++) {
        const u = 1 - k / 20, w = k / 20, b = [u ** 3, 3 * u * u * w, 3 * u * w * w, w ** 3];
        const x = b.reduce((n, c, i) => n + c * road[i][0], 0) * 0.1, z = b.reduce((n, c, i) => n + c * road[i][1], 0) * 0.1;
        expect(inside(pan, x, z), `${q}: road at ${k}/20 (${x.toFixed(1)}, ${z.toFixed(1)}) inside the pan outline`).toBe(true);
      }
      if (q.includes('cenote')) {
        const sr = wm.GATEWAYS.find((g) => g.id === 'docks-sunreed')?.road ?? [], cr = wm.GATEWAYS.find((g) => g.id === 'seaside-cenote')?.road ?? [];
        const sample = (/** @type {number[][]} */ r) => Array.from({ length: 41 }, (_v, k) => { const u = 1 - k / 40, w = k / 40, b = [u ** 3, 3 * u * u * w, 3 * u * w * w, w ** 3]; return [0, 1].map((c) => b.reduce((n, f, i) => n + f * r[i][c], 0)); });
        const A = sample(sr), B = sample(cr);
        for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) expect(cross(A[i], A[i + 1], B[j], B[j + 1]), `${q}: roads cross`).toBe(false);
        for (const p of A) for (const r of B) expect(Math.hypot(p[0] - r[0], p[1] - r[1])).toBeGreaterThan(60);
      }
      void CATALOG;
    }
  });

  it('with the switch off the pan outline is the coast itself', async () => {
    await load(alone('?aurora=0&nightmarket=0&cenote=0&fjord=0&windisle=0&sunreed=0&hillpath=0')); // (Aurora Ice Bay, Night Market, Cenote Pueblo, Fjord Harbour, Gull Crater Isle and Sunreed are on for everyone; their spurs are a separate thing)
    const t = await import('../src/worldwalk/terrain.js');
    expect(t.PAN_LAND).toBe(t.COAST);
  });
});

describe('Sunreed on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?sunreed=0, a forced value wins, off with no address bar', async () => {
    const { sunreedOn, setSunreed } = await import('../src/sunreedflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return sunreedOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?sunreed=0')).toBe(false);
      expect(at('?sunreed=1')).toBe(true);
      setSunreed(false); expect(at('?sunreed=1')).toBe(false);
      setSunreed(true); expect(at('?sunreed=0')).toBe(true);
    } finally { setSunreed(null); vi.unstubAllGlobals(); }
    expect(sunreedOn()).toBe(false);
  });
});
