// The Cappadocia (Chimney Valley) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the lane, cones and houses off the lane, and that the whole valley can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/cappadociavalleyplan.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.CAPPADOCIAVALLEY_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
// built once: rebuilding every cone and house for each cell of the flood would time out on CI
let cached;
const colliders = () => (cached ??= P.cappadociaValleyColliders());
const inCollider = (x, z, pad) => colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const walkable = (x, z) => inside(x, z) && !P.inWater(x, z) && !inCollider(x, z, CAT_R);
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CAPPADOCIAVALLEY_SPAWN.x / step), Math.round(P.CAPPADOCIAVALLEY_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Chimney Valley (Cappadocia): the plan', () => {
  it('names the place (a working name) and pins the numbers', () => {
    expect(P.CAPPADOCIAVALLEY_NAME).toBe('Chimney Valley');
    expect(B).toEqual({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
    expect(P.CAPPADOCIAVALLEY_SPAWN).toEqual({ x: -40, z: 34 });
    expect(P.cones()).toHaveLength(P.CHIMNEYS.count);
    expect(P.cones()).toEqual(P.cones()); // seeded: the same every time
  });
  it('puts the arrival on the lane, 1 m inside its edge', () => {
    expect(P.pathGap(P.CAPPADOCIAVALLEY_SPAWN.x, P.CAPPADOCIAVALLEY_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('keeps cones, houses and orchard trees inside the bounds and off the lane', () => {
    for (const t of [...P.cones(), ...P.houses(), ...P.orchardTrees()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.CAPPADOCIAVALLEY_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('keeps the colliders inside the bounds and clear of the spawn', () => {
    for (const c of colliders()) expect(inside(c.x, c.z)).toBe(true);
    expect(inCollider(P.CAPPADOCIAVALLEY_SPAWN.x, P.CAPPADOCIAVALLEY_SPAWN.z, CAT_R)).toBe(false);
  });
  it('lets the cat walk the whole valley: the bakery, the pottery yard, the well, the launch field, the pigeon wall, the grove and the orchard', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(8000);
    for (const p of P.CAPPADOCIAVALLEY_POIS) expect(reach(p.x, p.z) || inCollider(p.x, p.z, CAT_R)).toBe(true);
    expect(reach(P.LAUNCH_FIELD.x, P.LAUNCH_FIELD.z)).toBe(true);
  });
});
