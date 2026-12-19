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
const { createGround, validateGround } = await import('../src/ground.js');
const { BASE_CLIMB_BUDGET, canReach } = await import('../src/climbing.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');
const { createTerracesMist, layerHeights } = await import('../src/world/terracesmist.js');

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
  it('is a dev-switch place (?terraces=1 only), and the walk gets its ground, colliders, places of interest and a life', () => {
    expect(DEV_WORLD_IDS).toContain('terraces');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.length).toBeGreaterThan(100);
    expect(area.pois.length).toBeGreaterThan(0);
    expect(typeof area.life).toBe('function');
    expect(area.evening).toBe(true); // the altitude light and no weather
    expect(area.perches).toEqual([]);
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
    expect(area.strayCap).toBe(0);
    const life = area.life({ reducedMotion: true });
    expect(typeof life.update).toBe('function');
    life.update(1 / 30, 0, { x: 0, z: 26 });
    life.dispose();
  });
});
