// The Sunreed (Pyramids) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, nothing solid or wet on a path, the wall with no gap, and that the place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/pyramidsplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.pyramidsColliders());

const B = P.PYRAMIDS_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.PYRAMIDS_SPAWN.x / step), Math.round(P.PYRAMIDS_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Sunreed (Pyramids): the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.PYRAMIDS_NAME).toBe('Sunreed');
    expect(B).toEqual({ minX: -44, maxX: 44, minZ: -38, maxZ: 38 });
    expect(P.PYRAMIDS_SPAWN).toEqual({ x: 20, z: 27 });
    expect(P.JETTIES).toHaveLength(3);
    expect(P.STALLS).toHaveLength(6);
    expect(P.STORES).toHaveLength(3);
    expect(P.palms()).toEqual(P.palms()); // seeded: the same every time
  });
  it('puts the arrival on a path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.PYRAMIDS_SPAWN.x, P.PYRAMIDS_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.PYRAMIDS_SPAWN.x, P.PYRAMIDS_SPAWN.z)).toBe(false);
  });
  it('keeps the world edge closed: the wall has no gap, the rail is open only at the three jetties', () => {
    const wall = P.wallColliders();
    for (let z = P.WALL.minZ; z < P.WALL.maxZ; z += 0.25) expect(wall.some((c) => Math.hypot(P.WALL.x - c.x, z - c.z) < c.r)).toBe(true);
    for (const [a, b] of P.RAIL.gaps) expect(P.railColliders().some((c) => c.z > a && c.z < b)).toBe(false);
    for (const j of P.JETTIES) expect(P.RAIL.gaps.some(([a, b]) => j.z >= a && j.z <= b)).toBe(true);
  });
  it('keeps palms, props and points of interest inside the bounds, dry, and off the paths', () => {
    for (const t of P.palms()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of [P.WELL, P.BENCH, P.LOOKOUT, P.GRAIN_YARD, P.MARKET, ...P.STORES, ...P.STALLS]) expect(inside(p.x, p.z)).toBe(true);
    for (const p of P.PYRAMIDS_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk to every point of interest, over each jetty, and along the whole bank path', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.PYRAMIDS_POIS) expect(reach(p.x, p.z)).toBe(true);
    for (const j of P.JETTIES) expect(reach(24.5, j.z)).toBe(true);
    for (const s of P.STORES) expect(walkable(s.x, s.z)).toBe(false); // the stores are solid
  });
});
