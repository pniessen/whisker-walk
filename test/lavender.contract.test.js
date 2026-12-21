// The Lavender Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-lavender-valley-design.md: the walk flood over the real ground (every free point reachable from the spawn, every terrace by at least two ramps),
// the ramps that never drop her, nothing standing on a path, no gap in a riser wall, no water. The plan's own numbers are pinned in test/lavendervalley.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/lavenderplan.js');
const { loadLavenderStages } = await import('../src/world/lavenderstages.js');
await loadLavenderStages(); // stage b (the terraces, buildings, trees and rows) is part of the place
const { build } = await import('../src/world/lavender.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.LAVENDER_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.WALL_BASE + 0.5;

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();

describe('Lavender Valley: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.LAVENDER_NAME).toBe('Lavender Valley');
    expect(P.LAVENDER_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.LAVENDER_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.LAVENDER_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.LAVENDER_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Lavender Valley: the layout (slice 1)', () => {
  it('is a dev-switch place (?lavender=1 only) with ambient life only (slice 2), no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('lavender');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.lavenderColliders());
    expect(area.pois).toEqual(P.LAVENDERVALLEY_POIS);
    expect(area.waters).toEqual([]); // the stream is dry: no water plane, no mirror, nothing that can hurt her
    expect(area.waterFx).toEqual([]);
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(typeof area.life).toBe('function'); // the ambient life is slice 2 (the describe at the end); the story and the jobs are later
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.lavenderGroundSpec())).toEqual([]);
  });
  it('keeps the three terraces at 0, 1.3 and 2.6 m, the stream bed 0.8 m under each, and every riser a rim', () => {
    for (const t of P.TERRACES) {
      const z = (t.minZ + t.maxZ) / 2;
      expect(ground.y(30, z), t.id).toBe(t.y);
      expect(ground.y(-30, z), t.id).toBe(t.y);
      expect(ground.y(0, z)).toBeCloseTo(t.y - 0.8, 6);
    }
    expect(ground.y(P.LAVENDER_SPAWN.x, P.LAVENDER_SPAWN.z)).toBe(0);
    for (const w of P.RISERS) for (const x of [-45, -20, 20, 45]) { // a step across a wall away from every ramp is refused, going up and coming down
      expect(ground.canStep(x, w.z + 0.3, x, w.z - 0.3), `up at ${x},${w.z}`).toBe(false);
      expect(ground.canStep(x, w.z - 0.3, x, w.z + 0.3)).toBe(false);
    }
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(30000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the farmhouse and barn doorsteps, the bridge, the bench, the hive and every crossing, the foot and the top of each', () => {
    for (const p of P.LAVENDER_POIS) expect(F.reachesWithin(p.x, p.z, 2.5), `${p.x}, ${p.z}`).toBe(true);
    for (const c of P.CROSSINGS) for (const z of [c.z + P.RAMP_RUN - 0.5, c.z + 1, c.z - 0.5]) expect(F.reachesWithin(c.x, z, 0.75), `${c.id} at ${z}`).toBe(true);
    for (const r of P.BANK_RAMPS) expect(F.reachesWithin(r.side * (P.BED_HW + 1), r.z, 0.75), `bank ${r.t} ${r.side} ${r.z}`).toBe(true);
    for (const t of P.TERRACES) expect(F.reachesWithin(30, (t.minZ + t.maxZ) / 2, 0.75), t.id).toBe(true);
    expect(F.reachesWithin(-40, -35, 0.75)).toBe(true);
    expect(F.reachesWithin(-45, 40, 0.75)).toBe(true);
  });
  it('reaches every terrace by at least two ramps (no leap is ever needed): each wall has its crossings, every one walked, and the stream bed is a third way up', () => {
    for (const w of P.RISERS) {
      const here = P.CROSSINGS.filter((c) => c.z === w.z);
      expect(here.length).toBeGreaterThanOrEqual(4);
      for (const c of here) expect(ground.canStep(c.x, w.z + P.RAMP_RUN, c.x, w.z), c.id).toBe(true);
    }
    const bed = [[0, 42], [0, 20], [0, 8], [0, -8], [0, -20], [0, -40]];
    for (const [x, z] of bed) expect(F.reachesWithin(x, z, 0.75), `bed at ${z}`).toBe(true); // the dry bed is walkable end to end, over both walls
  });
  it('never drops her on a ramp: every step within the ground rule, rising all the way, at a grade of 1 in 3 or gentler', () => {
    for (const c of P.CROSSINGS) {
      let prev = ground.y(c.x, c.z + P.RAMP_RUN);
      expect(prev).toBe(c.y0);
      for (let z = c.z + P.RAMP_RUN; z >= c.z - 1e-9; z -= 0.05) {
        const y = ground.y(c.x, z);
        expect(y, `${c.id} z ${z}`).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(c.x, z + 0.05, c.x, z)).toBe(true);
        expect(ground.canStep(c.x, z, c.x, z + 0.05)).toBe(true);
        prev = y;
      }
      expect(prev).toBeCloseTo(c.y1, 9);
      expect((c.y1 - c.y0) / P.RAMP_RUN).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
    for (const r of P.BANK_RAMPS) {
      const t = /** @type {(typeof P.TERRACES)[number]} */ (P.TERRACES.find((q) => q.id === r.t));
      let prev = ground.y(r.side * P.BED_HW, r.z);
      expect(prev).toBeCloseTo(t.y - 0.8, 9);
      for (let d = 0; d <= P.BANK_RUN + 1e-9; d += 0.05) {
        const y = ground.y(r.side * (P.BED_HW + d), r.z);
        expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        prev = y;
      }
      expect(prev).toBeCloseTo(t.y, 9);
    }
  });
  it('has no water and no drop: she is never lower than the bed, and a step off the bridge into the bed is refused', () => {
    for (const c of F.cells) if (c.reached) expect(ground.y(c.x, c.z)).toBeGreaterThanOrEqual(-0.8 - 1e-9);
    expect(P.inWater(0, 0)).toBe(false);
    const D = P.BRIDGE_DECK;
    expect(ground.y(1, P.BRIDGE.z)).toBe(1.3);
    expect(ground.canStep(1, D.minZ + 0.2, 1, D.minZ - 0.5)).toBe(false);
    expect(ground.canStep(1, D.maxZ - 0.2, 1, D.maxZ + 0.5)).toBe(false);
  });
  it('puts nothing solid on a path, and keeps every path on walkable ground', () => {
    for (const c of area.colliders) {
      if (c.r > 2) continue; // the farmhouse's and the barn's shells, checked below
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    for (const s of [P.FARMHOUSE, P.BARN]) expect(P.pathGap(s.x, s.z), `${s.x}, ${s.z}`).toBeGreaterThan(P.pathGap(P.LAVENDER_SPAWN.x, P.LAVENDER_SPAWN.z) + 1);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(ground.y(x, z), `path ${x}, ${z}`).toBeGreaterThan(P.WALL_BASE + 0.5);
    }
  });
  it('walks every path end to end from the spawn (the track climbs only by ramps)', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      if (g.w === 2.5 && (az < -20 && bz < -20 || Math.hypot(ax - 28.6, az + 3.2) < 0.1 || Math.hypot(bx - 28.6, bz + 3.2) < 0.1)) continue; // the doorstep legs end at a shell's edge
      expect(F.reachesWithin((ax + bx) / 2, (az + bz) / 2, 1.2), `${ax},${az}`).toBe(true);
    }
  });
  it('holds the places of interest apart from every collider (the hive\'s is at its foot, not inside the olive)', () => {
    for (const p of P.LAVENDER_POIS) for (const c of area.colliders) if (c.r < 2) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r - 1e-9);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['lavender.js', 'lavenderplan.js', 'lavenderland.js', 'lavenderparts.js', 'lavenderstageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Lavender Valley: the life (slice 2)', async () => {
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
  const LP = await import('../src/world/lavendervalleylifeplan.js');
  const Q = await import('../src/world/lavenderlifemove.js');
  it('makes the cast the plan counts: the apprentice, 80 bees, 12 butterflies, one lizard, four swallows (a handful of draws)', () => {
    const life = build(new THREE.Scene()).life({});
    expect(life.state()).toMatchObject({ bees: LP.LIFE_COUNTS.bees, butterflies: LP.LIFE_COUNTS.butterflies, swallows: LP.LIFE_COUNTS.swallows });
    expect(Q.BEE_TOTAL).toBe(LP.LIFE_COUNTS.bees);
    let meshes = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(12);
    expect(life.group.getObjectByName('lavender:lizard')).toBeTruthy();
    life.dispose();
  });
  it('keeps the apprentice on free walkable ground the whole round, and the lizard and sound spots on ground', () => {
    const pose = { x: 0, z: 0, yaw: 0, go: false, leg: 0 };
    const bad = [];
    for (let T = 0; T < 400; T += 0.5) { Q.roundPose(T, pose); if (!standable(pose.x, pose.z)) bad.push([T, pose.x, pose.z]); }
    expect(bad.slice(0, 5)).toEqual([]);
    for (const s of [LP.LIZARD, LP.MARKED_ROW, LP.APPRENTICE_SPOT, LP.BUNCH_BASKET, ...Object.values(LP.SOUND_SPOTS)]) expect(standable(s.x, s.z), `${s.x}, ${s.z}`).toBe(true);
  });
  it('carries a bunch from the basket to the racks and puts it down there', () => {
    const pose = { x: 0, z: 0, yaw: 0, go: false, leg: 0 };
    const seen = new Set();
    for (let T = 0; T < 200; T += 0.5) { Q.roundPose(T, pose); seen.add(Q.carrying(pose)); }
    expect([...seen].sort()).toEqual([false, true]);
    Q.roundPose(Q.PAUSE + 1, pose);
    expect(Q.carrying(pose)).toBe(false);
  });
  it('moves as a pure function of one clock (the same every time) and holds everything still under reduced motion', () => {
    const run = (/** @type {boolean} */ reducedMotion) => {
      const life = build(new THREE.Scene()).life({ reducedMotion });
      const first = JSON.stringify(life.state().apprentice);
      const bees = () => Array.from(/** @type {THREE.InstancedMesh} */ (life.group.getObjectByName('lavender:bees')).instanceMatrix.array).join();
      const b0 = bees();
      for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(-60, 0));
      const out = { first, last: JSON.stringify(life.state().apprentice), b0, b1: bees() };
      life.dispose();
      return out;
    };
    const a = run(false), b = run(false), still = run(true);
    expect(a.last).not.toBe(a.first);
    expect(a.b1).not.toBe(a.b0);
    expect(a.last).toBe(b.last);
    expect(a.b1).toBe(b.b1);
    expect(still.last).toBe(still.first);
    expect(still.b1).toBe(still.b0);
  });
  it('keeps every bee, butterfly and swallow inside the world, bees low and swallows high, at every moment', () => {
    const p = { x: 0, y: 0, z: 0, yaw: 0 };
    for (let T = 0; T < 300; T += 3) {
      for (let i = 0; i < Q.BEE_TOTAL; i++) { Q.beePose(i, T, undefined, p); expect(p.y).toBeGreaterThan(0.2); expect(p.y).toBeLessThan(2.5); expect(inside(p.x, p.z), `bee ${i} ${p.x}, ${p.z}`).toBe(true); }
      for (let i = 0; i < LP.LIFE_COUNTS.butterflies; i++) { Q.butterflyPose(i, T, p); expect(inside(p.x, p.z), `butterfly ${i} ${p.x}, ${p.z}`).toBe(true); }
      for (let i = 0; i < LP.LIFE_COUNTS.swallows; i++) { Q.swallowPose(i, T, p); expect(p.y).toBeGreaterThanOrEqual(5); expect(inside(p.x, p.z), `swallow ${i} ${p.x}, ${p.z}`).toBe(true); }
    }
  });
  it('lets the creatures look at the cat when she is near and never run from her or come at her', () => {
    const life = build(new THREE.Scene()).life({});
    life.update(0.1, 0, at(-60, 0));
    expect(life.state().noticed.lizard).toBe(0);
    const l = life.state().lizard;
    life.update(0.1, 0.1, at(l.x + 1.5, l.z));
    expect(life.state().noticed.lizard).toBeGreaterThan(0.9);
    expect(life.state().lizard).toEqual(l); // it did not run
    const pose = { x: 0, y: 0, z: 0 };
    Q.beePose(0, 5, undefined, pose);
    const y0 = pose.y;
    Q.beePose(0, 5, at(LP.MARKED_ROW.x, LP.MARKED_ROW.z), pose);
    expect(pose.y - y0).toBeLessThanOrEqual(0.4 + 1e-9); // a near cat only lifts a swarm a little
    expect(Q.humAt(LP.MARKED_ROW.x, LP.MARKED_ROW.z, 0)).toBeGreaterThan(Q.humAt(LP.MARKED_ROW.x + 30, LP.MARKED_ROW.z, 0));
    life.dispose();
  });
  it('rings only the sounds the game already has (trill, tick, creak), softly, and only when the cat is near a spot', async () => {
    const real = await import('../src/audiosounds.js');
    expect(real).toBeTruthy();
    for (const pick of Object.values(Q.SOUND_OF)) { expect(['trill', 'tick', 'creak']).toContain(pick[0]); expect(pick[1]).toBeLessThanOrEqual(0.5); }
    const played = /** @type {string[]} */ ([]);
    const audio = { trill: () => played.push('trill'), tick: () => played.push('tick'), creak: () => played.push('creak') };
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(-40, 0)); // far from every ringing spot
    expect(played).toEqual([]);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(LP.SOUND_SPOTS.barn.x, LP.SOUND_SPOTS.barn.z));
    expect(played).toContain('creak');
    life.dispose();
  });
  it('disposes cleanly, twice', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    expect(() => { life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.getObjectByName('lavender:life')).toBeUndefined();
  });
  it('is gentle: no sting, no fright, no farmer, and no random number or clock in the life files', () => {
    for (const f of ['lavenderlife.js', 'lavenderlifemove.js']) {
      const src = readSource(`src/world/${f}`);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
      expect(src.replace(/\/\/.*$/gm, '').replace(/\/\*\*.*?\*\//g, ''), f).not.toMatch(/\b(sting|stung|scream|flee|chase|attack|hurt|health|farmer)\b/i);
    }
    expect(readSource('src/world/lavenderlifemove.js')).not.toMatch(/from 'three'/);
  });
});
