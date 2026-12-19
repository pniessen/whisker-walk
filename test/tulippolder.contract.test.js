// The Tulip Polder contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, nothing solid or wet on a path, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/tulippolderplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.polderColliders());

const B = P.TULIPPOLDER_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
/** The dyke is walkable only along its top path and up its two ramps (the slope itself is not ground to walk). */
function dykeOk(x, z) {
  if (x >= P.DYKE.minX && x <= P.DYKE.maxX) {
    if (Math.abs(x - P.DYKE.topX) <= P.DYKE.topPathW / 2) return true;
    return P.DYKE.ramps.some((r) => Math.abs(z - r.z) <= r.w / 2 && x >= Math.min(r.fromX, r.toX) && x <= Math.max(r.fromX, r.toX));
  }
  return true;
}
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z) || !dykeOk(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.TULIPPOLDER_SPAWN.x / step), Math.round(P.TULIPPOLDER_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Tulip Polder: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.TULIPPOLDER_NAME).toBe('Tulip Polder');
    expect(B).toEqual({ minX: -60, maxX: 60, minZ: -50, maxZ: 50 });
    expect(P.TULIPPOLDER_SPAWN).toEqual({ x: 50, z: 44 });
    expect(P.FIELDS).toHaveLength(4);
    expect(P.ditches()).toHaveLength(16);
    expect(P.DYKE.ramps).toHaveLength(2);
    expect(P.poplars()).toEqual(P.poplars()); // seeded: the same every time
    expect(P.willows()).toEqual(P.willows());
  });
  it('puts the arrival on a path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.TULIPPOLDER_SPAWN.x, P.TULIPPOLDER_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.TULIPPOLDER_SPAWN.x, P.TULIPPOLDER_SPAWN.z)).toBe(false);
  });
  it('keeps the dyke ramps gentle (1 in 5 or flatter) and meeting the top path', () => {
    for (const r of P.DYKE.ramps) {
      expect(r.rise / Math.abs(r.fromX - r.toX)).toBeLessThanOrEqual(0.2 + 1e-9);
      expect(Math.abs(r.toX - P.DYKE.topX)).toBeLessThanOrEqual(P.DYKE.topPathW / 2);
    }
  });
  it('keeps trees, props and points of interest inside the bounds, dry, and off the paths', () => {
    for (const t of [...P.poplars(), ...P.willows()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of [...P.TULIPPOLDER_POIS, P.MILL, P.BARN, P.STORK_POLE, P.WINCH_POST, P.BARGE]) expect(inside(p.x, p.z)).toBe(true);
    for (const p of P.TULIPPOLDER_POIS) expect(P.inWater(p.x, p.z)).toBe(false);
  });
  it('lets the cat walk everywhere: both dyke ramps and the top, every bridge, and every point of interest', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(20000);
    for (const p of P.TULIPPOLDER_POIS) expect(reach(p.x, p.z)).toBe(true);
    for (const r of P.DYKE.ramps) { expect(reach(r.fromX, r.z)).toBe(true); expect(reach(P.DYKE.topX, r.z)).toBe(true); }
    expect(reach(7, -15)).toBe(true); // over the lifting bridge
    expect(reach(8, -45)).toBe(true); // out on the north jetty
    for (const f of P.FIELDS) expect(reach((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2)).toBe(true); // every field, over its plank bridge
  });
});
