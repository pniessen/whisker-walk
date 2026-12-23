// Dune Oasis on the maps (the map step, owner 2026-12-10): its spot, road, icon, land, catalog row, region,
// the River's signpost and the dunes' own, the 3-D map's stop, landmark and way (stick, pad and tap). On by default (?dunes=0 turns it off).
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

describe('Dune Oasis on the maps: switch off (?dunes=0)', () => {
  it('is in no table, road, sign, region or icon list', async () => {
    const { wm, CATALOG, gw, regions, icons, model } = await load(alone('?dunes=0'));
    const { areaShown } = await import('../src/edition.js');
    expect(wm.LAYOUT.dunes).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('dunes');
    expect(wm.STREET_LAND.dunes).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('river-dunes');
    expect(areaShown(CATALOG.areas.dunes)).toBe(false);
    // (the River's table also holds Sunset Savanna's end, on for everyone: only the Dune Oasis one must be missing)
    expect(gw.GATEWAY_ENDS.river?.map((e) => e.to) ?? []).not.toContain('dunes');
    expect(gw.GATEWAY_ENDS.river?.map((e) => e.id) ?? []).not.toContain('river-dunes');
    expect(gw.liveEndsFor('river', CATALOG).map((e) => e.to)).toContain('savanna'); // (Sunset Savanna's end stays live: its own switch is on)
    expect(gw.GATEWAY_ENDS.dunes).toBeUndefined();
    expect(regions.regionOf('dunes')).toBeNull();
    expect(icons.STREET_ICON.dunes).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('dunes');
  });
});

describe('Dune Oasis on the maps: on for everyone', () => {
  it('has a spot clear of every place, a sand land colour, an icon, a catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load('');
    const [x, y] = wm.LAYOUT.dunes;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'dunes' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.dunes).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.dunes).toBeTruthy();
    expect(CATALOG.areas.dunes).toMatchObject({ name: 'Dune Oasis', price: 0, flag: 'dunes', requires: { area: 'river', walks: 2 } });
    expect(regions.regionOf('dunes')).toBe('other');
  });

  it('shows on the 2-D map, open after two River walks and shut before, with a road to the River', async () => {
    const { wm, CATALOG } = await load('');
    const open = wm.worldMapModel(save(CATALOG, 2), CATALOG).regions.find((r) => r.id === 'dunes');
    expect(open).toMatchObject({ kind: 'street', name: 'Dune Oasis', status: 'built' });
    expect(open?.locked).toBeFalsy();
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'dunes');
    expect(shut?.locked).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'river-dunes');
    expect(road).toMatchObject({ from: 'river', to: 'dunes' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.river[0], a[1] - wm.LAYOUT.river[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.dunes[0], b[1] - wm.LAYOUT.dunes[1])).toBeCloseTo(wm.PLACE_R, -1);
  });

  it('the River has a signpost to it (with its name board) and the dunes a way back that lands inside', async () => {
    const { gw, CATALOG } = await load('');
    const out = gw.liveEndsFor('river', CATALOG).find((e) => e.id === 'river-dunes'); // (the River also holds Sunset Savanna's end, on for everyone)
    expect(out).toMatchObject({ id: 'river-dunes', to: 'dunes', look: 'signpost', sign: true });
    const [back] = gw.liveEndsFor('dunes', CATALOG);
    expect(back).toMatchObject({ id: 'dunes-river', to: 'river' });
    const arrive = gw.arrivalFor('river-dunes');
    expect(arrive?.areaId).toBe('dunes');
    expect(Math.abs(/** @type {number} */ (arrive?.x))).toBeLessThan(48);
    expect(/** @type {number} */ (arrive?.z)).toBeLessThan(42);
    expect(gw.arrivalFor('dunes-river')?.areaId).toBe('river');
  });

  it('both signposts stand on ground she can reach, clear of the posts\' neighbours', async () => {
    const { gw } = await load('');
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const river = await import('../src/world/river.js');
    const dunesW = await import('../src/world/dunes.js');
    await (await import('../src/world/dunesstages.js')).loadDunesStages();
    const { DUNES_SPAWN } = await import('../src/world/dunesplan.js');
    setGrow(false);
    for (const [id, mod, spawn] of /** @type {const} */ ([['river', river, river.SPAWN], ['dunes', dunesW, DUNES_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id)[0];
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
    const { CATALOG, model, graph } = await load('');
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'dunes');
    expect(stop).toBeTruthy();
    expect(m.blocked).not.toContain('dunes');
    expect(m.links.some((l) => (l.a === 'river' && l.b === 'dunes') || (l.a === 'dunes' && l.b === 'river'))).toBe(true);
    const river = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === 'river'));
    const dx = /** @type {NonNullable<typeof stop>} */ (stop).x - river.x, dz = /** @type {NonNullable<typeof stop>} */ (stop).z - river.z, n = Math.hypot(dx, dz);
    // the stick or the pad: push towards it from the River, and push back
    expect(graph.stepFrom(m.graph, 'river', dx / n, dz / n)).toBe('dunes');
    expect(graph.stepFrom(m.graph, 'dunes', -dx / n, -dz / n)).toBe('river');
    // a tap (or a click on its name): a walk there and back
    expect(model.tripTo(m, graph.atNode(m.graph, 'river'), 'dunes')?.to).toBe('dunes');
    expect(model.tripTo(m, graph.atNode(m.graph, 'dunes'), 'river')?.to).toBe('river');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'river'), /** @type {NonNullable<typeof stop>} */ (stop).x, /** @type {NonNullable<typeof stop>} */ (stop).z, graph.TAP_SNAP)?.to).toBe('dunes');
  });

  it('behind a gate on its road until the River has been walked twice', async () => {
    const { CATALOG, model } = await load('?landscape=0');
    const s = { ...save(CATALOG, 1), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'woods', 'river'] } };
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('dunes');
    expect(model.targetNode(m, 'dunes')).toBe('dunes#gate');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap, its dunes and its pool drawn upward', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const dunes = draw('dunes');
    expect(dunes.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(dunes.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(dunes.p.every(Number.isFinite)).toBe(true);
  });
});
