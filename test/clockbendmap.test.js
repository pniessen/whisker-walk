// Clockbend on the maps (the map step): its spot, road, icon, land, catalog row, region, the River's signpost and its own, the 3-D map's stop,
// landmark and way (stick, pad and tap). Only with ?clockbend=1 in the address; without it nothing of it is in any table.
// The tables spread it in at load (like Bonebrook Valley), so each test imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { STAR } from '../src/territories.js';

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

describe('Clockbend on the maps: switch off (the default)', () => {
  it('is in no table, road, sign, region or icon list, on neither map', async () => {
    const { wm, CATALOG, gw, regions, icons, model } = await load('');
    expect(wm.LAYOUT.clockbend).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('clockbend');
    expect(wm.STREET_LAND.clockbend).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('river-clockbend');
    expect(CATALOG.areas.clockbend).toBeUndefined();
    expect(regions.regionOf('clockbend')).toBeNull();
    expect(icons.STREET_ICON.clockbend).toBeUndefined();
    expect(gw.GATEWAY_ENDS.river?.map((e) => e.id) ?? []).not.toContain('river-clockbend');
    expect(gw.GATEWAY_ENDS.clockbend).toBeUndefined();
    expect(gw.endById('river-clockbend')).toBe(null);
    const s = save(CATALOG, 9);
    expect(wm.worldMapModel(s, CATALOG).regions.map((r) => r.id)).not.toContain('clockbend');
    expect(icons.renderWorldMapHtml(wm.worldMapModel(s, CATALOG))).not.toContain('clockbend');
    expect(model.walkMapModel(s, CATALOG).stops.map((x) => x.id)).not.toContain('clockbend');
  });
});

