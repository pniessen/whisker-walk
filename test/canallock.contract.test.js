// The Canal Lock contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the meadow path, water that runs edge to edge and is crossed only at the footbridge and the towpath, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/canallockplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.canalLockColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.CANALLOCK_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CANALLOCK_SPAWN.x / step), Math.round(P.CANALLOCK_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let b = -d; b <= d; b += step) if (reach(x + a, z + b)) return true; return false; };
  return { reach, near, size: seen.size };
}

describe('Canal Lock: the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.CANALLOCK_NAME).toBe('Canal Lock');
    expect(B).toEqual({ minX: -60, maxX: 60, minZ: -25, maxZ: 45 });
    expect(P.CANALLOCK_SPAWN).toEqual({ x: -52, z: 28 });
    expect(P.POUNDS.upper.waterY - P.POUNDS.lower.waterY).toBeCloseTo(P.LOCK.riseM, 5);
    expect(P.WINDLASS_POSTS).toHaveLength(3);
    expect(P.willows()).toEqual(P.willows()); // seeded: the same every time
  });
  it('puts the arrival on the meadow path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.CANALLOCK_SPAWN.x, P.CANALLOCK_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CANALLOCK_SPAWN.x, P.CANALLOCK_SPAWN.z)).toBe(false);
  });
  it('runs the canal edge to edge, dry only on the footbridge (the towpath stays on the south bank)', () => {
    expect(P.inWater(-40, -3)).toBe(true);
    expect(P.inWater(30, -3)).toBe(true);
    expect(P.inWater(P.FOOTBRIDGE.x, -3)).toBe(false);
    expect(P.inWater(0, 4)).toBe(false); // the towpath at the lock
  });
  it('keeps willows and reeds inside the bounds and off the paths', () => {
    for (const t of P.willows()) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.CANALLOCK_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both banks over the footbridge: the lock, the cottage gate, Wren, the boatyard and the far bank', () => {
    const { reach, near, size } = flood();
    expect(size).toBeGreaterThan(8000);
    expect(reach(P.FOOTBRIDGE.x, -3)).toBe(true);
    expect(reach(P.FOOTBRIDGE.x, -12)).toBe(true); // the far (north) bank end of the footbridge
    for (const p of P.CANALLOCK_POIS) expect(reach(p.x, p.z) || near(p.x, p.z, P.inWater(p.x, p.z) ? 4 : 0)).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Slice 1 (the layout): the built place. The ground the walk reads (the stairs, the terrace, the lock's block), the water, nothing standing on a path, every free point walked to, the budget, the seams.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as GR from '../src/world/canallockground.js';

stubCanvasDocument();
const { loadCanallockStages } = await import('../src/world/canallockstages.js');
await loadCanallockStages();
const { build } = await import('../src/world/canallock.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const G = GR.CANALLOCK_GROUND;
const solids = GR.canalLockSolids();
const walked = GR.walkFlood({ colliders: solids });
const open = GR.openCells({ colliders: solids });
const keyOf = (x, z) => `${x},${z}`;

describe('Canal Lock: the ground (the water level changes, the walk follows it)', () => {
  it('climbs the towpath by stairs 1 in 5 or gentler, from the lower level to the upper pound\'s, and keeps the upper bank level with its water', () => {
    expect(G.y(GR.STAIR_RUN.x0, P.STAIRS.z)).toBe(0);
    expect(G.y(GR.STAIR_RUN.x1, P.STAIRS.z)).toBeCloseTo(P.POUNDS.upper.waterY, 6);
    expect(P.STAIRS.riseM / P.STAIRS.runM).toBeLessThanOrEqual(1 / 5 + 1e-9);
    for (const [x, z] of [[P.POUNDS.upper.minX + 1, 4], [P.COTTAGE.x, P.COTTAGE.z], [P.BOATYARD.x, P.BOATYARD.z], [P.SHED.x, P.SHED.z], [P.POUNDS.upper.maxX - 1, -3]]) expect(G.y(x, z), `${x},${z}`).toBeCloseTo(P.POUNDS.upper.waterY, 6);
    for (const [x, z] of [[P.CANALLOCK_SPAWN.x, P.CANALLOCK_SPAWN.z], [P.WREN.x, 4], [P.FOOTBRIDGE.x, -3], [P.POUNDS.lower.minX + 1, -3]]) expect(G.y(x, z), `${x},${z}`).toBe(0);
    expect(G.y((GR.STAIR_RUN.x0 + GR.STAIR_RUN.x1) / 2, 6)).toBeCloseTo(P.POUNDS.upper.waterY / 2, 6); // the lawn half way up the stairs is half way up
  });
  it('reads the plan: the stair run, the lock block, the terrace and the water are its numbers, not copies', () => {
    expect(GR.STAIR_RUN.x1 - GR.STAIR_RUN.x0).toBe(P.STAIRS.runM);
    expect(GR.BLOCK).toMatchObject({ minX: P.LOCK.minX, maxX: P.LOCK.maxX, y: P.LOCK.copingY });
    expect(GR.TERRACE.y).toBe(P.POUNDS.upper.waterY);
    expect(GR.CANALLOCK_WATERS.map((w) => [w.minX, w.maxX])).toEqual([[P.POUNDS.lower.minX, P.POUNDS.lower.maxX], [P.POUNDS.upper.minX, P.POUNDS.upper.maxX]]);
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan or the ground', () => {
    for (const f of ['canallockplan', 'canallockground']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Canal Lock: the walk (never stuck, never dropped)', () => {
  it('from the arrival she walks to every free point: nothing dry and open is stranded (a quarter-metre grid, the ground\'s own steps)', () => {
    const seen = new Set(walked.map((c) => keyOf(c.x, c.z)));
    expect(open.filter((c) => !seen.has(keyOf(c.x, c.z))).slice(0, 8)).toEqual([]);
    expect(walked.length).toBeGreaterThan(100000);
    expect(walked.reduce((m, c) => Math.max(m, c.y), 0)).toBeCloseTo(P.POUNDS.upper.waterY, 6); // the lock's coping (y 3) is not walked in slice 1
  });
  it('reaches every place of interest, the cottage gate and bench, both ends of the footbridge, the north terrace, the east end of the towpath and the windlass posts', () => {
    const near = (x, z, r = 0.6) => walked.some((c) => Math.hypot(c.x - x, c.z - z) <= r);
    for (const p of P.CANALLOCK_POIS) expect(near(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const [x, z] of [[P.FOOTBRIDGE.x, -12], [P.FOOTBRIDGE.x, 4], [30, -18], [P.POUNDS.upper.maxX - 2, 4], [P.COTTAGE.bench.x, P.COTTAGE.bench.z], [P.BOATYARD.bench.x, P.BOATYARD.bench.z], ...P.WINDLASS_POSTS.map((k) => [k.x, k.z + 1])]) expect(near(x, z), `${x},${z}`).toBe(true);
  });
  it('lets her walk the stairs both ways and the north bank\'s ramp (a cell at every height), and from the north terrace back to the arrival', () => {
    for (const h of [0.3, 0.9, 1.5, 2.1]) expect(walked.some((c) => Math.abs(c.y - h) < 0.1 && c.x > GR.STAIR_RUN.x0 && c.x < GR.STAIR_RUN.x1 && Math.abs(c.z - P.STAIRS.z) < 1), `stairs at ${h}`).toBe(true);
    for (const h of [0.3, 0.9, 1.5, 2.1]) expect(walked.some((c) => Math.abs(c.y - h) < 0.1 && c.z < -11 && c.z > -21 && c.x < 7), `north ramp at ${h}`).toBe(true);
    const back = GR.walkFlood({ colliders: solids, spawn: { x: 30, z: -18 } });
    expect(back.some((c) => Math.hypot(c.x - P.CANALLOCK_SPAWN.x, c.z - P.CANALLOCK_SPAWN.z) < 0.3)).toBe(true);
    expect(back.length).toBe(walked.length);
  });
  it('never drops her: from every raised cell, a step off its side down by 0.3 m or more is a wall (the stairs, the lawn, the terrace and the north ramp have no edge to fall off)', () => {
    const rim = (c, dx, dz) => { const x = c.x + dx, z = c.z + dz; return G.y(x, z) < c.y - 0.3 && G.canStep(c.x, c.z, x, z); };
    const high = walked.filter((c) => c.y > 0.5);
    expect(high.length).toBeGreaterThan(20000);
    for (const c of high) for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) expect(rim(c, dx, dz), `${c.x},${c.z},${c.y} ${dx},${dz}`).toBe(false);
  });
  it('keeps the lock a wall in slice 1: nowhere on its block (coping y 3) is walked, and each side of it is a wall to a cat that tries', () => {
    expect(walked.some((c) => c.x >= GR.BLOCK.minX && c.x <= GR.BLOCK.maxX && c.z >= GR.BLOCK.minZ && c.z <= GR.BLOCK.maxZ)).toBe(false);
    for (const [x0, z0, x1, z1] of [[-8.3, -3, -7.7, -3], [7.3, -3, 6.7, -3], [0, 2.3, 0, 1.7], [0, -8.3, 0, -7.7]]) expect(G.canStep(x0, z0, x1, z1), `${x0},${z0}`).toBe(false);
  });
  it('stands nothing solid on a path or in the water: every collider (the cottage, the shed, the windlass posts, every willow trunk) leaves the cat room on every path\'s middle line', () => {
    for (const c of solids) {
      expect(P.inWater(c.x, c.z), `collider ${c.x},${c.z} in the water`).toBe(false);
      for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
        const t = Math.max(0, Math.min(1, ((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        expect(Math.hypot(c.x - (ax + (bx - ax) * t), c.z - (az + (bz - az) * t)) - c.r, `collider ${c.x},${c.z} on a path's middle line`).toBeGreaterThan(CAT_R);
      }
    }
  });
  it('holds the cottage\'s whole 9 x 6 m plan inside its colliders (a cat cannot step into a wall at either end) and leaves the garden gate and the ground before the door open', () => {
    const C = P.COTTAGE, a = { bounds: P.CANALLOCK_BOUNDS, colliders: solids, waters: [] };
    for (let x = C.x - C.w / 2; x <= C.x + C.w / 2; x += 0.25) for (const z of [C.z - C.d / 2 + 0.1, C.z + C.d / 2 - 0.1]) expect(isWalkableAt(a, x, z), `${x},${z}`).toBe(false);
    expect(isWalkableAt(a, C.x, C.z - C.d / 2 - 1)).toBe(true);
    expect(isWalkableAt(a, 48, 10)).toBe(true);
  });
});

describe('Canal Lock: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const names = scene.children.map((c) => c.name);
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, both pounds as water, the seven places of interest', () => {
    expect(area.name).toBe('Canal Lock');
    expect(area.bounds).toEqual(P.CANALLOCK_BOUNDS);
    expect(area.spawn).toEqual(P.CANALLOCK_SPAWN);
    expect(area.colliders).toEqual(solids);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual(GR.CANALLOCK_WATERS);
    expect(area.waterFx).toHaveLength(2);
    expect(area.pois).toEqual(P.CANALLOCK_POIS);
  });
  it('lifts the upper pound\'s water to its level (the lower stays at the ground)', () => {
    const ys = area.waterFx.map((w) => w.mesh.position.y);
    expect(ys[1] - ys[0]).toBeCloseTo(P.POUNDS.upper.waterY, 6);
  });
  it('draws the place in a handful of meshes under a triangle ceiling, the far fields without fog', () => {
    for (const k of ['canallock:stone', 'canallock:black', 'canallock:white', 'canallock:grass', 'canallock:boat', 'canallock:brick', 'canallock:crown', 'canallock:reed', 'canallock:hedge', 'canallock:far']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(60000);
    expect(scene.children.length).toBeLessThan(50);
    expect(/** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:far')).material.fog).toBe(false);
  });
  it('is nothing alive: no life, no story, no jobs, no finds, no map circle', () => {
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.perches).toEqual([]);
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, a).goals).toHaveLength(3);
  });
});

describe('Canal Lock: the seams', () => {
  it('is its own lazy download, with one stage, behind ?canallock=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.canallock).toBe('function');
    expect(AREA_ENTRY_MODULES.canallock).toEqual(['src/world/canallock.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?canallock=1')).toBe('canallock');
      expect(search('')).toBeNull();
      expect(search('?canallock=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row or map place, and the save is untouched (the id is reserved already: src/reservedplaces.js)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'canallock');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, map: null, region: null });
    expect(readSource('src/reservedplaces.js')).toMatch(/'canallock'/);
  });
  it('uses only its own names: no real canal, lock, boat, brand or place in the place\'s files', () => {
    const banned = /grand union|regent's|kennet|llangollen|monmouth|braunston|foxton|devizes|caen hill|thames/i;
    for (const f of ['canallockplan', 'canallockground', 'canallock', 'canallockbuild', 'canallockscenery', 'canallockkit', 'canallockstageb', 'canallockstages']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});
