// The Clockbend contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, nothing planted in the river, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/clockbendplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.clockbendColliders());

const B = P.CLOCKBEND_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;

/** Colliders as segments: the river wall pieces (the bridges and the ramp gap are where they stop) and the tree, tower and box circles. */
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  if (P.RIVER_WALL.some(([ax, az, bx, bz]) => az === bz && Math.abs(z - az) < 0.3 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx))) return false; // the wall itself
  for (const c of colliders()) if (Math.hypot(x - c.x, z - c.z) < c.r) return false;
  return true;
}
/** Flood fill on a 0.5 m grid from the spawn; a cell step is refused when it crosses a wall piece. */
function flood() {
  const step = 0.5;
  const crossesWall = (x1, z1, x2, z2) => P.RIVER_WALL.some(([ax, az, bx, bz]) => {
    if (az !== bz) return false;
    return (z1 - az) * (z2 - az) < 0 && Math.max(x1, x2) >= Math.min(ax, bx) && Math.min(x1, x2) <= Math.max(ax, bx);
  });
  const seen = new Set();
  const q = [[Math.round(P.CLOCKBEND_SPAWN.x / step), Math.round(P.CLOCKBEND_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!crossesWall(i * step, j * step, (i + a) * step, (j + b) * step)) q.push([i + a, j + b]);
    }
  }
  return (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
}

describe('Clockbend: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.CLOCKBEND_NAME).toBe('Clockbend');
    expect(B).toEqual({ minX: -44, maxX: 44, minZ: -38, maxZ: 38 });
    expect(P.CLOCKBEND_SPAWN).toEqual({ x: 2, z: 12 });
    expect(P.parkTrees()).toHaveLength(13);
    expect(P.parkBenches()).toHaveLength(4);
    expect(P.parkTrees()).toEqual(P.parkTrees()); // seeded: the same every time
  });
  it('puts the arrival on a path, 1 m inside its edge, not in the river', () => {
    expect(P.pathGap(P.CLOCKBEND_SPAWN.x, P.CLOCKBEND_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CLOCKBEND_SPAWN.x, P.CLOCKBEND_SPAWN.z)).toBe(false);
  });
  it('keeps everything dry and inside the bounds, and trees off the paths', () => {
    for (const t of P.parkTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const b of P.parkBenches()) { expect(inside(b.x, b.z)).toBe(true); expect(P.inWater(b.x, b.z)).toBe(false); }
    for (const p of [P.BUS_STOP, ...P.BUS_BOXES, P.TOWER, ...P.CLOCKBEND_POIS]) { expect(inside(p.x, p.z)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk to the tower, the bus stop, the north bank, every point of interest and the foreshore', () => {
    const reach = flood();
    expect(reach(P.TOWER.x, P.TOWER.z + P.TOWER.side)).toBe(true);
    expect(reach(P.BUS_STOP.x, P.BUS_STOP.z + 1)).toBe(true);
    expect(reach(26, -12)).toBe(true); // over the east bridge
    expect(reach(-18, -12)).toBe(true); // over the west bridge
    for (const p of P.CLOCKBEND_POIS) expect(reach(p.x, p.z)).toBe(true);
    expect(reach(-20, 6.5)).toBe(true); // the foreshore, by the ramp
  });
  it('has a foreshore ramp under 10 degrees that goes through a gap in the river wall', () => {
    const r = P.FORESHORE.ramp;
    expect(Math.atan2(r.drop, Math.abs(r.fromZ - r.toZ)) * 180 / Math.PI).toBeLessThan(10);
    const wall = P.RIVER_WALL.filter(([, az, , bz]) => az === 8 && bz === 8);
    expect(wall.some(([ax, , bx]) => Math.min(ax, bx) <= r.x && r.x <= Math.max(ax, bx))).toBe(false);
  });
});
