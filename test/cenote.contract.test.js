// The Cenote Pueblo contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The numbers of the place are Codex's plan (test/cenotepueblo.contract.test.js reads the plan on its own); these rows read the world's layer on top of it (src/world/cenoteplan.js).
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/cenoteplan.js';
import * as Q from '../src/world/cenotepuebloplan.js';
import { MAX_PATH_GRADE, STEP_MAX } from '../src/ground.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.CENOTE_BOUNDS;
const S = P.CENOTE_SPAWN;
const colliders = P.cenoteColliders();
const ground = P.createCenoteGround();
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const hit = (x, z, pad = CAT_R) => colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const inPool = (x, z) => !P.onPath(x, z) && Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) <= Q.CENOTE.r;
const walkable = (x, z) => inside(x, z) && !inPool(x, z) && !hit(x, z);
/** Every 0.5 m cell a child without Sea Legs can reach from the spawn: dry, clear of solids, and each step allowed by the ground's own edge rule. */
function flood() {
  const step = 0.5, seen = new Set(), q = [[Math.round(S.x / step), Math.round(S.z / step)]];
  while (q.length) {
    const [i, j] = q.pop(), key = i + ',' + j;
    if (seen.has(key) || !walkable(i * step, j * step)) continue;
    seen.add(key);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ground.canStep(i * step, j * step, (i + di) * step, (j + dj) * step)) q.push([i + di, j + dj]);
  }
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let c = -d; c <= d; c += step) if (Math.hypot(a, c) <= d && seen.has(Math.round((x + a) / step) + ',' + Math.round((z + c) / step))) return true; return false; };
  return { seen, near, step };
}

describe('Cenote Pueblo: the layout', () => {
  it('takes its name, bounds, spawn and points of interest from the plan', () => {
    expect(P.CENOTE_NAME).toBe(Q.CENOTEPUEBLO_NAME);
    expect(P.CENOTE_BOUNDS).toBe(Q.CENOTEPUEBLO_BOUNDS);
    expect(P.CENOTE_SPAWN).toBe(Q.CENOTEPUEBLO_SPAWN);
    expect(P.CENOTE_POIS).toBe(Q.CENOTEPUEBLO_POIS);
    expect(P.CENOTE_WATER).toEqual({ id: 'cenote', kind: 'circle', x: 0, z: 40, r: 8, shallow: 3 });
  });
  it('puts the spawn on dry ground, on the lane side of the water, clear of every solid', () => {
    expect(inside(S.x, S.z)).toBe(true);
    expect(inPool(S.x, S.z)).toBe(false);
    expect(hit(S.x, S.z)).toBeUndefined();
    expect(ground.y(S.x, S.z)).toBe(0);
  });
  it('reaches every free point of interest from the spawn on foot, ground edges included', () => {
    const { seen, near } = flood();
    expect(seen.size).toBeGreaterThan(8000);
    for (const p of P.CENOTE_POIS) { if (inPool(p.x, p.z)) continue; const c = hit(p.x, p.z, 0); expect(near(p.x, p.z, c ? c.r + CAT_R + 2 : 0.5), `${p.x},${p.z}`).toBe(true); }
  });
  it('reaches the whole lane, the landings and the plaza (nothing walls her out of any part of the hill)', () => {
    const { seen } = flood();
    for (let z = 30; z >= -44; z -= 1) expect(seen.has('0,' + Math.round(z / 0.5)), `lane z ${z}`).toBe(true);
    for (const [x, z] of [[-6, -38], [6, -38], [-8, -33], [8, -33]]) expect(seen.has(Math.round(x / 0.5) + ',' + Math.round(z / 0.5)), `plaza ${x},${z}`).toBe(true);
  });
  it('never lets her walk into the water band by land, and keeps the apron a clear ring all round', () => {
    const { seen, step } = flood();
    for (const key of seen) { const [i, j] = key.split(',').map(Number); expect(inPool(i * step, j * step)).toBe(false); }
    for (let a = 0; a < 360; a += 5) { // the ring r 8..9.2: a collider never closer than 0.5 m outside it, walkable at its middle where it is inside the box
      const x = Q.CENOTE.x + Math.cos((a * Math.PI) / 180) * 8.6, z = Q.CENOTE.z + Math.sin((a * Math.PI) / 180) * 8.6;
      if (inside(x, z)) expect(hit(x, z), `apron ${a}`).toBeUndefined();
    }
    for (const c of colliders) expect(Math.hypot(c.x - Q.CENOTE.x, c.z - Q.CENOTE.z) - c.r, `${c.x},${c.z}`).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5 - 1e-9);
  });
  it('stands nothing on the lane or the plaza strip (its middle 3 m wide), the landings or the terraces paths', () => {
    for (const c of colliders) expect(Q.pathGap(c.x, c.z) - c.r, `${c.x},${c.z} r${c.r}`).toBeGreaterThanOrEqual(-0.05);
  });
  it('climbs the hill by ramps under 10 degrees and three flat landings, and never drops her going uphill', () => {
    expect(P.hillY(30)).toBe(0);
    let prev = 0, flat = 0;
    for (let z = 30; z >= -50; z -= 0.5) {
      const y = ground.y(0, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
      expect((y - prev) / 0.5).toBeLessThanOrEqual(Math.tan((10 * Math.PI) / 180) + 1e-9);
      if (z < 30 && Math.abs(y - prev) < 1e-9) flat += 0.5;
      prev = y;
    }
    expect(prev).toBeCloseTo(Q.LANE.rise, 5);
    expect(flat).toBeGreaterThanOrEqual(30); // the two landings and the plaza
    expect(Q.LANE.maxSlope).toBeLessThan(MAX_PATH_GRADE);
    for (const x of [-40, -9, 0, 9, 40]) expect(ground.y(x, -10)).toBe(ground.y(0, -10)); // the same height across the hillside: a house's door and the lane agree
  });
  it('puts the doorway and the iguana wall on flat landings and the plaza on the top', () => {
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z - 4));
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z + 4));
    expect(P.hillY(Q.IGUANA_WALL.z - 4)).toBe(P.hillY(Q.IGUANA_WALL.z + 4));
    expect(P.hillY(Q.PLAZA.z)).toBeCloseTo(Q.LANE.rise, 5);
  });
  it('lets every root stair and the apron stand on the flat (no step of the ground there is a wall or a drop)', () => {
    for (const s of Q.ROOT_STAIRS) {
      expect(ground.y(s.x, s.z)).toBe(0);
      for (let a = 0; a < 360; a += 30) expect(ground.canStep(s.x, s.z, s.x + Math.cos(a) * 1.5, s.z + Math.sin(a) * 1.5)).toBe(true);
    }
    expect(STEP_MAX).toBeGreaterThan(0);
  });
  it('keeps the rim clear of the apron and open to the north (the lane arrives), 2 to 3.5 m of limestone round the rest', () => {
    const angles = P.rimAngles();
    expect(angles.length).toBeGreaterThan(10);
    expect(Math.min(...angles)).toBeGreaterThan(0);
    expect(Math.max(...angles)).toBeLessThan(180);
    expect(P.RIM.inner).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5);
  });
});
