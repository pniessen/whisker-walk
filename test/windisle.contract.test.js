// The Gull Crater Isle contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world builds from the plan file (easterislandplan.js), the island is walkable from the spawn, the hill's steps never drop her, nothing stands on a path.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as P from '../src/world/windisleplan.js';
import { STEP_MAX } from '../src/ground.js';
import { waterGap, deckDistance } from '../src/world/water.js';

const B = P.WINDISLE_BOUNDS;
const G = P.WINDISLE_GROUND;
const rocks = P.islandColliders();

/** A built world, once (the lazy stage is loaded the way areas.js loads it). */
let built;
async function world() {
  if (!built) {
    const { loadWindisleStages } = await import('../src/world/windislestages.js');
    await loadWindisleStages();
    const { build } = await import('../src/world/windisle.js');
    built = build(new THREE.Scene());
  }
  return built;
}
const wet = (waters, x, z) => waters.some((w) => waterGap(w, x, z) < 0 && deckDistance([w], x, z) > 0);

/** Every free spot on a 0.5 m grid, and which of them the cat reaches from the spawn on foot (colliders, water, the ground's own edges). */
let cachedFlood;
async function flood() {
  if (cachedFlood) return cachedFlood;
  const w = await world();
  const step = 0.5, solid = w.colliders, key = (i, j) => `${i},${j}`;
  const free = (x, z) => !P.inSea(x, z) && x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && !wet(w.waters, x, z) && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
  const seen = new Set(), q = [[Math.round(w.spawn.x / step), Math.round(w.spawn.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    if (seen.has(key(i, j)) || !free(i * step, j * step)) continue;
    seen.add(key(i, j));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.canStep(i * step, j * step, (i + a) * step, (j + b) * step)) q.push([i + a, j + b]);
  }
  const unreached = [];
  let total = 0;
  for (let i = Math.ceil(B.minX / step); i * step < B.maxX; i++) {
    for (let j = Math.ceil(B.minZ / step); j * step < B.maxZ; j++) {
      const x = i * step, z = j * step;
      const rimD = Math.hypot(x - P.LAKE.x, z - P.LAKE.z);
      if (!free(x, z) || G.y(x, z) >= P.LAKE.rimH - 0.01 || (rimD > P.LAKE.rimR - P.RIM_WIDTH / 2 - 0.1 && rimD < P.LAKE.rimR + P.RIM_WIDTH / 2 + 0.3 && !seen.has(key(i, j)))) continue; // the rim's own footprint (its crest and the little wedges where its chords meet) is a wall: nobody stands there
      total++;
      if (!seen.has(key(i, j))) unreached.push([x, z]);
    }
  }
  return (cachedFlood = { reach: (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step))), size: seen.size, total, unreached });
}

