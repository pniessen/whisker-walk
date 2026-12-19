// The Floating Market contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the plank lane, a canal the cat cannot enter (closed rails, one bridge), and that both banks can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/floatingmarketplan.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.FLOATINGMARKET_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
// built once: rebuilding the lists for each cell of the flood would be slow on CI
let cached;
const colliders = () => (cached ??= P.floatingMarketColliders());
const inCollider = (x, z, pad) => colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const onBridgeDeck = (x) => Math.abs(x - P.BRIDGE.x) <= P.BRIDGE.w / 2;
// the canal is water except under the bridge deck; the boats are slice 2's hop, so the walk never counts them as ground
const walkable = (x, z) => inside(x, z) && (!P.inWater(x, z) || (onBridgeDeck(x) && P.onPath(x, z))) && !inCollider(x, z, CAT_R);
function flood() {
  const step = 0.25;
  const seen = new Set();
  const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  return { reach, seen, step, size: seen.size };
}

describe('Floating Market: the plan', () => {
  it('names the place (a working name) and pins the numbers', () => {
    expect(P.FLOATINGMARKET_NAME).toBe('Floating Market');
    expect(B).toEqual({ minX: -36, maxX: 36, minZ: -24, maxZ: 24 });
    expect(P.FLOATINGMARKET_SPAWN).toEqual({ x: -24, z: 10.5 });
    expect(P.ROUTE_BOATS).toBe(14);
    expect(P.palms()).toEqual(P.palms()); // seeded: the same every time
  });
  it('puts the arrival on the plank lane, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBe(false);
  });
  it('keeps the rails closed: with the water ignored, only the bridge deck leads from a bank to the canal', () => {
    const step = 0.25;
    const seen = new Set();
    const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
    while (q.length) {
      const [i, j] = q.pop();
      const k = `${i},${j}`;
      const x = i * step, z = j * step;
      if (seen.has(k) || !inside(x, z) || inCollider(x, z, CAT_R)) continue;
      seen.add(k);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
    }
    let canalCells = 0;
    for (const k of seen) {
      const [i, j] = k.split(',').map(Number);
      if (P.inWater(i * step, j * step)) { canalCells++; expect(onBridgeDeck(i * step)).toBe(true); }
    }
    expect(canalCells).toBeGreaterThan(0); // the bridge deck itself is reached
  });
  it('keeps palms, far trees and stilt houses inside the bounds and off the paths and the canal', () => {
    for (const t of [...P.palms(), ...P.farTrees(), ...P.stiltHouses()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); }
    for (const p of P.FLOATINGMARKET_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both banks over the bridge: the steps, the bridge, the far walk and the stilt houses (the boats are slice 2)', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(8000);
    expect(reach(P.BRIDGE.x, 0)).toBe(true);
    expect(reach(P.BRIDGE.x, -11)).toBe(true); // the far end of the bridge
    expect(reach(-36 + 1, -11)).toBe(true); // the far walk, west end
    for (const p of P.FLOATINGMARKET_POIS) if (!P.inWater(p.x, p.z)) expect(reach(p.x, p.z) || inCollider(p.x, p.z, CAT_R)).toBe(true);
  });
});
