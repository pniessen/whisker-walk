// The Clockbend contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the numbers, the spawn on a path, nothing planted in the river, and that the whole place can be walked: with the drawn walls, rails and buildings (clockbendSolids) in the way.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/clockbendplan.js';
import * as L from '../src/world/clockbendlifeplan.js';
import * as LP from '../src/world/clockbendlife.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.clockbendColliders());

const B = P.CLOCKBEND_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;

const CAT = 0.3; // how far from a solid box a cell centre must be (her middle is 0.35 m, the grid is 0.5 m)
const solids = P.clockbendSolids();
/** True where the cat could stand: inside the bounds, out of the water, clear of the drawn solids (boxes grown by her size, the keep's drum) and of the collider circles. */
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  for (const s of solids) {
    if ('r1' in s ? Math.hypot(x - s.x, z - s.z) < s.r1 + CAT : x > s.x0 - CAT && x < s.x1 + CAT && z > s.z0 - CAT && z < s.z1 + CAT) return false;
  }
  for (const c of colliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + CAT) return false;
  return true;
}
/** Flood fill on a 0.5 m grid from the spawn. */
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CLOCKBEND_SPAWN.x / step), Math.round(P.CLOCKBEND_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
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

  it('can reach every free cell of the place from the spawn (nothing is walled in) and keeps her out of the river', () => {
    const reach = flood();
    const lost = [];
    let free = 0, reached = 0;
    for (let x = B.minX; x <= B.maxX; x += 1) {
      for (let z = B.minZ; z <= B.maxZ; z += 1) {
        if (!walkable(x, z)) continue;
        free += 1;
        if (reach(x, z)) reached += 1; else if (Math.abs(x) < B.maxX) lost.push([x, z]); // (the river's two end lines at x = bounds are its closed edge, never a place to stand)
      }
    }
    expect(free).toBeGreaterThan(3000);
    expect(lost).toEqual([]);
    expect(reached).toBeGreaterThan(3000);
    // the river: no cell of the water is within her reach
    for (let x = B.minX; x <= B.maxX; x += 0.5) for (let z = -10; z <= 8; z += 0.5) if (P.inWater(x, z)) expect(reach(x, z)).toBe(false);
  });
  it('stands nothing on a path: no solid, tree, lamp or box lies on a path centreline (her width kept clear)', () => {
    const off = [];
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
        if (!walkable(x, z)) off.push([x, z]);
      }
    }
    expect(off).toEqual([]);
    const onWall = (k) => P.RIVER_WALL.some(([ax, az, bx]) => k.z === az && k.x >= Math.min(ax, bx) && k.x <= Math.max(ax, bx)); // (the wall ends flush with a bridge rail at a path edge, on purpose)
    for (const c of colliders().filter((k) => k.r < 1 && !onWall(k))) expect(P.pathGap(c.x, c.z)).toBeGreaterThan(c.r - 0.05); // (the tower's circle is where the east path ends, on purpose)
  });
  it('keeps the foreshore ramp clear and open: the cat walks down it from the embankment to the strip, never dropped (flat ground, slope under 10 degrees)', () => {
    const reach = flood();
    const r = P.FORESHORE.ramp;
    for (let z = r.fromZ; z >= r.toZ; z -= 0.5) expect(reach(r.x, z)).toBe(true);
    expect(reach(r.x, P.FORESHORE.minZ + 1.5)).toBe(true);
    expect(reach(P.LANDING.x, P.LANDING.z + P.LANDING.d / 2 + 0.5)).toBe(true); // the top of the landing steps
  });
  it('closes the north edge with the terrace, gives every bridge a rail on each side, and keeps every drawn piece inside the bounds, dry, and the points of interest standable', () => {
    for (const d of Object.values(P.DECKS)) {
      const rails = P.bridgeRails().filter((s) => s.x0 >= d.minX - 0.01 && s.x1 <= d.maxX + 0.01);
      expect(new Set(rails.map((r) => r.x0)).size).toBe(2); // one rail line on each long side (the westfoot's stops where it crosses the foreshore strip)
      expect(rails.some((r) => r.z0 === d.minZ)).toBe(true);
    }
    expect(solids.some((s) => 'x0' in s && s.x0 <= B.minX && s.x1 >= B.maxX && s.z1 >= P.TERRACE.maxZ)).toBe(true);
    for (const p of [P.KEEP, P.BUS, P.MARKET_HALL, ...P.LAMPS]) {
      const x = p.x ?? (p.minX + p.maxX) / 2, z = p.z ?? (p.minZ + p.maxZ) / 2;
      expect(inside(x, z)).toBe(true);
      expect(P.inWater(x, z)).toBe(false);
    }
    for (const p of P.CLOCKBEND_POIS) expect(walkable(p.x, p.z)).toBe(true);
  });
});

