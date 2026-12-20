// The Zinc Quays (Paris) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, walls that open only at the footbridge, nothing solid or wet on a path, and that the place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/parisplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.quaysColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider

const B = P.PARIS_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.PARIS_SPAWN.x / step), Math.round(P.PARIS_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('The Zinc Quays (Paris): the plan', () => {
  it('names the place and pins the numbers (an invented river town, no real names)', () => {
    expect(P.PARIS_NAME).toBe('The Zinc Quays');
    expect(B).toEqual({ minX: -42, maxX: 42, minZ: -36, maxZ: 36 });
    expect(P.PARIS_SPAWN).toEqual({ x: 0, z: 31 });
    expect(P.BOXES).toHaveLength(8);
    expect(P.CAFE.tables).toHaveLength(6);
    expect(P.planeTrees()).toEqual(P.planeTrees()); // seeded: the same every time
  });
  it('puts the arrival on a path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z)).toBe(false);
  });
  it('opens the river walls only where the footbridge lands, and the bridge deck spans both', () => {
    const cols = colliders();
    for (const w of [P.NORTH_WALL, P.PARAPET]) {
      expect(w.gap[0]).toBeGreaterThanOrEqual(P.FOOTBRIDGE.deck.minX - 1);
      expect(w.gap[1]).toBeLessThanOrEqual(P.FOOTBRIDGE.deck.maxX + 1);
      const blocked = (x) => cols.some((c) => c.z === w.z && c.r === w.r && Math.abs(c.x - x) < c.r + CAT_R);
      for (let x = w.minX; x < w.gap[0] - 1.5; x += 0.25) expect(blocked(x)).toBe(true); // closed all along, no slip between the circles
      for (let x = w.gap[1] + 1.5; x < w.maxX; x += 0.25) expect(blocked(x)).toBe(true);
      for (let x = P.FOOTBRIDGE.deck.minX; x <= P.FOOTBRIDGE.deck.maxX; x += 0.25) expect(blocked(x)).toBe(false); // open across the whole deck
    }
    expect(P.FOOTBRIDGE.deck.minZ).toBeLessThan(P.NORTH_WALL.z);
    expect(P.FOOTBRIDGE.deck.maxZ).toBeGreaterThan(P.PARAPET.z);
  });
  it('keeps trees and points of interest inside the bounds, dry, and trees off the paths', () => {
    for (const t of P.planeTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.PARIS_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk everywhere: both quays and the towpath by the stairs, the bridge, the garden, and every point of interest', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.PARIS_POIS) expect(reach(p.x, p.z)).toBe(true);
    for (const s of P.LEVELS.stairs) { expect(reach(s.x, 4)).toBe(true); expect(reach(s.x, 8.5)).toBe(true); }
    expect(reach(P.FOOTBRIDGE.x, -14)).toBe(true); // the bridge's north half
  });
});
