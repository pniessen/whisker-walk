// Stillwater Garden (Temple Garden) on the maps and its way in (the map step): its own free Wilds slot, road, icon, land, catalog row, region, The Long Hill's south signpost and the garden's own
// way back (its gate), the 3-D map's stop, landmark and way (stick, pad and tap). All exist unless ?templegarden=0 is in the address (the tables spread them in at load),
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

/** @param {Record<string, any>} CATALOG @param {number} hillWalks */
const save = (CATALOG, hillWalks) => ({
  edition: 'canon', points: 500, area: 'hillpath', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'hillpath' ? hillWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

const ON = '?templegarden=1&hillpath=1&hollow=1';

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Stillwater Garden on the maps: switch off (nothing changes)', () => {
  it('is in no table, road, sign, region, icon, land or map model, and the land grid and outline are as without it', async () => {
    const off = await load(alone('?hillpath=1&hollow=1'));
    expect(off.gw.GATEWAY_ENDS.templegarden).toBeUndefined();
    expect((off.gw.GATEWAY_ENDS.hillpath ?? []).map((e) => e.id)).toEqual(['hillpath-hollow']);
    expect(off.wm.LAYOUT.templegarden).toBeUndefined();
    expect(off.wm.STREET_PLACES.map((p) => p.id)).not.toContain('templegarden');
    expect(off.wm.STREET_LAND.templegarden).toBeUndefined();
    expect(off.wm.GATEWAYS.map((g) => g.id)).not.toContain('hillpath-templegarden');
    expect(off.CATALOG.areas.templegarden).toBeUndefined();
    expect(off.regions.regionOf('templegarden')).toBeNull();
    expect(off.icons.STREET_ICON.templegarden).toBeUndefined();
    expect(off.lands.MAPLANDS.wilds.ids).toEqual(['hillpath']);
    expect(off.wm.worldMapModel(save(off.CATALOG, 9), off.CATALOG).regions.map((r) => r.id)).not.toContain('templegarden');
    expect(off.model.walkMapModel(save(off.CATALOG, 9), off.CATALOG).stops.map((s) => s.id)).not.toContain('templegarden');
    expect(off.terrain.PAN_LAND.some((p) => p[0] <= -48 && p[1] > 44)).toBe(false); // (no spur out west of Lavender Valley's, past the hill's)
  });
});