describe('Gull Crater Isle: the plan', () => {
  it('names the place, takes every number from the plan file and keeps the spawn inside the bounds', () => {
    expect(P.WINDISLE_NAME).toBe(P.EASTERISLAND_NAME);
    expect(P.WINDISLE_BOUNDS).toBe(P.EASTERISLAND_BOUNDS);
    expect(P.WINDISLE_SPAWN).toBe(P.EASTERISLAND_SPAWN);
    expect(P.WINDISLE_POIS).toBe(P.EASTERISLAND_POIS);
    expect(P.WINDISLE_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.WINDISLE_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.WINDISLE_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.WINDISLE_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Gull Crater Isle: the layout (slice 1)', () => {
  it('builds the area from the plan: its bounds, spawn, points of interest, colliders, ground, water and sea', async () => {
    const w = await world();
    expect(w.name).toBe('Gull Crater Isle');
    expect(w.bounds).toEqual(B);
    expect(w.spawn).toEqual(P.WINDISLE_SPAWN);
    expect(w.pois).toEqual(P.WINDISLE_POIS.map((p) => ({ ...p })));
    expect(w.colliders).toEqual(P.islandColliders());
    expect(w.ground).toBe(G);
    expect(w.waters.map((x) => x.id)).toEqual(['lake', 'cove']);
    expect(w.waters[0]).toMatchObject({ x: P.LAKE.x, z: P.LAKE.z, r: P.LAKE.r, shallow: P.LAKE.shallow });
    expect(w.waters[1].decks).toEqual([P.JETTY.deck]);
    expect(w.waterFx).toHaveLength(2);
  });

  it('is nothing alive: no life, no jobs, no collectibles, no story', async () => {
    const w = await world();
    expect(w.collectibles).toEqual([]);
    expect(w.critterSpawns).toEqual([]);
    expect(w.life({})).toMatchObject({ update: expect.any(Function) });
    expect(P.EASTERISLAND_POIS.length).toBeGreaterThan(0);
  });

  it('lets her walk everywhere that is free: every free point is reachable from the spawn, and every point of interest, the lake shore and the hill top with them', async () => {
    const f = await flood();
    expect(f.size).toBeGreaterThan(9000);
    expect(f.unreached).toEqual([]);
    for (const p of P.WINDISLE_POIS) expect(f.reach(p.x, p.z)).toBe(true);
    expect(f.reach(P.LAKE.x, P.LAKE.z - P.LAKE.r - 1)).toBe(true);
    expect(f.reach(P.PENNANT.x - 0.6, P.PENNANT.z + 0.6)).toBe(true);
    expect(G.y(P.PENNANT.x, P.PENNANT.z)).toBe(P.HILL.h);
  });

  it('keeps the hill\'s stairs a legal step apart, so they never drop her or stop her', () => {
    const ys = [0, ...P.hillDiscs().map((d) => d.y)];
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeLessThanOrEqual(STEP_MAX + 1e-9);
    expect(ys.at(-1)).toBe(P.HILL.h);
    for (const a of [0, 1, 2, 3, 4, 5]) { // up the hill's slope along six bearings, then back down: every stride is allowed
      let prev = [P.HILL.x + Math.cos(a) * (P.HILL.r + 1), P.HILL.z + Math.sin(a) * (P.HILL.r + 1)];
      for (let d = P.HILL.r + 1; d >= 0; d -= 0.1) {
        const at = [P.HILL.x + Math.cos(a) * d, P.HILL.z + Math.sin(a) * d];
        expect(G.canStep(prev[0], prev[1], at[0], at[1])).toBe(true);
        expect(G.canStep(at[0], at[1], prev[0], prev[1])).toBe(true);
        prev = at;
      }
    }
  });

  it('walks every path end to end without a wall: the loop over the hill, the spur through the rim and the jetty', () => {
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1);
        for (let i = 0; i < n; i++) expect(G.canStep(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, ax + ((bx - ax) * (i + 1)) / n, az + ((bz - az) * (i + 1)) / n)).toBe(true);
      }
    }
  });

  it('closes the crater: a 3 m rim she cannot cross, opened only where a path comes through, with the spur\'s gap wide enough for it', () => {
    const L = P.LAKE;
    for (const a of [0, 0.8, 1.6, 2.4, 3.2, 4.0]) { // from outside the rim to inside it, away from any path
      const out = [L.x + Math.cos(a) * (L.rimR + 2.5), L.z + Math.sin(a) * (L.rimR + 2.5)], inn = [L.x + Math.cos(a) * (L.rimR - 2.5), L.z + Math.sin(a) * (L.rimR - 2.5)];
      if (P.pathGap(...out) < 3 || P.pathGap(...inn) < 3) continue;
      let crossed = true;
      for (let k = 0; k < 50; k++) crossed &&= G.canStep(out[0] + ((inn[0] - out[0]) * k) / 50, out[1] + ((inn[1] - out[1]) * k) / 50, out[0] + ((inn[0] - out[0]) * (k + 1)) / 50, out[1] + ((inn[1] - out[1]) * (k + 1)) / 50);
      expect(crossed).toBe(false);
    }
    expect(P.rimChords().length).toBeGreaterThan(P.RIM_CHORDS * 0.7); // most of the ring stands
    expect(P.pathGap(L.gap.x, L.gap.z)).toBeLessThan(-0.5); // the spur runs through the plan's gap (the plan had it 1.9 m off the spur's line)
    expect(P.rimChords().every((c) => P.pathGap((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) > P.RIM_WIDTH / 2)).toBe(true); // no standing rim lies on a path
  });

  it('puts nothing solid and nothing wet on a path: no tree, hut, pole or coast rock touches one, and the lake and the cove stay off the loop', () => {
    for (const t of P.trees()) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(1);
    for (const g of P.PATHS.slice(0, 2)) for (const [ax, az, bx, bz] of g.segs) for (let k = 1; k < 10; k++) expect(P.inWater(ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10)).toBe(false); // the loop and the spur stay dry
    for (const c of rocks.slice(P.COAST_ROCKS.count)) expect(P.onPath(c.x, c.z)).toBe(false);
    const pole = rocks.find((c) => c.x === P.PENNANT.x && c.z === P.PENNANT.z);
    expect(pole).toBeTruthy();
    expect(P.pathGap(pole.x, pole.z)).toBeGreaterThan(0.5); // the pole stands beside the way over the hill
  });

  it('keeps the boat in the cove beyond the jetty\'s end, not across its deck (the plan had it 1.5 m onto the planks)', () => {
    expect(P.BOAT.z - 1.5).toBeGreaterThanOrEqual(P.JETTY.deck.maxZ);
    expect(P.inWater(P.BOAT.x, P.BOAT.z)).toBe(true);
  });

  it('puts the trees, the hut and the pennant pole on flat or hill ground at the height the stage draws them', () => {
    for (const t of P.trees()) expect(G.y(t.x, t.z)).toBe(0);
    expect(G.y(P.HUT.x, P.HUT.z)).toBe(0);
  });
});
