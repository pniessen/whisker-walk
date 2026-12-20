// The Marrakech Souk contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout) walks the plan's own ground with the walk's rules: the flood below asks the ground's canStep and the colliders for every 0.25 m step.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/soukplan.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.SOUK_BOUNDS;
const G = P.MARRAKECHSOUK_GROUND;
const STEP = 0.25;

/** Every cell a cat WALKING can stand on from the spawn: 0.25 m grid, eight neighbours, each step asked of the ground and the colliders. */
function flood() {
  const colliders = P.marrakechSoukColliders();
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const at = (i, j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const ok = (i, j) => { const [x, z] = at(i, j); return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const seen = new Uint8Array(nx * nz);
  const stack = [[Math.round((P.SOUK_SPAWN.x - B.minX) / STEP), Math.round((P.SOUK_SPAWN.z - B.minZ) / STEP)]];
  seen[stack[0][0] * nz + stack[0][1]] = 1;
  const cells = [];
  while (stack.length) {
    const [i, j] = stack.pop(); const [x, z] = at(i, j);
    cells.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1; stack.push([p, q]);
    }
  }
  return { cells, colliders, near: (x, z, d = 0.6) => cells.some((c) => Math.hypot(c.x - x, c.z - z) <= d) };
}
let cached;
const walk = () => (cached ??= flood());
const inRect = (x, z, x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
/** The places she may stand on the ground: the lane, the courtyard, the alley and the stair's foot. */
const groundPlace = (x, z) => inRect(x, z, -3.6, 3.6, -8, 26) || inRect(x, z, -12, 12, -30, -7) || inRect(x, z, -17.4, 0, 9.4, 12.6) || inRect(x, z, -17.4, -13.6, 7, 13);

describe('Marrakech Souk: the plan', () => {
  it('names the place (the plan\'s own name) and keeps the spawn inside the bounds', () => {
    expect(P.SOUK_NAME).toBe('The Lantern Souk');
    expect(P.SOUK_NAME).not.toMatch(/marrakech/i);
    expect(P.SOUK_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.SOUK_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.SOUK_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.SOUK_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Marrakech Souk: the layout (slice 1)', () => {
  it('lets her reach every point of interest on foot, from the spawn, with the ground and the colliders', () => {
    const { near } = walk();
    expect(P.SOUK_POIS.length).toBeGreaterThanOrEqual(5);
    for (const p of P.SOUK_POIS) expect(near(p.x, p.z), `${p.x},${p.z}`).toBe(true);
  });

  it('keeps her in the place: no reachable ground-level cell outside the lane, courtyard, alley or stair foot', () => {
    const { cells } = walk();
    const out = cells.filter((c) => c.y < 0.3 && !groundPlace(c.x, c.z));
    expect(out.slice(0, 5)).toEqual([]);
    expect(cells.length).toBeGreaterThan(8000);
  });

  it('never lets her stand in the fountain (the basin is closed all round), and puts its point of interest beside it', () => {
    const { cells, near } = walk();
    const F = P.FOUNTAIN;
    expect(cells.filter((c) => Math.hypot(c.x - F.x, c.z - F.z) < F.r - 0.2)).toEqual([]);
    const poi = P.SOUK_POIS.find((p) => Math.abs(p.x - F.x) < 0.01 && p.z > F.z + F.r);
    expect(poi).toBeDefined();
    expect(near(poi.x, poi.z, 0.3)).toBe(true);
  });

  it('keeps every path\'s centreline open: nothing solid stands on the lane, the courtyard walk, the alley or the stair', () => {
    const { colliders, near } = walk();
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          expect(colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R), `${x},${z}`).toBeUndefined();
          expect(near(x, z, 0.3), `${x},${z}`).toBe(true);
        }
      }
    }
  });

  it('makes the stair a ramp she can never be dropped from: 1 in 3 or gentler, climbed and descended step by step, every station at its height', () => {
    const S = P.STAIR;
    expect(Math.abs(S.up / (S.z0 - S.z1))).toBeLessThanOrEqual(1 / 3);
    let prev = 0;
    for (let z = S.z0; z > S.z1; z -= 0.05) {
      const y = G.y(S.x, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9); // it never dips on the way up
      expect(G.canStep(S.x, z, S.x, z - 0.05)).toBe(true);
      expect(G.canStep(S.x, z - 0.05, S.x, z)).toBe(true); // and every climb has its drop
      prev = y;
    }
    expect(G.y(S.x, S.z1)).toBeCloseTo(P.ROOF.up, 6);
    const rises = P.CLIMB.map((c, i) => c.up - (i ? P.CLIMB[i - 1].up : 0));
    for (const r of rises) { expect(r).toBeGreaterThanOrEqual(0.9); expect(r).toBeLessThanOrEqual(1.3 + 1e-9); } // the plan's rises
    const { near } = walk();
    for (const c of P.CLIMB) { expect(G.y(c.x, c.z)).toBeCloseTo(c.up, 1); expect(near(c.x, c.z, 0.3)).toBe(true); }
  });

  it('reaches the roof, the plank and its ledge only by the stair, and the lane stays open under the plank', () => {
    const { cells, near } = walk();
    const high = cells.filter((c) => c.y > 4);
    expect(high.length).toBeGreaterThan(1500);
    for (const c of high) expect(c.x <= P.PLANK.ledge.x + P.PLANK.ledge.r + 0.1 && c.z <= P.PLANK.z + P.PLANK.ledge.r + 0.1 && c.z >= P.ROOF.zMin - 0.1, `${c.x},${c.z}`).toBe(true);
    expect(near(P.PLANK.ledge.x, P.PLANK.z, 0.3)).toBe(true);
    for (let x = 0.5; x <= 2.1; x += 0.25) expect(near(x, P.PLANK.z, 0.01), `lane at ${x}`).toBe(true); // the plank stops short of the east side
    const lane = cells.filter((c) => c.y < 0.3 && Math.abs(c.z - P.PLANK.z) < 0.3 && Math.abs(c.x) < 2);
    expect(lane.length).toBeGreaterThan(8);
  });

  it('puts the scatter where it can be seen and used: pots in the courtyard, jars and wool in the courtyard or on the roof, none on a path', () => {
    for (const t of P.orangeTrees()) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.5); expect(Math.abs(t.x)).toBeLessThan(9); expect(t.z).toBeLessThan(-10); }
    expect(P.orangeTrees().length).toBe(4);
    const jars = P.jars();
    expect(jars.length).toBe(10);
    for (const j of jars.slice(5)) expect(j.x > P.ROOF.xMin && j.x < P.ROOF.xMax && j.z > P.ROOF.zMin && j.z < -5).toBe(true);
    for (const j of jars.slice(0, 5)) expect(P.pathGap(j.x, j.z)).toBeGreaterThan(0.5);
    expect(P.woolLines().length).toBe(8);
    for (const w of P.woolLines()) expect(w.x > P.ROOF.xMin && w.x < P.ROOF.xMax && w.z > P.ROOF.zMin && w.z < -5).toBe(true);
  });
});

describe('Marrakech Souk: the built place', () => {
  it('builds a walkable place behind the switch: its ground is the plan\'s, and it has nothing alive', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    expect(area.name).toBe('The Lantern Souk');
    expect(area.ground).toBe(P.MARRAKECHSOUK_GROUND);
    expect(area.colliders.length).toBeGreaterThan(300);
    expect(area.pois.length).toBeGreaterThanOrEqual(5);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.ground.y(area.spawn.x, area.spawn.z)).toBe(0);
    expect(scene.children.length).toBeGreaterThan(10);
  });
});
