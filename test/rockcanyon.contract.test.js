// The Rock Canyon contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, nothing solid on a path, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/rockcanyonplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.canyonColliders());

const B = P.ROCKCANYON_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const inRect = (r, x, z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
const onStair = (x, z) => Math.abs(x - P.STAIR.x) <= P.STAIR.w / 2 && z <= Math.max(P.STAIR.fromZ, P.STAIR.toZ) && z >= Math.min(P.STAIR.fromZ, P.STAIR.toZ);
/** Free ground: the floor chain, the stair and the terrace, minus the solid circles (rocks, bushes, the cistern rim, the hall). */
function walkable(x, z) {
  if (!inside(x, z) || !(P.onFloor(x, z) || onStair(x, z) || inRect(P.TERRACE, x, z))) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}
function flood() {
  const step = 0.25;
  const seen = new Set();
  const q = [[Math.round(P.ROCKCANYON_SPAWN.x / step), Math.round(P.ROCKCANYON_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Rock Canyon: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.ROCKCANYON_NAME).toBe('Rock Canyon');
    expect(B).toEqual({ minX: -55, maxX: 55, minZ: -35, maxZ: 35 });
    expect(P.ROCKCANYON_SPAWN).toEqual({ x: -52, z: 0 });
    expect(P.FLOOR).toHaveLength(6);
    expect(P.FACADES).toHaveLength(12);
    expect(P.canyonRocks()).toHaveLength(14);
    expect(P.oleanders()).toHaveLength(4);
    expect(P.canyonRocks()).toEqual(P.canyonRocks()); // seeded: the same every time
  });
  it('keeps the floor 7 m wide or more, chained so each rectangle overlaps the next', () => {
    P.FLOOR.forEach((r, i) => {
      expect(Math.min(r.maxX - r.minX, r.maxZ - r.minZ)).toBeGreaterThanOrEqual(7);
      if (i > 0) { const p = P.FLOOR[i - 1]; expect(Math.min(p.maxX, r.maxX) - Math.max(p.minX, r.minX)).toBeGreaterThan(0); expect(Math.min(p.maxZ, r.maxZ) - Math.max(p.minZ, r.minZ)).toBeGreaterThan(0); }
    });
  });
  it('puts the arrival on a path, 1 m inside its edge, on the floor', () => {
    expect(P.pathGap(P.ROCKCANYON_SPAWN.x, P.ROCKCANYON_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.onFloor(P.ROCKCANYON_SPAWN.x, P.ROCKCANYON_SPAWN.z)).toBe(true);
  });
  it('keeps everything inside the bounds, on the floor, and off the paths', () => {
    for (const r of P.canyonRocks()) { expect(inside(r.x, r.z)).toBe(true); expect(P.onFloor(r.x, r.z)).toBe(true); expect(P.onPath(r.x, r.z)).toBe(false); }
    for (const o of P.oleanders()) { expect(P.onFloor(o.x, o.z)).toBe(true); expect(P.onPath(o.x, o.z)).toBe(false); }
    for (const p of [...P.ROCKCANYON_POIS, ...P.ECHO_STONES, P.LAMP_WALL, P.CISTERN, P.HALL]) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk everywhere: the stair, the terrace, the points of interest and the echo stones', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.ROCKCANYON_POIS) expect(reach(p.x, p.z)).toBe(true);
    for (const e of P.ECHO_STONES) expect(reach(e.x, e.z)).toBe(true);
    expect(reach(19, -8)).toBe(true); // halfway up the stair
    expect(reach(P.TERRACE.minX + 1, P.TERRACE.minZ + 1)).toBe(true);
    for (const f of P.FLOOR) expect(reach((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2) || colliders().some((c) => Math.hypot((f.minX + f.maxX) / 2 - c.x, (f.minZ + f.maxZ) / 2 - c.z) < c.r)).toBe(true);
  });
});
