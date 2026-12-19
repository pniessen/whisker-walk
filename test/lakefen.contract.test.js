// The Lake and Fen at Dusk contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that no path runs into the water, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/lakefenplan.js';
import * as L from '../src/world/lakefenlifeplan.js';

stubCanvasDocument();
const { loadLakefenStages } = await import('../src/world/lakefenstages.js');
await loadLakefenStages();
const { build } = await import('../src/world/lakefen.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { inWater, waterClearance } = await import('../src/world/water.js');

const B = P.LAKEFEN_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const solid = [P.LAKE]; // the fen's pools are shallow all through

describe('Lake and Fen at Dusk: the plan', () => {
  it('names the place and pins the numbers (76 x 76 m, the spawn on the camp trail, the lake, the island, the camp and the fen)', () => {
    expect(P.LAKEFEN_NAME).toBe('Lantern Lake and Fen');
    expect(B).toEqual({ minX: -38, maxX: 38, minZ: -38, maxZ: 38 });
    expect(P.LAKEFEN_SPAWN).toEqual({ x: 4, z: 33 });
    expect(P.LAKE).toMatchObject({ id: 'lake', minX: -27, maxX: 21, minZ: -15, maxZ: 10 });
    expect(P.REED_ISLAND).toEqual({ x: -9, z: -3, r: 3.8 });
    expect(P.CAPES).toHaveLength(10);
    expect(P.JETTY).toEqual({ minX: 2.7, maxX: 5.3, minZ: -0.5, maxZ: 11.5 });
    expect(P.FIRE).toEqual({ x: 11, z: 25, r: 1.1 });
    expect(P.TENTS).toHaveLength(3);
    expect(P.DARK_LANTERN).toEqual({ x: 0, z: -33.2 });
    expect(P.BOARDWALK).toEqual({ x: 0, minZ: -32, maxZ: -19.5, w: 2 });
    expect(P.POOLS).toHaveLength(7);
    for (const p of P.POOLS) expect(p.shallow, p.id).toBe(p.r);
    expect(P.LAKEFEN_POIS).toHaveLength(4); // under five: no daily race across the lake
    expect(P.ringTrees().length).toBeGreaterThan(40);
  });
  it('keeps the shore\'s discs apart (the water mesh cannot draw two that overlap)', () => {
    const discs = [P.REED_ISLAND, ...P.CAPES];
    for (let i = 0; i < discs.length; i++) {
      for (let j = i + 1; j < discs.length; j++) expect(Math.hypot(discs[i].x - discs[j].x, discs[i].z - discs[j].z), `${i} and ${j}`).toBeGreaterThan(discs[i].r + discs[j].r);
    }
  });
  it('puts the cat\'s arrival ON a path (the camp trail), on dry land inside the bounds', () => {
    const { x, z } = P.LAKEFEN_SPAWN;
    expect(inside(x, z, 1)).toBe(true);
    expect(P.pathGap(x, z)).toBeLessThanOrEqual(-1); // 1 m inside the trail's edge at least
    expect(waterClearance(P.lakefenWaters(), x, z)).toBeGreaterThan(5);
  });
  it('joins the paths (jetty, both ways round, the boardwalk) and never runs one into the lake', () => {
    for (const [x, z] of [[4, 20], [4, 11], [4, 0], [29, 0], [-33, 0], [0, -19.5], [0, -31]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4);
        for (let i = 0; i <= n; i++) {
          const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
          expect(inWater(solid, x, z, 0.5), `path at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
        }
      }
    }
    for (let z = P.JETTY.minZ + 0.3; z < P.JETTY.maxZ; z += 0.5) expect(inWater(solid, 4, z), `jetty at ${z}`).toBe(false);
  });
  it('keeps trees off the paths and out of the water, and places of interest on dry ground', () => {
    for (const t of P.ringTrees()) {
      expect(P.pathGap(t.x, t.z) - 0.35 * t.s, `tree ${t.x},${t.z}`).toBeGreaterThan(1);
      expect(waterClearance(P.lakefenWaters(), t.x, t.z), `tree ${t.x},${t.z}`).toBeGreaterThan(0.5);
    }
    for (const c of P.lakefenColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.LAKEFEN_POIS) {
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(inWater(solid, p.x, p.z, 0.5), `poi ${p.x},${p.z}`).toBe(false);
    }
    expect(inWater(solid, P.CANOE.x, P.CANOE.z), 'the canoe floats').toBe(true);
  });
  it('leaves the arrival, the paths\' middles and the dark lantern\'s front clear of every collider', () => {
    const cs = P.lakefenColliders();
    const clear = (x, z, r) => { for (const c of cs) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r); };
    clear(P.LAKEFEN_SPAWN.x, P.LAKEFEN_SPAWN.z, 1);
    clear(P.DARK_LANTERN.x, P.BOARDWALK.minZ, 0.4);
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        for (let i = 0; i <= 20; i++) clear(ax + (bx - ax) * i / 20, az + (bz - az) * i / 20, 0.5);
      }
    }
  });
  it('is the same every time (seeded streams: the same trees, reeds and lily pads)', () => {
    for (const f of [P.ringTrees, P.reedClumps, P.lilyPads]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
    for (const r of P.reedClumps()) expect(P.pathGap(r.x, r.z)).toBeGreaterThanOrEqual(0.49);
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    expect(readSource('src/world/lakefenplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Lake and Fen at Dusk: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, water, the always-dusk look, no weather', () => {
    expect(area.name).toBe('Lantern Lake and Fen');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.LAKEFEN_SPAWN);
    expect(area.colliders).toEqual(P.lakefenColliders());
    expect(area.waters).toEqual(P.lakefenWaters());
    expect(area.waterFx).toHaveLength(8);
    expect(area.evening).toBe(true);
    expect(area.pois).toHaveLength(P.LAKEFEN_POIS.length);
  });
  it('draws the ground, the paths, the trees and the stage\'s pieces, in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['lakefen:leaves', 'lakefen:planks', 'lakefenb:canvas', 'lakefenb:canoe', 'lakefenb:reeds', 'lakefenb:pads', 'lakefenb:glow']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    });
    expect(tris).toBeLessThan(60000);
    expect(scene.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh).length).toBeLessThan(60);
  });
  it('has a life (slice 2) that updates and disposes cleanly, twice', () => {
    const life = area.life({ reducedMotion: false });
    expect(() => { life.update(0.016, 0, { x: 0, z: -20 }, undefined); life.dispose(); life.dispose(); }).not.toThrow();
    const none = new THREE.Scene();
    build(none).life({}).dispose();
    expect(none.children.some((c) => c.name === 'lakefen:life')).toBe(false);
  });
  it('offers only errands that can be finished here', () => {
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Lake and Fen at Dusk: the seams', () => {
  it('is its own lazy download, with one stage, behind ?lakefen=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.lakefen).toBe('function');
    expect(AREA_ENTRY_MODULES.lakefen).toEqual(['src/world/lakefen.js']);
    const search = (q) => {
      globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q }));
      return devWorldShortcut();
    };
    try {
      expect(search('?lakefen=1')).toBe('lakefen');
      expect(search('')).toBeNull();
      expect(search('?lakefen=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no save key, no catalog row, no story record (the manifest row says so)', () => {
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'lakefen');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'lakefen', map: null });
  });
});

describe('Lake and Fen at Dusk: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  it('is plain data and deterministic: no THREE, no clock, no Math.random in the life plan', () => {
    expect(readSource('src/world/lakefenlifeplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/lakefenlife.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    const sample = () => JSON.stringify([L.FIREFLIES, L.FROGS, L.GLIM, L.MARN, [0, 5, 77.7].map((T) => L.FIREFLIES.map((_, i) => [L.fireflyAt(i, T, { x: 0, y: 0, z: 0 }), L.fireflyGlow(i, T)]))]);
    expect(sample()).toBe(sample());
  });
  it('keeps every firefly at or above the brightness floor, and inside the place', () => {
    expect(L.FIREFLIES).toHaveLength(L.FIREFLY_COUNT);
    const o = { x: 0, y: 0, z: 0 };
    for (let T = 0; T < 600; T += 7.3) {
      for (let i = 0; i < L.FIREFLY_COUNT; i++) {
        expect(L.fireflyGlow(i, T)).toBeGreaterThanOrEqual(L.FIREFLY_FLOOR);
        L.fireflyAt(i, T, o);
        expect(o.y).toBeGreaterThan(0.3);
        expect(o.y).toBeLessThan(3.2);
        expect(inside(o.x, o.z)).toBe(true);
      }
    }
    expect(L.GLIM.glow - 0.1).toBeGreaterThan(0.3);
  });
  it('leaves the lantern UNLIT and puts Glim at its foot, off the planks; the bubble cycles one dot, two dots, a spark, a pause', () => {
    const D = P.DARK_LANTERN;
    expect(Math.hypot(L.GLIM.x - D.x, L.GLIM.z - D.z)).toBeLessThan(0.85);
    expect(P.pathGap(L.GLIM.x, L.GLIM.z)).toBeGreaterThan(0.3);
    const scene = new THREE.Scene();
    build(scene);
    /** @type {THREE.Object3D[]} */ const lit = [];
    scene.traverse((o) => { if (o.userData.lampGlobeY && Math.hypot(o.position.x - D.x, o.position.z - D.z) < 1.5) lit.push(o); });
    expect(lit).toHaveLength(0);
    expect([0, 1.2, 2.3, 3.4].map(L.bubbleAt)).toEqual([1, 2, 3, 0]);
  });
  it('shows Glim\'s bubble only while the cat is within 8 m of her', () => {
    const life = build(new THREE.Scene()).life({});
    const bubble = (z) => { life.update(0.1, 0, at(0, z), undefined); return life.state.bubble; };
    expect(bubble(-20)).toBe(0); // 13.75 m away
    expect(bubble(-5)).toBe(0);
    const seen = new Set();
    for (let k = 0; k < 60; k++) seen.add(bubble(-28));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]); // the whole pattern, pause included
    expect(bubble(-5)).toBe(0);
    life.dispose();
  });
  it('stands nothing on the boardwalk\'s planks or the jetty: frogs on fen-pool pads, Marn on her log, Glim on the lantern\'s foot', () => {
    for (const s of [...L.FROGS, L.MARN, L.GLIM]) expect(P.pathGap(s.x, s.z), `${s.x},${s.z}`).toBeGreaterThan(0.2);
    expect(L.FROGS).toHaveLength(L.FROG_COUNT);
    const pads = P.lilyPads();
    for (const f of L.FROGS) {
      expect(pads.some((p) => p.x === f.x && p.z === f.z), 'a frog is on a pad').toBe(true);
      expect(inWater(P.POOLS, f.x, f.z), 'in a fen pool').toBe(true);
    }
    const log = P.LOGS[1];
    expect(Math.hypot(L.MARN.x - log.x, L.MARN.z - log.z)).toBeLessThan(1);
    expect(Math.hypot(L.MARN.x - P.FIRE.x, L.MARN.z - P.FIRE.z)).toBeGreaterThan(P.FIRE.r + 1);
  });
  it('hops a frog in place when she comes close, with a ripple, never off its pad', () => {
    const life = build(new THREE.Scene()).life({});
    const f = L.FROGS[0], mesh = life.group.children.find((c) => c.position.x === f.x && c.position.z === f.z && /** @type {THREE.Mesh} */ (c).geometry.type !== 'RingGeometry');
    expect(mesh).toBeTruthy();
    let top = 0, rippled = 0;
    for (let k = 0; k < 90; k++) {
      life.update(0.05, 0, at(f.x + 1, f.z), undefined);
      top = Math.max(top, mesh.position.y);
      rippled = Math.max(rippled, life.state.ripples);
      expect([mesh.position.x, mesh.position.z]).toEqual([f.x, f.z]);
    }
    expect(top).toBeGreaterThan(0.1);
    expect(top).toBeLessThanOrEqual(0.07 + L.HOP_HEIGHT + 1e-6);
    expect(rippled).toBeGreaterThan(0);
    expect(L.hopHeight(L.HOP_TIME + 0.1)).toBe(0);
    expect(L.rippleAt(L.RIPPLE_TIME).o).toBe(0);
    life.dispose();
  });
  it('turns Marn toward the cat when near, within her range, and back to the fire when it leaves', () => {
    expect(L.marnWants(L.MARN.x, L.MARN.z + 50)).toBe(L.MARN.seatYaw);
    const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    for (const [x, z] of [[L.MARN.x, L.MARN.z + 4], [L.MARN.x + 5, L.MARN.z], [L.MARN.x - 3, L.MARN.z + 3]]) expect(gap(L.marnWants(x, z), L.MARN.seatYaw)).toBeLessThanOrEqual(L.MARN.range + 1e-9);
    const life = build(new THREE.Scene()).life({});
    for (let k = 0; k < 80; k++) life.update(0.05, 0, at(L.MARN.x, L.MARN.z + 4), undefined);
    expect(gap(life.state.headYaw, L.MARN.seatYaw)).toBeGreaterThan(0.5);
    for (let k = 0; k < 200; k++) life.update(0.05, 0, at(0, -30), undefined);
    expect(gap(life.state.headYaw, L.MARN.seatYaw)).toBeLessThan(0.01);
    life.dispose();
  });
  it('holds still under reduced motion (the clock never runs, nobody hops, nobody turns)', () => {
    const life = build(new THREE.Scene()).life({ reducedMotion: true });
    const flies = /** @type {THREE.Points} */ (life.group.children.find((c) => c.name === 'lakefen:fireflies'));
    const before = Array.from(flies.geometry.attributes.position.array);
    for (let k = 0; k < 30; k++) life.update(0.1, 0, at(L.FROGS[0].x + 1, L.FROGS[0].z), undefined);
    expect(Array.from(flies.geometry.attributes.position.array)).toEqual(before);
    expect(life.time()).toBe(L.STILL_T);
    expect(life.state.hopping).toBe(0);
    expect(life.state.headYaw).toBe(L.MARN.seatYaw);
    life.dispose();
  });
  it('draws the life in few pieces (one pooled firefly draw) and removes them all on dispose', () => {
    const scene = new THREE.Scene();
    build(scene).life({}).dispose();
    expect(scene.children.some((c) => c.name === 'lakefen:life')).toBe(false);
    const life = build(scene).life({});
    const mine = scene.children.find((c) => c.name === 'lakefen:life');
    expect(mine.children.filter((c) => c.name === 'lakefen:fireflies')).toHaveLength(1);
    expect(mine.children.length).toBeLessThan(30);
    life.dispose();
    expect(scene.children.includes(mine)).toBe(false);
  });
});
