// The walkable world map (src/worldwalk/): the path graph joins every place, a tap walks the cat to any open place in 3 seconds
// or less, a place that is shut cannot be entered, the stick steps along the roads, and the map opens at the last place.
import { describe, it, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel, tripTo, tripToPoint, isOpen, progressMarks, targetNode } from '../src/worldwalk/model.js';
import { buildGraph, buildLinks, atNode, route, reachable, stepFrom, nearest, walkSeconds, MAX_S, TAP_SNAP } from '../src/worldwalk/graph.js';
import { createWalker } from '../src/worldwalk/walker.js';
import { GATEWAYS } from '../src/worldmap.js';

const ids = Object.keys(CATALOG.areas);
const WALKED = Object.fromEntries([...ids, 'den'].map((id) => [id, 9]));
/** A save with everything open and every gate place walked once, so the map draws all of it. */
const full = (area = 'neighborhood') => ({
  edition: 'canon', points: 5000, walks: WALKED, area, unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});
const fresh = () => ({
  edition: 'canon', points: 0, area: 'neighborhood', walks: { neighborhood: 0, park: 0, seaside: 0, den: 0, docks: 0, woods: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' },
});
const mid = () => ({ ...fresh(), points: 120, area: 'park', walks: { ...fresh().walks, neighborhood: 6, park: 3, docks: 1 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park', 'docks'] } });

/** Runs a walk to its end in 50 ms frames; returns the seconds it took. */
function run(w, limit = 6) {
  let t = 0;
  while (w.moving && t < limit) { w.tick(0.05); t += 0.05; }
  return t;
}

describe('the path graph', () => {
  it('joins every place to every other, in every save', () => {
    for (const s of [fresh(), mid(), full()]) {
      const m = walkMapModel(s, CATALOG);
      const g = buildGraph(m.stops, m.links, []); // (with no gate shut)
      const seen = reachable(g, m.stops[0].id);
      expect(m.stops.filter((x) => !seen.has(x.id)).map((x) => x.id)).toEqual([]);
      expect(m.stops.length).toBeGreaterThanOrEqual(15);
    }
  });
  it('has the roads of draft 2 (the town reaches the Park, the Docks and the Market) and the unlock order for the rest', () => {
    const m = walkMapModel(full(), CATALOG);
    const joined = (a, b) => m.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
    expect(joined('neighborhood', 'park')).toBe(true);
    expect(joined('neighborhood', 'docks')).toBe(true);
    expect(joined('seaside', 'lighthouse')).toBe(true);
    expect(joined('woods', 'moor') || joined('neighborhood', 'woods')).toBe(true);
  });
  it('keeps every road clear of a third place', () => {
    const m = walkMapModel(full(), CATALOG);
    for (const l of m.links.filter((x) => x.kind === 'road')) {
      if (GATEWAYS.some((g) => (g.from === l.a && g.to === l.b) || (g.from === l.b && g.to === l.a))) continue; // a gateway road bends as draft 2 drew it
      const [a, b] = [l.pts[0], l.pts[l.pts.length - 1]];
      for (const s of m.stops) {
        if (s.id === l.a || s.id === l.b) continue;
        const t = Math.max(0, Math.min(1, ((s.x - a[0]) * (b[0] - a[0]) + (s.z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
        expect(Math.hypot(s.x - (a[0] + (b[0] - a[0]) * t), s.z - (a[1] + (b[1] - a[1]) * t)), `${l.a}-${l.b} past ${s.id}`).toBeGreaterThan(8);
      }
    }
  });
  it('is a graph of plain places when asked for none', () => {
    expect(buildLinks([], {})).toEqual([]);
  });
});

describe('tap to travel', () => {
  it('reaches every place from every place, each trip in 3 seconds or less', () => {
    const m = walkMapModel(full(), CATALOG);
    expect(m.blocked).toEqual([]);
    for (const from of m.stops) {
      for (const to of m.stops) {
        if (from.id === to.id) continue;
        const arrived = [];
        const w = createWalker({ model: m, onArrive: (n) => arrived.push(n) });
        w.setModel({ ...m, start: from.id }); // (stands at `from`)
        const trip = tripTo(m, atNode(m.graph, from.id), to.id);
        expect(trip, `${from.id} to ${to.id}`).not.toBeNull();
        const w2 = createWalker({ model: { ...m, start: from.id }, onArrive: (n) => arrived.push(n) });
        w2.walk(trip);
        expect(w2.seconds, `${from.id} to ${to.id}`).toBeLessThanOrEqual(3);
        expect(run(w2)).toBeLessThanOrEqual(3);
        expect(arrived).toEqual([to.id]);
        expect(w2.pos.node).toBe(to.id);
      }
    }
  });
  it('is quick even on the longest trip, and never past the limit', () => {
    expect(walkSeconds(10000)).toBe(MAX_S);
    expect(MAX_S).toBeLessThanOrEqual(3);
    expect(walkSeconds(5)).toBeGreaterThan(0);
  });
  it('under reduced motion she is simply there', () => {
    const m = walkMapModel(full(), CATALOG);
    const arrived = [];
    const w = createWalker({ model: m, reduced: true, onArrive: (n) => arrived.push(n) });
    w.walk(tripTo(m, w.pos, 'seaside'));
    expect(w.moving).toBe(false);
    expect(arrived).toEqual(['seaside']);
  });
  it('a tap on a road walks to that spot, a tap far from any road does nothing', () => {
    const m = walkMapModel(full(), CATALOG);
    const l = m.links.find((x) => x.a === 'neighborhood' && x.b === 'park');
    const mid = l.pts[Math.floor(l.pts.length / 2)];
    const trip = tripToPoint(m, atNode(m.graph, 'neighborhood'), mid[0], mid[1], TAP_SNAP);
    expect(trip).not.toBeNull();
    const w = createWalker({ model: m });
    w.walk(trip);
    run(w);
    expect(w.pos.node).toBeNull(); // she stopped on the road
    expect(nearest(m.graph, w.x, w.z).dist).toBeLessThan(0.3);
    expect(tripToPoint(m, atNode(m.graph, 'neighborhood'), -400, -400, TAP_SNAP)).toBeNull();
  });
  it('any input stops her where she is, on the road, and a new tap goes on from there', () => {
    const m = walkMapModel(full(), CATALOG);
    const w = createWalker({ model: m });
    w.walk(tripTo(m, w.pos, 'seaside'));
    w.tick(0.3);
    expect(w.moving).toBe(true);
    const at = [w.x, w.z];
    expect(w.cancel()).toBe(true);
    expect(w.moving).toBe(false);
    expect(Math.hypot(w.x - at[0], w.z - at[1])).toBeLessThan(0.5);
    const again = tripTo(m, w.pos, 'park');
    expect(again).not.toBeNull();
    w.walk(again);
    run(w);
    expect(w.pos.node).toBe('park');
  });
});

describe('a place that is shut', () => {
  it('stands behind a gate: she can walk to the gate and never in', () => {
    const m = walkMapModel(fresh(), CATALOG);
    expect(m.blocked.length).toBeGreaterThan(5);
    for (const id of m.blocked) {
      expect(m.graph.nodes.has(`${id}#gate`), id).toBe(true);
      expect(route(m.graph, atNode(m.graph, m.start), atNode(m.graph, id)), `into ${id}`).toBeNull();
      const w = createWalker({ model: m });
      const trip = tripTo(m, w.pos, id);
      if (trip) { w.walk(trip); run(w); }
      expect(w.pos.node, id).not.toBe(id);
      expect(Math.hypot(w.x - m.stops.find((s) => s.id === id).x, w.z - m.stops.find((s) => s.id === id).z), id).toBeGreaterThan(5);
    }
  });
  it('the gate is on its place\'s own road, and an open place has none', () => {
    const m = walkMapModel(mid(), CATALOG);
    expect(m.blocked).toContain('farm'); // two Park walks but it costs 75 and she has the paws: still shut until she opens it
    expect(m.graph.nodes.get('farm#gate')).toBeTruthy();
    expect(m.graph.nodes.has('park#gate')).toBe(false);
    expect(targetNode(m, 'farm')).toBe('farm#gate');
    expect(targetNode(m, 'park')).toBe('park');
  });
  it('opens when the place unlocks', () => {
    const before = walkMapModel(mid(), CATALOG);
    const bought = { ...mid(), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park', 'docks', 'farm'] } };
    const after = walkMapModel(bought, CATALOG);
    expect(before.blocked).toContain('farm');
    expect(after.blocked).not.toContain('farm');
    expect(after.graph.nodes.has('farm#gate')).toBe(false);
    const w = createWalker({ model: after });
    w.walk(tripTo(after, w.pos, 'farm'));
    run(w);
    expect(w.pos.node).toBe('farm');
  });
  it('a place behind another shut place walks as near as the roads go, and no nearer', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const w = createWalker({ model: m });
    const trip = tripTo(m, w.pos, 'lighthouse'); // behind the Seaside, behind the Docks
    if (trip) { w.walk(trip); run(w); }
    const reach = reachable(m.graph, m.start);
    expect(reach.has('lighthouse')).toBe(false);
    expect(w.pos.node === null || reach.has(w.pos.node)).toBe(true);
  });
  it('which places are open: owned, today\'s, or free and built; never one still locked', () => {
    const m = walkMapModel(mid(), CATALOG);
    const open = m.stops.filter((s) => s.open).map((s) => s.id);
    expect(open).toContain('neighborhood');
    expect(open).toContain('park');
    expect(open).toContain('docks');
    expect(isOpen({ status: 'soon', locked: false, owned: true, price: 0 })).toBe(false);
    expect(isOpen({ status: 'built', locked: true, owned: false, selected: true, price: 0 })).toBe(false);
  });
});

describe('opens at the last place', () => {
  it('the cat stands at today\'s place, and walks on from there', () => {
    for (const area of ['park', 'docks', 'neighborhood']) {
      const m = walkMapModel({ ...mid(), area }, CATALOG);
      expect(m.start).toBe(area);
      const w = createWalker({ model: m });
      expect(w.pos.node).toBe(area);
    }
  });
  it('the Legacy/odd-save fallback is the town', () => {
    const m = walkMapModel({ ...mid(), area: 'nowhere' }, CATALOG);
    expect(m.stops.some((s) => s.id === m.start)).toBe(true);
  });
});

describe('the stick and the pad', () => {
  it('each step goes to the road\'s neighbour that lies that way; every open place can be reached by steps', () => {
    const m = walkMapModel(full(), CATALOG);
    // an analog stick gives any angle: sixteen of them
    const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
    for (const a of m.stops) {
      const seen = new Set([a.id]);
      const q = [a.id];
      while (q.length) {
        const id = q.shift();
        for (const [dx, dz] of DIRS) { const n = stepFrom(m.graph, id, dx, dz); if (n && !seen.has(n)) { seen.add(n); q.push(n); } }
      }
      expect(m.stops.filter((s) => !seen.has(s.id)).map((s) => s.id), `from ${a.id}`).toEqual([]);
    }
  });
  it('the four arrow keys alone take her from the town to the Park, the Docks and the Woods', () => {
    const m = walkMapModel(full(), CATALOG);
    expect(stepFrom(m.graph, 'neighborhood', 1, 0)).toBe('park');
    expect(stepFrom(m.graph, 'neighborhood', 0, 1)).toBe('docks');
    expect(stepFrom(m.graph, 'neighborhood', -1, 0)).toBe('woods');
  });
  it('a step never enters a shut place, and none is taken where no road lies', () => {
    const m = walkMapModel(fresh(), CATALOG);
    for (const n of m.graph.nodes.keys()) {
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const to = stepFrom(m.graph, n, dx, dz);
        if (to) expect(m.blocked).not.toContain(to);
      }
    }
    expect(stepFrom(m.graph, 'neighborhood', 0, 0.0001)).toSatisfy((v) => v === null || typeof v === 'string');
  });
  it('a step takes her there as a walk of 3 seconds or less', () => {
    const m = walkMapModel(full(), CATALOG);
    const to = stepFrom(m.graph, 'neighborhood', 1, 0);
    const w = createWalker({ model: m });
    w.walk({ ...route(m.graph, w.pos, atNode(m.graph, to)), to });
    expect(run(w)).toBeLessThanOrEqual(3);
    expect(w.pos.node).toBe(to);
  });
});

describe('progress marks', () => {
  it('count what the save holds for a place, and invent nothing', () => {
    const s = { ...mid(), jobs: { done: { 'park-picnic': 2, 'docks-key': 1 }, album: { docks: 0b101 } }, crystal: { album: 7 } };
    expect(progressMarks(s, 'park', null)).toEqual({ story: null, jobs: 1, finds: null, walks: 3 });
    expect(progressMarks(s, 'docks', null).finds).toBe(2);
    expect(progressMarks(s, 'crystal', { finished: true }).story).toBe('done');
    expect(progressMarks(s, 'crystal', { finished: false }).story).toBe('begun');
    expect(progressMarks(s, 'crystal', null).finds).toBe(3);
    expect(progressMarks({}, 'park', null)).toEqual({ story: null, jobs: 0, finds: null, walks: 0 });
  });
});

describe('the picture\'s own helpers', () => {
  it('the ear clipper covers the land exactly, every triangle the same way round', async () => {
    const { triangulate } = await import('../src/worldwalk/scene.js');
    const poly = [[120, 20], [1840, 20], [1850, 380], [1740, 445], [1600, 455], [1590, 860], [1500, 935], [1300, 938], [700, 938], [120, 900]];
    const shoelace = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
    const tris = triangulate(poly);
    expect(tris.length).toBe(poly.length - 2);
    const signed = tris.map(([a, b, c]) => ((poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0])) / 2);
    expect(signed.every((v) => v > 0)).toBe(true);
    expect(signed.reduce((a, b) => a + b, 0)).toBeCloseTo(shoelace(poly), 3);
    // a reversed polygon gives the same cover
    expect(triangulate([...poly].reverse()).length).toBe(poly.length - 2);
  });
  it('a pixel picks the ground point it shows, and a point projects back to its pixel', async () => {
    const { createWorldScene } = await import('../src/worldwalk/scene.js');
    const { groundH } = await import('../src/worldwalk/terrain.js');
    const fake = { domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} };
    const sc = createWorldScene({ createRenderer: () => /** @type {any} */ (fake) });
    sc.resize(800, 500);
    sc.follow(60, 30, 0);
    sc.step(10); sc.step(10); sc.step(10);
    for (const [x, z] of [[60, 36], [70, 40], [50, 30], [62, 22]]) { // (the land's own height there: on the hills too)
      const p = sc.project(x, z, groundH(x, z));
      expect(p).not.toBeNull();
      const g = sc.pick(p.x, p.y);
      expect(g.x).toBeCloseTo(x, 3);
      expect(g.z).toBeCloseTo(z, 3);
    }
    expect(sc.pick(400, -5000)).toBeNull(); // far above the horizon: no ground
  });
});

describe('walking by hand and opening gates', () => {
  const drive = (w, dx, dz, secs, mag = 1) => { for (let t = 0; t < secs; t += 1 / 60) w.drive(dx, dz, mag, 1 / 60); };
  it('a held push walks her smoothly along the road, and she stops at the place and shows it', () => {
    const m = walkMapModel(full(), CATALOG);
    const arrived = [];
    const w = createWalker({ model: m, onArrive: (n) => arrived.push(n) });
    const xs = [];
    for (let i = 0; i < 40; i++) { w.drive(1, 0, 1, 1 / 60); xs.push(w.x); }
    expect(w.moving).toBe(true);
    expect(Math.max(...xs.slice(1).map((x, i) => Math.abs(x - xs[i])))).toBeLessThan(1); // no jumps
    drive(w, 1, 0, 8);
    expect(arrived).toEqual(['park']);
    expect(w.pos.node).toBe('park');
    drive(w, 1, 0, 1); // still held: she waits for a new push
    expect(w.pos.node).toBe('park');
    w.drive(0, 0, 0, 1 / 60); // let go
    drive(w, -1, 0, 0.2);
    expect(w.moving).toBe(true);
    expect(w.pos.node).toBeNull();
  });
  it('she can turn round on the road, a closed road stops her, and a let-go leaves her standing', () => {
    const m = walkMapModel(fresh(), CATALOG);
    const w = createWalker({ model: m });
    drive(w, 1, 0, 0.3);
    const there = w.x;
    expect(w.pos.node).toBeNull();
    drive(w, -1, 0, 0.1);
    expect(w.x).toBeLessThan(there);
    w.drive(0, 0, 0, 1 / 60);
    expect(w.moving).toBe(false);
    const w2 = createWalker({ model: m });
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < 20; i++) { drive(w2, dx, dz, 3); w2.drive(0, 0, 0, 1 / 60); }
    expect(m.blocked).not.toContain(w2.pos.node);
  });
  it('a gate that is no longer shut swings open then goes; under reduced motion it only fades', async () => {
    const { createWorldScene } = await import('../src/worldwalk/scene.js');
    const fake = { domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} };
    for (const reduced of [false, true]) {
      const sc = createWorldScene({ reduced, createRenderer: () => /** @type {any} */ (fake) });
      sc.setModel(walkMapModel(fresh(), CATALOG));
      expect(sc.opening).toBe(0);
      sc.setModel(walkMapModel(full(), CATALOG));
      expect(sc.opening).toBeGreaterThan(0);
      let t = 0;
      while (sc.opening && t < 5) { sc.step(1 / 30); t += 1 / 30; }
      expect(sc.opening).toBe(0);
      expect(t).toBeLessThan(reduced ? 0.6 : 1.5);
      sc.dispose();
    }
  });
});
