// The Venice contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that the paths are dry and clear, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/veniceplan.js';
import { waterClearance, onAnyDeck } from '../src/world/water.js';

stubCanvasDocument();
const { loadVeniceStages } = await import('../src/world/venicestages.js');
await loadVeniceStages();
const { build } = await import('../src/world/venice.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');
const { endStyle } = await import('../src/world/waterends.js');

const B = P.VENICE_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
/** Every half metre along every path that is inside the bounds. */
const pathPoints = () => P.PATHS.flatMap((g) => g.segs.flatMap(([ax, az, bx, bz]) => {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n })).filter((p) => inside(p.x, p.z));
}));

describe('Venice: the plan', () => {
  it('names the place and pins the numbers (64 x 68 m, the spawn on the promenade, the canals, the landmarks)', () => {
    expect(P.VENICE_NAME).toBe('Venice');
    expect(B).toEqual({ minX: -32, maxX: 32, minZ: -34, maxZ: 34 });
    expect(P.VENICE_SPAWN).toEqual({ x: 0, z: 24 });
    expect(P.WATERS.map((w) => [w.id, w.minZ, w.maxZ, w.shallow])).toEqual([['lagoon', 27, 60, 1.2], ['grandwater', 3, 10, 1.2], ['rio', -60, 3, 1.2]]);
    expect(P.TOWER).toEqual({ x: -10.5, z: -13.4, side: 3.6, shaft: 13 });
    expect(P.FRONT).toEqual({ x: 0, z: -27, w: 20, d: 7, h: 6.4 });
    expect(P.COLUMN).toEqual({ x: 8.5, z: -3.6, h: 5.2 });
    expect(P.WORKSHOP).toEqual({ x: 27.6, z: -13.4, w: 7, d: 6, h: 3.8 });
    expect(P.HOUSES).toHaveLength(16);
    expect(P.BOATS).toHaveLength(5);
    expect(P.arcadeColumns()).toHaveLength(8);
  });
  it('has no water called canal (that id gets a sluice gate); open water at the edge is roped with buoys', () => {
    for (const w of P.WATERS) { expect(w.id).not.toBe('canal'); expect(endStyle([w.id])).toBe('buoys'); }
  });
  it('puts the cat\'s arrival ON a path, on dry ground, facing the lane north', () => {
    const { x, z } = P.VENICE_SPAWN;
    expect(inside(x, z, 1)).toBe(true);
    expect(P.pathGap(x, z)).toBeLessThanOrEqual(-1);
    expect(waterClearance(P.WATERS, x, z)).toBeGreaterThan(1);
    for (let n = z; n >= -20; n -= 1) expect(P.onPath(x, n), `the lane at z ${n}`).toBe(true);
  });
  it('keeps every path dry (a deck wherever it crosses water) and walkable, with no wading needed', () => {
    const area = { colliders: P.veniceColliders(), bounds: B, waters: [...P.WATERS] };
    for (const p of pathPoints()) expect(isWalkableAt(area, p.x, p.z) || onAnyDeck(P.WATERS, p.x, p.z), `path at (${p.x}, ${p.z})`).toBe(true);
    for (const p of pathPoints()) for (const c of area.colliders) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z} on the path at ${p.x},${p.z}`).toBeGreaterThan(0.35);
  });
  it('joins every place of interest to the arrival on foot, without swimming or wading', () => {
    const area = { colliders: P.veniceColliders(), bounds: B, waters: [...P.WATERS] };
    const STEP = 0.5, key = (x, z) => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
    const seen = new Set([key(P.VENICE_SPAWN.x, P.VENICE_SPAWN.z)]);
    const queue = [P.VENICE_SPAWN];
    while (queue.length) {
      const { x, z } = queue.pop();
      for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
        const k = key(x + dx, z + dz);
        if (!seen.has(k) && isWalkableAt(area, x + dx, z + dz)) { seen.add(k); queue.push({ x: x + dx, z: z + dz }); }
      }
    }
    for (const p of P.VENICE_POIS) expect(seen.has(key(p.x, p.z)), `(${p.x}, ${p.z})`).toBe(true);
  });
  it('keeps colliders inside the bounds and moored boats clear of the wading band', () => {
    for (const c of P.veniceColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.VENICE_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
    for (const b of P.BOATS) {
      const w = P.WATERS.find((k) => b.x > k.minX && b.x < k.maxX && b.z > k.minZ && b.z < k.maxZ);
      expect(w, `boat ${b.x},${b.z}`).toBeDefined();
      const gap = w.id === 'rio' ? Math.min(b.x - w.minX, w.maxX - b.x) : Math.min(b.z - w.minZ, w.maxZ - b.z);
      expect(gap - 0.45, `boat ${b.x},${b.z}`).toBeGreaterThanOrEqual(w.shallow);
    }
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/veniceplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Venice: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, waters and their drawings', () => {
    expect(area.name).toBe('Venice');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.VENICE_SPAWN);
    expect(area.colliders).toEqual(P.veniceColliders());
    expect(area.waters).toEqual(P.WATERS);
    expect(area.waterFx.map((h) => h.mesh.name)).toEqual(['water:lagoon', 'water:grandwater', 'water:rio']);
    expect(area.pois).toHaveLength(P.VENICE_POIS.length);
  });
  it('draws the landmarks in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['bridges', 'kerbs', 'walls', 'roofs', 'tower', 'front', 'domes', 'arcade', 'column', 'statue', 'boats', 'poles', 'trim', 'far']) expect(names, k).toContain(`venice:${k}`);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(60000);
    expect(scene.children.length).toBeLessThan(60);
  });
  it('life is quiet in slice 1 (no pigeons, no jobs, no moving boats yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Venice: beauty pass 1 (the water and the buildings along it)', () => {
  const inWater = (x, z) => P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
  it('draws each house as two tall narrow ones inside the same footprint, in two colours', () => {
    const units = P.houseUnits();
    expect(units).toHaveLength(P.HOUSES.length * 2);
    P.HOUSES.forEach((h, i) => {
      const [a, b] = units.slice(i * 2, i * 2 + 2);
      expect(a.wall, `house ${i}`).not.toBe(b.wall);
      for (const u of [a, b]) {
        expect(u.h, `house ${i} is tall`).toBeGreaterThan(Math.min(u.w, u.d) * 1.5);
        expect(Math.abs(u.x - h.x) + u.w / 2).toBeLessThanOrEqual(h.w / 2 + 0.02);
        expect(Math.abs(u.z - h.z) + u.d / 2).toBeLessThanOrEqual(h.d / 2 + 0.02);
      }
      expect(a.w * a.d + b.w * b.d).toBeCloseTo(h.w * h.d, 0);
    });
  });
  it('stands the old houses past the bounds with their fronts on the water, so nothing there needs to be solid', () => {
    for (const p of P.PALAZZI) {
      expect(inside(p.x, p.z), `palazzo ${p.x},${p.z}`).toBe(false);
      const dx = Math.round(Math.sin(p.face)), dz = Math.round(Math.cos(p.face));
      expect(inWater(p.x + dx * ((dx ? p.w : p.d) / 2 + 0.2), p.z + dz * ((dz ? p.d : p.w) / 2 + 0.2)), `front of ${p.x},${p.z}`).toBe(true);
    }
  });
  it('puts the water steps in the shallows, where a cat can paddle on them', () => {
    for (const [x, z, s] of P.STEPS) {
      expect(inWater(x, z + s * 0.2), `step ${x},${z}`).toBe(true);
      expect(inWater(x, z - s * 0.2), `bank behind step ${x},${z}`).toBe(false);
    }
  });
  it('lays the reflections on the water only, rippling, and still under reduced motion', async () => {
    const { reflectionData, drawReflections } = await import('../src/world/venicewater.js');
    const { pos, col } = reflectionData();
    expect(pos.length / 3).toBe(col.length / 4);
    expect(pos.length).toBeGreaterThan(0);
    for (let i = 0; i < pos.length; i += 3) expect(inWater(pos[i], pos[i + 2]), `streak point ${pos[i]},${pos[i + 2]}`).toBe(true);
    for (const still of [false, true]) {
      const s = new THREE.Scene();
      drawReflections(s, still);
      const mesh = /** @type {THREE.Mesh} */ (s.getObjectByName('venice:reflections'));
      expect(/** @type {THREE.Material} */ (mesh.material).depthWrite).toBe(false);
      expect(Object.hasOwn(mesh, 'onBeforeRender')).toBe(!still);
    }
  });
  it('never sets a mooring pole on a path or a deck', () => {
    for (const p of P.POLES) {
      expect(inWater(p.x, p.z), `pole ${p.x},${p.z}`).toBe(true);
      expect(Object.values(P.DECKS).some((d) => p.x > d.minX && p.x < d.maxX && p.z > d.minZ && p.z < d.maxZ), `pole ${p.x},${p.z}`).toBe(false);
    }
  });
});

describe('Venice: the seams', () => {
  it('is its own lazy download, with one stage, behind ?venice=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.venice).toBe('function');
    expect(AREA_ENTRY_MODULES.venice).toEqual(['src/world/venice.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?venice=1')).toBe('venice');
      expect(search('')).toBeNull();
      expect(search('?venice=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no save key, no catalog row, no story record (the manifest row says so)', () => {
    const row = JSON.parse(readSource('features/worlds.json')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'venice');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: null, map: null });
  });
});

describe('Venice: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});
