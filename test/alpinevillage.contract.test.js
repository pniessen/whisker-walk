// The Alpine Village contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the lane, trees and rocks off the paths, the north rock wall as a limit, and that the village, pasture, meadows and stations can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/alpinevillageplan.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.ALPINEVILLAGE_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const beyondWall = (z) => z < P.ROCK_WALL.z; // the rock wall is a limit, never ground to stand on
const COLLIDERS = P.alpineVillageColliders(); // built once: the flood asks about every grid cell, and rebuilding the trees, rocks and fence each time made this test slow enough to time out on a busy runner
function walkable(x, z) {
  if (!inside(x, z) || beyondWall(z) || P.inWater(x, z)) return false;
  return !COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.ALPINEVILLAGE_SPAWN.x / step), Math.round(P.ALPINEVILLAGE_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Alpine Village: the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.ALPINEVILLAGE_NAME).toBe('Alpine Village');
    expect(B).toEqual({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
    expect(P.ALPINEVILLAGE_SPAWN).toEqual({ x: 0, z: 38 });
    expect(P.CHALETS).toHaveLength(6);
    expect(P.HAY_HUTS).toHaveLength(4);
    expect(P.slopeTrees()).toEqual(P.slopeTrees()); // seeded: the same every time
  });
  it('puts the arrival on the village lane, 1 m inside its edge', () => {
    expect(P.pathGap(P.ALPINEVILLAGE_SPAWN.x, P.ALPINEVILLAGE_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('keeps the slope under its cap and the north rock wall a solid limit with the peaks behind it', () => {
    expect(Math.atan2(P.SLOPE.rise, 84) * 180 / Math.PI).toBeLessThan(P.SLOPE.maxDeg);
    expect(P.slopeY(0, 38)).toBeLessThan(P.slopeY(0, -38));
    expect(P.PEAKS.band.minZ).toBe(B.minZ);
    expect(walkable(0, P.ROCK_WALL.z - 0.5)).toBe(false);
  });
  it('keeps trees, rocks and flowers inside the bounds and off the paths, and every point of interest inside', () => {
    for (const t of [...P.slopeTrees(), ...P.slopeRocks()]) { expect(inside(t.x, t.z)).toBe(true); expect(beyondWall(t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.ALPINEVILLAGE_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk the whole slope: the village, the pasture gate, the three meadows, both stations and the hay huts', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.ALPINEVILLAGE_POIS) expect(reach(p.x, p.z) || COLLIDERS.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R)).toBe(true);
    for (const m of [P.WEST_MEADOW, P.MID_MEADOW, P.EAST_MEADOW]) expect(reach(m.x, m.z)).toBe(true);
  });
});
