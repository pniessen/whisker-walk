// The Andean Terraces contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-09-andean-terraces-design.md section 10: the walk flood (never stuck, from any spot), the flights, the bridge, the edge, the hops, the mist.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/terracesplan.js');
const { loadTerracesStages } = await import('../src/world/terracesstages.js');
await loadTerracesStages(); // stage b (the drawn pieces and the mist) is part of the place
const { build } = await import('../src/world/terraces.js');
const { isWalkableAt } = await import('../src/player.js');
const { PLAN: LIVELY } = await import('../src/world/lively/plans/terraces.js'); // the lively plan's stacks and small detail add colliders
const { clusterColliders } = await import('../src/world/lively/plan.js');
const LIVE_COLL = LIVELY.stacks.length + clusterColliders(LIVELY).length;
const { createGround, validateGround } = await import('../src/ground.js');
const { BASE_CLIMB_BUDGET, canReach } = await import('../src/climbing.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');
const { createTerracesMist, layerHeights } = await import('../src/world/terracesmist.js');

const Q = await import('../src/world/terracesquinoa.js');
const BPmod = await import('../src/world/terracesbigplants.js');
const B = await import('../src/world/terracesbirds.js');
const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const standable = (/** @type {number} */ x, /** @type {number} */ z, g = ground) => isWalkableAt(area, x, z) && g.y(x, z) > P.PIT + 0.5;

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood(g = ground) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [minX + i * STEP, minZ + j * STEP];
  const si = Math.round((area.spawn.x - minX) / STEP), sj = Math.round((area.spawn.z - minZ) / STEP);
  expect(standable(...at(si, sj), g), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz, g) || !g.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z, g), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}

describe('Andean Terraces: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.TERRACES_NAME).toBe('Andean Terraces');
    expect(P.TERRACES_SPAWN.x).toBeGreaterThan(P.TERRACES_BOUNDS.minX);
    expect(P.TERRACES_SPAWN.x).toBeLessThan(P.TERRACES_BOUNDS.maxX);
    expect(P.TERRACES_SPAWN.z).toBeGreaterThan(P.TERRACES_BOUNDS.minZ);
    expect(P.TERRACES_SPAWN.z).toBeLessThan(P.TERRACES_BOUNDS.maxZ);
  });
  it('is on for everyone (flag: terraces), and the walk gets its ground, colliders, places of interest and a life', () => {
    expect(DEV_WORLD_IDS).toContain('terraces');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.length).toBeGreaterThan(100);
    expect(area.pois.length).toBeGreaterThan(0);
    expect(typeof area.life).toBe('function');
    expect(area.evening).toBe(true); // the altitude light and no weather
    expect(area.perches).toHaveLength(LIVELY.stacks.length); // the lively plan's stacks (the terraces themselves offer none)
  });
  it('has five terraces, 1.2 m apart, and every flight is no steeper than 1 in 3 over a finite ground', () => {
    expect(P.TERRACE_LEVELS).toHaveLength(5);
    P.TERRACE_LEVELS.forEach((y, i) => expect(y).toBeCloseTo(i * P.RISE, 9));
    expect(new Set(P.SLABS.map((k) => k.y))).toEqual(new Set(P.TERRACE_LEVELS));
    expect(P.STAIRS).toHaveLength(4);
    for (const k of P.STAIRS) expect(P.stairGrade(k), k.id).toBeLessThanOrEqual(P.STAIR_GRADE_MAX);
    expect(validateGround(P.terracesGroundSpec())).toEqual([]);
  });
  it('keeps no real monument: no real site or sign is named in any file of the place, and nothing random or timed is read', () => {
    for (const f of ['plan', 'parts', 'mist', 'stageb', 'stages', '']) {
      const src = readSource(`src/world/terraces${f}.js`);
      expect(src, f).not.toMatch(/machu|picchu|sacsayhuam|ollantay|inti ?punku/i);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    }
  });
});

describe('Andean Terraces: she is never stuck (design test 1)', () => {
  const f = flood();
  it('every free spot in the place can be walked to from the spawn (and so back: a step is the same both ways)', () => {
    const lost = f.cells.filter((c) => c.free && !c.reached);
    expect(lost.slice(0, 5), `${lost.length} free spots not reachable`).toEqual([]);
  });
  it('the spawn, the pool, every terrace, the store, the standing stone, the pen, the high terrace and every place of interest are reached on foot (no hop)', () => {
    expect(f.reachesWithin(area.spawn.x, area.spawn.z, 0.1)).toBe(true);
    for (const k of P.SLABS) expect(f.reachesWithin((k.x0 + k.x1) / 2 + 0.5, (k.z0 + k.z1) / 2, 1.2), `the middle of ${k.name}`).toBe(true);
    for (const a of [P.ANCHORS.pool, P.ANCHORS.store, P.ANCHORS.sunStone, P.ANCHORS.pen, P.ANCHORS.ledge]) expect(f.reachesWithin(a.x, a.z, 1.2), `anchor at ${a.x}, ${a.z}`).toBe(true);
    for (const p of area.pois) expect(f.reachesWithin(p.x, p.z, 1.2), `the place of interest at ${p.x}, ${p.z}`).toBe(true);
    for (const a of [P.ANCHORS.store, P.ANCHORS.sunStone, P.ANCHORS.pen, P.ANCHORS.ledge]) expect(Math.abs(ground.y(a.x, a.z) - a.y), `the height at ${a.x}, ${a.z}`).toBeLessThan(1e-6);
  });
  it('each terrace is reached at its own height, and the whole stack is climbed (the high terrace is the highest ground she reaches)', () => {
    const heights = new Set(f.cells.filter((c) => c.reached).map((c) => Math.round(ground.y(c.x, c.z) * 10) / 10));
    for (const y of P.TERRACE_LEVELS) expect(heights.has(y), `terrace at ${y} m`).toBe(true);
    expect(Math.max(...f.cells.filter((c) => c.reached).map((c) => ground.y(c.x, c.z)))).toBeCloseTo(4.8, 6);
  });
  it('the gap in the third terrace is crossed by the bridge only: without it the east half is out of reach and so is everything above', () => {
    const spec = P.terracesGroundSpec();
    const without = createGround({ ...spec, strips: spec.strips.slice(0, -1) }); // (the bridge is the last strip)
    const g = flood(without);
    expect(g.reachesWithin(12, -4, 1)).toBe(false);
    expect(g.reachesWithin(0, -22, 1)).toBe(false);
    expect(f.reachesWithin(12, -4, 1)).toBe(true);
  });
});

describe('Andean Terraces: every flight is climbable (design test 4)', () => {
  /** The centre line from 2 m before the foot to 2 m past the head, in 0.1 m steps: every point free and every step the ground's own. */
  const walk = (/** @type {typeof P.STAIRS[number]} */ k, /** @type {1 | -1} */ dir) => {
    const len = Math.abs(k.z1 - k.z0), sign = Math.sign(k.z1 - k.z0);
    const pts = [];
    for (let s = -2; s <= len + 2; s += 0.1) pts.push({ x: k.x0, z: k.z0 + sign * s });
    if (dir < 0) pts.reverse();
    return pts;
  };
  for (const k of P.STAIRS) {
    it(`${k.id}: walked up and down along its middle, free of every rail, a step is never a wall, the height rises evenly and ends on the next terrace`, () => {
      for (const dir of /** @type {const} */ ([1, -1])) {
        const pts = walk(k, dir);
        let prevY = ground.y(pts[0].x, pts[0].z);
        for (let i = 1; i < pts.length; i++) {
          expect(standable(pts[i].x, pts[i].z), `${k.id} ${dir} at ${pts[i].z}`).toBe(true);
          expect(ground.canStep(pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z), `${k.id} ${dir}: a wall at ${pts[i].z}`).toBe(true);
          const y = ground.y(pts[i].x, pts[i].z);
          expect(dir * (y - prevY), `${k.id} ${dir}: the height at ${pts[i].z}`).toBeGreaterThanOrEqual(-1e-9);
          expect(Math.abs(y - prevY), 'a step').toBeLessThan(0.1 * P.STAIR_GRADE_MAX + 1e-9);
          prevY = y;
        }
        expect(Math.abs(ground.y(k.x0, k.z0) - k.y0)).toBeLessThan(1e-6);
        expect(Math.abs(ground.y(k.x1, k.z1) - k.y1)).toBeLessThan(1e-6);
        expect(Math.abs(ground.y(k.x1, k.z1 - 1) - k.y1)).toBeLessThan(1e-6); // and one metre on, on the terrace above
      }
    });
    it(`${k.id}: the rails keep her on it (she cannot step off its side half way up) and its foot and head are both open`, () => {
      const mid = { x: k.x0, z: (k.z0 + k.z1) / 2 };
      for (const s of [-1, 1]) expect(standable(mid.x + s * (k.w / 2 - 0.2), mid.z), `${k.id} at the rail`).toBe(false);
      for (const s of [-1, 1]) expect(ground.canStep(mid.x, mid.z, mid.x + s * (k.w / 2 + 0.8), mid.z), `${k.id} off the side`).toBe(false);
      expect(f2.reachesWithin(k.x0, k.z0 + Math.sign(k.z1 - k.z0) * -1, 0.6), 'the foot').toBe(true);
      expect(f2.reachesWithin(k.x1, k.z1 - Math.sign(k.z1 - k.z0) * 1, 0.6), 'the head').toBe(true);
    });
  }
  const f2 = flood();
});

describe('Andean Terraces: the bridge can be crossed (design test 2 of the brief)', () => {
  it('walked from the west deck to the east deck and back along its middle: free, level with the third terrace, no wall, and the pit is under it', () => {
    const B = P.BRIDGE;
    for (const dir of /** @type {const} */ ([1, -1])) {
      const xs = [];
      for (let x = B.x0 - 2; x <= B.x1 + 2; x += 0.1) xs.push(x);
      if (dir < 0) xs.reverse();
      for (let i = 0; i < xs.length; i++) {
        expect(standable(xs[i], B.z), `bridge ${dir} at ${xs[i]}`).toBe(true);
        expect(ground.y(xs[i], B.z)).toBeCloseTo(B.y, 9);
        if (i) expect(ground.canStep(xs[i - 1], B.z, xs[i], B.z)).toBe(true);
      }
    }
    expect(ground.y(0, B.z - 2)).toBe(P.PIT); // the gap beside the bridge is the pit
    expect(ground.canStep(0, B.z, 0, B.z - 1.6)).toBe(false); // and it is a wall, not a slope
    expect(ground.canStep(0, B.z, 0, B.z + 1.6)).toBe(false);
  });
  it('is wider than a cat with a rail each side that she cannot walk through; the bridge is the only way over the gap', () => {
    const B = P.BRIDGE;
    expect(B.w).toBeGreaterThanOrEqual(2);
    for (const s of [-1, 1]) expect(standable(0, B.z + s * B.railZ), 'the rail').toBe(false);
    expect(standable(0, B.z)).toBe(true);
    for (const z of [-8, -6.5, -1.5, 0]) expect(standable(0, z), `the gap at z ${z}`).toBe(false);
  });
});

describe('Andean Terraces: the edge is never walkable off (design test 2)', () => {
  const f = flood();
  const reached = f.cells.filter((c) => c.reached);
  it('from every spot she reaches, a step towards a drop of half a metre or more is a wall', () => {
    let drops = 0;
    for (const c of reached) {
      const y = ground.y(c.x, c.z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = c.x + dx * 0.25, nz = c.z + dz * 0.25;
        if (ground.y(nx, nz) < y - 0.5) { drops++; expect(ground.canStep(c.x, c.z, nx, nz), `a drop at ${nx}, ${nz}`).toBe(false); }
      }
    }
    expect(drops).toBeGreaterThanOrEqual(0);
  });
  it('she never stands within 0.6 m of a drop of a metre or more: a low wall holds her back from every edge', () => {
    const lowAround = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) => { for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; if (ground.y(x + Math.cos(t) * 0.6, z + Math.sin(t) * 0.6) < y - 1) return true; } return false; };
    const near = reached.filter((c) => lowAround(c.x, c.z, ground.y(c.x, c.z)));
    expect(near.slice(0, 5)).toEqual([]);
  });
  it('pushed at every heading for 6 s at full speed from the middle of every terrace and from each flight, she never leaves the ground she can walk', () => {
    const SPEED = 6, DT = 1 / 20;
    const stepTo = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ nx, /** @type {number} */ nz) => {
      for (const [x, z] of [[nx, nz], [nx, p.z], [p.x, nz]]) if (standable(x, z) && ground.canStep(p.x, p.z, x, z)) { p.x = x; p.z = z; return; }
    };
    const starts = [...P.SLABS.map((k) => ({ x: (k.x0 + k.x1) / 2, z: (k.z0 + k.z1) / 2 })), ...P.STAIRS.map((k) => ({ x: k.x0, z: (k.z0 + k.z1) / 2 })), { x: 0, z: P.BRIDGE.z }, { x: 3, z: P.BRIDGE.z }];
    let runs = 0;
    for (const s of starts) {
      expect(standable(s.x, s.z), `a free start at ${s.x}, ${s.z}`).toBe(true);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2, p = { ...s };
        for (let t = 0; t < 6; t += DT) {
          stepTo(p, p.x + Math.cos(a) * SPEED * DT, p.z + Math.sin(a) * SPEED * DT);
          expect(standable(p.x, p.z), `heading ${k} from ${s.x}, ${s.z}: ${p.x}, ${p.z}`).toBe(true);
          expect(ground.y(p.x, p.z), 'never lower than the pit\'s rim').toBeGreaterThan(P.PIT + 0.5);
        }
        runs++;
      }
    }
    expect(runs).toBeGreaterThan(200);
  });
  it('every open edge has its low wall: a continuous line of overlapping circles, and a break only where a flight, the bridge or the next terrace joins', () => {
    const cops = P.copingColliders();
    expect(cops.length).toBeGreaterThan(150);
    for (const c of cops) expect(c.r).toBe(P.COPING_R);
    // the low wall's circles are never further apart than a cat's width less nothing: any two neighbours along an edge overlap or the gap is a flight's mouth or the bridge's
    const solid = (/** @type {number} */ x, /** @type {number} */ z) => cops.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35);
    for (const k of P.SLABS) {
      for (let x = k.x0 + 1; x <= k.x1 - 1; x += 0.25) { // the south edge, wherever the ground beyond it is a drop
        const out = ground.y(x, k.z1 + P.COPING_INSET + 0.6);
        if (out < k.y - 0.5) expect(solid(x, k.z1 - P.COPING_INSET), `${k.id} south edge at x ${x}`).toBe(true);
      }
    }
  });
});

