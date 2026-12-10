// The Lake and Fen at Dusk contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that no path runs into the water, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/lakefenplan.js';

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
  it('life is quiet in slice 1 (no Marn, no Glim, no paddling yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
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
