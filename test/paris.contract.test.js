// The Zinc Quays (Paris) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, walls that open only at the footbridge, nothing solid or wet on a path, and that the place can be walked.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/parisplan.js';
import { validateGround } from '../src/ground.js';

stubCanvasDocument();
const { loadParisStages } = await import('../src/world/parisstages.js');
await loadParisStages();
const { build } = await import('../src/world/paris.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.quaysColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider

const B = P.PARIS_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.PARIS_SPAWN.x / step), Math.round(P.PARIS_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('The Zinc Quays (Paris): the plan', () => {
  it('names the place and pins the numbers (an invented river town, no real names)', () => {
    expect(P.PARIS_NAME).toBe('The Zinc Quays');
    expect(B).toEqual({ minX: -42, maxX: 42, minZ: -36, maxZ: 36 });
    expect(P.PARIS_SPAWN).toEqual({ x: 0, z: 31 });
    expect(P.BOXES).toHaveLength(8);
    expect(P.CAFE.tables).toHaveLength(6);
    expect(P.planeTrees()).toEqual(P.planeTrees()); // seeded: the same every time
  });
  it('puts the arrival on a path, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z)).toBe(false);
  });
  it('opens the river walls only where the footbridge lands, and the bridge deck spans both', () => {
    const cols = colliders();
    for (const w of [P.NORTH_WALL, P.PARAPET]) {
      expect(w.gap[0]).toBeGreaterThanOrEqual(P.FOOTBRIDGE.deck.minX - 1);
      expect(w.gap[1]).toBeLessThanOrEqual(P.FOOTBRIDGE.deck.maxX + 1);
      const blocked = (x) => cols.some((c) => c.z === w.z && c.r === w.r && Math.abs(c.x - x) < c.r + CAT_R);
      for (let x = w.minX; x < w.gap[0] - 1.5; x += 0.25) expect(blocked(x)).toBe(true); // closed all along, no slip between the circles
      for (let x = w.gap[1] + 1.5; x < w.maxX; x += 0.25) expect(blocked(x)).toBe(true);
      for (let x = P.FOOTBRIDGE.deck.minX; x <= P.FOOTBRIDGE.deck.maxX; x += 0.25) expect(blocked(x)).toBe(false); // open across the whole deck
    }
    expect(P.FOOTBRIDGE.deck.minZ).toBeLessThan(P.NORTH_WALL.z);
    expect(P.FOOTBRIDGE.deck.maxZ).toBeGreaterThan(P.PARAPET.z);
  });
  it('keeps trees and points of interest inside the bounds, dry, and trees off the paths', () => {
    for (const t of P.planeTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const p of P.PARIS_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk everywhere: both quays and the towpath by the stairs, the bridge, the garden, and every point of interest', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    for (const p of P.PARIS_POIS) expect(reach(p.x, p.z)).toBe(true);
    for (const s of P.LEVELS.stairs) { expect(reach(s.x, 4)).toBe(true); expect(reach(s.x, 8.5)).toBe(true); }
    expect(reach(P.FOOTBRIDGE.x, -14)).toBe(true); // the bridge's north half
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Slice 1 (the layout): the world builder USES the plan: the walk on the real ground (the quay 1.5 m up, the stairs, the footbridge's arch), the built place and its budget, the seams.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const G = P.PARIS_GROUND;
const allColliders = P.quaysColliders();
/** The cells a cat WALKING can stand on from the spawn, on the real ground: 0.25 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders. */
function walk(spawn = P.PARIS_SPAWN, step = 0.25) {
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (i, j) => [B.minX + i * step, B.minZ + j * step];
  const ok = (i, j) => { const [x, z] = at(i, j); return allColliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const out = [];
  const stack = [[Math.round((spawn.x - B.minX) / step), Math.round((spawn.z - B.minZ) / step)]];
  seen[stack[0][0] * nz + stack[0][1]] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    const [x, z] = at(i, j);
    out.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return { cells: out, seen, at, ok, nx, nz };
}
const walked = walk();

describe('The Zinc Quays (Paris): the walk on the real ground', () => {
  it('has a ground the walk accepts (no strip steeper than 1 in 3), the quay 1.5 m up, and a footbridge that humps 1.6 m over the river and lands level with the quay', () => {
    expect(validateGround(P.parisGroundSpec())).toEqual([]);
    expect(G.y(0, 31)).toBe(1.5);
    expect(G.y(-30, 4)).toBe(0);
    expect(G.y(-8, -25)).toBe(0);
    expect(G.y(P.FOOTBRIDGE.x, -4)).toBeCloseTo(1.6, 5);
    expect(G.y(P.FOOTBRIDGE.x, P.FOOTBRIDGE.deck.maxZ)).toBeCloseTo(P.LEVELS.quayY, 5);
    expect(G.y(P.FOOTBRIDGE.x, P.FOOTBRIDGE.deck.minZ)).toBe(0);
    for (const s of P.LEVELS.stairs) expect(Math.abs(s.x - P.FOOTBRIDGE.x)).toBeGreaterThan(P.FOOTBRIDGE.deck.maxX - P.FOOTBRIDGE.x + P.LEVELS.stairW / 2); // a stair never starts under the bridge
  });
  it('lets the cat reach every free dry cell from the spawn: nothing is cut off, and the river and the pond are never walked', () => {
    const { cells, seen, at, ok, nx, nz } = walked;
    expect(cells.length).toBeGreaterThan(60000);
    expect(cells.filter((c) => P.inWater(c.x, c.z))).toEqual([]);
    const lost = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); if (!seen[i * nz + j] && ok(i, j) && !P.inWater(x, z)) lost.push([x, z]); }
    expect(lost.slice(0, 8)).toEqual([]);
  });
  it('reaches every point of interest, both heights, both stairs top and bottom, and the bridge from end to end', () => {
    const near = (x, z, y, r = 0.6) => walked.cells.some((c) => Math.hypot(c.x - x, c.z - z) <= r && (y === undefined || Math.abs(c.y - y) < 0.3));
    for (const p of P.PARIS_POIS) expect(near(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const s of P.LEVELS.stairs) { expect(near(s.x, 3.4, 0.0)).toBe(true); expect(near(s.x, 8.5, 1.5)).toBe(true); }
    for (const z of [-15, -10, -4, 2, 6]) expect(near(P.FOOTBRIDGE.x, z), `bridge z ${z}`).toBe(true);
    expect(near(-4, 3.6, 0)).toBe(true); // the towpath beside the boxes, one level down
    expect(near(0, 31, 1.5)).toBe(true);
  });
  it('never drops her: from every cell above the towpath, a 0.3 m step off its side is a wall, except down a stair or the bridge\'s ends', () => {
    const high = walked.cells.filter((c) => c.y > 0.5);
    expect(high.length).toBeGreaterThan(20000);
    let drops = 0;
    for (const c of high) for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      const x = c.x + dx, z = c.z + dz;
      if (G.y(x, z) < c.y - 0.3 && G.canStep(c.x, c.z, x, z)) drops++;
    }
    expect(drops).toBe(0);
  });
  it('rises the stairs and the bridge at 1 in 3 or gentler, and she walks down the stairs from the quay to the towpath and back', () => {
    for (const s of P.LEVELS.stairs) {
      let prev = G.y(s.x, P.LEVELS.stairFootZ);
      expect(prev).toBe(0);
      for (let z = P.LEVELS.stairFootZ + 0.1; z <= P.LEVELS.quayEdgeZ + 0.001; z += 0.1) {
        const y = G.y(s.x, z);
        expect((y - prev) / 0.1).toBeLessThanOrEqual(1 / 3 + 1e-6);
        expect(G.canStep(s.x, z - 0.1, s.x, z)).toBe(true);
        expect(G.canStep(s.x, z, s.x, z - 0.1)).toBe(true);
        prev = y;
      }
    }
    for (let z = -16.4; z < 7.5; z += 0.1) { expect(G.canStep(P.FOOTBRIDGE.x, z, P.FOOTBRIDGE.x, z + 0.1)).toBe(true); expect(G.canStep(P.FOOTBRIDGE.x, z + 0.1, P.FOOTBRIDGE.x, z)).toBe(true); }
  });
  it('shuts the river off everywhere but the deck: no walked cell is over water or between the walls, and the bridge\'s sides are rails', () => {
    for (const c of walked.cells) if (c.z > P.NORTH_WALL.z && c.z < P.PARAPET.z) expect(c.x >= P.FOOTBRIDGE.deck.minX && c.x <= P.FOOTBRIDGE.deck.maxX, `${c.x},${c.z}`).toBe(true);
    expect(walked.cells.some((c) => c.z > -11 && c.z < 1 && c.y > 1)).toBe(true); // she does cross it, on the arch
  });
  it('puts nothing solid on a path: every collider (trees, boxes, lamps, benches, tables, the carousel, the buildings, the walls, the rails) clears every path\'s edge', () => {
    const D = P.FOOTBRIDGE.deck; // the bridge's lamps and rails stand on the deck, above the towpath's path, which passes under it (each half of the towpath has its own stair)
    const onIt = allColliders.filter((c) => !(c.x >= D.minX - 0.5 && c.x <= D.maxX + 0.5 && c.z >= D.minZ && c.z <= D.maxZ) && P.pathGap(c.x, c.z) < c.r - 0.02);
    expect(onIt.slice(0, 5)).toEqual([]);
  });
  it('keeps the plan\'s fixes: the second stair is off the bridge, the quay has its trees, and the river runs to the wall\'s foot', () => {
    expect(P.LEVELS.stairs.map((s) => s.x)).toEqual([-22, 14.5]);
    expect(P.planeTrees().filter((t) => t.z > P.LEVELS.quayEdgeZ).length).toBeGreaterThanOrEqual(6);
    expect(P.RIVER.minZ).toBe(P.NORTH_WALL.z);
    expect(P.HORIZON.tower.h).toBeLessThanOrEqual(150);
  });
});

describe('The Zinc Quays (Paris): the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, no water to swim, no life, no strays', () => {
    expect(area.name).toBe('The Zinc Quays');
    expect(area.bounds).toEqual(P.PARIS_BOUNDS);
    expect(area.spawn).toEqual(P.PARIS_SPAWN);
    expect(area.colliders).toEqual(allColliders);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.PARIS_POIS.length);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
  it('draws the land, the town, the trees and the far cards in a handful of merged meshes under a triangle ceiling, with the river as one quad', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['paris:water', 'paris:quay', 'paris:stairs', 'paris:stone', 'parisb:trees', 'parisb:boxes', 'parisb:far', 'parisb:tower']) if (k.endsWith('trees')) expect(names.some((n) => n.startsWith('parisb:')), k).toBe(true); else expect(names, k).toContain(k);
    let tris = 0, meshes = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
    expect(meshes).toBeLessThan(60);
    expect(tris).toBeLessThan(40000);
    const water = /** @type {THREE.Mesh} */ (scene.getObjectByName('paris:water'));
    expect(water.geometry.attributes.position.count / 3).toBeLessThanOrEqual(8); // two flat quads: one for the river, one for its paler run
  });
  it('draws the far tower plain and unlit: a flat card, an unlit material with no map, no emissive and no alpha, no light anywhere in the scene, and it is out of bounds', () => {
    const tower = /** @type {THREE.Mesh} */ (scene.getObjectByName('parisb:tower'));
    const m = /** @type {THREE.MeshBasicMaterial} */ (tower.material);
    expect(m.isMeshBasicMaterial).toBe(true);
    expect(m.map).toBeNull();
    expect(m.alphaMap ?? null).toBeNull();
    expect(m.transparent).toBe(false);
    expect(m.fog).toBe(false);
    expect(tower.castShadow).toBe(false);
    expect(/** @type {any} */ (m).emissive).toBeUndefined();
    scene.traverse((o) => { expect(/** @type {any} */ (o).isLight, o.name).not.toBe(true); });
    const box = new THREE.Box3().setFromObject(tower);
    expect(box.max.x).toBeLessThan(P.PARIS_BOUNDS.minX - 100); // far in the west
    expect(box.max.y - box.min.y).toBeCloseTo(P.HORIZON.tower.h, 0);
  });
  it('draws the round lamp globes in white, never gold, and the sky in the plan\'s golden hour', () => {
    expect(P.LOOK.lamps).toBe(0xf5f0e0);
    expect(/** @type {any} */ (scene.userData).daySky).toEqual({ top: P.LOOK.top, horizon: P.LOOK.horizon });
  });
});

describe('The Zinc Quays (Paris): the seams', () => {
  it('is its own lazy download, with one stage, behind ?paris=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.paris).toBe('function');
    expect(AREA_ENTRY_MODULES.paris).toEqual(['src/world/paris.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?paris=1')).toBe('paris');
      expect(search('')).toBeNull();
      expect(search('?paris=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place, gate, story or jobs yet; its walk count and story record are reserved (src/reservedplaces.js); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/paris.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'paris', map: null, jobs: null });
    const { RESERVED_PLACE_IDS } = await import('../src/reservedplaces.js');
    expect(RESERVED_PLACE_IDS).toContain('paris');
  });
  it('uses only its own names: no real place, street, building or brand in the place\'s files', () => {
    const banned = /eiffel|louvre|seine|montmartre|champs|notre.?dame|arc de triomphe|sacr[eé]|montparnasse|baguette|beret|moulin/i;
    for (const f of ['parisplan', 'paris', 'parisstageb', 'parisstages', 'pariskit', 'parisfar']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

// Slice 2 (the life): the animals, their moves, their looks at the cat, the sound spots, reduced motion.
const LP = await import('../src/world/parislifeplan.js');
const LM = await import('../src/world/parislifemove.js');
describe('The Zinc Quays (Paris): the life (slice 2)', () => {
  const pose = () => ({ x: 0, z: 0, yaw: 0, walk: 0, look: 0, near: false });
  const sample = [0, 1, 7.3, 20, 41.9, 133.7, 1000, -5];
  it('casts animals only: Zinc, the baker\'s cat, three pigeons and two sparrows, each on its plan spot', () => {
    expect(LM.ANIMALS.map((a) => a.kind).sort()).toEqual(['cat', 'cat', 'pigeon', 'pigeon', 'pigeon', 'sparrow', 'sparrow']);
    expect(LM.ANIMALS.filter((a) => a.kind === 'pigeon')).toHaveLength(LP.CAST_COUNTS.pigeons);
    expect(LM.ANIMALS.filter((a) => a.kind === 'sparrow')).toHaveLength(LP.CAST_COUNTS.sparrows);
    for (const a of LM.ANIMALS) {
      const p = LM.animalPose(a, 0, undefined, pose(), true);
      expect([a.id, p.x, p.z]).toEqual([a.id, a.route[0].x, a.route[0].z]);
    }
  });
  it('moves every animal as a pure function of T: the same answer twice, always inside the bounds, within its route', () => {
    for (const a of LM.ANIMALS) {
      const xs = a.route.map((r) => r.x), zs = a.route.map((r) => r.z);
      for (const T of sample) {
        const p = LM.animalPose(a, T, undefined, pose()), q = LM.animalPose(a, T, undefined, pose());
        expect(p).toEqual(q);
        expect(inside(p.x, p.z), `${a.id} ${T}`).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9); expect(p.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
        expect(p.z).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9); expect(p.z).toBeLessThanOrEqual(Math.max(...zs) + 1e-9);
        expect(Number.isFinite(p.yaw)).toBe(true);
      }
      const seen = new Set(); for (let T = 0; T < 200; T += 1) { const p = LM.animalPose(a, T, undefined, pose()); seen.add(`${p.x.toFixed(2)},${p.z.toFixed(2)}`); }
      expect(seen.size, `${a.id} moves`).toBeGreaterThan(1);
    }
    expect(LM.animalPose(LM.ANIMALS[0], NaN, undefined, pose())).toMatchObject({ x: LP.ZINC.spot.x, z: LP.ZINC.spot.z });
  });
  it('turns each animal gently to the cat inside its own radius and never outside it; nothing flees (its place does not change)', () => {
    for (const a of LM.ANIMALS) {
      const away = { x: a.route[0].x + a.near + 5, z: a.route[0].z }, close = { x: a.route[0].x + 1, z: a.route[0].z + 0.2 };
      const T0 = -a.offset, far = LM.animalPose(a, T0, away, pose()), nearP = LM.animalPose(a, T0, close, pose()), none = LM.animalPose(a, T0, undefined, pose()); // T0: at rest at its spot
      expect(far.near, a.id).toBe(false); expect(far.look).toBe(0);
      expect(nearP.near, a.id).toBe(true); expect(nearP.look).toBeGreaterThan(0.5);
      expect([nearP.x, nearP.z]).toEqual([none.x, none.z]);
    }
  });
  it('holds every animal still under reduced motion, whatever T or the cat does', () => {
    for (const a of LM.ANIMALS) {
      const first = LM.animalPose(a, 0, undefined, pose(), true);
      for (const T of sample) for (const cat of [undefined, { x: a.route[0].x + 0.5, z: a.route[0].z }]) expect({ ...LM.animalPose(a, T, cat, pose(), true), near: 0 }).toEqual({ ...first, near: 0 });
    }
  });
  it('plays only existing sounds at the plan\'s spots, and only for a cat close by', async () => {
    const { createSounds } = await import('../src/audiosounds.js');
    const have = Object.keys(createSounds({ ensure() {}, tone() {}, vocal() {}, isMuted: () => true }));
    for (const s of LP.SOUND_SPOTS) { const pick = LM.SOUND_OF[s.kind]; expect(pick === null || have.includes(pick[0]), s.kind).toBe(true); expect(s.kind in LM.SOUND_OF).toBe(true); }
    expect(LM.soundsNear(undefined)).toEqual([]);
    expect(LM.soundsNear({ x: LP.SOUND_SPOTS[0].x, z: LP.SOUND_SPOTS[0].z })).toContain(0);
    expect(LM.soundsNear({ x: 1000, z: 1000 })).toEqual([]);
  });
  it('draws the life lazily with the stage: one group, two meshes an animal, the baker\'s cat at the quay\'s height, and it disposes twice without harm', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length, calls = [];
    const life = a.life({ audio: new Proxy({}, { get: (_t, k) => (...args) => calls.push([k, ...args]) }) });
    expect(s.children.length).toBe(before + 1);
    let meshes = 0; life.group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBe(LM.ANIMALS.length * 2);
    expect(life.state().animals.find((x) => x.id === 'baker').y).toBeCloseTo(P.LEVELS.quayY, 1);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: 0, z: 9 });
    expect(life.state().noticed.pigeon0).toBe(true);
    expect(calls.length).toBeGreaterThan(0);
    expect(() => { life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('holds still under reduced motion, and drops the extras on the lite rung', () => {
    const s = new THREE.Scene(), a = build(s);
    const life = a.life({ reducedMotion: true }), at = JSON.stringify(life.state().animals);
    for (let i = 0; i < 50; i++) life.update(0.1, i * 0.1, { x: -30, z: 9 });
    expect(JSON.stringify(life.state().animals)).toBe(at);
    life.dispose();
    const lite = a.life({ tier: { bare: true } });
    expect(lite.state().animals.map((x) => x.id)).not.toContain('sparrow0');
    lite.dispose();
  });
  it('stays plain: no clock, no random number, no THREE in the moves; none of the banned names', () => {
    for (const f of ['parislifemove', 'parislife']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/parislifemove.js')).not.toMatch(/from 'three'/);
    const banned = /eiffel|louvre|seine|montmartre|champs|notre.?dame|arc de triomphe|sacr[eé]|montparnasse|baguette|beret|moulin/i;
    for (const f of ['parislifemove', 'parislife', 'parislifeplan']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});