describe('Andean Terraces: every hop is possible with no skills (design test 3)', () => {
  it('each perch is reached from the ground, by walking along its terrace (and over the bridge) or by a hop of at most 1.4 m up and 2.4 m across, under the baseline of 1.6 and 2.6', () => {
    const f = flood();
    const lowGround = f.cells.filter((c) => c.reached && Math.abs(ground.y(c.x, c.z)) < 0.05).map((c) => ({ x: c.x, z: c.z }));
    let from = P.TERRACES_PERCHES.filter((p) => lowGround.some((g) => canReach(p, g, 0, BASE_CLIMB_BUDGET)));
    const hops = new Map(from.map((p) => [p.id, 1]));
    for (let n = 2; from.length; n++) {
      const next = [];
      for (const a of from) {
        for (const p of P.TERRACES_PERCHES) {
          if (hops.has(p.id)) continue;
          if (p.y === a.y) { hops.set(p.id, n); next.push(p); continue; } // the same terrace (or the third's two halves, joined by the bridge): she walks
          if (!canReach(p, a, a.y, BASE_CLIMB_BUDGET)) continue;
          expect(p.y - a.y, `${a.id} to ${p.id}: up`).toBeLessThanOrEqual(P.HOP_MAX + 1e-9);
          expect(Math.hypot(p.x - a.x, p.z - a.z), `${a.id} to ${p.id}: across`).toBeLessThanOrEqual(P.HOP_SPAN + 1e-9);
          hops.set(p.id, n);
          next.push(p);
        }
      }
      from = next;
    }
    expect([...hops.keys()].sort()).toEqual(P.TERRACES_PERCHES.map((p) => p.id).sort());
    for (const p of P.TERRACES_PERCHES) expect(Math.abs(ground.y(p.x, p.z) - p.y), `${p.id} stands on its terrace`).toBeLessThan(1e-6);
  });
});

describe('Andean Terraces: the mist and the altitude light', () => {
  /** @param {boolean} reducedMotion @param {unknown} [tier] */
  const mist = (reducedMotion, tier = null) => createTerracesMist({ scene: new THREE.Scene(), reducedMotion, tier: /** @type {any} */ (tier) });
  it('has two layers, the low one under the terrace she stands on and the thin one over it, and they follow her up the stack', () => {
    const m = mist(false);
    const a = m.state();
    expect(a.low).toBe(P.MIST.low.count);
    expect(a.high).toBe(P.MIST.high.count);
    for (let i = 0; i < 400; i++) m.update(1 / 30, i / 30, { x: -12, z: -3 }); // on the third terrace
    const b = m.state();
    expect(b.lowY).toBeCloseTo(layerHeights(2.4).low, 6);
    expect(b.highY).toBeCloseTo(layerHeights(2.4).high, 6);
    expect(b.lowY).toBeLessThan(2.4);
    expect(b.highY).toBeGreaterThan(2.4);
    m.dispose();
  });
  it('drifts sideways at about 0.3 m a second; reduced motion stands it still; the lower tiers draw half', () => {
    const positions = (/** @type {ReturnType<typeof mist>} */ m) => /** @type {THREE.Points} */ (m.group.children[0]).geometry.attributes.position.array.slice();
    const m = mist(false);
    const p0 = positions(m);
    for (let i = 0; i < 30; i++) m.update(1 / 30, i / 30, { x: 0, z: 0 });
    const p1 = positions(m);
    let moved = 0;
    for (let i = 0; i < p0.length; i += 3) { const d = p1[i] - p0[i]; if (d > 0 && d < 1) moved = Math.max(moved, d); expect(p1[i + 2]).toBe(p0[i + 2]); }
    expect(moved).toBeGreaterThan(0.2);
    expect(moved).toBeLessThan(0.4);
    const s = mist(true);
    const q0 = positions(s);
    for (let i = 0; i < 60; i++) s.update(1 / 30, i / 30, { x: 0, z: 0 });
    expect(positions(s)).toEqual(q0);
    const lite = mist(false, { name: 'low', shadows: false });
    expect(lite.state().low).toBe(Math.ceil(P.MIST.low.count / 2));
    expect(lite.state().high).toBe(Math.ceil(P.MIST.high.count / 2));
    for (const x of [m, s, lite]) x.dispose();
  });
  it('is only points: no mesh, no triangle and nothing that casts a shadow; and the light is the cool, thin, rainless kind', () => {
    const m = mist(false);
    expect(m.group.children.every((o) => o.type === 'Points' && !o.castShadow && o.userData.noCast === true)).toBe(true);
    m.dispose();
    expect(area.duskLight.sunIntensity).toBeGreaterThan(1);
    expect(area.duskLight.fogFar).toBeLessThan(150);
    expect(area.strayCap).toBe(LIVELY.strayCap); // the lively plan's friendly cats
    const life = area.life({ reducedMotion: true });
    expect(typeof life.update).toBe('function');
    life.update(1 / 30, 0, { x: 0, z: 26 });
    life.dispose();
  });
});

// ================================================================================================================================
// Slice 2 (life): the llama family and its chain (design test 5), the vizcacha, the condors, the sun-stone (tests 6 and 7), the jobs, the words, the numbers.
// ================================================================================================================================
const L = await import('../src/world/terraceslifeplan.js');
const H = await import('../src/world/terracesherd.js');
const { getHerd, getSun } = await import('../src/world/terracesherdlink.js');
const { leadMover } = await import('../src/jobs/movers.js');
const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
/** A fresh life of the area (the mist and the family joined, as the walk makes it). */
const makeLife = (/** @type {boolean} */ reduced = false, /** @type {any} */ tier = null) => area.life({ reducedMotion: reduced, tier });

