// The Aurora Ice Bay contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that every landmark can be walked to, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/auroraplan.js';

stubCanvasDocument();
const { loadAuroraStages } = await import('../src/world/aurorastages.js');
await loadAuroraStages();
const { build } = await import('../src/world/aurora.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');

const B = P.AURORA_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const CAT = 0.3;
const free = (x, z) => inside(x, z) && P.auroraColliders().every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + CAT);
/** The half-metre grid cells a cat can walk to from the arrival. */
function walkable() {
  const key = (x, z) => `${x * 2},${z * 2}`;
  const seen = new Set([key(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)]);
  const todo = [[P.AURORA_SPAWN.x, P.AURORA_SPAWN.z]];
  while (todo.length) {
    const [x, z] = todo.pop();
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const nx = x + dx, nz = z + dz;
      if (!seen.has(key(nx, nz)) && free(nx, nz)) { seen.add(key(nx, nz)); todo.push([nx, nz]); }
    }
  }
  return (x, z) => seen.has(key(Math.round(x * 2) / 2, Math.round(z * 2) / 2));
}

describe('Aurora Ice Bay: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.AURORA_NAME).toBe('Aurora Ice Bay');
    expect(B).toEqual({ minX: -32, maxX: 32, minZ: -32, maxZ: 34 });
    expect(P.AURORA_SPAWN).toEqual({ x: 0, z: 29 });
    expect(P.SLIDE_WIDTH).toBe(3.4);
    expect(P.slideGates()).toHaveLength(6);
    expect(P.slideLength()).toBeGreaterThan(55);
    expect(P.slideLength()).toBeLessThan(68);
    expect(P.FLOES).toHaveLength(10);
    expect(P.LEDGES).toHaveLength(5);
    expect(P.LOOKOUT).toEqual({ x: 21, z: -21, r: 4 });
    expect(P.CAVE).toEqual({ x: -21, z: -26, r: 3.2, mouth: 2.2 });
    expect(P.SHORE_Z).toBeLessThan(B.minZ);
  });
  it('puts the arrival ON a path, a metre inside its edge, with the bounds around it', () => {
    expect(inside(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('lets her walk from the arrival to every landmark, the whole slide and every place of interest', () => {
    const reach = walkable();
    for (const p of P.AURORA_POIS) expect(reach(p.x, p.z), `poi ${p.x},${p.z}`).toBe(true);
    for (const [x, z] of P.SLIDE) expect(reach(x, z), `slide ${x},${z}`).toBe(true);
    for (const g of P.PATHS) for (const [ax, az] of g.segs) if (inside(ax, az)) expect(reach(ax, az), `path ${ax},${az}`).toBe(true);
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
    expect(reach(P.CAVE.x, P.CAVE.z + 3)).toBe(true);
    for (const f of P.FLOES) expect(inside(f.x, f.z) || f.z + f.r < P.SHORE_Z, `floe ${f.x},${f.z} is either walkable or out on the water`).toBe(true);
  });
  it('starts the slide by the east trail, ends it by the colony, and keeps it on the bay and the snow inside the bounds', () => {
    expect(P.onPath(...P.SLIDE[0])).toBe(true);
    const [fx, fz] = P.SLIDE[P.SLIDE.length - 1];
    expect(Math.hypot(fx - P.COLONY.x, fz - P.COLONY.z)).toBeLessThan(P.COLONY.r + 3);
    for (const [x, z] of P.SLIDE) expect(inside(x, z, 2), `${x},${z}`).toBe(true);
    expect(P.SLIDE.filter(([x, z]) => P.onIce(x, z)).length).toBeGreaterThan(P.SLIDE.length * 0.7);
  });
  it('is the same every time, and is plain data (no THREE, no clock, no Math.random)', () => {
    expect(JSON.stringify(P.ridge())).toBe(JSON.stringify(P.ridge()));
    expect(readSource('src/world/auroraplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Aurora Ice Bay: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the held night, no weather and no strays', () => {
    expect(area.name).toBe('Aurora Ice Bay');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.AURORA_SPAWN);
    expect(area.colliders).toEqual(P.auroraColliders());
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
    expect(area.pois).toHaveLength(5);
  });
  it('draws the shore, the trails, the landmarks and the northern lights in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['aurora:snow', 'aurora:ice', 'aurora:water', 'pathTrail', 'aurorab:groove', 'aurorab:ledges', 'aurorab:deck', 'aurorab:glow', 'aurorab:floes', 'aurorab:sky', 'aurorab:stars']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(20000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('faces the groove up (it can be seen from above) and lays it between the ice and the trails', () => {
    const groove = /** @type {THREE.Mesh} */ (scene.getObjectByName('aurorab:groove'));
    const n = groove.geometry.attributes.normal, p = groove.geometry.attributes.position;
    for (let i = 0; i < n.count; i++) { expect(n.getY(i)).toBeGreaterThan(0.99); expect(p.getY(i)).toBeLessThan(0.01); }
  });
  it('life is quiet in slice 1 (no penguins, no ride yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Aurora Ice Bay: the seams', () => {
  it('is its own lazy download, with one stage, behind ?aurora=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.aurora).toBe('function');
    expect(AREA_ENTRY_MODULES.aurora).toEqual(['src/world/aurora.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?aurora=1')).toBe('aurora');
      expect(search('')).toBeNull();
      expect(search('?aurora=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no save key, no catalog row, no story record (the manifest row says so)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'aurora');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: null, map: null });
  });
});

describe('Aurora Ice Bay: today\'s errands', () => {
  it('offers only errands that can be finished here', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['friend', 'photo', 'treasure']); // no animals yet: no spotting errand
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});
