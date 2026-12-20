// The Castle Hill contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, trees off paths and the hill, a dry ditch crossed by the drawbridge, and that the place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/castlehillplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.castleHillColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.CASTLEHILL_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const inRect = (r, x, z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
const onBridge = (x, z) => Math.abs(x - P.DRAWBRIDGE.x) <= P.DRAWBRIDGE.w / 2 && Math.abs(z - P.DRAWBRIDGE.z) <= P.DRAWBRIDGE.d / 2;
/** The meadow is free ground; the hill's grassy sides are not (the hill is climbed by the path, the ditch crossed by the drawbridge), the top is. */
function walkable(x, z) {
  if (!inside(x, z)) return false;
  const hillFootprint = x > P.HILL.top.minX - 4 && x < P.HILL.top.maxX + 4 && z > P.HILL.top.minZ - 4 && z < P.DITCH.maxZ + 1;
  const ground = inRect(P.HILL.top, x, z) || onBridge(x, z) || P.onPath(x, z) || !hillFootprint;
  if (!ground) return false;
  if (inRect(P.DITCH, x, z) && !onBridge(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CASTLEHILL_SPAWN.x / step), Math.round(P.CASTLEHILL_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Castle Hill: the plan', () => {
  it('names the place and pins the numbers (an invented hilltop garden-castle, nothing warlike)', () => {
    expect(P.CASTLEHILL_NAME).toBe('Castle Hill');
    expect(B).toEqual({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
    expect(P.CASTLEHILL_SPAWN).toEqual({ x: 0, z: 36 });
    expect(P.HOP_DOWNS).toHaveLength(3);
    expect(P.meadowTrees()).toEqual(P.meadowTrees()); // seeded: the same every time
  });
  it('puts the arrival on the winding path, 1 m inside its edge', () => {
    expect(P.pathGap(P.CASTLEHILL_SPAWN.x, P.CASTLEHILL_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CASTLEHILL_SPAWN.x, P.CASTLEHILL_SPAWN.z)).toBe(false);
  });
  it('keeps the ditch dry and the drawbridge spanning it, flush with the courtyard', () => {
    expect(P.DRAWBRIDGE.z - P.DRAWBRIDGE.d / 2).toBeLessThanOrEqual(P.DITCH.minZ);
    expect(P.DRAWBRIDGE.z + P.DRAWBRIDGE.d / 2).toBeGreaterThanOrEqual(P.DITCH.maxZ);
    expect(P.DRAWBRIDGE.y).toBe(P.HILL.y);
  });
  it('keeps trees and points of interest inside the bounds, off the paths, the hill and the ditch', () => {
    for (const t of P.meadowTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); expect(inRect(P.HILL.top, t.x, t.z)).toBe(false); expect(inRect(P.DITCH, t.x, t.z)).toBe(false); }
    for (const p of P.CASTLEHILL_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk up the meadow path, over the drawbridge and through the gate, to the courtyard and every point of interest', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    expect(reach(P.DRAWBRIDGE.x, P.DRAWBRIDGE.z)).toBe(true);
    expect(reach(0, 1)).toBe(true); // inside the gate, in the courtyard
    for (const p of P.CASTLEHILL_POIS) expect(reach(p.x, p.z) || colliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R)).toBe(true);
  });
});
