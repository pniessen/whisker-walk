// The Canal Lock contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the meadow path, water that runs edge to edge and is crossed only at the footbridge and the towpath, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/canallockplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.canalLockColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.CANALLOCK_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CANALLOCK_SPAWN.x / step), Math.round(P.CANALLOCK_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let b = -d; b <= d; b += step) if (reach(x + a, z + b)) return true; return false; };
  return { reach, near, size: seen.size };
}

describe('Canal Lock: the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.CANALLOCK_NAME).toBe('Canal Lock');
    expect(B).toEqual({ minX: -60, maxX: 60, minZ: -25, maxZ: 45 });
    expect(P.CANALLOCK_SPAWN).toEqual({ x: -52, z: 28 });
    expect(P.POUNDS.upper.waterY - P.POUNDS.lower.waterY).toBeCloseTo(P.LOCK.riseM, 5);
    expect(P.WINDLASS_POSTS).toHaveLength(3);
    expect(P.willows()).toEqual(P.willows()); // seeded: the same every time
  });
  it('puts the arrival on the meadow path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.CANALLOCK_SPAWN.x, P.CANALLOCK_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CANALLOCK_SPAWN.x, P.CANALLOCK_SPAWN.z)).toBe(false);
  });
  it('runs the canal edge to edge, dry only on the footbridge (the towpath stays on the south bank)', () => {
    expect(P.inWater(-40, -3)).toBe(true);
    expect(P.inWater(30, -3)).toBe(true);
    expect(P.inWater(P.FOOTBRIDGE.x, -3)).toBe(false);
    expect(P.inWater(0, 4)).toBe(false); // the towpath at the lock
  });
  it('keeps willows and reeds inside the bounds and off the paths', () => {
    for (const t of P.willows()) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.CANALLOCK_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both banks over the footbridge: the lock, the cottage gate, Wren, the boatyard and the far bank', () => {
    const { reach, near, size } = flood();
    expect(size).toBeGreaterThan(8000);
    expect(reach(P.FOOTBRIDGE.x, -3)).toBe(true);
    expect(reach(P.FOOTBRIDGE.x, -12)).toBe(true); // the far (north) bank end of the footbridge
    for (const p of P.CANALLOCK_POIS) expect(reach(p.x, p.z) || near(p.x, p.z, P.inWater(p.x, p.z) ? 4 : 0)).toBe(true);
  });
});
