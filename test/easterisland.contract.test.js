// The Gull Crater Isle (Easter Island) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, a coast with no gap, nothing solid or wet on a path, and that the island can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/easterislandplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.islandColliders());

const B = P.EASTERISLAND_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inSea(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.EASTERISLAND_SPAWN.x / step), Math.round(P.EASTERISLAND_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Gull Crater Isle (Easter Island): the plan', () => {
  it('names the place and pins the numbers (an invented island, no real names)', () => {
    expect(P.EASTERISLAND_NAME).toBe('Gull Crater Isle');
    expect(B).toEqual({ minX: -42, maxX: 42, minZ: -34, maxZ: 34 });
    expect(P.EASTERISLAND_SPAWN).toEqual({ x: 2, z: 30 });
    expect(P.trees()).toHaveLength(22);
    expect(P.trees()).toEqual(P.trees()); // seeded: the same every time
    expect(P.RAFTS).toHaveLength(2);
  });
  it('puts the arrival on the jetty path, 1 m inside its edge, on the deck and not in the cove', () => {
    expect(P.pathGap(P.EASTERISLAND_SPAWN.x, P.EASTERISLAND_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.EASTERISLAND_SPAWN.x, P.EASTERISLAND_SPAWN.z)).toBe(false);
  });
  it('closes the coast: the rocks overlap all the way round, so there is no gap to the sea', () => {
    const rocks = colliders().slice(0, P.COAST_ROCKS.count);
    for (let i = 0; i < rocks.length; i++) {
      const a = rocks[i], b = rocks[(i + 1) % rocks.length];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(2 * P.COAST_ROCKS.r);
    }
  });
  it('keeps trees and points of interest on land, dry, inside the bounds, and trees off the paths', () => {
    for (const t of P.trees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inSea(t.x, t.z)).toBe(false); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.EASTERISLAND_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(P.inSea(p.x, p.z)).toBe(false); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk to every point of interest, the lake shore through the rim gap, and the hill top', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.EASTERISLAND_POIS) expect(reach(p.x, p.z)).toBe(true);
    expect(reach(P.LAKE.x, P.LAKE.z - P.LAKE.r - 1)).toBe(true); // the shore of the crater lake
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
  });
});
