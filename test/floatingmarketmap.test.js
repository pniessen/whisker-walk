// The Floating Market on the maps (the map step, owner 2026-12-10; unless ?floatingmarket=0 is in the address): its spot, road, icon, land colour, catalog row, region,
// the River's north signpost and the market's own, the 3-D map's stop, landmark and way (stick, pad and tap). Without the switch none of it exists in any table.
// The tables spread it in at load (like the family build's house), so each half imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
});

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const gw = await import('../src/gateways.js');
  const model = await import('../src/worldwalk/model.js');
  const graph = await import('../src/worldwalk/graph.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  return { wm, CATALOG, gw, model, graph, regions, icons };
}
const ids = (/** @type {Record<string, unknown>} */ o) => Object.keys(o);
/** @param {Record<string, any>} CATALOG @param {number} riverWalks */
const save = (CATALOG, riverWalks) => ({
  edition: 'canon', points: 500, area: 'river', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, id === 'river' ? riverWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('the Floating Market on the maps: ?floatingmarket=0 (switched off)', () => {
  it('is in no table: not on the maps, not in the catalog, not a region member, not a signpost, not a gateway end', async () => {
    const { wm, CATALOG, gw, regions, icons } = await load(alone('?floatingmarket=0&granite=1'));
    expect(wm.LAYOUT).not.toHaveProperty('floatingmarket');
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('floatingmarket');
    expect(wm.STREET_LAND).not.toHaveProperty('floatingmarket');
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('river-floatingmarket');
    expect(icons.STREET_ICON).not.toHaveProperty('floatingmarket');
    expect(CATALOG.areas).not.toHaveProperty('floatingmarket');
    expect(regions.regionOf('floatingmarket')).toBeNull();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('floatingmarket');
    expect(gw.GATEWAY_ENDS.river.map((/** @type {{ id: string }} */ e) => e.id)).not.toContain('river-floatingmarket');
    expect(gw.GATEWAY_ENDS.floatingmarket).toBeUndefined();
  });

  it('leaves the River\'s other signposts as they were (Granite Valley\'s is still there)', async () => {
    const { gw } = await load(alone('?floatingmarket=0&granite=1'));
    // (the River's list has grown since: Harvest Hollow, Sunset Savanna, Dune Oasis and Bonebrook share it; what matters is Granite's is there and no Floating Market end is)
    const ids = gw.GATEWAY_ENDS.river.map((/** @type {{ id: string }} */ e) => e.id);
    expect(ids).toContain('river-granite');
    expect(ids).not.toContain('river-floatingmarket');
    expect(ids.filter((/** @type {string} */ id) => id.includes('floatingmarket'))).toEqual([]);
  });

  it('is not on the 3-D map', async () => {
    const { CATALOG, model } = await load(alone('?floatingmarket=0&granite=1'));
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('floatingmarket');
  });
});

describe('the Floating Market on the maps: ?floatingmarket=1', () => {
  it('has a spot clear of every place, a land colour, an icon, a catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?floatingmarket=1&granite=1'));
    const [x, y] = wm.LAYOUT.floatingmarket;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'floatingmarket' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.floatingmarket).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.floatingmarket).toBeTruthy();
    expect(CATALOG.areas.floatingmarket).toMatchObject({ name: 'Floating Market', price: 0, flag: 'floatingmarket', requires: { area: 'river', walks: 2 } });
    expect(regions.regionOf('floatingmarket')).toBe('other');
  });

  it('shows on the 2-D map, open after two River walks and shut before, with a road to the River', async () => {
    const { wm, CATALOG } = await load(alone('?floatingmarket=1&granite=1'));
    const open = wm.worldMapModel(save(CATALOG, 2), CATALOG).regions.find((r) => r.id === 'floatingmarket');
    expect(open).toMatchObject({ kind: 'street', name: 'Floating Market', status: 'built' });
    expect(open?.locked).toBeFalsy();
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'floatingmarket');
    expect(shut?.locked).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'river-floatingmarket');
    expect(road).toMatchObject({ from: 'river', to: 'floatingmarket' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.river[0], a[1] - wm.LAYOUT.river[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.floatingmarket[0], b[1] - wm.LAYOUT.floatingmarket[1])).toBeCloseTo(wm.PLACE_R, -1);
  });

  it('the River has a signpost to it (with its name board), keeps Granite Valley\'s, and the market a way back that lands inside', async () => {
    const { gw, CATALOG } = await load(alone('?floatingmarket=1&granite=1'));
    const ends = gw.liveEndsFor('river', CATALOG);
    expect(ends.find((/** @type {{ id: string }} */ e) => e.id === 'river-floatingmarket')).toMatchObject({ to: 'floatingmarket', look: 'signpost', sign: true });
    expect(ends.map((/** @type {{ id: string }} */ e) => e.id)).toContain('river-granite');
    const [back] = gw.liveEndsFor('floatingmarket', CATALOG);
    expect(back).toMatchObject({ id: 'floatingmarket-river', to: 'river' });
    const arrive = gw.arrivalFor('river-floatingmarket');
    expect(arrive?.areaId).toBe('floatingmarket');
    expect(Math.abs(/** @type {number} */ (arrive?.x))).toBeLessThan(36);
    expect(Math.abs(/** @type {number} */ (arrive?.z))).toBeLessThan(24);
    expect(gw.arrivalFor('floatingmarket-river')?.areaId).toBe('river');
  });

  it('both signposts stand on ground she can reach, clear of the posts\' neighbours, and each way lands on reachable ground', async () => {
    const { gw } = await load(alone('?floatingmarket=1&granite=1'));
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }) });
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const river = await import('../src/world/river.js');
    const market = await import('../src/world/floatingmarket.js');
    await (await import('../src/world/floatingmarketstages.js')).loadFloatingmarketStages();
    setGrow(false);
    for (const [id, mod, spawn] of /** @type {const} */ ([['river', river, river.SPAWN], ['floatingmarket', market, market.FLOATINGMARKET_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id).find((/** @type {{ id: string }} */ x) => x.id === (id === 'river' ? 'river-floatingmarket' : 'floatingmarket-river')) ?? gw.endsFor(id)[0];
      const [px, pz] = e.faces === 'west' || e.faces === 'east' ? [0, gw.GATE_HALF] : [gw.GATE_HALF, 0];
      for (const p of [[e.x, e.z], [e.x - px, e.z - pz], [e.x + px, e.z + pz]]) {
        for (const c of area.colliders) expect(Math.hypot(p[0] - c.x, p[1] - c.z) - c.r, `${e.id} post vs collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(0.5);
      }
      for (const t of [...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? [])]) expect(Math.hypot(e.x - t.x, e.z - t.z), `${e.id} vs (${t.x}, ${t.z})`).toBeGreaterThanOrEqual(3);
      const spots = [];
      for (let dx = -gw.GATE_REACH; dx <= gw.GATE_REACH; dx += 0.2) for (let dz = -gw.GATE_REACH; dz <= gw.GATE_REACH; dz += 0.2) {
        const x = e.x + dx, z = e.z + dz;
        if (Math.hypot(dx, dz) <= gw.GATE_REACH - 0.05 && isWalkableAt(area, x, z) && fl.reaches(x, z)) spots.push([x, z]);
      }
      expect(spots.length, `${e.id}: walkable spots in reach`).toBeGreaterThan(0);
      const arrive = gw.arrivalFor(e.twin);
      expect(arrive && isWalkableAt(area, arrive.x, arrive.z) && fl.reaches(arrive.x, arrive.z), `${e.twin} lands on reachable ground`).toBe(true);
    }
  }, 120000);

  it('is a stop of the 3-D map, joined to the River, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?floatingmarket=1&granite=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'floatingmarket'));
    expect(stop).toBeTruthy();
    expect(m.blocked).not.toContain('floatingmarket');
    expect(m.links.some((l) => (l.a === 'river' && l.b === 'floatingmarket') || (l.a === 'floatingmarket' && l.b === 'river'))).toBe(true);
    const river = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === 'river'));
    const dx = stop.x - river.x, dz = stop.z - river.z, n = Math.hypot(dx, dz);
    // the stick or the pad: push towards it from the River, and push back
    expect(graph.stepFrom(m.graph, 'river', dx / n, dz / n)).toBe('floatingmarket');
    expect(graph.stepFrom(m.graph, 'floatingmarket', -dx / n, -dz / n)).toBe('river');
    // a tap (or a click on its name): a walk there and back
    expect(model.tripTo(m, graph.atNode(m.graph, 'river'), 'floatingmarket')?.to).toBe('floatingmarket');
    expect(model.tripTo(m, graph.atNode(m.graph, 'floatingmarket'), 'river')?.to).toBe('river');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'river'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('floatingmarket');
  });

  it('behind a gate on its road until the River has been walked twice', async () => {
    const { CATALOG, model } = await load(alone('?floatingmarket=1&granite=1'));
    const s = { ...save(CATALOG, 1), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'river'] } };
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('floatingmarket');
    expect(model.targetNode(m, 'floatingmarket')).toBe('floatingmarket#gate');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap and finite', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const market = draw('floatingmarket');
    expect(market.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(market.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(market.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Floating Market: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?floatingmarket=0, a forced value wins, off with no address bar', async () => {
    const { floatingmarketOn, setFloatingmarket } = await import('../src/floatingmarketflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return floatingmarketOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?floatingmarket=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?floatingmarket=0')).toBe(false);
      setFloatingmarket(false); expect(at('')).toBe(false);
      setFloatingmarket(true); expect(at('?floatingmarket=0')).toBe(true);
    } finally { setFloatingmarket(null); vi.unstubAllGlobals(); }
    expect(floatingmarketOn()).toBe(false);
  });
});
