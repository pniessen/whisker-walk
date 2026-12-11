// Harvest Hollow on the maps, behind ?hollow=1 (src/hollowflag.js): with the switch off nothing changes, with it on the place is on the 2-D map and the walkable map,
// has a road and two signposts, and the cat can walk there and back by the map's graph.
import { describe, it, expect, afterEach } from 'vitest';
import { setHollow } from '../src/hollowflag.js';
import { CATALOG } from '../src/progression.js';
import { worldMapModel, GATEWAYS, FLAGGED_GATEWAYS, liveGateways, LAYOUT, PLACE_R } from '../src/worldmap.js';
import { areaShown } from '../src/edition.js';
import { GATEWAY_ENDS, endsFor, liveEndsFor, arrivalFor, gatewayNear } from '../src/gateways.js';
import { walkMapModel, tripTo } from '../src/worldwalk/model.js';
import { TERRACES } from '../src/worldwalk/terrain.js';
import { landmarkKit } from '../src/worldwalk/landmarkkit.js';
import { BOARD_LANDMARKS } from '../src/worldwalk/landmarks2.js';

afterEach(() => setHollow(null));

const state = () => ({
  edition: 'canon', points: 0,
  walks: { neighborhood: 4, roofs: 3, hollow: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'roofs', 'hollow'] },
  equipped: { cat: 'tabby' }, area: 'neighborhood',
});
const ids = (m) => m.regions.map((r) => r.areaId);

describe('Harvest Hollow on the maps: off', () => {
  it('the catalog row is flagged, and the place, its road and its signposts are all out of sight', () => {
    expect(CATALOG.areas.hollow.flag).toBe('hollow');
    expect(areaShown(CATALOG.areas.hollow)).toBe(false);
    const m = worldMapModel(state(), CATALOG);
    expect(ids(m)).not.toContain('hollow');
    expect(m.gateways).toBe(GATEWAYS);
    expect(liveGateways()).toBe(GATEWAYS);
    expect(GATEWAYS.some((g) => g.to === 'hollow' || g.from === 'hollow')).toBe(false);
    expect(endsFor('roofs').map((e) => e.id)).toEqual(['roofs-town']);
    expect(endsFor('hollow')).toEqual([]);
    expect(Object.keys(GATEWAY_ENDS)).not.toContain('hollow');
    expect(liveEndsFor('roofs', CATALOG).map((e) => e.to)).toEqual(['neighborhood']);
  });
  it('the walkable map has no stop, road or terrace for it', () => {
    const w = walkMapModel(state(), CATALOG);
    expect(w.stops.map((s) => s.id)).not.toContain('hollow');
    expect(w.graph.nodes.has('hollow')).toBe(false);
    expect(TERRACES.map((t) => t.id)).not.toContain('hollow');
  });
});

describe('Harvest Hollow on the maps: ?hollow=1', () => {
  it('is on the 2-D map once, the same size as its neighbours and clear of them, with its road', () => {
    setHollow(true);
    const m = worldMapModel(state(), CATALOG);
    expect(ids(m).filter((id) => id === 'hollow')).toHaveLength(1);
    const h = m.regions.find((r) => r.areaId === 'hollow');
    expect(h).toMatchObject({ x: LAYOUT.hollow[0], y: LAYOUT.hollow[1], r: PLACE_R, kind: 'street', name: 'Harvest Hollow', status: 'built' });
    for (const r of m.regions) if (r !== h && r.id !== 'moon') expect(Math.hypot(r.x - h.x, r.y - h.y), r.id).toBeGreaterThanOrEqual(2 * PLACE_R);
    expect(m.gateways).toEqual([...GATEWAYS, ...FLAGGED_GATEWAYS]);
  });
  it('opens after two Rooftops walks, free', () => {
    setHollow(true);
    const s = state(); s.unlocked.areas = ['neighborhood']; s.walks.roofs = 1;
    expect(worldMapModel(s, CATALOG).regions.find((r) => r.areaId === 'hollow').locked).toBe(true);
    s.walks.roofs = 2;
    expect(worldMapModel(s, CATALOG).regions.find((r) => r.areaId === 'hollow')).toMatchObject({ locked: false, price: 0 });
  });
  it('the Rooftops and the Hollow each have a live signpost, and each lands her inside the other', () => {
    setHollow(true);
    expect(liveEndsFor('roofs', CATALOG).map((e) => e.id)).toEqual(['roofs-town', 'roofs-hollow']);
    expect(liveEndsFor('hollow', CATALOG).map((e) => e.to)).toEqual(['roofs']);
    for (const [from, via, to] of [['roofs', 'roofs-hollow', 'hollow'], ['hollow', 'hollow-roofs', 'roofs']]) {
      const a = arrivalFor(via);
      expect(a.areaId, via).toBe(to);
      expect(endsFor(from).some((e) => e.id === via)).toBe(true);
    }
    const e = endsFor('hollow')[0];
    expect(gatewayNear('hollow', e.x, e.z - 1, CATALOG)?.id).toBe('hollow-roofs');
  });
  it('the cat can walk there and back on the walkable map', () => {
    setHollow(true);
    const w = walkMapModel(state(), CATALOG);
    const stop = w.stops.find((s) => s.id === 'hollow');
    expect(stop).toMatchObject({ open: true, name: 'Harvest Hollow' });
    expect(Number.isFinite(stop.h)).toBe(true);
    expect(w.links.some((l) => l.kind === 'road' && [l.a, l.b].sort().join() === 'hollow,roofs')).toBe(true);
    const there = tripTo(w, { node: 'roofs' }, 'hollow');
    expect(there?.to).toBe('hollow');
    const back = tripTo(w, { node: 'hollow' }, 'roofs');
    expect(back?.to).toBe('roofs');
    expect(TERRACES.map((t) => t.id)).not.toContain('hollow'); // (the land is the same either way)
  });
  it('has a landmark in the style of its neighbours', () => {
    expect(typeof BOARD_LANDMARKS.hollow).toBe('function');
    let boxes = 0;
    const soup = new Proxy({}, { get: () => () => { boxes++; } });
    BOARD_LANDMARKS.hollow(landmarkKit(/** @type {any} */ (soup), { id: 'hollow', x: 0, z: 0, h: 0 }, () => [1, 1, 1], (_n, _p, draw) => draw(soup)));
    expect(boxes).toBeGreaterThan(10);
    expect(boxes).toBeLessThan(120);
  });
});
