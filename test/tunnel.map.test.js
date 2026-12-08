// Secret tunnels on the walkable world map (src/worldwalk/tunnels.js): nothing is drawn for one she has not found; a found one
// marks both ends and is a road between them that the map cat takes when it is the shorter way, only while both places are open;
// a tap never lands underground; the 2.6 s cap holds.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel, tripTo, tripToPoint } from '../src/worldwalk/model.js';
import { atNode, nearest, route, walkSeconds, MAX_S, measure } from '../src/worldwalk/graph.js';
import { foundPairs, burrowMarks, burrowAt, tunnelPts } from '../src/worldwalk/tunnels.js';
import { buildTerrain } from '../src/worldwalk/scene.js';
import { groundH } from '../src/worldwalk/terrain.js';
import { setTunnels } from '../src/tunnelflag.js';

const ids = Object.keys(CATALOG.areas);
const full = (journal = {}) => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal,
});
beforeEach(() => setTunnels(true));
afterEach(() => setTunnels(null));

const tunnelEdges = (m) => m.graph.edges.filter((e) => e.kind === 'tunnel');
const count = (g) => g.attributes.position.count;

describe('the map\'s secret tunnels', () => {
  it('nothing unfound is drawn or walkable', () => {
    const m = walkMapModel(full(), CATALOG);
    expect(m.tunnels).toEqual([]);
    expect(tunnelEdges(m)).toHaveLength(0);
    const plain = count(buildTerrain(m));
    const withJournal = walkMapModel(full({ tngorgepark: 0 }), CATALOG);
    expect(count(buildTerrain(withJournal))).toBe(plain);
  });
  it('nothing at all without ?tunnels=1', () => {
    setTunnels(false);
    expect(foundPairs(full({ tngorgepark: 1 }))).toEqual([]);
    expect(tunnelEdges(walkMapModel(full({ tngorgepark: 1 }), CATALOG))).toHaveLength(0);
  });
  it('a found tunnel draws a burrow mark at each end and a dotted line, and no other pair does', () => {
    const plain = count(buildTerrain(walkMapModel(full(), CATALOG)));
    const m = walkMapModel(full({ tngorgepark: 1 }), CATALOG);
    expect(m.tunnels.map((p) => p.id)).toEqual(['tngorgepark']);
    expect(count(buildTerrain(m))).toBeGreaterThan(plain);
    const { holes, dots } = burrowMarks(m.stops, m.tunnels);
    expect(holes).toHaveLength(2);
    expect(dots.length).toBeGreaterThan(2);
    const park = m.stops.find((s) => s.id === 'park');
    expect(Math.hypot(holes[1].x - park.x, holes[1].z - park.z)).toBeCloseTo(3.6, 6);
  });
  it('the way is a road of kind tunnel, up at the burrows and down in the middle', () => {
    const m = walkMapModel(full({ tngorgepark: 1 }), CATALOG);
    const [e] = tunnelEdges(m);
    expect([e.a, e.b].sort()).toEqual(['gorge', 'park']);
    expect(e.open).toBe(true);
    const sa = m.stops.find((s) => s.id === e.a);
    const sb = m.stops.find((s) => s.id === e.b);
    const pts = tunnelPts(sa, sb);
    expect(pts[1][2]).toBe(sa.h); // (the burrow is on the plaza, at its height on the land)
    expect(Math.min(...pts.map((p) => p[2]))).toBeLessThan(Math.min(sa.h, sb.h) - 4);
    const mid = pts[Math.floor(pts.length / 2)];
    expect(mid[2]).toBeLessThan(groundH(mid[0], mid[1]) - 4); // under the land, wherever the hills are
    expect(e.len).toBeCloseTo(measure(pts).len, 6);
  });
  it('the cat takes the tunnel when it is shorter, and a walk through it is within the 2.6 s cap', () => {
    const m = walkMapModel(full({ tngorgepark: 1 }), CATALOG);
    const without = walkMapModel(full(), CATALOG);
    const from = atNode(m.graph, 'gorge');
    const viaTunnel = tripTo(m, from, 'park');
    const viaRoads = tripTo(without, atNode(without.graph, 'gorge'), 'park');
    expect(viaTunnel.len).toBeLessThan(viaRoads.len);
    expect(Math.min(...viaTunnel.pts.map((p) => p[2]))).toBeLessThan(-4); // (she goes under)
    expect(walkSeconds(viaTunnel.len)).toBeLessThanOrEqual(MAX_S);
    expect(viaTunnel.pts[viaTunnel.pts.length - 1][0]).toBeCloseTo(m.stops.find((s) => s.id === 'park').x, 6);
  });
  it('the tunnel is not taken when the roads are shorter', () => {
    // a pair whose two places are next to each other by road would never be a tunnel; check the rule on a made-up near pair
    const m = walkMapModel(full({ tnpinesfarm: 1 }), CATALOG);
    const r = route(m.graph, atNode(m.graph, 'pines'), atNode(m.graph, 'river'));
    expect(r).toBeTruthy();
    expect(Math.min(...r.pts.map((p) => p[2]))).toBeGreaterThan(-1);
  });
  it('is shut while either place is (a gate on its road), so it is never a way round the unlock order', () => {
    const s = full({ tngorgepark: 1 });
    s.unlocked.areas = s.unlocked.areas.filter((a) => a !== 'gorge');
    s.walks.moor = 0;
    const m = walkMapModel(s, CATALOG);
    const [e] = tunnelEdges(m);
    expect(e.open).toBe(false);
  });
  it('a tap or a stop mid-way never lands underground', () => {
    const m = walkMapModel(full({ tngorgepark: 1 }), CATALOG);
    const [e] = tunnelEdges(m);
    const mid = e.pts[Math.floor(e.pts.length / 2)];
    const n = nearest(m.graph, mid[0], mid[1]);
    expect(n.pos.edge === null || m.graph.edges[n.pos.edge].kind !== 'tunnel').toBe(true);
    const t = tripToPoint(m, atNode(m.graph, 'gorge'), mid[0], mid[1], 14);
    if (t) expect(Math.min(...t.pts.map((p) => p[2]))).toBeGreaterThan(-1);
  });
  it('the burrow spot is on the plaza side of the other end', () => {
    const a = { x: 0, z: 0 }; const b = { x: 100, z: 0 };
    expect(burrowAt(a, b)).toEqual({ x: 3.6, z: 0 });
    expect(burrowAt(b, a)).toEqual({ x: 96.4, z: 0 });
  });
});
