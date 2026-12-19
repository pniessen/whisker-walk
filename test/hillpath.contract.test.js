// The Hill Path contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, a gentle climb, gate posts and trees off the path, and that the whole hill can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/hillpathplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.hillPathColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.HILLPATH_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.HILLPATH_SPAWN.x / step), Math.round(P.HILLPATH_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('The Long Hill (Hill Path): the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.HILLPATH_NAME).toBe('The Long Hill');
    expect(B).toEqual({ minX: -30, maxX: 30, minZ: -65, maxZ: 65 });
    expect(P.HILLPATH_SPAWN).toEqual({ x: 2.7, z: 61 });
    expect(P.HILL.rise).toBe(24);
    expect(P.hillTrees()).toEqual(P.hillTrees()); // seeded: the same every time
    expect(P.gates().length).toBeGreaterThan(0);
  });
  it('puts the arrival on the path, 1 m inside its edge', () => {
    expect(P.pathGap(P.HILLPATH_SPAWN.x, P.HILLPATH_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('keeps the climb gentle: under the 12 degree cap, from the foot to the lookout', () => {
    expect(Math.atan2(P.HILL.rise, P.HILL.pathM) * 180 / Math.PI).toBeLessThan(P.HILL.maxDeg);
    expect(P.hillY(P.HILLPATH_SPAWN.x, P.HILLPATH_SPAWN.z)).toBeLessThan(P.hillY(P.LOOKOUT.x, P.LOOKOUT.z));
  });
  it('keeps trees, rocks and bamboo inside the bounds and off the path', () => {
    for (const t of [...P.hillTrees(), ...P.hillRocks()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.HILLPATH_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk the whole hill: from the foot up to the lookout, the bench, the side track and both groves', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.HILLPATH_POIS) expect(reach(p.x, p.z) || colliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R)).toBe(true);
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
    expect(reach(P.HIDDEN_GROVE.x, P.HIDDEN_GROVE.z)).toBe(true);
  });
});