// Slice 2 (the life): the animals are drawn from the life plan, stroll as a pure function of one clock, notice the cat, ring only existing sounds, and hold still under reduced motion.
describe('Clockbend: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  const mk = async () => {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    return build;
  };
  it('draws Tuppence, five ravens, two swans, two ducks and the two passengers, in a handful of meshes, and disposes twice cleanly', async () => {
    const build = await mk();
    const s = new THREE.Scene(), area = build(s), before = s.children.length, life = area.life({});
    expect(s.children.length).toBe(before + 1);
    expect(life.group.children).toHaveLength(1 + L.RAVENS.length + L.SWANS.length + L.DUCKS.length + L.PASSENGERS.length);
    let meshes = 0;
    life.group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(120);
    expect(() => { life.update(0.016, 0, at(2, 14)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('strolls along the plan routes only, the same way for the same clock, inside the bounds and out of the water', () => {
    const o = { x: 0, z: 0, yaw: 0 }, o2 = { x: 9, z: 9, yaw: 9 };
    for (const r of [L.TUPPENCE, ...L.RAVENS, ...L.SWANS, ...L.DUCKS]) for (let T = 0; T < 120; T += 1.7) {
      expect(LP.routePose(r.route, 0.3, T, 2, o)).toEqual(LP.routePose(r.route, 0.3, T, 2, o2));
      const xs = r.route[0].map((p) => p.x), zs = r.route[0].map((p) => p.z);
      expect(o.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9);
      expect(o.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
      expect(o.z).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9);
      expect(o.z).toBeLessThanOrEqual(Math.max(...zs) + 1e-9);
      expect(inside(o.x, o.z) && !P.inWater(o.x, o.z)).toBe(true);
    }
  });
  it('turns each animal toward the cat inside its radius and not outside it', async () => {
    const build = await mk();
    const life = build(new THREE.Scene()).life({});
    life.update(0.1, 0, at(-40, -35));
    expect(life.state().animals.every((a) => a.noticed === 0)).toBe(true);
    life.update(0.1, 0, at(L.TUPPENCE.spot.x, L.TUPPENCE.spot.z + 2));
    const t = life.state().animals.find((a) => a.name === 'tuppence');
    expect(t.noticed).toBe(1);
    expect(Math.abs(t.yaw)).toBeLessThan(1.6); // she faces the cat, who is to her south-east of her spot (+z)
    life.dispose();
  });
  it('holds still under reduced motion and moves with the clock otherwise', async () => {
    const build = await mk();
    const run = (reducedMotion) => {
      const life = build(new THREE.Scene()).life({ reducedMotion });
      const first = JSON.stringify(life.state().animals);
      for (let i = 0; i < 100; i++) life.update(0.1, i * 0.1, at(40, 30));
      const last = JSON.stringify(life.state().animals);
      life.dispose();
      return first === last;
    };
    expect(run(true)).toBe(true);
    expect(run(false)).toBe(false);
  });
  it('rings only existing sounds at the plan sound spots, while the cat is near, and nothing when she is away', async () => {
    const src = readSource('src/audiosounds.js');
    for (const spot of L.SOUND_SPOTS) expect(src, spot.kind).toMatch(new RegExp('\\b' + LP.SOUND_OF[spot.kind][0] + '\\(volume'));
    const build = await mk();
    const calls = [];
    const audioStub = new Proxy({}, { get: (_, k) => () => calls.push(k) });
    const life = build(new THREE.Scene()).life({ audio: audioStub });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(40, 30));
    expect(calls).toEqual([]);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(2, 14.3));
    expect(calls.length).toBeGreaterThan(0);
    life.dispose();
  });
  it('keeps the life plain: no clock, no random number, and the plan imports no THREE', () => {
    for (const f of ['src/world/clockbendlifeplan.js', 'src/world/clockbendlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/clockbendlifeplan.js')).not.toMatch(/from 'three'/);
  });
});
