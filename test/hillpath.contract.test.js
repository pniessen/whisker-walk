// The Hill Path contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, a gentle climb, gate posts and trees off the path, and that the whole hill can be walked.
// Slice 1 (the layout, the built place behind ?hillpath=1): the ground she walks (level landings, even ramps, a drop beyond the verge), every free spot reachable, nothing on the path, the posts' opening free, and the respect rules in the drawing.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/hillpathplan.js';

stubCanvasDocument();
const { loadHillpathStages } = await import('../src/world/hillpathstages.js');
await loadHillpathStages();
const { build } = await import('../src/world/hillpath.js');
const G = await import('../src/world/hillpathground.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.hillPathColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.HILLPATH_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.HILLPATH_SPAWN.x / step), Math.round(P.HILLPATH_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('The Long Hill (Hill Path): the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.HILLPATH_NAME).toBe('The Long Hill');
    expect(B).toEqual({ minX: -30, maxX: 30, minZ: -65, maxZ: 65 });
    expect(P.HILLPATH_SPAWN).toEqual({ x: 2.7, z: 61 });
    expect(P.HILL.rise).toBe(24);
    expect(P.hillTrees()).toEqual(P.hillTrees()); // seeded: the same every time
    expect(P.gates().length).toBeGreaterThan(0);
  });
  it('puts the arrival on the path, 1 m inside its edge', () => {
    expect(P.pathGap(P.HILLPATH_SPAWN.x, P.HILLPATH_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('keeps the climb gentle: under the 12 degree cap, from the foot to the lookout', () => {
    expect(Math.atan2(P.HILL.rise, P.HILL.pathM) * 180 / Math.PI).toBeLessThan(P.HILL.maxDeg);
    expect(P.hillY(P.HILLPATH_SPAWN.x, P.HILLPATH_SPAWN.z)).toBeLessThan(P.hillY(P.LOOKOUT.x, P.LOOKOUT.z));
  });
  it('keeps trees, rocks and bamboo inside the bounds and off the path', () => {
    for (const t of [...P.hillTrees(), ...P.hillRocks()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.HILLPATH_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk the whole hill: from the foot up to the lookout, the bench, the side track and both groves', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.HILLPATH_POIS) expect(reach(p.x, p.z) || colliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R)).toBe(true);
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
    expect(reach(P.HIDDEN_GROVE.x, P.HIDDEN_GROVE.z)).toBe(true);
  });
});

// ---- slice 1, the layout: the built place -------------------------------------------------------------------------------------------------------
describe('The Long Hill: the walk\'s ground', () => {
  const gcols = colliders();
  const free = (x, z) => inside(x, z) && G.HILLPATH_GROUND.y(x, z) > G.FLOOR + 1 && !gcols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
  const step = 0.5;
  const key = (i, j) => i + ',' + j;
  const seen = new Set();
  const q = [[Math.round(P.HILLPATH_SPAWN.x / step), Math.round(P.HILLPATH_SPAWN.z / step)]];
  seen.add(key(...q[0]));
  while (q.length) {
    const [i, j] = q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + a, j + b);
      if (seen.has(k) || !free((i + a) * step, (j + b) * step) || !G.HILLPATH_GROUND.canStep(i * step, j * step, (i + a) * step, (j + b) * step)) continue;
      seen.add(k);
      q.push([i + a, j + b]);
    }
  }
  const reach = (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step)));
  it('lets her reach every free spot from the arrival: none is cut off by a rim, a drop or a tree', () => {
    let freeCells = 0;
    const lost = [];
    for (let x = B.minX; x <= B.maxX; x += step) for (let z = B.minZ; z <= B.maxZ; z += step) if (free(x, z)) { freeCells++; if (!reach(x, z)) lost.push([x, z]); }
    expect(lost.slice(0, 8)).toEqual([]);
    expect(freeCells).toBeGreaterThan(8000);
  });
  it('reaches the bench, the lookout, the side track, both groves and the tea house yard', () => {
    for (const p of P.HILLPATH_POIS) expect(reach(p.x, p.z) || gcols.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R), `${p.x},${p.z}`).toBe(true);
    for (const p of [P.LOOKOUT, P.HIDDEN_GROVE]) expect(reach(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    expect(reach(P.BENCH.x, P.BENCH.z + 1.2)).toBe(true);
    expect(reach(P.WORKBELL.x, P.WORKBELL.z + 1.2)).toBe(true);
  });
  it('is walkable both ways along every path, step by step: the climb never drops her and never walls her', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
      for (let i = 1; i <= n; i++) {
        const x0 = ax + ((bx - ax) * (i - 1)) / n, z0 = az + ((bz - az) * (i - 1)) / n, x1 = ax + ((bx - ax) * i) / n, z1 = az + ((bz - az) * i) / n;
        expect(G.HILLPATH_GROUND.canStep(x0, z0, x1, z1) && G.HILLPATH_GROUND.canStep(x1, z1, x0, z0), `${x1.toFixed(2)},${z1.toFixed(2)}`).toBe(true);
      }
    }
  });
  it('climbs 24 m to the lookout at a grade under the plan\'s 12 degrees, level at the foot, at each sharp bend and at the top', () => {
    expect(Math.atan(G.RAMP_GRADE) * 180 / Math.PI).toBeLessThan(P.HILL.maxDeg);
    expect(G.HILLPATH_GROUND.y(P.HILLPATH_SPAWN.x, P.HILLPATH_SPAWN.z)).toBe(0);
    expect(G.HILLPATH_GROUND.y(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(P.HILL.rise);
    for (const [x, z] of P.PATHS[0].segs.slice(0, 4).map((s) => [s[2], s[3]])) { // a bend (B, C, D, E): level for a metre every way
      const y = G.HILLPATH_GROUND.y(x, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.HILLPATH_GROUND.y(x + dx, z + dz) > G.FLOOR + 1) expect(Math.abs(G.HILLPATH_GROUND.y(x + dx, z + dz) - y), `${x},${z}`).toBeLessThan(0.01); // the verge's own drop is no part of the landing
    }
  });
  it('draws the hill where she stands: on the paths it is her ground, less a hand under the earth ribbon', () => {
    for (const [ax, az, bx, bz] of P.PATHS[0].segs) for (let t = 0; t <= 1; t += 0.1) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(G.terrainY(x, z)).toBeCloseTo(G.HILLPATH_GROUND.y(x, z), 5);
      expect(G.HILLPATH_GROUND.y(x, z) - G.meshY(x, z)).toBeLessThan(0.1);
    }
  });
});

