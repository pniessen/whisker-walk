// Lantern Lake and Fen on the maps (the map step, owner 2026-12-10; on for everyone since 2026-12-19, ?lakefen=0 turns it off): its spot, road, icon, land, catalog row, region,
// the Farm's east signpost and the lake's own, the 3-D map's stop, landmark and way (stick, pad and tap). With the switch off (?lakefen=0), none of it is shown.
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
/** @param {Record<string, any>} CATALOG @param {number} farmWalks */
const save = (CATALOG, farmWalks) => ({
  edition: 'canon', points: 500, area: 'farm', walks: Object.fromEntries([...ids(CATALOG.areas), 'den'].map((id) => [id, id === 'farm' ? farmWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Lantern Lake and Fen on the maps: ?lakefen=0 (the switch off)', () => {
  // On for everyone since 2026-12-19: the static tables (LAYOUT, STREET_PLACES, GATEWAYS, the catalog row) always list it, and
  // the switch hides it wherever the player sees a place. So with the switch off, this checks what is shown and what is walkable.
  it('is in no shown list: not on the 2-D map, not a Farm signpost, not a gateway end', async () => {
    const { wm, CATALOG, gw } = await load(alone('?lakefen=0'));
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('lakefen');
    expect(gw.GATEWAY_ENDS.farm.map((/** @type {{ id: string }} */ e) => e.id)).not.toContain('farm-lakefen');
    expect(gw.GATEWAY_ENDS.lakefen).toBeUndefined();
  });
});

describe('Lantern Lake and Fen on the maps: ?lakefen=1', () => {
  it('has a spot clear of every place, a sand land colour, an icon, a catalog row with its flag and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?lakefen=1'));
    const [x, y] = wm.LAYOUT.lakefen;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'lakefen' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.lakefen).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.lakefen).toBeTruthy();
    expect(CATALOG.areas.lakefen).toMatchObject({ name: 'Lantern Lake and Fen', price: 0, flag: 'lakefen', requires: { area: 'farm', walks: 2 } });
    expect(regions.regionOf('lakefen')).toBe('other');
  });

  it('shows on the 2-D map, open after two Farm walks and shut before, with a road to the Farm', async () => {
    const { wm, CATALOG } = await load(alone('?lakefen=1'));
    const open = wm.worldMapModel(save(CATALOG, 2), CATALOG).regions.find((r) => r.id === 'lakefen');
    expect(open).toMatchObject({ kind: 'street', name: 'Lantern Lake and Fen', status: 'built' });
    expect(open?.locked).toBeFalsy();
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'lakefen');
    expect(shut?.locked).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'farm-lakefen');
    expect(road).toMatchObject({ from: 'farm', to: 'lakefen' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.farm[0], a[1] - wm.LAYOUT.farm[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.lakefen[0], b[1] - wm.LAYOUT.lakefen[1])).toBeCloseTo(wm.PLACE_R, -1);
  });

  it('the Farm has a signpost to it (with its name board) and the lakefen a way back that lands inside', async () => {
    const { gw, CATALOG } = await load(alone('?lakefen=1'));
    const out = gw.liveEndsFor('farm', CATALOG).find((/** @type {{ id: string }} */ e) => e.id === 'farm-lakefen');
    expect(out).toMatchObject({ id: 'farm-lakefen', to: 'lakefen', look: 'signpost', sign: true });
    const [back] = gw.liveEndsFor('lakefen', CATALOG);
    expect(back).toMatchObject({ id: 'lakefen-farm', to: 'farm' });
    const arrive = gw.arrivalFor('farm-lakefen');
    expect(arrive?.areaId).toBe('lakefen');
    expect(Math.abs(/** @type {number} */ (arrive?.x))).toBeLessThan(48);
    expect(/** @type {number} */ (arrive?.z)).toBeLessThan(42);
    expect(gw.arrivalFor('lakefen-farm')?.areaId).toBe('farm');
  });

  it('both signposts stand on ground she can reach, clear of the posts\' neighbours', async () => {
    const { gw } = await load(alone('?lakefen=1'));
    // (the Farm's gate arch paints a canvas: the same stub the top of this file made, which beforeEach clears)
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }) });
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const farm = await import('../src/world/farm.js');
    const lakefenW = await import('../src/world/lakefen.js');
    await (await import('../src/world/lakefenstages.js')).loadLakefenStages();
    const { LAKEFEN_SPAWN } = await import('../src/world/lakefenplan.js');
    setGrow(false);
    for (const [id, mod, spawn] of /** @type {const} */ ([['farm', farm, farm.SPAWN], ['lakefen', lakefenW, LAKEFEN_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id).find((/** @type {{ id: string }} */ x) => x.id === (id === 'farm' ? 'farm-lakefen' : 'lakefen-farm')) ?? gw.endsFor(id)[0];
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

  it('is a stop of the 3-D map, joined to the Farm, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('?lakefen=1'));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'lakefen');
    expect(stop).toBeTruthy();
    expect(m.blocked).not.toContain('lakefen');
    expect(m.links.some((l) => (l.a === 'farm' && l.b === 'lakefen') || (l.a === 'lakefen' && l.b === 'farm'))).toBe(true);
    const farm = /** @type {NonNullable<typeof stop>} */ (m.stops.find((s) => s.id === 'farm'));
    const dx = /** @type {NonNullable<typeof stop>} */ (stop).x - farm.x, dz = /** @type {NonNullable<typeof stop>} */ (stop).z - farm.z, n = Math.hypot(dx, dz);
    // the stick or the pad: push towards it from the Farm, and push back
    expect(graph.stepFrom(m.graph, 'farm', dx / n, dz / n)).toBe('lakefen');
    expect(graph.stepFrom(m.graph, 'lakefen', -dx / n, -dz / n)).toBe('farm');
    // a tap (or a click on its name): a walk there and back
    expect(model.tripTo(m, graph.atNode(m.graph, 'farm'), 'lakefen')?.to).toBe('lakefen');
    expect(model.tripTo(m, graph.atNode(m.graph, 'lakefen'), 'farm')?.to).toBe('farm');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'farm'), /** @type {NonNullable<typeof stop>} */ (stop).x, /** @type {NonNullable<typeof stop>} */ (stop).z, graph.TAP_SNAP)?.to).toBe('lakefen');
  });

  it('behind a gate on its road until the Farm has been walked twice', async () => {
    const { CATALOG, model } = await load(alone('?lakefen=1'));
    const s = { ...save(CATALOG, 1), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'farm'] } };
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('lakefen');
    expect(model.targetNode(m, 'lakefen')).toBe('lakefen#gate');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap, its lakefen and its pool drawn upward', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const lakefen = draw('lakefen');
    expect(lakefen.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(lakefen.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(lakefen.p.every(Number.isFinite)).toBe(true);
  });
});
