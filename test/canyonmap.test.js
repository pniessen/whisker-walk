// Rock Canyon on the maps (the map step, owner 2026-12-10; unless ?canyon=0 is in the address; on for everyone): its spot, road, icon, land colour, catalog row, region,
// the Docks' south-west signpost and the canyon's own, the 3-D map's stop, landmark and way (stick, pad and tap). Without the switch none of it exists in any table.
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
/** @param {Record<string, any>} CATALOG @param {number} docksWalks */
const save = (CATALOG, docksWalks) => ({
  edition: 'canon', points: 500, area: 'docks', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, id === 'docks' ? docksWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Rock Canyon on the maps: ?canyon=0 (switched off)', () => {
  it('is in no table: not on the maps, not in the catalog, not a region member, not a signpost, not a gateway end', async () => {
    const { wm, CATALOG, gw, regions, icons } = await load(alone('?canyon=0&sunreed=0&hillpath=0'));
    expect(wm.LAYOUT).not.toHaveProperty('canyon');
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('canyon');
    expect(wm.STREET_LAND).not.toHaveProperty('canyon');
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('docks-canyon');
    expect(icons.STREET_ICON).not.toHaveProperty('canyon');
    expect(CATALOG.areas).not.toHaveProperty('canyon');
    expect(regions.regionOf('canyon')).toBeNull();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('canyon');
    expect(gw.GATEWAY_ENDS.docks.map((/** @type {{ id: string }} */ e) => e.id)).not.toContain('docks-canyon');
    expect(gw.GATEWAY_ENDS.canyon).toBeUndefined();
  });

  it('leaves the Docks other ends as they were', async () => {
    const { gw } = await load(alone('?canyon=0&sunreed=0&hillpath=0'));
    expect(gw.GATEWAY_ENDS.docks.map((/** @type {{ id: string }} */ e) => e.id)).toEqual(['docks-town', 'docks-seaside']);
  });

  it('is not on the 3-D map', async () => {
    const { CATALOG, model } = await load(alone('?canyon=0'));
    expect(model.walkMapModel(save(CATALOG, 9), CATALOG).stops.map((s) => s.id)).not.toContain('canyon');
  });
});

describe('Rock Canyon on the maps: on for everyone', () => {
  it('has a spot clear of every place, a land colour, an icon, a catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?canyon=1'));
    const [x, y] = wm.LAYOUT.canyon;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'canyon' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.canyon).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.canyon).toBeTruthy();
    expect(CATALOG.areas.canyon).toMatchObject({ name: 'Rock Canyon', price: 0, flag: 'canyon', requires: { area: 'docks', walks: 2 } });
    expect(regions.regionOf('canyon')).toBe('other');
  });

  it('shows on the 2-D map, open after two Docks walks and shut before, with a road to the Docks', async () => {
    const { wm, CATALOG } = await load(alone('?canyon=1'));
    const open = wm.worldMapModel(save(CATALOG, 2), CATALOG).regions.find((r) => r.id === 'canyon');
    expect(open).toMatchObject({ kind: 'street', name: 'Rock Canyon', status: 'built' });
    expect(open?.locked).toBeFalsy();
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'canyon');
    expect(shut?.locked).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'docks-canyon');
    expect(road).toMatchObject({ from: 'docks', to: 'canyon' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.docks[0], a[1] - wm.LAYOUT.docks[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.canyon[0], b[1] - wm.LAYOUT.canyon[1])).toBeCloseTo(wm.PLACE_R, -1);
  });

  it('the Docks has a signpost to it (with its name board), keeps its other ends, and the canyon a way back that lands inside', async () => {
    const { gw, CATALOG } = await load(alone('?canyon=1'));
    const ends = gw.liveEndsFor('docks', CATALOG);
    expect(ends.find((/** @type {{ id: string }} */ e) => e.id === 'docks-canyon')).toMatchObject({ to: 'canyon', look: 'signpost', sign: true });
    expect(ends.map((/** @type {{ id: string }} */ e) => e.id)).toContain('docks-town');
    const [back] = gw.liveEndsFor('canyon', CATALOG);
    expect(back).toMatchObject({ id: 'canyon-docks', to: 'docks' });
    const arrive = gw.arrivalFor('docks-canyon');
    expect(arrive?.areaId).toBe('canyon');
    expect(Math.abs(/** @type {number} */ (arrive?.x))).toBeLessThan(55);
    expect(Math.abs(/** @type {number} */ (arrive?.z))).toBeLessThan(35);
    expect(gw.arrivalFor('canyon-docks')?.areaId).toBe('docks');
  });

  it('both signposts stand on ground she can reach, clear of the posts\' neighbours, and each way lands on reachable ground', async () => {
    const { gw } = await load(alone('?canyon=1'));
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }) });
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const docks = await import('../src/world/docks.js');
    const canyon = await import('../src/world/canyon.js');
    await (await import('../src/world/canyonstages.js')).loadCanyonStages();
    setGrow(false);
    for (const [id, mod, spawn] of /** @type {const} */ ([['docks', docks, docks.SPAWN], ['canyon', canyon, canyon.CANYON_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id).find((/** @type {{ id: string }} */ x) => x.id === (id === 'docks' ? 'docks-canyon' : 'canyon-docks')) ?? gw.endsFor(id)[0];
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

  it('is a stop of the 3-D map, joined to the Docks, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?canyon=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = /** @type {NonNullable<ReturnType<typeof m.stops.find>>} */ (m.stops.find((s) => s.id === 'canyon'));
    expect(stop).toBeTruthy();
    expect(m.blocked).not.toContain('canyon');
    expect(m.links.some((l) => (l.a === 'docks' && l.b === 'canyon') || (l.a === 'canyon' && l.b === 'docks'))).toBe(true);
    const dk = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === 'docks'));
    const dx = stop.x - dk.x, dz = stop.z - dk.z, n = Math.hypot(dx, dz);
    // the stick or the pad: push towards it from the Docks, and push back
    expect(graph.stepFrom(m.graph, 'docks', dx / n, dz / n)).toBe('canyon');
    expect(graph.stepFrom(m.graph, 'canyon', -dx / n, -dz / n)).toBe('docks');
    // a tap (or a click on its name): a walk there and back
    expect(model.tripTo(m, graph.atNode(m.graph, 'docks'), 'canyon')?.to).toBe('canyon');
    expect(model.tripTo(m, graph.atNode(m.graph, 'canyon'), 'docks')?.to).toBe('docks');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'docks'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('canyon');
  });

  it('behind a gate on its road until the Docks has been walked twice', async () => {
    const { CATALOG, model } = await load(alone('?canyon=1'));
    const s = { ...save(CATALOG, 1), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'docks'] } };
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('canyon');
    expect(model.targetNode(m, 'canyon')).toBe('canyon#gate');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap and finite', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const canyonLm = draw('canyon');
    expect(canyonLm.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(canyonLm.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(canyonLm.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Rock Canyon: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?canyon=0, a forced value wins, off with no address bar', async () => {
    const { canyonOn, setCanyon } = await import('../src/canyonflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return canyonOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?canyon=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?canyon=0')).toBe(false);
      setCanyon(false); expect(at('')).toBe(false);
      setCanyon(true); expect(at('?canyon=0')).toBe(true);
    } finally { setCanyon(null); vi.unstubAllGlobals(); }
    expect(canyonOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });
});