describe('Stillwater Garden on the maps: ?templegarden=1', () => {
  it('takes its own free Wilds slot, clear of every place, with a land colour, an icon, a region and a road from The Long Hill; open after two Long Hill walks', async () => {
    const { wm, CATALOG, regions, icons, lands } = await load(alone(ON));
    const [x, y] = wm.LAYOUT.templegarden;
    expect(lands.MAPLANDS.wilds.slots).toContainEqual([x, y]);
    expect(lands.MAPLANDS.wilds.ids).toEqual(['hillpath', 'templegarden']);
    const b = lands.MAPLANDS.wilds.bounds;
    expect(x - 84).toBeGreaterThanOrEqual(b.x);
    expect(y - 84).toBeGreaterThanOrEqual(b.y);
    expect(y + 84).toBeLessThanOrEqual(b.y + b.h);
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'templegarden' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    for (const [sx, sy] of lands.MAPLANDS.wilds.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `slot ${sx},${sy}`).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.templegarden).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.templegarden).toBeTruthy();
    expect(CATALOG.areas.templegarden).toMatchObject({ name: 'Stillwater Garden', price: 0, flag: 'templegarden', requires: { area: 'hillpath', walks: 2 } });
    expect(regions.regionOf('templegarden')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'hillpath-templegarden')).toMatchObject({ from: 'hillpath', to: 'templegarden' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'templegarden');
    expect(open).toMatchObject({ kind: 'street', name: 'Stillwater Garden', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="templegarden"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'templegarden');
    expect(shut?.locked).toBe(true);
  });

  it('The Long Hill has a named signpost to it, the garden a way back (its gate), both live, each on open ground inside its bounds', async () => {
    const { gw, CATALOG } = await load(alone(ON));
    expect(gw.liveEndsFor('hillpath', CATALOG).map((e) => e.id).sort()).toEqual(['hillpath-hollow', 'hillpath-templegarden']);
    expect(gw.liveEndsFor('hillpath', CATALOG).find((e) => e.id === 'hillpath-templegarden')).toMatchObject({ to: 'templegarden', look: 'signpost', sign: true, x: 24, z: 62.4, faces: 'south' });
    expect(gw.liveEndsFor('templegarden', CATALOG)).toMatchObject([{ id: 'templegarden-hillpath', to: 'hillpath', look: 'none', x: 0, z: 25.8, faces: 'south' }]);
    expect(gw.arrivalFor('hillpath-templegarden')?.areaId).toBe('templegarden');
    expect(gw.arrivalFor('templegarden-hillpath')?.areaId).toBe('hillpath');
    const hp = await import('../src/world/hillpathplan.js');
    for (const [x, z] of [[24, 62.4], [24, 58.8]]) {
      expect(x).toBeLessThan(hp.HILLPATH_BOUNDS.maxX);
      expect(z).toBeLessThan(hp.HILLPATH_BOUNDS.maxZ);
      for (const c of [...hp.teahouseColliders(), ...hp.hillPathColliders()]) expect(Math.hypot(c.x - x, c.z - z), JSON.stringify(c)).toBeGreaterThan((c.r ?? 0) + 0.4);
    }
    const tp = await import('../src/world/templegardenplan.js');
    expect(tp.GATE.z).toBeLessThanOrEqual(tp.TEMPLEGARDEN_BOUNDS.maxZ);
    expect(Math.abs(25.8 - 3.6 - tp.TEMPLEGARDEN_SPAWN.z)).toBeLessThan(0.5); // (she lands at the spawn)
  });

  it('only the garden\'s own switch shows it: with The Long Hill off the garden has no way in', async () => {
    const { gw, CATALOG } = await load(alone('?templegarden=1&hillpath=0'));
    expect(gw.GATEWAY_ENDS.hillpath).toBeUndefined();
    expect(gw.GATEWAY_ENDS.templegarden).toBeUndefined();
    expect(CATALOG.areas.templegarden).toBeDefined();
  });

  it('is a stop of the 3-D map joined to The Long Hill on a raised island; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG, model, graph, terrain, wm } = await load(alone(ON));
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'templegarden');
    if (!stop) throw new Error('missing stop');
    expect(stop).toMatchObject({ name: 'Stillwater Garden', open: true });
    expect(stop.h).toBeGreaterThan(0);
    expect(terrain.groundH(wm.LAYOUT.templegarden[0] / 10, wm.LAYOUT.templegarden[1] / 10)).toBeGreaterThan(terrain.SEA_Y);
    expect(m.blocked).not.toContain('templegarden');
    const link = m.links.find((l) => (l.a === 'hillpath' && l.b === 'templegarden') || (l.a === 'templegarden' && l.b === 'hillpath'));
    if (!link) throw new Error('no road');
    const pts = link.a === 'hillpath' ? link.pts : [...link.pts].reverse();
    const head = (/** @type {number[]} */ p, /** @type {number[]} */ q) => { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); return [ex / len, ez / len]; };
    const [dx, dz] = head(pts[0], pts[1]);
    const [bx, bz] = head(pts[pts.length - 1], pts[pts.length - 2]);
    expect(graph.stepFrom(m.graph, 'hillpath', dx, dz)).toBe('templegarden');
    expect(graph.stepFrom(m.graph, 'templegarden', bx, bz)).toBe('hillpath');
    expect(model.tripTo(m, graph.atNode(m.graph, 'hillpath'), 'templegarden')?.to).toBe(model.targetNode(m, 'templegarden'));
    expect(model.tripTo(m, graph.atNode(m.graph, 'templegarden'), 'hillpath')?.to).toBe('hillpath');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'hillpath'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('templegarden');
  });

  it('the land grid reaches the garden\'s island and the pan outline has its spur; the whole road stands over land (also with Lavender Valley and The Long Hill on)', async () => {
    for (const search of [alone(ON), alone(`${ON}&lavender=1`)]) {
      const { terrain, wm } = await load(search);
      const { inside } = await import('../src/worldwalk/camera.js');
      expect(terrain.PAN_LAND.some((p) => p[0] <= -88)).toBe(true);
      const [x, z] = [wm.LAYOUT.templegarden[0] / 10, wm.LAYOUT.templegarden[1] / 10];
      expect(inside(terrain.PAN_LAND, x, z)).toBe(true);
      expect(terrain.groundH(x, z)).toBeGreaterThan(terrain.SEA_Y + 0.5);
      const road = wm.GATEWAYS.find((g) => g.id === 'hillpath-templegarden').road;
      for (let k = 0; k <= 40; k++) {
        const t = k / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        const px = w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, pz = w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10;
        expect(terrain.groundH(px, pz), `t ${t}`).toBeGreaterThan(terrain.SEA_Y);
      }
    }
  });

  it('has its own small cheap landmark, not the signpost every unmodelled place gets', async () => {
    await load(alone(ON));
    const { drawLandmark } = await import('../src/worldwalk/landmarks.js');
    const { Soup } = await import('../src/worldwalk/soup.js');
    const draw = (/** @type {string} */ id) => { const soup = new Soup(); drawLandmark(soup, { id, x: 0, z: 0, h: 0 }, () => [0.5, 0.5, 0.5]); return soup; };
    const garden = draw('templegarden');
    expect(garden.tris).toBeGreaterThan(draw('nowhere').tris);
    expect(garden.tris).toBeLessThan(1500);
    expect(garden.p.every(Number.isFinite)).toBe(true);
  });
});

describe('Stillwater Garden on the maps: the switch', () => {
  it('is on in a browser address (no value, =1), off only with ?templegarden=0, a forced value wins, off with no address bar', async () => {
    const { templegardenOn, setTemplegarden } = await import('../src/templegardenflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return templegardenOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?templegarden=0')).toBe(false);
      expect(at('?templegarden=1')).toBe(true);
      setTemplegarden(false); expect(at('?templegarden=1')).toBe(false);
      setTemplegarden(true); expect(at('?templegarden=0')).toBe(true);
    } finally { setTemplegarden(null); vi.unstubAllGlobals(); }
    expect(templegardenOn()).toBe(false);
  });
});