describe('Clockbend on the maps: ?clockbend=1', () => {
  it('has a spot clear of every place, a land colour, an icon and a region', async () => {
    const { wm, CATALOG, regions, icons } = await load('?clockbend=1&bonebrook=1&dunes=1&granite=1&greatwall=1');
    const [x, y] = wm.LAYOUT.clockbend;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'clockbend') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(wm.PLACE_R * 2 + 20); // (test/worldmap.test.js: no two circles overlap, with a gap)
    expect(Math.hypot(x - STAR.x, y - STAR.y)).toBeGreaterThan(wm.PLACE_R + wm.ISLAND_HIT_R + 4);
    expect(x - wm.PLACE_R).toBeGreaterThanOrEqual(-20);
    expect(y + wm.PLACE_R).toBeLessThanOrEqual(wm.WORLD.h);
    expect(wm.STREET_PLACES.find((p) => p.id === 'clockbend')).toMatchObject({ areaId: 'clockbend', x, y, r: wm.PLACE_R });
    expect(wm.STREET_LAND.clockbend).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.clockbend).toBeTruthy();
    expect(CATALOG.areas.clockbend).toMatchObject({ name: 'Clockbend', price: 0, flag: 'clockbend', requires: { area: 'river', walks: 2 } });
    expect(regions.regionOf('clockbend')).toBe('other');
  });

  it('shows on the 2-D map, open after two River walks and shut before, with a road to the River', async () => {
    const { wm, CATALOG, icons } = await load('?clockbend=1');
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'clockbend');
    expect(open).toMatchObject({ kind: 'street', name: 'Clockbend', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="clockbend"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'clockbend');
    expect(shut?.locked).toBe(true);
    const road = wm.GATEWAYS.find((g) => g.id === 'river-clockbend');
    expect(road).toMatchObject({ from: 'river', to: 'clockbend' });
    const [a, b] = [road?.road[0], road?.road[3]];
    expect(Math.hypot(a[0] - wm.LAYOUT.river[0], a[1] - wm.LAYOUT.river[1])).toBeCloseTo(wm.PLACE_R, -1);
    expect(Math.hypot(b[0] - wm.LAYOUT.clockbend[0], b[1] - wm.LAYOUT.clockbend[1])).toBeCloseTo(wm.PLACE_R, -1);
    // the road is a cubic curve: it keeps clear of every other place's circle and of the island's star, and stays on the map
    const [p0, p1, p2, p3] = /** @type {number[][]} */ (road?.road);
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, u = 1 - t;
      const px = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0], py = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1];
      expect(px, `x at ${i}`).toBeGreaterThan(0);
      expect(Math.hypot(px - STAR.x, py - STAR.y), `star at ${i}`).toBeGreaterThan(wm.ISLAND_HIT_R + 10);
      for (const [id, [ox, oy]] of Object.entries(wm.LAYOUT)) if (id !== 'river' && id !== 'clockbend') expect(Math.hypot(px - ox, py - oy), `${id} at ${i}`).toBeGreaterThan(wm.PLACE_R + 10);
    }
  });

  it('the River has a named signpost to it and Clockbend a way back, both live, and each lands inside the other', async () => {
    const { gw, CATALOG } = await load('?clockbend=1');
    expect(gw.liveEndsFor('river', CATALOG).find((e) => e.id === 'river-clockbend')).toMatchObject({ to: 'clockbend', look: 'signpost', sign: true, x: 10, z: -47, faces: 'north' });
    expect(gw.liveEndsFor('clockbend', CATALOG)).toMatchObject([{ id: 'clockbend-river', to: 'river', look: 'signpost', x: -8, z: 34.5, faces: 'south' }]);
    const into = gw.arrivalFor('river-clockbend');
    expect(into?.areaId).toBe('clockbend');
    expect(Math.abs(/** @type {number} */ (into?.x))).toBeLessThan(44);
    expect(Math.abs(/** @type {number} */ (into?.z))).toBeLessThan(38);
    const out = gw.arrivalFor('clockbend-river');
    expect(out?.areaId).toBe('river');
    expect(Math.abs(/** @type {number} */ (out?.x))).toBeLessThan(50);
    expect(Math.abs(/** @type {number} */ (out?.z))).toBeLessThan(50);
  });

  it('both signposts stand on ground she can reach, clear of everything solid', async () => {
    const { gw } = await load('?clockbend=1');
    const { floodFrom } = await import('./helpers/flood.js');
    const { isWalkableAt } = await import('../src/player.js');
    const { setGrow } = await import('../src/grow.js');
    const river = await import('../src/world/river.js');
    const cb = await import('../src/world/clockbend.js');
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    setGrow(false);
    for (const [id, mod, spawn] of /** @type {const} */ ([['river', river, river.SPAWN], ['clockbend', cb, cb.CLOCKBEND_SPAWN]])) {
      const area = mod.build(new THREE.Scene(), { gateEnds: gw.endsFor(id) });
      const fl = floodFrom(area, spawn, (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z));
      const e = gw.endsFor(id).find((n) => n.to === (id === 'river' ? 'clockbend' : 'river'));
      if (!e) throw new Error(`no end in ${id}`);
      const [px, pz] = e.faces === 'west' || e.faces === 'east' ? [0, gw.GATE_HALF] : [gw.GATE_HALF, 0];
      for (const p of [[e.x, e.z], [e.x - px, e.z - pz], [e.x + px, e.z + pz]]) {
        for (const c of area.colliders) expect(Math.hypot(p[0] - c.x, p[1] - c.z) - c.r, `${e.id} post vs collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(0.5);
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
  }, 120000);

  it('is a stop of the 3-D map joined to the River, and the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph } = await load('?clockbend=1');
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'clockbend');
    const river = m.stops.find((s) => s.id === 'river');
    if (!stop || !river) throw new Error('missing stop');
    expect(m.blocked).not.toContain('clockbend');
    expect(m.links.some((l) => (l.a === 'river' && l.b === 'clockbend') || (l.a === 'clockbend' && l.b === 'river'))).toBe(true);
    // the stick or the pad: push along the road as it leaves the River (the Pines lie straight between the two stops, so the road bends west round them), and along it as it leaves Clockbend
    const edge = (m.graph.adj.get('river') ?? []).find((e) => e.a === 'clockbend' || e.b === 'clockbend');
    if (!edge) throw new Error('missing road');
    const head = (/** @type {boolean} */ fwd) => { const far = Math.min(10, edge.len), a = graph.pointAt(edge.pts, edge.cum, fwd ? 0 : edge.len), b = graph.pointAt(edge.pts, edge.cum, fwd ? far : edge.len - far); return [b.x - a.x, b.z - a.z]; };
    const [ox, oz] = head(edge.a === 'river'), [bx, bz] = head(edge.a === 'clockbend');
    expect(graph.stepFrom(m.graph, 'river', ox, oz)).toBe('clockbend');
    expect(graph.stepFrom(m.graph, 'clockbend', bx, bz)).toBe('river');
    expect(model.tripTo(m, graph.atNode(m.graph, 'river'), 'clockbend')?.to).toBe('clockbend');
    expect(model.tripTo(m, graph.atNode(m.graph, 'clockbend'), 'river')?.to).toBe('river');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'river'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('clockbend');
  });

  it('stands behind a gate on its road until the River has been walked twice', async () => {
    const { CATALOG, model } = await load('?clockbend=1');
    const s = { ...save(CATALOG, 1), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'woods', 'river'] } };
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('clockbend');
    expect(model.targetNode(m, 'clockbend')).toBe('clockbend#gate');
  });

  it('has its own small landmark (not the signpost every unmodelled place gets), cheap', async () => {
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const cb = draw('clockbend');
    expect(cb.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(cb.tris).toBeLessThan(1500); // (about 1,140 a place on the whole map: docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
    expect(cb.p.every(Number.isFinite)).toBe(true);
  });
});