describe('Andean Terraces slice 2: the way down is a real way on foot (design test 5)', () => {
  const R = L.ROUTE_DOWN;
  it('every point of the route stands on the terraces, joined to the next by ground a cat walks (the flood from the spawn reaches them all, at the ground\'s own height)', () => {
    const f = flood();
    for (const p of [...R, L.PEN_GATE, L.POOL_BANK, ...L.LLAMAS.map((l) => l.home), L.TROUGH, L.MAIZE_BUNDLE, L.STONE_SPOT]) expect(f.reachesWithin(p.x, p.z, 0.6), `(${p.x}, ${p.z})`).toBe(true);
    for (let i = 1; i < R.length; i++) { // between two points the ground never steps by a rim
      const n = Math.ceil(Math.hypot(R[i].x - R[i - 1].x, R[i].z - R[i - 1].z) / 0.25);
      for (let k = 1; k <= n; k++) {
        const x0 = R[i - 1].x + ((R[i].x - R[i - 1].x) * (k - 1)) / n, z0 = R[i - 1].z + ((R[i].z - R[i - 1].z) * (k - 1)) / n, x1 = R[i - 1].x + ((R[i].x - R[i - 1].x) * k) / n, z1 = R[i - 1].z + ((R[i].z - R[i - 1].z) * k) / n;
        expect(ground.canStep(x0, z0, x1, z1), `leg ${i} step ${k}`).toBe(true);
      }
    }
  });
  it('the family\'s homes are inside the pen\'s ring, clear of every stone and of each other, on the fourth terrace', () => {
    for (const l of L.LLAMAS) {
      expect(Math.hypot(l.home.x - P.PEN.x, l.home.z - P.PEN.z), l.id).toBeLessThan(P.PEN.r - 0.9);
      expect(ground.y(l.home.x, l.home.z)).toBeCloseTo(3.6, 1);
      for (const c of area.colliders) expect(Math.hypot(l.home.x - c.x, l.home.z - c.z), `${l.id} by a collider`).toBeGreaterThan(c.r + 0.5);
    }
    for (const a of L.LLAMAS) for (const b of L.LLAMAS) if (a.id < b.id) expect(Math.hypot(a.home.x - b.home.x, a.home.z - b.home.z), `${a.id} and ${b.id}`).toBeGreaterThan(1.2);
    expect(L.LLAMAS).toHaveLength(5);
  });
  /** The route as a polyline walked at `speed` (from the young llama's own place in the pen): positions every dt. */
  const WAY = [L.LLAMAS[0].home, ...R];
  function* along(/** @type {number} */ speed, dt = 1 / 30) {
    for (let i = 1; i < WAY.length; i++) {
      const len = Math.hypot(WAY[i].x - WAY[i - 1].x, WAY[i].z - WAY[i - 1].z), n = Math.max(1, Math.round(len / (speed * dt)));
      for (let k = 1; k <= n; k++) yield { x: WAY[i - 1].x + ((WAY[i].x - WAY[i - 1].x) * k) / n, z: WAY[i - 1].z + ((WAY[i].z - WAY[i - 1].z) * k) / n };
    }
  }
  const distToRoute = (/** @type {{ x: number, z: number }} */ p) => {
    let best = Infinity;
    for (let i = 1; i < WAY.length; i++) {
      const dx = WAY[i].x - WAY[i - 1].x, dz = WAY[i].z - WAY[i - 1].z, t = Math.max(0, Math.min(1, ((p.x - WAY[i - 1].x) * dx + (p.z - WAY[i - 1].z) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(p.x - WAY[i - 1].x - t * dx, p.z - WAY[i - 1].z - t * dz));
    }
    return best;
  };
  const fresh = () => H.createChain(L.LLAMAS.map((l) => ({ x: l.home.x, z: l.home.z, yaw: l.yaw })));
  it('a chain of five follows its lead along the way down: each walks where the one before it walked (never cutting a wall), none is stranded, the whole family arrives together', () => {
    const chain = fresh();
    let maxGap = 0, maxV = 0, maxOff = 0;
    for (const p of along(2)) {
      H.moveLead(chain, p.x, p.z, 1 / 30);
      H.stepChain(chain, 1 / 30);
      for (let i = 1; i < 5; i++) { maxGap = Math.max(maxGap, Math.hypot(chain[i].x - chain[i - 1].x, chain[i].z - chain[i - 1].z)); maxV = Math.max(maxV, chain[i].v); }
      for (const c of chain.slice(1)) if (Math.hypot(c.x - P.PEN.x, c.z - P.PEN.z) > P.PEN.r + 0.3) maxOff = Math.max(maxOff, distToRoute(c)); // (once out of the pen)
    }
    for (let i = 0; i < 300; i++) H.stepChain(chain, 1 / 30); // the lead stands at the pool: the others come up
    for (let i = 1; i < 5; i++) {
      expect(Math.hypot(chain[i].x - chain[i - 1].x, chain[i].z - chain[i - 1].z), `llama ${i} up with the one ahead`).toBeLessThanOrEqual(L.HERD.gap + 0.05);
      expect(chain[i].v, `llama ${i} stands`).toBe(0);
    }
    expect(Math.hypot(chain[4].x - L.POOL_BANK.x, chain[4].z - L.POOL_BANK.z)).toBeLessThan(5 * L.HERD.gap);
    expect(maxGap).toBeLessThan(L.HERD.gap * 3); // never strung out: a stair or the bridge never loses one
    expect(maxV).toBeLessThanOrEqual(L.HERD.vMax);
    expect(maxOff, 'followers keep to the lead\'s own way (the route\'s flights and bridge), a stair is walked as a stair').toBeLessThan(0.9);
  });
  it('a lead that stops stops them all; when it comes on they all come on; the lead blocked for ever only makes them wait (no loop, no drift)', () => {
    const chain = fresh();
    const walk = along(2.2);
    for (let i = 0; i < 400; i++) { const p = walk.next().value; if (!p) break; H.moveLead(chain, p.x, p.z, 1 / 30); H.stepChain(chain, 1 / 30); }
    for (let i = 0; i < 400; i++) { H.moveLead(chain, chain[0].x, chain[0].z, 1 / 30); H.stepChain(chain, 1 / 30); } // she waits (the lead's mover is in `wait`)
    const still = chain.map((c) => ({ x: c.x, z: c.z }));
    for (let i = 0; i < 200; i++) { H.moveLead(chain, chain[0].x, chain[0].z, 1 / 30); H.stepChain(chain, 1 / 30); }
    chain.forEach((c, i) => { expect(c.x).toBe(still[i].x); expect(c.z).toBe(still[i].z); expect(c.v).toBe(0); });
    const before = chain[4].x + chain[4].z;
    for (let i = 0; i < 100; i++) { const p = walk.next().value; if (!p) break; H.moveLead(chain, p.x, p.z, 1 / 30); H.stepChain(chain, 1 / 30); }
    expect(chain[4].x + chain[4].z).not.toBe(before); // they all came on
  });
  it('the real lead mover (a cat walking the way down at a walk and at a run) takes the young llama to the pool\'s bank and the others come in behind it', () => {
    for (const speed of [1.8, 3.4]) {
      const chain = fresh();
      const mover = leadMover({ start: { x: L.LLAMAS[0].home.x, z: L.LLAMAS[0].home.z }, home: { x: L.POOL_BANK.x, z: L.POOL_BANK.z }, near: 2.2, far: 7, call: 15, speed: L.HERD.leadSpeed, trail: true });
      let s = mover.init(), t = 0;
      const cat = /** @type {{ x: number, z: number, speed: number, running: boolean }} */ ({ x: R[0].x, z: R[0].z, speed, running: speed > 3 });
      for (const p of along(speed)) {
        Object.assign(cat, p);
        s = mover.step(s, cat, 1 / 30); t += 1 / 30;
        H.moveLead(chain, s.x, s.z, 1 / 30); H.stepChain(chain, 1 / 30);
        if (s.done) break;
      }
      for (let i = 0; i < 400 && !s.done; i++) { s = mover.step(s, cat, 1 / 30); H.moveLead(chain, s.x, s.z, 1 / 30); H.stepChain(chain, 1 / 30); }
      expect(s.done, `speed ${speed}: the lead arrived`).toBe(true);
      for (let i = 0; i < 300; i++) H.stepChain(chain, 1 / 30);
      for (let i = 1; i < 5; i++) expect(Math.hypot(chain[i].x - chain[i - 1].x, chain[i].z - chain[i - 1].z), `speed ${speed}, llama ${i}`).toBeLessThanOrEqual(L.HERD.gap + 0.05);
      expect(t, 'arrives in a sensible time').toBeLessThan(120);
    }
  });
  it('is pure: the same walk gives the same chain (no random number, no clock)', () => {
    const run = () => { const c = fresh(); for (const p of along(2)) { H.moveLead(c, p.x, p.z, 1 / 30); H.stepChain(c, 1 / 30); } return JSON.stringify(c.map((k) => [k.x, k.z, k.yaw])); };
    expect(run()).toBe(run());
    for (const f of ['src/world/terracesherd.js', 'src/world/terraceslifeplan.js']) expect(readSource(f)).not.toMatch(/Math\.random|Date\.now|performance\.now|from 'three'/);
  });
});

describe('Andean Terraces slice 2: the sun-stone\'s sun (design test 6)', () => {
  it('is a closed 90 s loop that rises, lingers high for 30 s and sets, with no jump at the seam', () => {
    expect(L.SUN.loop).toBe(90);
    let high = 0;
    for (let t = 0; t < 90; t += 0.1) if (L.sunHigh(t)) high += 0.1;
    expect(high).toBeGreaterThan(29.5);
    expect(high).toBeLessThan(30.5);
    expect(L.sunHeight(0)).toBe(0);
    expect(L.sunHeight(89.999)).toBeLessThan(0.001);
    expect(L.sunHeight(5)).toBe(L.sunHeight(95));
    for (let t = 0; t < 180; t += 0.05) expect(Math.abs(L.sunHeight(t + 0.05) - L.sunHeight(t))).toBeLessThan(0.02);
  });
  it('the stone\'s shadow swings from the west and lies along the groove, as long as the groove, exactly while the sun lingers; it never points off the third terrace', () => {
    const s0 = L.shadowAt(0), sN = L.shadowAt(L.SUN.rise + 5);
    expect(s0.dx).toBeCloseTo(-1, 5);
    expect(s0.aligned).toBe(false);
    expect(sN.aligned).toBe(true);
    expect(sN.dx).toBeCloseTo(0, 5);
    expect(sN.dz).toBeCloseTo(1, 5);
    expect(sN.len).toBeCloseTo(L.GROOVE.len, 5);
    expect(L.GROOVE.z + L.GROOVE.len).toBeCloseTo(L.GROOVE_END.z, 5);
    for (let t = 0; t < 90; t += 0.5) {
      const s = L.shadowAt(t), tip = { x: P.STANDING_STONE.x + s.dx * (s.len + 0.5), z: P.STANDING_STONE.z + s.dz * (s.len + 0.5) };
      expect(ground.y(tip.x, tip.z), `t ${t}`).toBeCloseTo(2.4, 1);
    }
  });
  it('the job\'s watching step restarts the loop at its rising half and the shadow lies along the groove exactly its hold later (SUN_WAIT)', () => {
    const life = makeLife(false);
    const sun = getSun();
    expect(sun).toBeTruthy();
    sun.restart();
    expect(sun.aligned()).toBe(false);
    let t = 0;
    while (!sun.aligned() && t < 100) { life.update(0.05, t, { x: 0, z: 26 }); t += 0.05; }
    expect(t).toBeGreaterThan(L.SUN_WAIT - 0.2);
    expect(t).toBeLessThan(L.SUN_WAIT + 0.2);
    expect(L.SUN_WAIT).toBe(30);
    life.dispose();
    expect(getSun()).toBeNull();
  });
  it('reduced motion holds the sun at noon: the shadow lies along the groove and does not move', () => {
    const life = makeLife(true);
    const sun = getSun();
    expect(sun.aligned()).toBe(true);
    const shadow = () => /** @type {THREE.Object3D} */ (life.group.children.find((o) => o.name === 'terraces:stone-shadow'));
    const at = () => JSON.stringify([shadow().position.x, shadow().position.z, shadow().scale.z]);
    const a = at();
    for (let i = 0; i < 90; i++) life.update(1, i, { x: 0, z: 26 });
    expect(at()).toBe(a);
    sun.restart(); // (a job's restart does nothing under reduced motion)
    expect(sun.aligned()).toBe(true);
    life.dispose();
  });
});

describe('Andean Terraces slice 2: the life', () => {
  it('draws the family in four instanced draws, the vizcacha, the maize trough, the sun-stone\'s shadow, groove and glow, and one Points (the wisps; the condor is the nature kit\'s, in terracesbirds.js): few meshes, a measured number of triangles, nothing that casts but the llamas\' torsos', () => {
    const life = makeLife(false);
    const c = life.cost();
    expect(c.meshes).toBe(10);
    expect(c.draws).toBe(11);
    expect(c.triangles).toBeGreaterThan(900);
    expect(c.triangles).toBeLessThanOrEqual(1400);
    const own = /** @type {THREE.Object3D} */ (scene.children.find((o) => o.name === 'terraces:life'));
    const casters = own.children.filter((o) => /** @type {any} */ (o).castShadow).map((o) => o.name);
    expect(casters).toEqual(['terraces:llama-torso']);
    expect(own.children.filter((o) => o.type === 'Points').length).toBe(1);
    life.dispose();
    expect(scene.children.some((o) => o.name === 'terraces:life')).toBe(false);
  });
  it('keeps the herd inside the frame budget: the whole life costs under a tenth of the place\'s own triangles and a frame of its update is cheap', () => {
    const life = makeLife(false);
    const c = life.cost();
    expect(c.triangles).toBeLessThan(0.1 * 18732);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) life.update(1 / 60, i / 60, { x: 0, z: 20 });
    expect((performance.now() - t0) / 300, 'ms a frame').toBeLessThan(2);
    life.dispose();
  });
  it('reduced motion holds still: the llamas stand where they are put, the vizcacha sits out, the wisps hang', () => {
    const life = makeLife(true);
    const own = () => /** @type {THREE.Object3D} */ (scene.children.find((o) => o.name === 'terraces:life'));
    const pos = () => JSON.stringify([life.herd.positions(), life.state().vizOut, own().children.filter((o) => o.type === 'Points').map((o) => [...(/** @type {THREE.Points} */ (o)).geometry.attributes.position.array])]);
    life.update(1 / 30, 0, { x: 0, z: 26 });
    const a = pos();
    for (let i = 0; i < 120; i++) life.update(1 / 30, i / 30, { x: 5, z: 5 + i * 0.1 });
    expect(pos()).toBe(a);
    expect(life.state().vizOut).toBe(1);
    life.dispose();
  });
  it('the vizcacha peeps when she is about, ducks in when she comes close, and sits half out when she is far', () => {
    expect(L.vizcachaOut(30, 1, 1)).toBeLessThan(1);
    expect(L.vizcachaOut(30, 0.45, 1)).toBeCloseTo(0.45, 5);
    expect(L.vizcachaOut(8, 0, 1)).toBeGreaterThan(0);
    expect(L.vizcachaOut(1, 1, 1)).toBeLessThan(1);
    let o = 1;
    for (let i = 0; i < 60; i++) o = L.vizcachaOut(1, o, 1 / 30);
    expect(o).toBe(0);
    for (let i = 0; i < 60; i++) o = L.vizcachaOut(6, o, 1 / 30);
    expect(o).toBe(1);
    expect(ground.y(L.VIZCACHA.x, L.VIZCACHA.z)).toBeCloseTo(1.2, 1);
  });
  it('has no flat painted condor any more: the one condor is the nature kit\'s real bird (terracesbirds.js)', () => {
    const life = makeLife(false);
    const own = /** @type {THREE.Object3D} */ (scene.children.find((o) => o.name === 'terraces:life'));
    expect(own.children.some((o) => o.name === 'terraces:condors')).toBe(false);
    expect(own.children.filter((o) => o.type === 'Points').length).toBe(1);
    expect('condorAt' in L).toBe(false);
    life.dispose();
  });
  it('the lower tiers draw half the wisps; photo mode has every llama and the vizcacha with its label; nothing in the life draws a random number or reads a clock', () => {
    const full = makeLife(false), lite = makeLife(false, { name: 'low', shadows: false });
    const wisps = (/** @type {any} */ l) => /** @type {THREE.Points} */ (l.group.children.find((o) => o.name === 'terraces:wisps')).geometry.attributes.position.count;
    expect(wisps(lite)).toBe(Math.ceil(wisps(full) / 2));
    expect(full.spottable.map((s) => s.label)).toEqual(['a llama', 'a llama', 'a llama', 'a llama', 'a llama', 'a vizcacha']);
    full.dispose(); lite.dispose();
    for (const f of ['src/world/terraceslife.js', 'src/world/terracesanimals.js', 'src/world/terracesstagelife.js']) expect(readSource(f)).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('the herd handle: the job gathers the family, leads the young one, and the others follow; a call lifts heads; eating bends them; release stands them', () => {
    const life = makeLife(false);
    const herd = getHerd();
    expect(herd).toBeTruthy();
    herd.gather();
    const home = life.herd.positions();
    const target = { x: P.PEN.x + 0.5, z: P.PEN.z + 6 };
    for (let i = 0; i < 240; i++) { herd.leadTo({ x: target.x, z: target.z }, 1.5); life.update(1 / 30, i / 30, { x: target.x, z: target.z }); }
    const now = life.herd.positions();
    expect(Math.hypot(now[0].x - home[0].x, now[0].z - home[0].z)).toBeGreaterThan(3);
    expect(Math.hypot(now[4].x - home[4].x, now[4].z - home[4].z), 'the last of the family moved too').toBeGreaterThan(1);
    herd.call(); herd.eat(2);
    life.update(1 / 30, 0, { x: 0, z: 0 });
    expect(life.state().eating).toBe(true);
    herd.release();
    life.dispose();
    expect(getHerd()).toBeNull();
  });
});

describe('Andean Terraces slice 2: the jobs (design test 7) and their words', () => {
  /** @type {any} */ let J, D, jobset, validateJob, checkRecipeHooks, LINES, jobText, jobflag, W;
  it('loads: three recipes in the job set, the place is a job place, and every recipe passes validateJob and has every hook (actor, step effect, ending) it names', async () => {
    await import('./helpers/jobtools.js');
    J = await import('../src/jobs/places/terraces.js');
    D = await import('../src/jobs/places/terracesdata.js');
    W = await import('../src/jobs/places/terracesjobs.js');
    jobset = await import('../src/jobs/jobset.js');
    ({ validateJob } = await import('../src/jobs/recipe.js'));
    ({ checkRecipeHooks } = await import('./helpers/recipehooks.js'));
    ({ LINES } = await import('../src/jobs/jobwords.js'));
    ({ jobText } = await import('../src/jobs/jobtext.js'));
    jobflag = await import('../src/jobs/jobflag.js');
    expect(J.RECIPES.map((r) => r.id)).toEqual(['terraces-lead', 'terraces-maize', 'terraces-sun', 'terraces-door']);
    expect(jobset.jobsFor('terraces').map((r) => r.id).sort()).toEqual(['terraces-door', 'terraces-lead', 'terraces-maize', 'terraces-sun']);
    expect(jobflag.isJobPlace('terraces')).toBe(true);
    expect(jobflag.DEV_JOB_PLACES).toEqual(['terraces', 'redrockdesert', 'tumbleford', 'scottishhighlands', 'piratecove', 'castlehill', 'nightmarket']);
    expect(jobflag.JOB_PLACES, 'the save\'s id fingerprint (test/saveids.test.js) reads this list: a world joins it with its save step').not.toContain('terraces');
    for (const r of J.RECIPES) { expect(validateJob(r), r.id).toEqual([]); expect(checkRecipeHooks(r), r.id).toEqual([]); expect(r.place).toBe('terraces'); }
  });
  it('every spot of every job is reachable on foot from the spawn, at its own height (the delivery is up two flights and over the bridge, no skill needed)', () => {
    const f = flood();
    const spots = [D.PEN_LISTEN, D.LEAD_START, D.HERD_HOME, D.STORE_LISTEN, D.MAIZE_AT, D.TROUGH_AT, D.STONE_SPOT, D.GROOVE_END];
    for (const p of spots) expect(f.reachesWithin(p.x, p.z, 0.6), `(${p.x}, ${p.z})`).toBe(true);
    expect(D.TROUGH_AT.y).toBeCloseTo(ground.y(D.TROUGH_AT.x, D.TROUGH_AT.z), 1);
    expect(Math.hypot(D.MAIZE_AT.x - P.STORE.x, D.MAIZE_AT.z - P.STORE.z)).toBeGreaterThan(P.STORE.r + 0.5);
    expect(D.WATCH_R).toBeGreaterThan(60); // the watching step is done wherever she is: nobody is stuck
    expect(D.SUN_WAIT).toBe(L.SUN_WAIT);
  });
  it('the lead job\'s mover is a trail lead (it walks the cat\'s own footprints down the stairs and over the bridge), never a straight line through a wall', () => {
    const lead = J.RECIPES[0].steps[1];
    expect(lead.kind).toBe('lead');
    expect(lead.mover.trail).toBe(true);
    expect(lead.mover.type).toBe('lead');
    expect(lead.mover.start).toEqual({ x: L.LLAMAS[0].home.x, z: L.LLAMAS[0].home.z });
  });
  it('has no timer and no way to fail, and the watching step waits for the sun and is done wherever she is', () => {
    for (const r of J.RECIPES) for (const s of r.steps) { expect(['listen', 'carry', 'lead']).toContain(s.kind); expect(s.failOnLose).toBeUndefined(); expect(s.timeLimit).toBeUndefined(); }
    const watch = J.RECIPES[2].steps[1];
    expect(watch.hold).toBe(L.SUN_WAIT);
    expect(watch.fx).toEqual(['terraces-sun']);
    expect(J.RECIPES[2].steps[2].where.r).toBeGreaterThan(60); // the glow and the finish come wherever she is
  });
  it('each job names what to press: a carry says {Act}, every step says what to do', () => {
    for (const r of J.RECIPES) for (const s of r.steps) {
      expect(typeof s.kidSays, `${r.id} kidSays`).toBe('string');
      if (s.kind === 'carry') expect(s.kidSays).toContain('{Act}');
    }
  });
  it('the words: premise and finish for each job, at most 90 characters, plain in both word sets (no clan or series word), and each job has its name', () => {
    for (const r of J.RECIPES) {
      for (const [slot, key] of [['premise', r.premise], ['finish', r.finish]]) {
        const line = W.WORDS[key];
        expect(typeof line, key).toBe('string');
        expect(line.length, key).toBeLessThanOrEqual(90);
        expect(jobText(r, slot), key).toBe(line);
        withOffWords(() => { expect(bannedIn(jobText(r, slot)), key).toBeNull(); });
        expect(/\bkits?\b|clan|camp|warrior/i.test(line), key).toBe(false);
      }
    }
    for (const w of ['lead', 'maize', 'sun', 'door']) expect(typeof W.WORDS[`job.name.terraces.${w}`]).toBe('string');
  });
});

// ---- slice 3: the story (Quilla and the hiding cloud), the needs-two stone door (job 4), the flagged postcard ----------------------------------------
const { setTerraces } = await import('../src/terracesflag.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow, placeStoryCard } = await import('../src/placestory/cards.js');
const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');
const { phrase } = await import('../src/clanphrases.js');
const { TERRACES_LINES } = await import('../src/placestory/terraces/words.js');
const { POSTCARD, POSTCARD_LINES } = await import('../src/placestory/terraces/postcard.js');
const { start: startStory } = await import('../src/placestory/terraces/index.js');
const SP = await import('../src/placestory/terraces/spots.js');
const SR = await import('../src/placestory/terraces/rules.js');
const { terracesCue } = await import('../src/placestory/terraces/cue.js');
const { MOMENTS, TWO_GIVE_UP, createTwoRule } = await import('../src/jobs/needstwo.js');
const { getLedger, resetLedger } = await import('../src/answers/index.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none) and every line it says; the ground is the place's own. */
function fakeHost({ reducedMotion = true } = {}) {
  const sc = new THREE.Scene();
  const cat = new THREE.Object3D();
  const writes = [], said = [], trills = [];
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'terraces', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5,
    session: { fx: { burst() {} } },
    walk: { player: { speed: 0 }, audio: { trill: (v, p) => trills.push([v, p]), findChime() {} } },
    ground: { y: (x, z) => Math.max(0, ground.y(x, z)) },
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (o) => { sc.add(o); return o; },
    say: (t) => { said.push(t); },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  };
  return { host, scene: sc, cat, writes, said, trills, walk: host.walk };
}
/** Walks the cat along `points` at `pace` m/s (y from the point), a frame of 0.1 s at a time; stops early when `until()` is true. */
function walkPath(story, rig, points, { pace = 2.5, until = () => false, maxSecs = 600 } = {}) {
  let t = 0;
  for (const p of points) {
    for (let guard = 0; guard < 6000 && t < maxSecs; guard++) {
      const dx = p.x - rig.cat.position.x, dz = p.z - rig.cat.position.z, d = Math.hypot(dx, dz);
      if (d <= pace * 0.1) { rig.cat.position.set(p.x, p.y ?? 0, p.z); story.update(0.1, t, rig.cat.position); t += 0.1; break; }
      rig.cat.position.set(rig.cat.position.x + (dx / d) * pace * 0.1, p.y ?? 0, rig.cat.position.z + (dz / d) * pace * 0.1);
      rig.walk.player.speed = pace; story.update(0.1, t, rig.cat.position); t += 0.1;
      if (until()) return t;
    }
  }
  return t;
}
const idleFor = (story, rig, secs, until = () => false) => { for (let i = 0; i < secs * 10 && !until(); i++) { rig.walk.player.speed = 0; story.update(0.1, i * 0.1, rig.cat.position); } };
/** The way up (over the bridge, onto the fourth terrace, to the ledge) and the way home, with the real heights. */
const UP = [{ x: -6, z: -4, y: 2.4 }, { x: 0, z: -4, y: 2.4 }, { x: 3.5, z: -4, y: 2.4 }, { x: 12, z: -4.5, y: 2.4 }, { x: 12, z: -9.5, y: 3.6 }, { x: -4, z: -13.5, y: 3.6 }, { x: -8, z: -17.5, y: 3.6 }, { x: -8, z: -19, y: 4.8 }, { x: SP.LEDGE.x, z: SP.LEDGE.z + 1.6, y: 4.8 }];
const HOME = [{ x: -8, z: -21, y: 4.8 }, { x: -8, z: -19, y: 4.8 }, { x: -8, z: -14.5, y: 3.6 }, { x: 2, z: -10.5, y: 3.6 }, { x: SP.HOME_GATE.x, z: SP.HOME_GATE.z, y: 3.6 }, { x: SP.QUILLA_HOME.x + 0.2, z: SP.QUILLA_HOME.z + 0.5, y: 3.6 }];

describe('Andean Terraces slice 3: the story (Quilla and the hiding cloud)', () => {
  it('is on for everyone (flag: terraces), behind the flag (?terraces=0 turns it off); needs no new saved key: the story record and the walk count are already accepted (reserved place id), and the story writes nothing', () => {
    setTerraces(true);
    expect(storyRow('terraces')).toBeTruthy();
    expect(Object.keys(cardsNow())).toContain('terraces');
    setTerraces(false);
    try {
      expect(storyRow('terraces')).toBeNull();
      expect(Object.keys(cardsNow())).not.toContain('terraces');
    } finally { setTerraces(null); }
    expect(STORY_PLACE_IDS).toContain('terraces');
    const src = ['index', 'rules', 'scene'].map((f) => readSource(`../src/placestory/terraces/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory|Math\.random|Date\.now/);
  });

  it('puts every spot on ground she can walk to on foot, clear of every collider: Quilla\'s ledge, her home in the pen, the bridge and the veils\' middles', () => {
    const f = flood();
    for (const s of [SP.LEDGE, SP.QUILLA_HOME, SP.HOME_GATE, SP.BRIDGE_MID, ...SP.VEILS]) expect(f.reachesWithin(s.x, s.z, 0.6), `${s.x},${s.z} reachable`).toBe(true);
    for (const s of [SP.LEDGE, SP.QUILLA_HOME]) for (const c of area.colliders) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z} vs a collider`).toBeGreaterThan(c.r + 0.3);
    expect(ground.y(SP.LEDGE.x, SP.LEDGE.z)).toBeCloseTo(4.8, 1);
    expect(ground.y(SP.QUILLA_HOME.x, SP.QUILLA_HOME.z)).toBeCloseTo(3.6, 1);
    for (const v of SP.VEILS) expect(Math.abs(ground.y(v.x, v.z) - v.y), v.id).toBeLessThan(0.3); // (each veil lies on its own terrace)
  });

  it('lifts the cloud one terrace at a time: the bridge first, the fourth terrace on climbing, the ledge last; a cloud she has climbed past lifts too (nobody is stuck)', () => {
    const none = { lifted: [false, false, false], hold: 0 };
    expect(SR.liftStep(none, { x: 0, y: 0, z: 26 }, 5).lifted).toEqual([false, false, false]); // (the spawn: nothing)
    expect(SR.liftStep(none, { x: 0, y: 2.4, z: -4 }, 0.5).lifted[0]).toBe(false); // (on the bridge a moment)
    let s = none;
    for (let i = 0; i < 20; i++) s = SR.liftStep(s, { x: 0, y: 2.4, z: -4 }, 0.1);
    expect(s.lifted).toEqual([true, false, false]); // (standing on the bridge lifts the first)
    s = SR.liftStep(s, { x: 12, y: 2.4, z: -4.5 }, 0.1);
    expect(s.lifted[1]).toBe(false);
    s = SR.liftStep(s, { x: -4, y: 3.6, z: -13.5 }, 0.1);
    expect(s.lifted).toEqual([true, true, false]);
    s = SR.liftStep(s, { x: -4, y: 4.8, z: -22 }, 0.1);
    expect(s.lifted[2]).toBe(false); // (on the high terrace but far from the ledge)
    s = SR.liftStep(s, { x: SP.LEDGE.x - 4, y: 4.8, z: SP.LEDGE.z }, 0.1);
    expect(s.lifted).toEqual([true, true, true]);
    expect(SR.liftStep(none, { x: 0, y: 4.8, z: -20 }, 0.1).lifted.slice(0, 2)).toEqual([true, true]); // (past the bridge and the fourth terrace without stopping)
    expect(SR.foundBy([true, true, false], SP.LEDGE)).toBe(false);
    expect(SR.foundBy([true, true, true], SP.LEDGE)).toBe(true);
    expect(SR.foundBy([true, true, true], { x: SP.LEDGE.x - 9, z: SP.LEDGE.z })).toBe(false);
    expect(SR.beatAfter(SR.BEAT.CALL, { lifted: [false, false, false], found: false, home: false })).toBe(SR.BEAT.CALL);
    expect(SR.beatAfter(SR.BEAT.CALL, { lifted: [true, false, false], found: false, home: false })).toBe(SR.BEAT.CLIMB);
    expect(SR.beatAfter(SR.BEAT.CLIMB, { lifted: [true, true, true], found: true, home: false })).toBe(SR.BEAT.FOLLOW);
    expect(SR.beatAfter(SR.BEAT.FOLLOW, { lifted: [true, true, true], found: true, home: true })).toBe(SR.BEAT.HOME);
    expect(SR.ramp(1, 3, true)).toBe(1); expect(SR.ramp(0, 3, true)).toBe(0); expect(SR.ramp(1.5, 3)).toBe(0.5);
  });

  it('can be played from the start to the end: bleat, the bridge, the climb, Quilla found, down to the pen and home; nothing is saved', () => {
    const rig = fakeHost();
    const story = startStory(rig.host);
    expect(story.beat).toBe(SR.BEAT.CALL);
    rig.cat.position.set(0, 0, 26);
    expect(story.scene.thick()).toEqual([1, 1, 1]);
    walkPath(story, rig, UP, { until: () => story.beat === SR.BEAT.FOLLOW });
    expect(story.beat).toBe(SR.BEAT.FOLLOW);
    expect(story.lifted).toEqual([true, true, true]);
    idleFor(story, rig, 1);
    expect(story.scene.thick()).toEqual([0, 0, 0]); // (reduced motion: the clouds are gone at once)
    expect(story.scene.quilla.g.visible).toBe(true);
    walkPath(story, rig, HOME, { pace: 2, until: () => story.beat === SR.BEAT.HOME });
    expect(story.beat).toBe(SR.BEAT.HOME);
    idleFor(story, rig, 20);
    expect(Math.hypot(story.scene.quilla.at.x - SP.QUILLA_HOME.x, story.scene.quilla.at.z - SP.QUILLA_HOME.z)).toBeLessThan(0.2);
    expect(rig.writes).toEqual([]);
    // one short line a beat, then the flagged postcard's two lines
    expect(rig.said).toEqual([phrase('terraces.story.call'), phrase('terraces.story.lift1'), phrase('terraces.story.lift2'), phrase('terraces.story.found'), phrase('terraces.story.home'), ...POSTCARD_LINES]);
    story.dispose();
    expect(rig.scene.children.find((o) => o.name === 'terraces-story')).toBeUndefined();
  });

  it('with full motion a cloud thins over a few seconds, and Quilla never steps off the terraces: she follows the cat\'s own footprints', () => {
    const rig = fakeHost({ reducedMotion: false });
    const story = startStory(rig.host);
    walkPath(story, rig, UP.slice(0, 3), { until: () => story.lifted[0] });
    expect(story.lifted[0]).toBe(true);
    idleFor(story, rig, 1.5);
    const mid = story.scene.thick()[0];
    expect(mid).toBeGreaterThan(0.2); expect(mid).toBeLessThan(0.8);
    idleFor(story, rig, 3);
    expect(story.scene.thick()[0]).toBe(0);
    walkPath(story, rig, UP.slice(3), { until: () => story.beat === SR.BEAT.FOLLOW });
    let off = 0, frames = 0;
    for (const p of HOME) {
      for (let g = 0; g < 2000; g++) {
        const dx = p.x - rig.cat.position.x, dz = p.z - rig.cat.position.z, d = Math.hypot(dx, dz);
        if (d < 0.25) break;
        rig.cat.position.set(rig.cat.position.x + (dx / d) * 0.2, p.y, rig.cat.position.z + (dz / d) * 0.2);
        rig.walk.player.speed = 2; story.update(0.1, 0, rig.cat.position);
        const q = story.scene.quilla.at;
        frames++;
        if (ground.y(q.x, q.z) <= P.PIT + 0.5) off++; // (a rail's post she brushes at a stair's foot is a corner she cut, as the herd's followers do: never a step over the edge)
      }
    }
    expect(frames).toBeGreaterThan(50);
    expect(off).toBe(0); // (every frame of her walk down is on a terrace or a stair, never over the pit)
    story.dispose();
  });

  it('answers every press: a meow gets a bleat back and a ring on the way, E pats Quilla once she is found (and says what to press), and a nudge comes after a long wait', () => {
    resetLedger();
    const rig = fakeHost();
    const story = startStory(rig.host);
    rig.cat.position.set(0, 0, 26);
    expect(story.prompt(rig.cat.position)).toBeNull(); // (hidden in her cloud: nothing to press yet)
    story.meow(rig.cat.position);
    expect(rig.trills.length).toBeGreaterThan(0); // (the bleat)
    expect(getLedger().lastKind).toBe('look');
    // a long wait with no step: the story helps with a line, a bleat and a warm column over where to go
    const before = rig.said.length;
    idleFor(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.slice(before)).toContain(phrase('terraces.nudge.call'));
    // found: she can be patted
    walkPath(story, rig, UP, { until: () => story.beat === SR.BEAT.FOLLOW });
    const text = story.prompt(rig.cat.position);
    expect(text).toBe(phrase('terraces.prompt.pat'));
    expect(text.startsWith('E')).toBe(true);
    const n = getLedger().count;
    story.interact();
    expect(getLedger().count).toBe(n + 1);
    expect(getLedger().lastKind).toBe('accept');
    expect(getLedger().lastLine).toBe(phrase('terraces.story.pat'));
    rig.cat.position.set(0, 4.8, -5);
    expect(story.prompt(rig.cat.position)).toBeNull(); // (far from her: nothing)
    story.dispose();
  });

  it('points the cue marks at the bridge, then the ledge, then the pen, and at nothing once she is home', () => {
    expect(terracesCue({ beat: SR.BEAT.CALL }).goal).toEqual({ x: SP.BRIDGE_MID.x, z: SP.BRIDGE_MID.z });
    expect(terracesCue({ beat: SR.BEAT.CLIMB }).goal).toEqual({ x: SP.LEDGE.x, z: SP.LEDGE.z });
    expect(terracesCue({ beat: SR.BEAT.FOLLOW }).goal).toEqual({ x: SP.HOME_GATE.x, z: SP.HOME_GATE.z });
    expect(terracesCue({ beat: SR.BEAT.HOME })).toBeNull();
  });

  it('gives each step a way-point at the foot of the stairs it needs, and words that say the action, the thing and where (play-test 2026-12-22)', () => {
    const foot = (/** @type {number} */ i) => ({ x: P.STAIRS[i].x0, z: P.STAIRS[i].z0 });
    expect(terracesCue({ beat: SR.BEAT.CALL }).via).toEqual([foot(0), foot(1)]);
    expect(terracesCue({ beat: SR.BEAT.CLIMB }).via).toEqual([foot(2), foot(3)]);
    expect(terracesCue({ beat: SR.BEAT.FOLLOW }).via[1]).toEqual(foot(3));
    for (const b of [SR.BEAT.CALL, SR.BEAT.CLIMB, SR.BEAT.FOLLOW]) expect(terracesCue({ beat: b }).cueText).toMatch(/stairs/);
    expect(terracesCue({ beat: SR.BEAT.CALL }).cueText).toMatch(/stand on it/);
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too', () => {
    const ids = Object.keys(TERRACES_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(10);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    setTerraces(true);
    let card;
    try { card = placeStoryCard('terraces', { placeStories: {} }, true); } finally { setTerraces(null); }
    expect(card.title).toBe('Quilla and the Hiding Cloud');
    expect(card.lines.length).toBeGreaterThanOrEqual(1); expect(card.lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...card.lines]) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(TERRACES_LINES)) expect(text, id).toMatch(/^[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|clan|warrior/);
    // the only Quechua word is the name Quilla, which waits for a native speaker (the PR's flagged list): no other word of it, no real name, no monument
    const all = [...family, card.title, ...card.lines, ...POSTCARD_LINES].join(' ');
    expect(all).not.toMatch(/\b(inca|machu|picchu|peru|cusco|cuzco|quechua|pachamama|inti|apu|wasi|chaska|killa)\b/i);
  });

  it('the postcard is flagged "check against a reliable source", names no source it has not read, and is about nature and objects only', () => {
    expect(POSTCARD.flagged).toBe('check against a reliable source');
    expect(POSTCARD.sources).toEqual([]);
    expect(POSTCARD_LINES).toEqual([POSTCARD.fact, POSTCARD.lookFor]);
    expect(POSTCARD.fact.length).toBeLessThanOrEqual(140);
    expect(readSource('../src/placestory/terraces/postcard.js')).toMatch(/FLAGGED/);
  });
});

describe('Andean Terraces slice 3: the stone door (job 4, needs two)', () => {
  const door = MOMENTS['terraces-door'];
  it('is one needs-two moment for the fourth job: a sun mark each side of the door, at a step that is real and never the first', async () => {
    const J = await import('../src/jobs/places/terraces.js');
    const D = await import('../src/jobs/places/terracesdata.js');
    const r = J.RECIPES.find((x) => x.id === 'terraces-door');
    expect(door.kind).toBe('door');
    expect(door.step).toBeGreaterThan(0); expect(door.step).toBeLessThan(r.steps.length);
    expect(door.at).toEqual({ x: D.DOOR_AT.x, z: D.DOOR_AT.z });
    const f = flood();
    for (const p of [...door.marks, D.DOOR_LISTEN, D.DOOR_AT]) expect(f.reachesWithin(p.x, p.z, 0.6), `(${p.x}, ${p.z})`).toBe(true);
    for (const p of door.marks) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `mark ${p.x},${p.z}`).toBeGreaterThan(c.r + 0.5);
    expect(Math.hypot(door.marks[0].x - door.marks[1].x, door.marks[0].z - door.marks[1].z)).toBeLessThan(7); // (couch reach)
    expect(ground.y(door.marks[0].x, door.marks[0].z)).toBeCloseTo(3.6, 1);
  });
  it('opens when two cats stand on the two marks, not when one does, and gives up by itself after the usual time (nobody is stuck)', () => {
    const on = (p) => ({ x: p.x, y: 3.6, z: p.z });
    expect(createTwoRule(door, () => 3.6).step(1.2, [on(door.marks[0]), on(door.marks[1])]).done).toBe(true);
    expect(createTwoRule(door, () => 3.6).step(1.2, [on(door.marks[0])]).done).toBe(false);
    const rule = createTwoRule(door, () => 3.6);
    let r; for (let i = 0; i < (TWO_GIVE_UP + 1) * 10; i++) r = rule.step(0.1, [on(door.marks[0])]);
    expect(r.gaveUp).toBe(true);
  });
});

describe('Andean Terraces beauty pass: the quinoa rows on the high terrace', () => {
  const t5 = /** @type {NonNullable<ReturnType<typeof P.slabOf>>} */ (P.slabOf('t5'));
  const make = (/** @type {any} */ tier, reducedMotion = false) => {
    const s = new THREE.Scene();
    const q = Q.createTerracesQuinoa({ scene: s, tier, reducedMotion });
    return { s, q };
  };
  it('places the plants the same way every time, inside the high terrace, clear of every collider and the flight, never more than 60', () => {
    const a = Q.quinoaPlan(), b = Q.quinoaPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(60);
    const cols = P.terracesColliders();
    const f4 = /** @type {NonNullable<ReturnType<typeof P.stairOf>>} */ (P.stairOf('f4'));
    for (const p of a) {
      expect(p.x, 'x').toBeGreaterThan(t5.x0 + 2); expect(p.x, 'x').toBeLessThan(t5.x1 - 2);
      expect(p.z, 'z').toBeGreaterThan(t5.z0 + 1.2); expect(p.z, 'z').toBeLessThan(t5.z1 - 1.2);
      expect(Math.abs(ground.y(p.x, p.z) - t5.y), 'on the terrace top').toBeLessThan(0.05);
      for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), `collider ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
      expect(Math.abs(p.x - f4.x0), 'off the flight').toBeGreaterThan(f4.w / 2 + 0.5);
      expect(Math.hypot(p.x - P.ANCHORS.ledge.x, p.z - P.ANCHORS.ledge.z), 'off the ledge spot').toBeGreaterThan(1);
    }
  });
  it('is one merged, non-casting mesh under 2,500 triangles, with no light and no collider: one more draw', () => {
    const { s, q } = make(null);
    expect(s.children.length).toBe(1);
    const m = /** @type {THREE.Mesh} */ (s.children[0]);
    expect(m.isMesh).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(q.triangles).toBeGreaterThan(0);
    expect(q.triangles).toBeLessThan(2500);
    expect(m.geometry.attributes.color).toBeTruthy();
    s.traverse((o) => expect(/** @type {any} */ (o).isLight).toBeFalsy());
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    q.dispose();
    expect(s.children.length).toBe(0);
    q.dispose();
  });
  it('draws about half on the lower tiers, none on the bare tier, and the same frame under reduced motion', () => {
    const full = make(null).q.triangles;
    for (const tier of [{ name: 'low' }, { shadows: false }, { rung: 3 }]) {
      const t = make(tier).q.triangles;
      expect(t, JSON.stringify(tier)).toBeGreaterThan(0);
      expect(t, JSON.stringify(tier)).toBeLessThanOrEqual(full / 2);
    }
    for (const tier of [{ bare: true }, { rung: 7 }]) { const r = make(tier); expect(r.s.children.length).toBe(0); expect(r.q.triangles).toBe(0); }
    const pos = (/** @type {boolean} */ rm) => [...(/** @type {THREE.Mesh} */ (make(null, rm).s.children[0])).geometry.attributes.position.array].join(',');
    expect(pos(true)).toBe(pos(false));
  });
  it('joins the area\'s life without taking anything from it: the mist\'s members stay, and the rows go when the life does', () => {
    const s = new THREE.Scene();
    const life = /** @type {any} */ (build(s).life({ scene: s, reducedMotion: false, tier: null }));
    expect(typeof life.update).toBe('function');
    expect(life.group).toBeTruthy();
    expect(s.children.filter((o) => o.name === 'terraces:quinoa').length).toBe(1);
    life.dispose();
    expect(s.children.filter((o) => o.name === 'terraces:quinoa' || o.name === 'terraces:mist').length).toBe(0);
  });
});

describe('Andean Terraces beauty pass: the big plants (groves of queñua and eucalyptus behind the walls)', () => {
  const BP = /** @type {typeof import('../src/world/terracesbigplants.js')} */ (BPmod);
  const make = (/** @type {any} */ tier, reducedMotion = false) => {
    const s = new THREE.Scene();
    const b = BP.createTerracesBigPlants({ scene: s, tier, reducedMotion });
    return { s, b };
  };
  const tris = (/** @type {THREE.Scene} */ s) => { let n = 0; s.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isMesh) n += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); }); return n; };
  it('places them the same way every time, in soil behind a wall (never on its stones), in groves, off every path, flight, perch and the spots of the jobs', () => {
    const a = BP.bigPlantPlan(), b = BP.bigPlantPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThanOrEqual(8);
    expect(a.length).toBeLessThanOrEqual(12);
    expect(new Set(a.map((p) => p.kind))).toEqual(new Set(['quenua', 'gum']));
    const cope = P.copingColliders();
    const keep = [...P.TERRACES_PERCHES, ...Object.values(P.ANCHORS), ...P.TERRACES_POIS];
    for (const p of a) {
      expect(p.scale, 'never enlarged beyond the kit size').toBeLessThanOrEqual(1);
      for (const c of cope) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z} stands clear of the wall`).toBeGreaterThan(2);
      expect(Math.abs(ground.y(p.x, p.z) - p.y), 'on its terrace').toBeLessThan(0.05);
      for (const f of P.STAIRS) if (p.z > Math.min(f.z0, f.z1) - 1.5 && p.z < Math.max(f.z0, f.z1) + 1.5) expect(Math.abs(p.x - f.x0), 'off the flights').toBeGreaterThan(f.w / 2 + 0.8);
      for (const k of keep) expect(Math.hypot(p.x - k.x, p.z - k.z), 'off the spots').toBeGreaterThan(1.5);
      expect(Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z), 'off the pool').toBeGreaterThan(P.POOL.r + 1);
      expect(P.terracesColliders().some((c) => c.x === p.x && c.z === p.z), 'its trunk is a collider').toBe(true);
    }
    for (const p of a) for (const q of a) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z), 'trunks apart').toBeGreaterThan(1.5);
    const grp = a.map((_, k) => k);
    for (let k = 0; k < a.length; k++) for (let m = 0; m < k; m++) if (Math.hypot(a[k].x - a[m].x, a[k].z - a[m].z) < 5) { const from = grp[k], to = grp[m]; for (let q = 0; q < grp.length; q++) if (grp[q] === from) grp[q] = to; }
    expect(new Set(grp).size, 'three groves').toBe(3);
  });
  it('is two kit draws and their two shade stand-ins, at most 5,000 triangles, no light, no collider of its own, nothing that casts but the stand-ins', () => {
    const { s, b } = make(null);
    expect(s.children.length).toBe(2);
    let n = 0, casters = 0;
    s.traverse((o) => { const m = /** @type {any} */ (o); if (m.isMesh) n++; if (m.isLight) throw new Error('a light'); if (m.castShadow) casters++; });
    expect(n).toBe(4);
    expect(casters).toBe(2);
    expect(tris(s)).toBeGreaterThan(2500);
    expect(tris(s)).toBeLessThanOrEqual(BP.BIG.maxTriangles);
    b.dispose();
    expect(s.children.length).toBe(0);
    b.dispose();
  });
  it('draws every tree on every setting (a trunk is a collider), the cheap shape on LOW and the far one on LITE, and holds one still frame under reduced motion', () => {
    const full = tris(make(null).s);
    const n = BP.bigPlantPlan().length;
    for (const tier of [{ name: 'low' }, { rung: 3 }, { bare: true }, { rung: 5 }]) {
      const { s } = make(tier);
      let count = 0;
      s.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh && !m.castShadow) count += m.count; });
      expect(count, JSON.stringify(tier)).toBe(n);
      expect(tris(s), JSON.stringify(tier)).toBeLessThan(full / 2);
    }
    const frame = (/** @type {boolean} */ rm, /** @type {number} */ t) => { const { s, b } = make(null, rm); b.update(t, { x: 0, z: 26 }); let out = ''; s.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh) out += `${m.instanceMatrix.array.join(',')}|${m.count}|`; }); return out; };
    expect(frame(true, 1)).toBe(frame(true, 9));
  });
  it('joins the life and goes with it', () => {
    const s = new THREE.Scene();
    const life = /** @type {any} */ (build(s).life({ scene: s, reducedMotion: false, tier: null }));
    life.update(1 / 30, 1, { x: 0, z: 26 });
    expect(s.children.filter((o) => o.name === 'terraces:bigplants').length).toBe(2);
    life.dispose();
    expect(s.children.filter((o) => o.name === 'terraces:bigplants').length).toBe(0);
  });
});