describe('The Long Hill: nothing stands on the path', () => {
  it('keeps every tree, rock, the tea house, the bell and the bench off the paths, and the gate feet at their edges', () => {
    const all = P.hillPathColliders();
    const isFoot = (c) => c.r === P.POSTS.r;
    for (const c of all) {
      if (isFoot(c)) expect(P.pathGap(c.x, c.z)).toBeGreaterThan(-0.06); // a foot's centre is at the path's edge, never on it
      else expect(P.pathGap(c.x, c.z) - c.r, `${c.x},${c.z}`).toBeGreaterThanOrEqual(0);
    }
    expect(all.filter(isFoot)).toHaveLength(P.gates().length * 2); // the feet and nothing else: no ledge to stand on (R7)
  });
  it('holds the whole tea house plan: she cannot walk into its 6 x 5 m corners (a single circle left them open)', () => {
    const T = P.TEAHOUSE;
    for (let dx = -T.w / 2 + 0.1; dx <= T.w / 2 - 0.1; dx += 0.25) for (let dz = -T.d / 2 + 0.1; dz <= T.d / 2 - 0.1; dz += 0.25) {
      expect(colliders().some((c) => Math.hypot(T.x + dx - c.x, T.z + dz - c.z) < c.r + CAT_R), `${dx},${dz}`).toBe(true);
    }
  });
  it('leaves every post\'s opening free: she can walk the line between its feet', () => {
    for (const g of P.gates()) for (let o = -(P.POSTS.off - P.POSTS.r - CAT_R - 0.02); o <= P.POSTS.off - P.POSTS.r - CAT_R - 0.02; o += 0.25) {
      const x = g.x + g.dx * o, z = g.z + g.dz * o;
      expect(colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R), `${x},${z}`).toBe(false);
    }
  });
});

describe('The Long Hill: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the climb\'s ground, nothing alive and nothing to climb', () => {
    expect(area.name).toBe('The Long Hill');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.HILLPATH_SPAWN);
    expect(area.colliders).toEqual(P.hillPathColliders());
    expect(area.ground).toBe(G.HILLPATH_GROUND);
    expect(area.perches).toEqual([]); // R7: the posts are no perch
    expect(area.waters).toEqual([]);
    expect(area.strayCap).toBe(0);
    expect(area.pois).toHaveLength(P.HILLPATH_POIS.length);
    expect(area.life().update).toBeTypeOf('function');
  });
  it('draws the ground, the paths, the posts and the bamboo (the last two instanced), in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['hillpath:ground', 'hillpath:earth', 'hillpath:posts', 'hillpath:bamboo', 'hillpathb:cedar', 'hillpathb:roof', 'hillpathb:plaster']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => {
      const m = /** @type {THREE.InstancedMesh} */ (o);
      if (m.isMesh) tris += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);
    });
    expect(tris).toBeLessThan(30000);
    expect(scene.children.length).toBeLessThan(30);
    expect(/** @type {THREE.InstancedMesh} */ (scene.getObjectByName('hillpath:posts')).count).toBe(P.gates().length);
    expect(/** @type {THREE.InstancedMesh} */ (scene.getObjectByName('hillpath:bamboo')).count).toBe(P.bambooStalks().length);
  });
  it('keeps to the respect rules in what it draws: no texture, no writing, no light, nothing glowing, no people', () => {
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      expect(m.isLight, 'a light in the place').toBeFalsy();
      if (!m.isMesh) return;
      const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
      expect(mat.map ?? null, m.name).toBeNull();
      expect(mat.emissiveIntensity > 0 && mat.emissive?.getHex() > 0, m.name).toBeFalsy();
    });
    for (const f of ['src/world/hillpath.js', 'src/world/hillpathparts.js', 'src/world/hillpathstageb.js', 'src/world/hillpathground.js']) {
      expect(readSource(f), f).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|src\/people|worship|shrine|sacred|pray|temple|fox statue/i);
    }
  });
  it('is plain data in the plan and the ground: no THREE, no clock, no Math.random', () => {
    for (const f of ['src/world/hillpathplan.js', 'src/world/hillpathground.js']) expect(readSource(f), f).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('is one lazy world behind ?hillpath=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.hillpath).toBe('function');
    expect(AREA_ENTRY_MODULES.hillpath).toEqual(['src/world/hillpath.js']);
    const search = (/** @type {string} */ q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?hillpath=1')).toBe('hillpath');
      expect(search('')).toBeNull();
      expect(search('?hillpath=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
});
