// The Alpine Village contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world builder uses the plan's numbers (test/alpinevillage.contract.test.js holds the plan's own rows), the slope never drops her, every free point is walked to from the spawn,
// nothing stands on a path, the built place and its budget, the seams.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/alpineplan.js';
import { validateGround, MAX_PATH_GRADE } from '../src/ground.js';

stubCanvasDocument();
const { loadAlpineStages } = await import('../src/world/alpinestages.js');
await loadAlpineStages();
const { build } = await import('../src/world/alpine.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const G = P.ALPINE_GROUND;
const B = P.ALPINE_BOUNDS;
const colliders = P.ALPINE_COLLIDERS();
const free = (/** @type {number} */ x, /** @type {number} */ z) => colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);
const STEP = 0.5;
const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
const cellOf = (/** @type {number} */ x, /** @type {number} */ z) => [Math.round((x - B.minX) / STEP), Math.round((z - B.minZ) / STEP)];
/** The cells she can walk to from the spawn: 0.5 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders. */
function flood() {
  const seen = new Uint8Array(nx * nz);
  const [si, sj] = cellOf(P.ALPINE_SPAWN.x, P.ALPINE_SPAWN.z);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [x2, z2] = at(p, q);
      if (!free(x2, z2) || !G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return seen;
}
const reached = flood();
const walkedTo = (/** @type {number} */ x, /** @type {number} */ z) => { const [i, j] = cellOf(x, z); return reached[i * nz + j] === 1; };

describe('Alpine Village: the world builder uses the plan', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, spawn, colliders, points of interest and the ground, with the north edge at the rock wall\'s face', () => {
    expect(area.name).toBe('Alpine Village');
    expect(area.name).toBe(P.ALPINEVILLAGE_NAME);
    expect(area.spawn).toEqual(P.ALPINEVILLAGE_SPAWN);
    expect(area.bounds).toEqual({ ...P.ALPINEVILLAGE_BOUNDS, minZ: P.ROCK_WALL.z + 0.4 }); // she stops a paw's width short of the wall
    expect(area.colliders).toEqual(P.alpineVillageColliders());
    expect(area.pois).toEqual(P.ALPINEVILLAGE_POIS.map((p) => ({ ...p })));
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.perches).toEqual([]); // the viewing hut's deck is the one perch, and it comes with the cable car (a later slice)
  });
  it('draws the sloped lawn at the plan\'s heights (not a flat plane) and lays the soft trails on it', () => {
    const lawn = /** @type {THREE.Mesh} */ (scene.children.find((c) => c.userData.ground && !c.userData.trail));
    const pos = lawn.geometry.attributes.position;
    let worst = 0, top = -1;
    for (let i = 0; i < pos.count; i++) {
      worst = Math.max(worst, Math.abs(pos.getZ(i) - P.slopeY(pos.getX(i), -pos.getY(i))));
      top = Math.max(top, pos.getZ(i));
    }
    expect(worst).toBeLessThan(1e-6);
    expect(top).toBeCloseTo(P.SLOPE.rise, 5); // 10 m up at the north edge
    const trail = /** @type {THREE.Mesh} */ (scene.getObjectByName('pathTrail'));
    const tp = trail.geometry.attributes.position;
    for (let i = 0; i < tp.count; i++) expect(tp.getY(i)).toBeGreaterThan(P.slopeY(tp.getX(i), tp.getZ(i)) - 1e-6);
  });
  it('draws the village, the peaks and the wall in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['alpine:peak', 'alpine:snow', 'alpine:wall', 'alpine:pine', 'alpine:flower', 'alpine:roof', 'alpine:plaster', 'alpine:fence', 'alpine:hay', 'alpine:wire']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.visible) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(24000); // the design's budget (docs/superpowers/specs/2026-12-10-alpine-village-design.md, section 9)
    expect(scene.children.length).toBeLessThan(80);
  });
  it('is quiet in slice 1: no life, no story, no jobs, no collectibles', () => {
    expect(area.collectibles).toEqual([]);
    expect(area.tippables).toEqual([]);
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Alpine Village: the walk (never stuck, never dropped)', () => {
  it('has a slope the ground accepts and nowhere steeper than the plan\'s cap or 1 in 3', () => {
    const grade = P.SLOPE.rise / (P.ALPINEVILLAGE_BOUNDS.maxZ - P.ALPINEVILLAGE_BOUNDS.minZ);
    expect(grade).toBeLessThan(MAX_PATH_GRADE);
    expect(Math.atan(grade) * 180 / Math.PI).toBeLessThan(P.SLOPE.maxDeg);
    expect(validateGround({ base: 0, strips: [{ x0: 0, z0: 42, y0: 0, x1: 0, z1: -42, y1: P.SLOPE.rise, width: 240 }] })).toEqual([]);
    for (const [x, z] of [[0, 42], [0, 0], [-30, -20], [47, -40], [0, -41.5]]) expect(G.y(x, z)).toBeCloseTo(P.slopeY(x, z), 2); // the ground the cat stands on is the ground that is drawn
  });
  it('never drops her: from every cell, a step to any open neighbour inside the bounds is legal (no ledge, no wall, no stair edge anywhere)', () => {
    let bad = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = at(i, j);
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const p = i + di, q = j + dj;
        if (p < 0 || q < 0 || p >= nx || q >= nz) continue;
        const [x2, z2] = at(p, q);
        if (!G.canStep(x, z, x2, z2) || !G.canStep(x2, z2, x, z)) bad++;
      }
    }
    expect(bad).toBe(0);
  });
  it('from the spawn she walks to every free point: nothing open is stranded', () => {
    expect(walkedTo(P.ALPINE_SPAWN.x, P.ALPINE_SPAWN.z)).toBe(true);
    let open = 0, miss = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = at(i, j);
      if (!free(x, z)) continue;
      open++;
      if (reached[i * nz + j] !== 1) miss++;
    }
    expect(open).toBeGreaterThan(10000);
    expect(miss).toBe(0);
  });
  it('walks to every place of interest, the three meadows, both stations\' doors and each hay hut\'s side, and every one is free ground', () => {
    for (const p of P.ALPINE_POIS) { expect(free(p.x, p.z), `${p.x},${p.z} is free`).toBe(true); expect(walkedTo(p.x, p.z), `${p.x},${p.z} is walked to`).toBe(true); }
    for (const m of [P.WEST_MEADOW, P.MID_MEADOW, P.EAST_MEADOW]) expect(walkedTo(m.x, m.z)).toBe(true);
    for (const s of [P.VALLEY_STATION, P.TOP_STATION]) expect(walkedTo(s.x, s.z + 3.2)).toBe(true);
    for (const h of P.HAY_HUTS) { expect(walkedTo(h.x, h.z + 2.5)).toBe(true); expect(walkedTo(h.x, h.z), 'between the feet').toBe(true); }
  });
  it('lets her pass the pasture\'s open gate on both runs, and the fence posts are the only solid things round it', () => {
    for (const z of [P.PASTURE.minZ, P.PASTURE.maxZ]) expect(walkedTo(P.PASTURE.gate.at, z), `the gate at z ${z}`).toBe(true);
    expect(walkedTo((P.PASTURE.minX + P.PASTURE.maxX) / 2, (P.PASTURE.minZ + P.PASTURE.maxZ) / 2)).toBe(true); // inside it
  });
  it('stands nothing on a path: every collider is clear of every path\'s edge, and the paths run end to end from the spawn lane', () => {
    for (const c of colliders) expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r - 1e-9);
    for (const g of P.PATHS) for (const [x1, z1, x2, z2] of g.segs) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      expect(free(x, z), `path point ${x.toFixed(1)},${z.toFixed(1)} is free`).toBe(true);
      expect(walkedTo(x, z), `path point ${x.toFixed(1)},${z.toFixed(1)} is walked to`).toBe(true);
    }
  });
  it('keeps the wall a limit: the area stops her short of its face, and no point of her ground is on or past it', () => {
    expect(B.minZ).toBeGreaterThan(P.ROCK_WALL.z);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (reached[i * nz + j] === 1) expect(at(i, j)[1]).toBeGreaterThan(P.ROCK_WALL.z);
  });
});

describe('Alpine Village: the seams', () => {
  it('is its own lazy download, with one stage, behind ?alpine=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.alpine).toBe('function');
    expect(AREA_ENTRY_MODULES.alpine).toEqual(['src/world/alpine.js']);
    const search = (/** @type {string} */ q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?alpine=1')).toBe('alpine');
      expect(search('')).toBeNull();
      expect(search('?alpine=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place or jobs; its walk count is the reserved one (src/reservedplaces.js) and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'alpine');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, map: null, jobs: null, walksKey: 'alpine' });
    expect(readSource('src/reservedplaces.js')).toMatch(/\balpine\b/);
  });
  it('uses only its own names: no real resort, street or person in the place\'s files', () => {
    const banned = /zermatt|matterhorn|innsbruck|chamonix|st\.? moritz|heidi|swiss|tirol|davos/i;
    for (const f of ['alpineplan', 'alpinevillageplan', 'alpine', 'alpinestageb', 'alpinestages', 'alpinekit', 'alpinebuildings']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});