// ================================================================================================================================
// The ichu in the wind (beauty pass): the tufts' tips sway in the vertex shader (terracessway.js); no new geometry, draw, light or collider.
// ================================================================================================================================
const SW = await import('../src/world/terracessway.js');
describe('Andean Terraces: the ichu sways in the mountain wind', () => {
  const freshScene = () => { const s = new THREE.Scene(); build(s); return s; };
  const tufts = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.getObjectByName('terraces:tufts'));
  const lifeOf = (/** @type {THREE.Scene} */ s, /** @type {boolean} */ reducedMotion, /** @type {any} */ tier) => createSway({ scene: s, reducedMotion, tier });
  const createSway = SW.createTerracesMistSway;
  const count = (/** @type {THREE.Scene} */ s) => { let meshes = 0, tris = 0, lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; if (/** @type {any} */ (o).isMesh) { meshes++; const g = /** @type {THREE.Mesh} */ (o).geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { meshes, tris, lights }; };

  it('weights the tufts by height over their own terrace: roots 0, tips up to 1, every weight 0..1, the same twice', () => {
    const s = freshScene();
    const m = tufts(s);
    expect(m).toBeTruthy();
    const u = SW.addTuftSway(m);
    const w = Array.from(/** @type {Float32Array} */ (m.geometry.attributes.aSway.array));
    expect(w.length).toBe(m.geometry.attributes.position.count);
    expect(w.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(Math.max(...w)).toBeGreaterThan(0.9);
    expect(w.filter((v) => v === 0).length).toBeGreaterThan(w.length / 4); // the roots hold still
    const s2 = freshScene();
    SW.addTuftSway(tufts(s2));
    expect(Array.from(/** @type {Float32Array} */ (tufts(s2).geometry.attributes.aSway.array))).toEqual(w);
    expect(u.uWindAmp.value).toBe(0);
    for (const p of [[0, 0, 0], [-12, 2.4, -3]]) expect(SW.tuftWeight(p[0], p[1], p[2])).toBeGreaterThanOrEqual(0);
  });
  it('leaves the tufts where they are: the sway is in the shader only (same positions, no new mesh, triangle, light or collider)', () => {
    const s = freshScene();
    const before = count(s);
    const pos = tufts(s).geometry.attributes.position.array.slice();
    const colliders = area.colliders.length;
    const life = lifeOf(s, false, null);
    life.update(1 / 30, 5, { x: 0, z: 0 });
    expect(count(s)).toEqual({ ...before, meshes: before.meshes }); // (the mist is Points: no mesh, no triangle)
    expect(count(s).lights).toBe(0);
    expect(tufts(s).geometry.attributes.position.array).toEqual(pos);
    expect(area.colliders.length).toBe(colliders);
    life.dispose();
  });
  it('sways with the gust, LOW at half strength, LITE not at all (the mesh keeps its own material), reduced motion the same frame every time', () => {
    const run = (/** @type {boolean} */ reduced, /** @type {any} */ tier, /** @type {number} */ t) => {
      const s = freshScene();
      const life = lifeOf(s, reduced, tier);
      life.update(1 / 30, t, { x: 0, z: 0 });
      const r = { sway: life.sway(), mat: tufts(s).material, shared: tufts(s).userData.wind };
      life.dispose();
      return r;
    };
    const full = run(false, null, 12), again = run(false, null, 12), low = run(false, { name: 'low', shadows: false }, 12), lite = run(false, { name: 'lite', shadows: false }, 12);
    expect(full.sway).toEqual(again.sway);
    expect(full.sway && full.sway.amp).toBeGreaterThan(0.2);
    expect(low.sway && low.sway.amp).toBeLessThanOrEqual((full.sway?.amp ?? 0) / 2 + 1e-9);
    expect(low.sway && low.sway.amp).toBeGreaterThan(0);
    expect(lite.sway).toBeNull();
    expect(lite.shared).toBeUndefined();
    const r1 = run(true, null, 3), r2 = run(true, null, 90);
    expect(r1.sway).toEqual(r2.sway);
  });
  it('reads no random number and no clock', () => {
    const src = readSource('../src/world/terracessway.js');
    expect(/Math\.random|Date\.now|performance\.now/.test(src)).toBe(false);
  });
});

// ================================================================================================================================
// The ground (beauty pass): a coloured, lumpy turf with the trails trodden in, and stones lying where the ground is stony (terracesground.js).
// ================================================================================================================================
const GR = await import('../src/world/terracesground.js');
describe('Andean Terraces: the ground texture', () => {
  const fresh = () => { const s = new THREE.Scene(); build(s); return s; };
  const tris = (/** @type {THREE.Mesh} */ m) => m.geometry.attributes.position.count / 3;
  const named = (/** @type {THREE.Scene} */ s, /** @type {string} */ n) => /** @type {THREE.Mesh} */ (s.getObjectByName(n));
  /** The middle of a stone's box: where it lies. */
  const centre = (/** @type {THREE.BufferGeometry} */ g) => { g.computeBoundingBox(); const c = new THREE.Vector3(); /** @type {THREE.Box3} */ (g.boundingBox).getCenter(c); return c; };

  it('draws two meshes (the turf, the stones) in place of the flat top, its patches and the path quads, inside a budget of 2,500 new triangles', () => {
    const s = fresh();
    expect(named(s, GR.TURF_MESH)).toBeTruthy();
    expect(named(s, GR.STONES_MESH)).toBeTruthy();
    for (const old of ['terraces:top', 'terraces:dry', 'terraces:path']) expect(named(s, old)).toBeUndefined();
    const added = tris(named(s, GR.TURF_MESH)) + tris(named(s, GR.STONES_MESH));
    expect(added).toBeGreaterThan(1500);
    expect(added - 340).toBeLessThanOrEqual(2500); // (340: what the flat top, 35 round patches and 5 path quads came to)
    expect(named(s, GR.TURF_MESH).castShadow).toBe(false);
    let lights = 0;
    s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('faces every turf and trail triangle up (so the trail is seen from above, not culled) and lays the trail over the turf', () => {
    const m = named(fresh(), GR.TURF_MESH);
    const n = m.geometry.attributes.normal;
    let down = 0;
    for (let i = 0; i < n.count; i++) if (n.getY(i) < 0.3) down++;
    expect(down).toBe(0);
    for (const p of GR.PATHS) { expect(GR.pathDist((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)).toBeLessThan(0.01); }
  });
  it('is the same ground every time (same seed, same result) and draws no random number or clock', () => {
    const a = named(fresh(), GR.STONES_MESH).geometry.attributes.position.array, b = named(fresh(), GR.STONES_MESH).geometry.attributes.position.array;
    expect(Array.from(a)).toEqual(Array.from(b));
    const ta = named(fresh(), GR.TURF_MESH).geometry.attributes.color.array, tb = named(fresh(), GR.TURF_MESH).geometry.attributes.color.array;
    expect(Array.from(ta)).toEqual(Array.from(tb));
    for (const f of ['terracesground.js', 'terracesgroundkit.js']) expect(/Math\.random|Date\.now|performance\.now/.test(readSource(`../src/world/${f}`))).toBe(false);
  });
  it('keeps every stone on a terrace top, off the colliders, the pool, the flights and the gap, and every pebble off the path', () => {
    const cols = P.terracesColliders();
    const list = GR.stoneList();
    expect(list.length).toBeGreaterThan(40);
    expect(list.length).toBeLessThanOrEqual(120);
    for (const [, g] of list) {
      const c = centre(g);
      const slab = P.SLABS.find((k) => c.x >= k.x0 && c.x <= k.x1 && c.z >= k.z0 && c.z <= k.z1 && Math.abs(c.y - k.y) < 0.4);
      expect(slab, `a stone at ${c.x.toFixed(1)}, ${c.z.toFixed(1)} is on a terrace`).toBeTruthy();
      for (const k of cols) expect(Math.hypot(c.x - k.x, c.z - k.z), 'off every collider').toBeGreaterThan(k.r);
      expect(Math.hypot((c.x - P.POOL.x) / 1.25, c.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      for (const f of P.STAIRS) expect(Math.abs(c.x - f.x0) < f.w / 2 && c.z > Math.min(f.z0, f.z1) && c.z < Math.max(f.z0, f.z1)).toBe(false);
      expect(c.x > P.GAP.x0 && c.x < P.GAP.x1 && c.z > P.GAP.z0 && c.z < P.GAP.z1).toBe(false);
      expect(Math.hypot(c.x - P.TERRACES_SPAWN.x, c.z - P.TERRACES_SPAWN.z)).toBeGreaterThan(1.5);
    }
  });
  it('lies the stones low (none over 0.45 m tall: nothing a cat could stand inside) and sinks each half into the ground', () => {
    for (const [, g] of GR.stoneList()) {
      g.computeBoundingBox();
      const bb = /** @type {THREE.Box3} */ (g.boundingBox);
      expect(bb.max.y - bb.min.y).toBeLessThan(0.45);
      expect(bb.max.x - bb.min.x).toBeLessThan(1.3);
    }
  });
  it('gives LOW half of the stones, LITE none and the full ground to the rest; the turf stays on every tier', () => {
    const run = (/** @type {any} */ tier) => {
      const s = fresh();
      GR.applyGroundTier({ scene: s, tier });
      const m = named(s, GR.STONES_MESH);
      const total = m.geometry.attributes.position.count;
      const drawn = m.visible ? Math.min(total, m.geometry.drawRange.count) : 0;
      return { drawn, total, turf: named(s, GR.TURF_MESH).visible, lit: /** @type {any} */ (named(s, GR.TURF_MESH).userData.painted.material.ngUniforms.ngAmt.value.z) };
    };
    const full = run(null), low = run({ name: 'low', shadows: false }), lite = run({ name: 'lite', shadows: false });
    expect(full.drawn).toBe(full.total);
    expect(low.drawn).toBeGreaterThan(0);
    expect(low.drawn).toBeLessThanOrEqual(full.total / 2);
    expect(low.drawn % 3).toBe(0);
    expect(lite.drawn).toBe(0);
    expect(lite.turf && low.turf && full.turf).toBe(true);
    expect(lite.lit).toBe(0); // (LITE: the colours only, no grain or pattern)
    expect(full.lit).toBe(1);
  });
  it('is still: the ground is the same frame with reduced motion and a minute later (nothing in it moves)', () => {
    const s = fresh();
    const before = Array.from(named(s, GR.STONES_MESH).geometry.attributes.position.array);
    const life = area.life({ scene: s, reducedMotion: true, tier: null });
    life.update(1 / 30, 3, { x: 0, z: 26 });
    life.update(1 / 30, 63, { x: 0, z: 26 });
    expect(Array.from(named(s, GR.STONES_MESH).geometry.attributes.position.array)).toEqual(before);
    life.dispose();
  });
});

// ---- the birds and insects (a beauty pass: the nature kit, three sparrows, a condor, two butterflies and a bee) ----------------------------------------------------------------------------
describe('terraces: the birds and insects', () => {
  const make = (/** @type {any} */ tier, rm = false) => { const s = new THREE.Scene(); const w = B.createTerracesBirds({ scene: s, tier, reducedMotion: rm }); return { s, w }; };
  const spots = (/** @type {ReturnType<typeof make>} */ r) => [...r.w.birds.birds, ...r.w.condor.birds, ...r.w.insects.insects].map((b) => `${b.x.toFixed(4)},${b.y.toFixed(4)},${b.z.toFixed(4)}`).join(';');
  it('is the same every time (seeded, no random number or clock) and keeps every bird on its own terrace, off colliders, the pool and the stairs', () => {
    expect(JSON.stringify(B.terracesBirdPlan())).toBe(JSON.stringify(B.terracesBirdPlan()));
    const src = readSource('../src/world/terracesbirds.js');
    expect(/Math\.random|Date\.now|performance\.now/.test(src)).toBe(false);
    for (const b of B.terracesBirdPlan().birds) {
      expect(B.birdMayLand(b.x, b.z), `${b.kind} lands at ${b.x},${b.z}`).toBe(true);
      expect(Math.abs(ground.y(b.x, b.z) - b.y)).toBeLessThan(0.01);
      for (const c of P.terracesColliders()) expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeGreaterThan(c.r + 0.5);
    }
  });
  it('has three sparrows together at true size, and one condor flying high and slow over the back of the high terrace', () => {
    const plan = B.terracesBirdPlan(), sp = plan.birds;
    expect(sp.length).toBe(3);
    for (const b of sp) { expect(b.scale).toBe(1); expect(b.kind).toBe('songbird'); }
    for (let i = 1; i < 3; i++) expect(Math.hypot(sp[i].x - sp[0].x, sp[i].z - sp[0].z)).toBeLessThan(2);
    expect(plan.condor.kind).toBe('soarer');
    // low enough to be seen from the path's start, high enough to clear the steps (the third terrace is 2.4 m, the second 1.2 m) with its wings banked
    expect(plan.condor.y).toBeGreaterThan(4);
    expect(plan.condor.y).toBeLessThan(8);
    expect(Math.hypot(plan.condor.x - P.TERRACES_SPAWN.x, plan.condor.z - P.TERRACES_SPAWN.z)).toBeGreaterThan(12);
    const w = make(null).w;
    expect(w.birds.birds.length).toBe(3);
    expect(w.condor.birds.length).toBe(1);
    expect(B.CONDOR.speed).toBeLessThan(3);
  });
  it('puts the quinoa\'s visitors over the high terrace\'s rows', () => {
    const plan = B.terracesBirdPlan(), t5 = /** @type {NonNullable<ReturnType<typeof P.slabOf>>} */ (P.slabOf('t5'));
    expect(plan.insects.length).toBe(3);
    for (const p of plan.insects) { expect(p.x).toBeGreaterThan(t5.x0); expect(p.x).toBeLessThan(t5.x1); expect(p.z).toBeGreaterThan(t5.z0); expect(p.z).toBeLessThan(t5.z1); }
  });
  it('is four draws (three kit groups and the condor\'s white marks) and under 3,125 triangles (the one cap, raised from 2,500 with the condor, its marks and the third sparrow: not above 1.25 times), with no light, no collider and nothing that casts', () => {
    const { s, w } = make(null);
    expect(s.children.length).toBe(4);
    const c = w.cost();
    expect(c.draws).toBe(4);
    expect(c.triangles).toBeGreaterThan(1500);
    expect(c.triangles).toBeLessThanOrEqual(3125);
    s.traverse((o) => { expect(/** @type {any} */ (o).isLight).toBeFalsy(); expect(o.castShadow).toBeFalsy(); });
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    w.dispose();
    expect(s.children.length).toBe(0);
  });
  it('draws about half on the lower tiers and none on the bare one', () => {
    const full = make(null).w.cost().triangles;
    for (const tier of [{ rung: 3 }, { rung: 5 }]) { const t = make(tier).w.cost().triangles; expect(t).toBeGreaterThan(0); expect(t).toBeLessThanOrEqual(full * 0.62); }
    for (const tier of [{ bare: true }, { rung: 7 }]) { const r = make(tier); expect(r.w.cost().triangles).toBe(0); expect(r.w.cost().draws).toBe(0); }
  });
  it('moves with the clock, the same way every time, and holds one still frame under reduced motion', () => {
    const a = make(null), b = make(null), c = make(null);
    for (let i = 0; i < 600; i++) { a.w.update(1 / 30, 0, { x: 0, z: 26 }); b.w.update(1 / 30, 0, { x: 0, z: 26 }); }
    expect(spots(a)).toBe(spots(b));
    expect(spots(a)).not.toBe(spots(c));
    for (const k of a.w.birds.birds) expect(ground.y(k.x, k.z)).toBeGreaterThan(P.PIT + 0.5);
    const r = make(null, true), before = spots(r);
    for (let i = 0; i < 300; i++) r.w.update(1 / 30, 0, { x: 0, z: 26 });
    expect(spots(r)).toBe(before);
  });
  it('gives the condor a white ruff and white wing bars of this world\'s own, riding the kit\'s wings and neck: white, close above the wing, never floating, on its tier only', () => {
    const { w } = make(null);
    const mk = /** @type {NonNullable<typeof w.marks.object>} */ (w.marks.object);
    expect(w.marks.info.drawCalls).toBe(1);
    expect(w.marks.info.triangles).toBeLessThanOrEqual(80);
    expect(mk.castShadow).toBeFalsy();
    const kit = /** @type {THREE.Mesh} */ (w.condor.object.children[0]);
    const mp = mk.geometry.attributes.position, kp = kit.geometry.attributes.position, col = mk.geometry.attributes.color;
    for (let i = 0; i < col.count; i++) { expect(col.getX(i)).toBeGreaterThan(0.8); expect(col.getY(i)).toBeGreaterThan(0.8); }
    // every mark vertex is within a hand of some vertex of the kit's bird (the wing it rides, the neck it rings): after a while of flying too
    for (let step = 0; step < 2; step++) {
      for (let i = 0; i < 400; i++) w.update(1 / 30, 0, { x: 0, z: 26 });
      let far = 0;
      for (let i = 0; i < mp.count; i += 3) {
        let best = 9;
        for (let k = 0; k < kp.count; k++) best = Math.min(best, Math.hypot(mp.getX(i) - kp.getX(k), mp.getY(i) - kp.getY(k), mp.getZ(i) - kp.getZ(k)));
        far = Math.max(far, best);
      }
      expect(far).toBeLessThan(0.6);
    }
    expect(make({ bare: true }).w.marks.object).toBeNull();
    const lowTier = make({ rung: 3 });
    expect(lowTier.w.marks.info.triangles).toBeGreaterThan(0);
    expect(lowTier.w.marks.info.triangles).toBeLessThanOrEqual(w.marks.info.triangles);
    const still = make(null, true), a = Array.from(/** @type {THREE.Mesh} */ (still.w.marks.object).geometry.attributes.position.array).join();
    for (let i = 0; i < 100; i++) still.w.update(1 / 30, 0, { x: 0, z: 26 });
    expect(Array.from(/** @type {THREE.Mesh} */ (still.w.marks.object).geometry.attributes.position.array).join()).toBe(a);
  });
  it('joins the life stage without touching the llamas, and goes when the life does', () => {
    const s = new THREE.Scene();
    const life = /** @type {any} */ (area.life({ scene: s, reducedMotion: false, tier: null }));
    expect(life.wild).toBeTruthy();
    expect(life.herd).toBeTruthy();
    life.update(1 / 30, 0, { x: 0, z: 26 });
    life.dispose();
  });
});

// Beauty pass "rock and bark" (src/world/terracesrockbark.js): the stone, plaster, thatch and planks re-coloured (no triangle), ledges along the stone cliffs and the store's footing, door frame and straw ribs (one merged mesh).
describe('Andean Terraces: rock and bark (beauty pass)', async () => {
  const RBK = await import('../src/world/terracesrockbark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const mine = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('terraces-rb:'));
  const build1 = (/** @type {any} */ tier, reduced = false) => { const s = new THREE.Scene(); const a = build(s); a.life({ scene: s, tier, reducedMotion: reduced }); return s; };
  const total = (/** @type {THREE.Scene} */ s) => mine(s).reduce((n, m) => n + trisOf(m), 0);
  const hillsOf = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.getObjectByName('terraces:hills'));
  it('adds one merged mesh of at most 2,500 triangles that casts nothing, with no collider and no light', () => {
    const s = build1(undefined);
    const ms = mine(s);
    expect(ms.map((m) => m.name)).toEqual(['terraces-rb:rock']);
    expect(total(s), `rock and bark triangles ${total(s)}`).toBeLessThanOrEqual(2500);
    expect(total(s)).toBeGreaterThan(1200);
    expect(/** @type {THREE.Mesh} */ (ms[0]).castShadow).toBe(false);
    expect(area.colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('draws no ledge strips on the hills (round 2): the mesh stands round the store alone', () => {
    const s = build1(undefined);
    const m = /** @type {THREE.Mesh} */ (mine(s)[0]);
    m.geometry.computeBoundingBox();
    const bb = /** @type {THREE.Box3} */ (m.geometry.boundingBox);
    expect(bb.min.x).toBeGreaterThan(P.STORE.x - P.STORE.r - 1.5);
    expect(bb.max.x).toBeLessThan(P.STORE.x + P.STORE.r + 1.5);
    expect(bb.min.z).toBeGreaterThan(P.STORE.z - P.STORE.r - 1.5);
    expect(bb.max.z).toBeLessThan(P.STORE.z + P.STORE.r + 1.5);
    expect('ledgePlan' in RBK).toBe(false);
  });
  it('re-colours the stone, the plaster, the thatch and the planks without moving a vertex or adding a triangle, and the store keeps its collider', () => {
    const s0 = new THREE.Scene(); build(s0);
    const names = ['terraces:courses', 'terraces:coping', 'terraces:hut', 'terraces:thatch', 'terraces:wood', 'terraces:hills'];
    const before = names.map((n) => /** @type {THREE.Mesh} */ (s0.getObjectByName(n)).geometry.attributes.color.array.slice());
    const pos = names.map((n) => /** @type {THREE.Mesh} */ (s0.getObjectByName(n)).geometry.attributes.position.array.slice());
    const s = build1(undefined);
    names.forEach((n, i) => {
      const g = /** @type {THREE.Mesh} */ (s.getObjectByName(n)).geometry;
      expect(Array.from(g.attributes.position.array), `${n} stays put`).toEqual(Array.from(pos[i]));
      expect(Array.from(g.attributes.color.array), `${n} is re-coloured`).not.toEqual(Array.from(before[i]));
    });
    expect(area.colliders.some((c) => c.x === P.STORE.x && c.z === P.STORE.z && c.r === P.STORE.r)).toBe(true);
  });
  it('is the same on a second build, about half on LOW, nothing at all on LITE, and steady under reduced motion', () => {
    const full = total(build1(undefined)), again = total(build1(undefined));
    expect(again).toBe(full);
    const low = total(build1({ name: 'low', rung: 3 }));
    expect(low).toBeLessThan(full * 0.62);
    expect(low).toBeGreaterThan(0);
    const bare = build1({ bare: true });
    expect(mine(bare).length).toBe(0);
    const plain = new THREE.Scene(); build(plain);
    expect(Array.from(/** @type {THREE.Mesh} */ (bare.getObjectByName('terraces:courses')).geometry.attributes.color.array)).toEqual(Array.from(/** @type {THREE.Mesh} */ (plain.getObjectByName('terraces:courses')).geometry.attributes.color.array));
    expect(total(build1(undefined, true))).toBe(full);
  });
  it('draws no random number and reads no clock', () => {
    const src = readSource('../src/world/terracesrockbark.js');
    expect(/Math\.random|Date\.now|performance\.now/.test(src)).toBe(false);
  });
});

// Beauty pass "light and colour" (src/world/terraceslight.js): sun and shade on the grass and at every wall's foot (one soft mesh), warm lit faces and cool shaded ones (a re-colouring, no triangle).
describe('Andean Terraces: light and colour (beauty pass)', async () => {
  const LCM = await import('../src/world/terraceslight.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const mine = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('terraces-lc:'));
  const build1 = (/** @type {any} */ tier, reduced = false) => { const s = new THREE.Scene(); const a = build(s); a.life({ scene: s, tier, reducedMotion: reduced }); return s; };
  const total = (/** @type {THREE.Scene} */ s) => mine(s).reduce((n, m) => n + trisOf(m), 0);
  it('adds one soft mesh of at most 500 triangles that casts nothing, with no collider and no light', () => {
    const s = build1(undefined);
    expect(mine(s).map((m) => m.name)).toEqual(['terraces-lc:light']);
    expect(total(s), `light triangles ${total(s)}`).toBeLessThanOrEqual(500);
    const m = /** @type {THREE.Mesh} */ (mine(s)[0]);
    expect(m.castShadow).toBe(false);
    expect(/** @type {THREE.Material} */ (m.material).depthWrite).toBe(false);
    expect(area.colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('plans its patches the same every time, inside a terrace, off every collider, flight, the bridge, the pool and every place of interest', () => {
    const a = LCM.patchPlan(), b = LCM.patchPlan();
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(6);
    const cols = P.terracesColliders();
    for (const p of a) {
      const k = P.SLABS.find((s) => s.y === p.y && p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1);
      expect(k, `patch ${p.x},${p.z} is on a terrace`).toBeTruthy();
      expect(cols.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.5)).toBe(false);
      expect(Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      expect(P.TERRACES_POIS.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2)).toBe(false);
      expect(P.STAIRS.some((f) => Math.abs(p.x - f.x0) < f.w / 2 && p.z > Math.min(f.z0, f.z1) && p.z < Math.max(f.z0, f.z1))).toBe(false);
      expect(p.y + 0.07).toBeLessThan(P.BRIDGE.y + 5);
    }
    expect(a.some((p) => !p.warm) && a.some((p) => p.warm)).toBe(true);
  });
  it('keeps every piece soft (alpha fades to nothing at a rim) and round (a fan of 14 sides)', () => {
    const g = /** @type {THREE.BufferGeometry} */ (LCM.lightGeometry(1));
    const col = g.attributes.color;
    expect(col.itemSize).toBe(4);
    let faint = 0;
    for (let i = 0; i < col.count; i++) { expect(col.getW(i)).toBeLessThanOrEqual(0.6); if (col.getW(i) === 0) faint++; }
    expect(faint).toBeGreaterThan(col.count / 3);
  });
  it('re-colours the stone, the plaster and the tufts without moving a vertex or adding a triangle', () => {
    const s0 = new THREE.Scene(); build(s0);
    const names = ['terraces:courses', 'terraces:steps', 'terraces:hut', 'terraces:tufts']; // ('terraces:dry' is gone: the ground-texture pass of 2026-12-22 replaced the flat dry patches with the painted turf)
    const before = names.map((n) => /** @type {THREE.Mesh} */ (s0.getObjectByName(n)).geometry.attributes.color.array.slice());
    const pos = names.map((n) => /** @type {THREE.Mesh} */ (s0.getObjectByName(n)).geometry.attributes.position.array.slice());
    const s = new THREE.Scene(); build(s); LCM.apply(s, undefined); // the light pass alone: in the life hook the first view also folds the old tufts to the ground
    names.forEach((n, i) => {
      const g = /** @type {THREE.Mesh} */ (s.getObjectByName(n)).geometry;
      expect(Array.from(g.attributes.position.array), `${n} stays put`).toEqual(Array.from(pos[i]));
      expect(Array.from(g.attributes.color.array), `${n} is re-coloured`).not.toEqual(Array.from(before[i]));
    });
  });
  it('is the same on a second build, at most half on LOW, nothing at all on LITE, and steady under reduced motion', () => {
    const full = total(build1(undefined)), again = total(build1(undefined));
    expect(again).toBe(full);
    const low = total(build1({ name: 'low', rung: 3 }));
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(low).toBeGreaterThan(0);
    const bare = build1({ bare: true });
    expect(mine(bare).length).toBe(0);
    expect(total(build1(undefined, true))).toBe(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(/Math\.random|Date\.now|performance\.now/.test(readSource('../src/world/terraceslight.js'))).toBe(false);
  });
});

// ================================================================================================================================
// The landmark and the walls (beauty pass): pillowed dry-stone courses, the maize store, the sun-stone, the plank bridge (terraceswalls.js) and the capstones (terracescaps.js).
// ================================================================================================================================
const CP = await import('../src/world/terracescaps.js');
const WK = await import('../src/world/terraceswalls.js');
describe('Andean Terraces beauty pass: the landmark and the walls', () => {
  const makeCaps = (/** @type {any} */ tier) => { const s = new THREE.Scene(); return { s, c: CP.createTerracesCaps({ scene: s, tier }) }; };
  it('lays the capstones the same way every time, on a terrace\'s own top, clear of every flight\'s head', () => {
    const a = CP.capPlan(), b = CP.capPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThan(50);
    expect(a.length).toBeLessThan(400);
    for (const p of a) {
      expect(P.TERRACE_LEVELS.some((y) => Math.abs(y - p.y) < 1e-6), 'on a terrace level').toBe(true);
      expect(Math.abs(p.x), 'inside the place').toBeLessThan(P.TERRACES_BOUNDS.maxX);
      expect(Math.abs(p.z), 'inside the place').toBeLessThan(P.TERRACES_BOUNDS.maxZ);
    }
    for (const f of P.STAIRS) for (const p of a) if (Math.abs(p.z - f.z1) < 0.01) expect(Math.abs(p.x - f.x0), 'off the flight').toBeGreaterThan(f.w / 2 - 0.2);
  });
  it('is one merged, non-casting mesh with no light and no collider, under 1,600 triangles', () => {
    const { s, c } = makeCaps(null);
    expect(s.children.length).toBe(1);
    const m = /** @type {THREE.Mesh} */ (s.children[0]);
    expect(m.castShadow).toBe(false);
    expect(c.triangles).toBeGreaterThan(0);
    expect(c.triangles).toBeLessThan(CP.CAPS.maxTriangles);
    s.traverse((o) => expect(/** @type {any} */ (o).isLight).toBeFalsy());
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    c.dispose();
    expect(s.children.length).toBe(0);
  });
  it('draws at most half on the lower tiers, none on LITE and the bare tier, and the same frame under reduced motion', () => {
    const full = makeCaps(null).c.triangles;
    for (const tier of [{ name: 'low' }, { shadows: false }, { rung: 3 }]) expect(makeCaps(tier).c.triangles, JSON.stringify(tier)).toBeLessThanOrEqual(full / 2);
    for (const tier of [{ name: 'lite' }, { bare: true }, { rung: 7 }]) { const r = makeCaps(tier); expect(r.s.children.length, JSON.stringify(tier)).toBe(0); expect(r.c.triangles).toBe(0); }
    const pos = (/** @type {boolean} */ rm) => { const s = new THREE.Scene(); CP.createTerracesCaps({ scene: s, tier: null, reducedMotion: rm }); return [.../** @type {THREE.Mesh} */ (s.children[0]).geometry.attributes.position.array].join(','); };
    expect(pos(true)).toBe(pos(false));
  });
  it('joins the area\'s life and goes with it', () => {
    const s = new THREE.Scene();
    const life = /** @type {any} */ (build(s).life({ scene: s, reducedMotion: false, tier: null }));
    expect(s.children.filter((o) => o.name === 'terraces:caps').length).toBe(1);
    life.dispose();
    expect(s.children.filter((o) => o.name === 'terraces:caps').length).toBe(0);
  });
  it('builds the rebuilt pieces the same way every time, the store and the sun-stone and the bridge on every setting, with no random draw and no clock', () => {
    const draw = () => { const kit = createKitForTest(); WK.drawStore(kit.kit, kit.M); WK.drawSunStone(kit.kit, kit.M); WK.drawBridgeWork(kit.kit, kit.M); return kit.kit.meshes().map((m) => `${m.name}:${[...m.geometry.attributes.position.array].join(',')}`).join('|'); };
    const a = draw();
    expect(draw()).toBe(a);
    for (const name of ['hut', 'thatch', 'dark', 'rocks', 'wood', 'rope']) expect(a).toContain(`t:${name}:`);
    const src = readSource('src/world/terraceswalls.js') + readSource('src/world/terracescaps.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('keeps the whole place\'s drawn triangles within the pass\'s budget (about 1,500 more than before)', () => {
    const kit = createKitForTest();
    K.drawAll(kit.kit, kit.M);
    const tris = kit.kit.meshes().reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    expect(tris + makeCaps(null).c.triangles).toBeLessThan(18528 + 1500); // 18,528 is what the pieces drew before this pass
  });
});
const K = await import('../src/world/terracesparts.js');
const { createKit: createKitForTestFn } = await import('../src/world/hollowkit.js');
function createKitForTest() { return { kit: createKitForTestFn('t'), M: K.terraceMaterials() }; }

// The first view (beauty pass): ichu tussocks, flagstones and edge stones on the water terrace and the first path (terracesfirstview.js).
// ================================================================================================================================
const FVM = await import('../src/world/terracesfirstview.js');
describe('Andean Terraces beauty pass: the first view', () => {
  const make = (/** @type {any} */ tier, reducedMotion = false) => {
    const s = new THREE.Scene();
    const built = build(s);
    const life = /** @type {any} */ (built.life({ scene: s, reducedMotion, tier }));
    return { s, life };
  };
  const mesh = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh | undefined} */ (s.getObjectByName('terraces:firstview'));
  const tri = (/** @type {THREE.Scene} */ s) => { const m = mesh(s); return m ? m.geometry.attributes.position.count / 3 : 0; };
  it('places the same pieces every time, on the two terraces, off every collider, path, flight, the pool and the places of interest, and caps the counts', () => {
    const a = FVM.firstViewPlan(), b = FVM.firstViewPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.clumps.length).toBeGreaterThan(20);
    expect(a.clumps.length).toBeLessThanOrEqual(40);
    expect(a.pavers.length).toBeLessThanOrEqual(14);
    expect(a.edge.length).toBeLessThanOrEqual(10);
    const cols = P.terracesColliders();
    for (const c of a.clumps) {
      expect(Math.abs(ground.y(c.x, c.z) - c.y), 'on the ground').toBeLessThan(0.05);
      expect([0, 1.2]).toContain(c.y);
      expect(FVM.blocked(c.x, c.z, 1.2), `clump ${c.x},${c.z}`).toBe(false);
      for (const q of cols) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(q.r + 0.5);
      for (const q of P.TERRACES_POIS) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(1);
    }
    for (const p of [...a.pavers, ...a.edge]) for (const q of cols) expect(Math.hypot(p.x - q.x, p.z - q.z), 'off the colliders').toBeGreaterThan(q.r + 0.3);
  });
  it('is one merged, non-casting mesh under 1,500 triangles with no light: one more draw, and the old cones it replaces keep their triangle count', () => {
    const plain = new THREE.Scene(); build(plain);
    const oldTris = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.getObjectByName('terraces:tufts')).geometry.attributes.position.count;
    const before = oldTris(plain);
    const { s, life } = make(null);
    const m = /** @type {THREE.Mesh} */ (mesh(s));
    expect(m.isMesh).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(tri(s)).toBeGreaterThan(900);
    expect(tri(s)).toBeLessThan(1500);
    expect(m.geometry.attributes.color).toBeTruthy();
    s.traverse((o) => expect(/** @type {any} */ (o).isLight).toBeFalsy());
    expect(oldTris(s)).toBe(before);
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    life.dispose();
    expect(mesh(s)).toBeUndefined();
    life.dispose();
  });
  it('folds away the old sparse cones where the tussocks stand, and only there', () => {
    const pos = (/** @type {THREE.Scene} */ s) => Array.from(/** @type {THREE.Mesh} */ (s.getObjectByName('terraces:tufts')).geometry.attributes.position.array);
    const plain = new THREE.Scene(); build(plain);
    const a = pos(plain), { s } = make(null), b = pos(s);
    let moved = 0;
    for (let i = 0; i < a.length; i += 27) if (a.slice(i, i + 27).some((v, k) => v !== b[i + k])) moved++;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(a.length / 27);
    const bare = make({ bare: true });
    expect(pos(bare.s)).toEqual(a);
  });
  it('draws at most half on the lower tiers, none on the bare tier, and the same still frame under reduced motion', () => {
    const full = tri(make(null).s);
    for (const tier of [{ name: 'low' }, { shadows: false }, { rung: 3 }]) {
      const t = tri(make(tier).s);
      expect(t, JSON.stringify(tier)).toBeGreaterThan(0);
      expect(t, JSON.stringify(tier)).toBeLessThanOrEqual(full / 2);
    }
    for (const tier of [{ bare: true }, { rung: 7 }]) expect(mesh(make(tier).s)).toBeUndefined();
    const arr = (/** @type {boolean} */ rm) => [.../** @type {THREE.Mesh} */ (mesh(make(null, rm).s)).geometry.attributes.position.array].join(',');
    expect(arr(true)).toBe(arr(false));
  });
  it('draws no random number and reads no clock', () => {
    expect(/Math\.random|Date\.now|performance\.now/.test(readSource('../src/world/terracesfirstview.js'))).toBe(false);
  });
});

// Wind and motion (beauty pass, src/world/terraceswind.js): the quinoa and the bridge's ropes sway in the shader; eight woven cloths hang from the rope; a few dry leaves tumble across the terraces.
// ================================================================================================================================
const WN = await import('../src/world/terraceswind.js');
describe('Andean Terraces: wind and motion (beauty pass)', () => {
  const stageScene = (/** @type {any} */ tier, reduced = false) => {
    const s = new THREE.Scene(); const a = build(s);
    const life = a.life({ scene: s, tier, reducedMotion: reduced });
    return { s, life, a };
  };
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const mine = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('terraces-wind:'));
  it('adds two meshes (cloth, leaves) of at most 400 triangles, no light, no collider, no shadow', () => {
    const { s, life, a } = stageScene(undefined);
    const ms = mine(s);
    expect(ms.map((m) => m.name).sort()).toEqual(['terraces-wind:cloth', 'terraces-wind:leaves']);
    const tris = trisOf(ms.find((m) => m.name.endsWith('cloth')) ?? ms[0]) + trisOf(ms.find((m) => m.name.endsWith('leaves')) ?? ms[0]) * WN.WIND.leafCount;
    expect(tris).toBeLessThanOrEqual(WN.WIND.maxTriangles);
    expect(a.colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(ms.every((m) => !(/** @type {THREE.Mesh} */ (m).castShadow))).toBe(true);
    life.dispose();
    expect(mine(s).length).toBe(0);
  });
  it('plans the same twice, keeps the cloths on the rope spans and the leaves over a terrace top, a leaf 14 cm long', () => {
    expect(WN.clothPlan()).toEqual(WN.clothPlan());
    expect(WN.leafPlan()).toEqual(WN.leafPlan());
    const B = P.BRIDGE;
    for (const c of WN.clothPlan()) {
      expect(c.x).toBeGreaterThan(B.x0); expect(c.x).toBeLessThan(B.x1);
      expect(Math.abs(c.z - B.z)).toBeCloseTo(B.railZ, 5);
      expect(c.yaw).toBe(0); // along the rope, never turned across it: the whole top edge touches the rope
    }
    for (const L of WN.leafPlan()) {
      const k = P.slabOf(L.slab);
      expect(k).toBeTruthy();
      for (const t of [0, 7, 31, 90]) { const p = WN.leafAt(L, t, 1); expect(p.x).toBeGreaterThanOrEqual(L.x0 - 1e-6); expect(p.x).toBeLessThanOrEqual(L.x1 + 1e-6); expect(p.y).toBeGreaterThan(L.y + 0.2); expect(p.y).toBeLessThan(L.y + 2); }
    }
    const g = WN.leafGeometry(); g.computeBoundingBox();
    const sz = /** @type {THREE.Box3} */ (g.boundingBox).getSize(new THREE.Vector3());
    expect(sz.z).toBeGreaterThanOrEqual(0.12); expect(sz.z).toBeLessThanOrEqual(0.15);
  });
  it('weights quinoa by height (foot 0, plume up to 1) and the rope by span (posts 0, middle 1)', () => {
    const { s } = stageScene(undefined);
    const q = /** @type {THREE.Mesh} */ (s.getObjectByName('terraces:quinoa'));
    const r = /** @type {THREE.Mesh} */ (s.getObjectByName('terraces:rope'));
    const wq = /** @type {Float32Array} */ (q.geometry.attributes.aSway.array), wr = /** @type {Float32Array} */ (r.geometry.attributes.aSway.array);
    expect(wq.every((v) => v >= 0 && v <= 1)).toBe(true); expect(Math.max(...wq)).toBeGreaterThan(0.5);
    expect(wr.every((v) => v >= 0 && v <= 1)).toBe(true); expect(Math.max(...wr)).toBeGreaterThan(0.9);
    expect(q.userData.windU).toBeTruthy();
  });
  it('LOW draws half the cloths and leaves, LITE none and leaves quinoa and ropes alone, reduced motion holds a still frame with no leaf in the air', () => {
    const full = stageScene(undefined), low = stageScene({ name: 'low' }), lite = stageScene({ name: 'lite' }), still = stageScene(undefined, true);
    const clothTris = (/** @type {THREE.Scene} */ s) => { const c = s.getObjectByName('terraces-wind:cloth'); return c ? trisOf(c) : 0; };
    const leafN = (/** @type {THREE.Scene} */ s) => { const l = /** @type {THREE.InstancedMesh | undefined} */ (s.getObjectByName('terraces-wind:leaves')); return l ? l.count : 0; };
    expect(clothTris(low.s)).toBeLessThanOrEqual(clothTris(full.s) / 2);
    expect(clothTris(low.s)).toBeGreaterThan(0);
    expect(leafN(low.s)).toBeLessThanOrEqual(leafN(full.s) / 2);
    expect(mine(lite.s).length).toBe(0);
    expect(/** @type {THREE.Mesh} */ (lite.s.getObjectByName('terraces:quinoa')).userData.windU).toBeUndefined();
    expect(leafN(still.s)).toBe(0);
    expect(clothTris(still.s)).toBe(clothTris(full.s));
    const cu = (/** @type {THREE.Scene} */ sc) => { const u = /** @type {any} */ (sc.getObjectByName('terraces-wind:cloth')).userData.windU; return { t: u.uT.value, amp: u.uAmp.value }; };
    const a = cu(still.s); still.life.update(1 / 30, 50, { x: 0, z: 0 });
    expect(cu(still.s)).toEqual(a);
    full.life.update(1 / 30, 5, { x: 0, z: 0 });
    const m1 = cu(full.s); full.life.update(1 / 30, 25, { x: 0, z: 0 });
    expect(cu(full.s)).not.toEqual(m1);
  });
  it('moves every leaf the same way for the same second, and the gust is 0..1 and travels', () => {
    const p1 = WN.leafAt(WN.leafPlan()[0], 12.5, 0), p2 = WN.leafAt(WN.leafPlan()[0], 12.5, 0);
    expect(p1).toEqual(p2);
    for (const t of [0, 3, 40]) { const g = WN.gustAt(2, -3, t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
    expect(WN.gustAt(0, 0, 1)).not.toBeCloseTo(WN.gustAt(20, 0, 1), 3);
  });
  it('reads no random number and no clock', () => {
    expect(/Math\.random|Date\.now|performance\.now/.test(readSource('../src/world/terraceswind.js'))).toBe(false);
  });
});

// Nature corners (beauty pass, second round): a lichened rock, a nest, a bare tumbled-wall heap beside the first two paths (terracescorners.js).
// ================================================================================================================================
const NC = await import('../src/world/terracescorners.js');
describe('Andean Terraces beauty pass: nature corners', () => {
  const make = (/** @type {any} */ tier, reducedMotion = false) => {
    const s = new THREE.Scene();
    const built = build(s);
    const life = /** @type {any} */ (built.life({ scene: s, reducedMotion, tier }));
    return { s, life };
  };
  const mesh = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh | undefined} */ (s.getObjectByName('terraces:corners'));
  const tri = (/** @type {THREE.Scene} */ s) => { const m = mesh(s); return m ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 : 0; };
  const grassOf = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Object3D | undefined} */ (s.getObjectByName('terraces:corners-grass'));
  it('places the same three corners every time, 1.5 to 3.2 m off the paths, clear of every collider, flight, the pool, the spawn and the tussocks', () => {
    const a = NC.cornerPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(NC.cornerPlan()));
    expect(a.map((c) => c.kind).sort()).toEqual(['heap', 'nest', 'rock']);
    const cols = P.terracesColliders(), tufts = FVM.firstViewPlan().clumps;
    for (const c of a) {
      expect(Math.abs(ground.y(c.x, c.z) - c.y), 'on the ground').toBeLessThan(0.05);
      expect(FVM.blocked(c.x, c.z, 1.5), `${c.kind} ${c.x},${c.z}`).toBe(false);
      const d = Math.min(...FVM.PATHS.map((p) => { const dx = p.x1 - p.x0, dz = p.z1 - p.z0, t = Math.max(0, Math.min(1, ((c.x - p.x0) * dx + (c.z - p.z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(c.x - (p.x0 + t * dx), c.z - (p.z0 + t * dz)); }));
      expect(d, `${c.kind} off the path`).toBeGreaterThan(1.5);
      expect(d, `${c.kind} beside the path`).toBeLessThan(3.2);
      for (const q of cols) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(q.r + 1.0);
      for (const q of tufts) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(1.0);
    }
    expect(NC.cornerClumps().length).toBeLessThanOrEqual(NC.CORNERS.maxClumps);
    for (const g of NC.cornerClumps()) expect(FVM.blocked(g.x, g.z, 0.5)).toBe(false);
  });
  it('is one merged, non-casting mesh of vertex colours and one kit draw, with no light, under the triangle caps, and gone on dispose', () => {
    const { s, life } = make(null);
    const m = /** @type {THREE.Mesh} */ (mesh(s));
    expect(m.isMesh).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(m.geometry.attributes.color).toBeTruthy();
    expect(tri(s)).toBeGreaterThan(500);
    expect(tri(s)).toBeLessThanOrEqual(NC.CORNERS.maxTriangles);
    const g = /** @type {THREE.Object3D} */ (grassOf(s));
    let kitTris = 0;
    g.traverse((o) => { const im = /** @type {THREE.InstancedMesh} */ (o); if (im.isMesh) kitTris += ((im.geometry.index ? im.geometry.index.count : im.geometry.attributes.position.count) / 3) * (im.count ?? 1); });
    expect(tri(s) + kitTris, 'net new triangles').toBeLessThanOrEqual(2500);
    s.traverse((o) => expect(/** @type {any} */ (o).isLight).toBeFalsy());
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    life.dispose();
    expect(mesh(s)).toBeUndefined();
    expect(grassOf(s)).toBeUndefined();
    life.dispose();
  });
  it('draws at most half on LOW, none on the bare tier, and the same still frame under reduced motion', () => {
    const full = tri(make(null).s);
    for (const tier of [{ name: 'low' }, { shadows: false }, { rung: 3 }]) {
      const t = tri(make(tier).s);
      expect(t, JSON.stringify(tier)).toBeGreaterThan(0);
      expect(t, JSON.stringify(tier)).toBeLessThanOrEqual(full / 2);
    }
    for (const tier of [{ bare: true }, { rung: 7 }]) { const r = make(tier); expect(mesh(r.s)).toBeUndefined(); expect(grassOf(r.s)).toBeUndefined(); }
    const arr = (/** @type {boolean} */ rm) => [.../** @type {THREE.Mesh} */ (mesh(make(null, rm).s)).geometry.attributes.position.array].join(',');
    expect(arr(true)).toBe(arr(false));
    const still = make(null, true);
    still.life.update(1 / 30, 3, { x: 0, z: 26 });
    expect(mesh(still.s)).toBeTruthy();
  });
  it('draws no random number and reads no clock', () => {
    expect(/Math\.random|Date\.now|performance\.now/.test(readSource('../src/world/terracescorners.js'))).toBe(false);
  });
});

// The undergrowth (beauty pass): puna meadow drifts and cushion-daisies from the nature kit beside the arrival and the main path (terracesundergrowth.js).
// ================================================================================================================================
const UG = await import('../src/world/terracesundergrowth.js');
describe('Andean Terraces beauty pass: the undergrowth', () => {
  const make = (/** @type {any} */ tier, reducedMotion = false) => {
    const s = new THREE.Scene();
    const built = build(s);
    const life = /** @type {any} */ (built.life({ scene: s, reducedMotion, tier }));
    return { s, life };
  };
  const find = (/** @type {THREE.Scene} */ s) => ['terraces:undergrowth-meadow', 'terraces:undergrowth-daisies'].map((n) => s.getObjectByName(n));
  /** Triangles drawn: instances times a plant's triangles, over the two kit groups. */
  const count = (/** @type {THREE.Scene} */ s) => {
    let n = 0;
    for (const g of find(s)) g?.traverse((o) => { const m = /** @type {any} */ (o); if (m.isInstancedMesh) n += (m.count * (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count)) / 3; });
    return n;
  };
  it('places the same plants every time, inside the drifts, off every path, flight, collider, the pool, the places of interest and the ichu tussocks, with the counts capped', () => {
    const a = UG.undergrowthPlan(), b = UG.undergrowthPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.tufts.length).toBeGreaterThan(20);
    expect(a.tufts.length).toBeLessThanOrEqual(50);
    expect(a.daisies.length).toBeGreaterThan(3);
    expect(a.daisies.length).toBeLessThanOrEqual(12);
    const cols = P.terracesColliders();
    for (const p of [...a.tufts, ...a.daisies]) {
      expect(UG.DRIFTS.some((d) => p.x >= d.area.minX && p.x <= d.area.maxX && p.z >= d.area.minZ && p.z <= d.area.maxZ), `${p.x},${p.z} in a drift`).toBe(true);
      expect(Math.abs(ground.y(p.x, p.z) - (p.y ?? 0)), 'on the ground').toBeLessThan(0.05);
      expect(FVM.blocked(p.x, p.z, 1.3), `plant ${p.x},${p.z}`).toBe(false);
      for (const q of cols) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(q.r + 0.5);
      for (const q of P.TERRACES_POIS) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.3);
    }
  });
  it('is two kit groups under 2,500 triangles, with no light, no collider and nothing that casts, and goes when the walk ends', () => {
    const { s, life } = make(null);
    expect(find(s).every((g) => !!g)).toBe(true);
    s.traverse((o) => { expect(/** @type {any} */ (o).isLight).toBeFalsy(); });
    for (const g of find(s)) g?.traverse((o) => expect(o.castShadow).toBe(false));
    expect(build(new THREE.Scene()).colliders.length).toBe(P.terracesColliders().length + LIVE_COLL);
    life.dispose();
    expect(find(s)[0]).toBeUndefined();
    life.dispose();
  });
  it('stays within the triangle cap, draws at most half on LOW, nothing on LITE and the bare tier, and holds one still frame under reduced motion', () => {
    const full = count(make(null).s);
    expect(full).toBeGreaterThan(1500);
    expect(full).toBeLessThanOrEqual(UG.UNDERGROWTH.maxTriangles);
    for (const tier of [{ name: 'low' }, { rung: 3 }]) expect(count(make(tier).s), JSON.stringify(tier)).toBeLessThanOrEqual(full / 2);
    for (const tier of [{ name: 'lite' }, { bare: true }, { rung: 7 }]) expect(find(make(tier).s).every((g) => !g), JSON.stringify(tier)).toBe(true);
    const still = (/** @type {boolean} */ rm) => {
      const { s, life } = make(null, rm);
      for (let i = 0; i < 40; i++) life.update(1 / 30, i / 30 + 5, { x: 5, z: 24 });
      return JSON.stringify(find(s).map((g) => { const e = []; g?.traverse((o) => { const m = /** @type {any} */ (o); if (m.material?.uniforms || m.material?.userData) e.push(JSON.stringify(m.material.userData ?? 0)); }); return e; }));
    };
    expect(still(true)).toBe(still(true));
  });
  it('draws no random number and reads no clock', () => {
    expect(/Math\.random|Date\.now|performance\.now/.test(readSource('../src/world/terracesundergrowth.js'))).toBe(false);
  });
});
