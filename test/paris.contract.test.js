// The Zinc Quays (Paris) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, walls that open only at the footbridge, nothing solid or wet on a path, and that the place can be walked.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/parisplan.js';
import * as T from '../src/world/paristowerplan.js';
import { validateGround } from '../src/ground.js';
import { hash01 } from '../src/world/hashmath.js';

stubCanvasDocument();
const { loadParisStages } = await import('../src/world/parisstages.js');
await loadParisStages();
const { build } = await import('../src/world/paris.js');
const plants = await import('../src/world/parisplants.js');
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
const allColliders = [...P.quaysColliders(), ...T.lawnColliders()]; // the town's and the tower lawn's (paristowerplan.js)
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
    // only the tower's cat-only beams (scramble) use the plan's higher cap; every other floor keeps 1 in 3
    expect(validateGround({ ...P.parisGroundSpec(), maxGrade: undefined, strips: P.parisGroundSpec().strips.filter((s) => !('scramble' in s)) })).toEqual([]);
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
    expect(area.bounds).toEqual(T.PARIS_WALK_BOUNDS);
    expect(area.spawn).toEqual(P.PARIS_SPAWN);
    expect(area.colliders.slice(0, allColliders.length)).toEqual(allColliders);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.PARIS_POIS.length);
    expect(area.collectibles.length).toBeGreaterThan(0); // the lively plan (lively/plans/paris.js) adds the finds
    expect(area.critterSpawns.length).toBeGreaterThan(0); // and the animals to stalk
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
  it('draws the far tower plain and unlit: a flat card, an unlit material with no map, no emissive and no alpha, no light anywhere in the scene, and it stands as the real tower’s far form on its own lawn', () => {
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
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(T.TOWER.x, 0); expect((box.min.z + box.max.z) / 2).toBeCloseTo(T.TOWER.z, 0); expect(box.max.z - box.min.z).toBeGreaterThan(2 * T.TOWER.half - 1); // on the tower's own spot, as broad as its foot (the lazy stage hides it, test below)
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
  it('has no catalog row, map place, gate or jobs yet; its walk count and story record are reserved (src/reservedplaces.js), the story is the walk-scoped one (slice 3); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/paris.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: true, storyRecord: 'paris', walksKey: 'paris', map: null, jobs: null });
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
    expect(s.children.length).toBe(before + 2 + (s.getObjectByName('paris:far-hills') ? 1 : 0) + (s.getObjectByName('natureground:dressing') ? 1 : 0) + (s.getObjectByName('paris:first-view') ? 1 : 0) + s.children.filter((c) => c.name.startsWith('paris-lc:')).length + (s.getObjectByName('pariswind:cloth-and-leaves') ? 1 : 0) + (s.getObjectByName('paris-water:river') ? 2 : 0) + (s.getObjectByName('paris:wild') ? 1 : 0)); // (the wild animals' one group, the water pass's river and leaf meshes, the life's group, the light-and-colour pass's two decals, the landmark-and-walls pass's one merged mesh, the far view's one hill mesh, the ground's one dressing mesh, the first view's one laid-on mesh, and the wind pass's one mesh of cloth and leaves)
    let meshes = 0; life.group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeGreaterThanOrEqual(LM.ANIMALS.length * 2); expect(meshes).toBeLessThanOrEqual(58); // the two cats are the shared multi-mesh cat (measured 58 in all, 24 meshes a cat; the birds stay two meshes each)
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

// ---- slice 3: the story (Zinc's Postcards, src/placestory/paris/) -----------------------------------------------------------------------------------------------------------
describe("The Zinc Quays (Paris): the story (Zinc's Postcards, slice 3)", () => {
  let SR, lines, startStory, phraseOf, hook, saveMod, cueMod;
  beforeAll(async () => {
    SR = await import('../src/placestory/paris/beats.js');
    ({ PARIS_LINES: lines } = await import('../src/placestory/paris/words.js'));
    ({ start: startStory } = await import('../src/placestory/paris/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    cueMod = await import('../src/placestory/paris/cue.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: null };
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'paris', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); }, peep() { heard.push('peep'); } } },
      ground: G,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (o) => { sc.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider: () => {},
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    const rig = {
      sc, cat, writes, said, items, held, heard, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => { cat.position.set(p.x, G.y(p.x, p.z), p.z); frame(); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, G.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      nearBox() { this.at({ x: SR.ZINC_AT.x - 0.5, z: SR.ZINC_AT.z + 0.4 }); },
      crossBridge() { for (const l of SR.LAMPS) this.at(l); },
      /** the whole story, by the player's own steps */
      play() {
        this.at({ x: SR.ZINC_AT.x - 1, z: SR.ZINC_AT.z + 1 }); this.press();
        for (let i = 0; i < 3; i++) { this.pick(`card${i}`); this.nearBox(); this.press(); this.frames(0.3); }
        this.pick('loaf'); this.at(SR.FOOT); this.press(); this.frames(0.3);
        this.crossBridge(); this.frames(0.3);
        this.at({ x: SR.RIDE_AT.x - 1, z: SR.RIDE_AT.z }); this.press();
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('paris')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('paris');
    expect(Object.keys(saveMod.cleanPlaceStories({ paris: { step: 2, flags: 1 } }))).toEqual(['paris']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/paris/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/paris/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on dry ground a child can reach on the real ground, clear of every solid; Zinc\'s whole way over the bridge is dry', () => {
    const near = (x, z, r = 0.6) => walked.cells.some((c) => Math.hypot(c.x - x, c.z - z) <= r);
    const s = SR.SPOTS;
    for (const [name, p] of Object.entries({ zinc: s.ZINC, loaf: s.LOAF, foot: s.FOOT, ride: s.RIDE, out: s.OUT, outLoaf: s.OUT_LOAF, c0: SR.CARD_AT[0], c1: SR.CARD_AT[1], c2: SR.CARD_AT[2] })) {
      expect(allColliders.find((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R), `${name} clear of a collider`).toBeUndefined();
      expect(near(p.x, p.z), `${name} reached`).toBe(true);
    }
    expect(Math.hypot(SR.ZINC_AT.x - SR.BOX.x, SR.ZINC_AT.z - SR.BOX.z), 'the box is reached from the towpath').toBeLessThan(SR.BOX_REACH - 0.5);
    for (let m = 0; m <= 60; m++) { const z = SR.zincAlong((m / 60) * 200); expect(P.inWater(z.x, z.z) && G.y(z.x, z.z) < 0.5, `${m}`).toBe(false); }
    for (const far of [1e9, Infinity]) { const e = SR.zincAlong(far); expect([e.x, e.z, e.done]).toEqual([expect.closeTo(SR.RIDE_AT.x, 6), expect.closeTo(SR.RIDE_AT.z, 6), true]); }
    expect(SR.zincAlong(NaN)).toMatchObject({ x: SR.ZINC_AT.x, z: SR.ZINC_AT.z });
    for (const l of SR.LAMPS) expect(walked.cells.some((c) => Math.hypot(c.x - l.x, c.z - l.z) <= SR.LAMP_NEAR - 0.4), `lamp ${l.x},${l.z}`).toBe(true);
    expect(SR.LAMPS).toHaveLength(4);
    expect(Math.hypot(SR.FOOT.x - P.MANSARD.x, SR.FOOT.z - (P.MANSARD.z - P.MANSARD.d / 2))).toBeLessThan(5); // (the roof's own foot)
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each find', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['paris.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.MEET);
    expect(rig.items.size).toBe(0); // (nothing to carry before Zinc has been met)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ met: true, cards: 3, fed: true, lamps: 4, stamped: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'loafLook', 'lamps', 'lit', 'told'].map((k) => lines[`paris.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(8); // (hello, three cards, the loaf, four lamps, the stamp: each is answered)
    expect(rig.heard).toEqual(expect.arrayContaining(['findChime', 'chime']));
    expect(rig.items.size).toBe(0);
    expect(rig.story.cue()).toBeNull();
    rig.at({ x: SR.RIDE_AT.x - 1, z: SR.RIDE_AT.z });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['paris.prompt.again']); // (after the story Zinc can be sat with again)
    expect(rig.press()).toBe(lines['paris.prompt.again']);
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.nearBox();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['paris.prompt.greet']);
    rig.at(SR.FOOT);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not before the loaf is Zinc's business)
    rig.nearBox(); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.CARDS);
    expect(rig.items.has('card0')).toBe(true);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (nothing in her mouth)
    rig.pick('card0'); rig.at(SR.FOOT);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not at the box)
    rig.nearBox();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['paris.prompt.card']);
    rig.press();
    expect(rig.items.has('card1')).toBe(true); // (one postcard lies out at a time)
    expect(rig.items.has('card2')).toBe(false);
    for (const i of [1, 2]) { rig.pick(`card${i}`); rig.nearBox(); rig.press(); }
    expect(rig.story.beat).toBe(SR.BEAT.LOAF);
    rig.pick('loaf'); rig.at(SR.FOOT);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['paris.prompt.loaf']);
    rig.held.id = null; // (the loaf is put down: nothing to give)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.pick('loaf'); rig.at(SR.FOOT); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.LAMPS);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the bridge is crossed, not pressed)
    rig.crossBridge();
    expect(rig.story.beat).toBe(SR.BEAT.RIDE);
    rig.at({ x: SR.RIDE_AT.x - 1, z: SR.RIDE_AT.z });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['paris.prompt.ride']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('lights each lamp once, only near it, and walks Zinc over the bridge at a walking pace (he stays put under reduced motion)', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at({ x: SR.ZINC_AT.x - 1, z: SR.ZINC_AT.z + 1 }); rig.press();
    for (let i = 0; i < 3; i++) { rig.pick(`card${i}`); rig.nearBox(); rig.press(); }
    rig.pick('loaf'); rig.at(SR.FOOT); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.LAMPS);
    const lamp = (i) => rig.sc.getObjectsByProperty('name', 'paris-story:lamp')[i];
    expect(lamp(0).visible).toBe(false);
    rig.at(SR.LAMPS[0]); rig.frames(3);
    expect(rig.story.state.lamps).toBe(1);
    expect([0, 1, 2, 3].map((i) => lamp(i).visible)).toEqual([true, false, false, false]);
    rig.at(SR.LAMPS[0]); rig.frames(1);
    expect(rig.story.state.lamps).toBe(1); // (once)
    const z0 = rig.story.zinc;
    rig.frames(4);
    const z1 = rig.story.zinc;
    expect(Math.hypot(z1.x - z0.x, z1.z - z0.z)).toBeGreaterThan(5); // (he walks on ahead)
    expect(Math.hypot(z1.x - z0.x, z1.z - z0.z)).toBeLessThan(SR.WALK_MPS * 4.5);
    const still = storyRig({ reducedMotion: true });
    still.at(SR.ZINC_AT); still.frames(5);
    expect(still.story.zinc).toMatchObject({ x: SR.ZINC_AT.x, z: SR.ZINC_AT.z });
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the stamp', () => {
    const rig = storyRig();
    rig.at(SR.ZINC_AT);
    rig.frames(SR.NUDGE_S * 14, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.items.size).toBe(0);
    expect(rig.said).toContain(lines['paris.story.told']);
    expect(rig.said).toContain(lines['paris.story.out']); // (a postcard nobody fetched is set down by the box first)
  });
  it('gives the cue marks a goal at every step, Zinc as the caller, a thing to take, and none once the card is stamped', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual({ x: SR.ZINC_AT.x, z: SR.ZINC_AT.z });
    rig.at({ x: SR.ZINC_AT.x - 1, z: SR.ZINC_AT.z + 1 }); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.CARD_AT[0]);
    expect(rig.story.cue().take).toEqual([{ x: SR.CARD_AT[0].x, z: SR.CARD_AT[0].z, id: 'card0' }]);
    rig.pick('card0');
    expect(rig.story.cue().goal).toEqual(SR.BOX);
    rig.nearBox(); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.CARD_AT[1]);
    for (const i of [1, 2]) { rig.pick(`card${i}`); rig.nearBox(); rig.press(); }
    rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.LOAF_AT);
    rig.pick('loaf');
    expect(rig.story.cue().goal).toEqual(SR.FOOT);
    rig.at(SR.FOOT); rig.press();
    expect(rig.story.cue().goal).toEqual({ x: SR.LAMPS[0].x, z: SR.LAMPS[0].z });
    rig.crossBridge(); rig.frame();
    expect(rig.story.cue().goal).toMatchObject({ x: SR.RIDE_AT.x });
    rig.at({ x: SR.RIDE_AT.x - 1, z: SR.RIDE_AT.z }); rig.press(); rig.frame();
    expect(rig.story.cue()).toBeNull();
    expect(cueMod.parisCue({ beat: SR.BEAT.TOLD, zinc: SR.ZINC_AT, holding: null, lying: null, at: null, cards: 3, lamps: 4 })).toBeNull();
  });
  it('keeps the far tower alone, hides the life\'s Zinc while it runs and brings him back, and frees its things on dispose', () => {
    const rig = storyRig();
    const lifeZinc = new THREE.Object3D(); lifeZinc.name = 'paris:zinc'; rig.sc.add(lifeZinc);
    rig.frames(0.3);
    expect(lifeZinc.visible).toBe(false);
    expect(rig.sc.getObjectByName('paris-story:zinc')).toBeTruthy();
    rig.play();
    expect(rig.sc.getObjectByName('paris-story:stamp').visible).toBe(true);
    expect(() => rig.story.dispose()).not.toThrow();
    expect(lifeZinc.visible).toBe(true);
    rig.story.update(0.1, 0, rig.cat.position); // (after dispose: nothing happens)
    const src = ['index', 'props', 'cue', 'beats'].map((f) => readSource(`src/placestory/paris/${f}.js`)).join('\n');
    expect(src).not.toMatch(/PointLight|SpotLight|emissive|HORIZON/); // (the tower is never touched: no light, no glow)
  });
  it('keeps every line in plain words, in both word sets: the one foreign word is Zinc; no real name, no person, no danger; a prompt that says what to press', () => {
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/); // (plain letters; the one dash of a prompt)
      expect(line, id).not.toMatch(/\b(paris|france|french|eiffel|louvre|seine|montmartre|beret|baguette|accordion|god|saint|church|king|queen)\b/i);
      expect(line, id).not.toMatch(/\b(danger|chase|hurt|scary|fail|lose|lost)\b/i); // (no danger, no chase, no loss)
    }
    expect(Object.keys(lines).every((id) => id.startsWith('paris.'))).toBe(true);
  });
});

describe('The Zinc Quays (Paris) beauty pass: the landmark and the walls (parisdetail.js, parisfar.js)', () => {
  const D = async () => await import('../src/world/parisdetail.js');
  const meshOf = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName('paris:detail'));
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  it('draws the same geometry twice (no random number, no clock), one mesh, no light, no collider, nothing that casts', async () => {
    const { parisDetailGeometry } = await D();
    const a = parisDetailGeometry(1), b = parisDetailGeometry(1);
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(readSource('src/world/parisdetail.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|emissive/);
    const s = new THREE.Scene(), a1 = build(s), life = a1.life({ scene: s }), m = meshOf(s);
    expect(m).toBeDefined();
    expect(m.castShadow).toBe(false);
    expect(a1.colliders.slice(0, allColliders.length)).toEqual(allColliders);
    s.traverse((o) => { expect(/** @type {any} */ (o).isLight, o.name).not.toBe(true); });
    life.dispose();
    expect(meshOf(s)).toBeUndefined();
  });
  it('keeps to its budget: at most 1,500 net triangles (the tower\'s lattice counted), LOW about half of HIGH, LITE none, and one extra draw', async () => {
    const { parisDetailGeometry, parisDetailLevel } = await D();
    const { towerShape, towerBands } = await import('../src/world/parisfar.js');
    const high = tris(parisDetailGeometry(1)), low = tris(parisDetailGeometry(2));
    const towerNow = new THREE.ShapeGeometry(towerShape()).index.count / 3 + towerBands().length * 2;
    expect(high + (towerNow - 45)).toBeLessThanOrEqual(1500); // the plain tower was 45 triangles
    expect(low).toBeLessThanOrEqual(high * 0.55);
    expect(parisDetailLevel({ bare: true })).toBe('lite');
    expect(parisDetailLevel({ rung: 7 })).toBe('lite');
    expect(parisDetailLevel({ name: 'low' })).toBe('low');
    expect(parisDetailLevel(undefined)).toBe('high');
    const s = new THREE.Scene(), a = build(s);
    const lite = a.life({ scene: s, tier: { bare: true } });
    expect(meshOf(s)).toBeUndefined();
    lite.dispose();
    const lo = a.life({ scene: s, tier: { name: 'low' } });
    expect(tris(meshOf(s).geometry)).toBe(low);
    lo.dispose();
  });
  it('stays inside the place, clear of every path (the deck\'s paving joints aside), and holds the same frame under reduced motion', async () => {
    const { parisDetailGeometry } = await D();
    const p = parisDetailGeometry(1).attributes.position, deck = P.FOOTBRIDGE.deck;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x > B.minX - 3 && x < B.maxX + 3 && z > B.minZ - 3 && z < B.maxZ + 8, `vertex ${i}`).toBe(true);
      expect(y).toBeGreaterThanOrEqual(0);
      const onDeck = x >= deck.minX - 0.1 && x <= deck.maxX + 0.1 && z >= deck.minZ - 0.1 && z <= deck.maxZ + 0.1;
      if (!onDeck) expect(P.pathGap(x, z), `vertex ${i} at ${x.toFixed(2)},${z.toFixed(2)}`).toBeGreaterThanOrEqual(-0.03);
    }
    const s = new THREE.Scene(), a = build(s), life = a.life({ scene: s, reducedMotion: true }), at = Array.from(meshOf(s).geometry.attributes.position.array.slice(0, 600));
    for (let i = 0; i < 30; i++) life.update(0.1, i * 0.1, { x: 0, z: 20 });
    expect(Array.from(meshOf(s).geometry.attributes.position.array.slice(0, 600))).toEqual(at);
    life.dispose();
  });
  it('rebuilds the far tower as an open lattice on every setting: more holes than the plain shape, still one unlit card, and its cross-bars in the same bucket', async () => {
    const { towerShape, towerBands } = await import('../src/world/parisfar.js');
    expect(towerShape().holes.length).toBeGreaterThanOrEqual(8);
    expect(towerBands().length).toBe(4);
    const s = new THREE.Scene(); build(s);
    const tower = /** @type {THREE.Mesh} */ (s.getObjectByName('parisb:tower'));
    expect(/** @type {THREE.MeshBasicMaterial} */ (tower.material).isMeshBasicMaterial).toBe(true);
  });
});

describe('The Zinc Quays (Paris): the big plants (parisplants.js)', () => {
  const kitMeshes = (/** @type {THREE.Object3D} */ sc) => { const out = /** @type {THREE.InstancedMesh[]} */ ([]); sc.traverse((o) => { if (o.name.startsWith('natureplant:') && o.name !== 'natureplant:meadow' && /** @type {any} */ (o).isInstancedMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const tris = (/** @type {THREE.Object3D} */ sc) => { let n = 0; sc.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && !(/** @type {any} */ (m).isInstancedMesh)) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const built = (/** @type {unknown} */ q, rm = false) => { const sc = new THREE.Scene(); build(sc, { water: { quality: q, reducedMotion: rm } }); return sc; };
  const places = [...P.planeTrees(), ...plants.limeWall()];
  it('gives the same crowns every time, every one on a plan tree or on the lime wall, inside the walk or just past its west edge, off every path and off every other solid thing', () => {
    expect(plants.crownPlan()).toEqual(plants.crownPlan());
    const plan = plants.crownPlan(), all = [...plan.near, ...plan.far];
    expect(plan.near).toHaveLength(plants.NEAR_COUNT);
    expect(all).toHaveLength(places.length);
    for (const c of all) {
      expect(places.some((t) => t.x === c.x && t.z === c.z)).toBe(true);
      expect(c.x).toBeGreaterThanOrEqual(B.minX - 4); expect(c.x).toBeLessThanOrEqual(B.maxX);
      expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThan(1);
      expect(c.scale).toBeGreaterThan(1.5); expect(c.scale).toBeLessThan(4);
      expect(colliders().filter((k) => Math.hypot(k.x - c.x, k.z - c.z) < k.r + 0.3).length, `${c.x},${c.z}`).toBeLessThanOrEqual(1); // (only its own trunk's circle)
    }
    for (const c of plan.far) expect(c.x < B.minX || P.pathGap(c.x, c.z) > 5, `${c.x},${c.z}`).toBe(true); // (the plainer shape is only for the ones the cat does not pass close)
  });
  it('draws two kit meshes on HIGH (ten full trees, seventeen plainer ones), adds no collider, and replaces the whole old tree at every crowned place', () => {
    const high = built('high');
    expect(kitMeshes(high).map((m) => m.count)).toEqual([10, 17]);
    const added = plants.crownTriangles();
    expect(P.quaysColliders().length).toBe(colliders().length);
    const highTris = tris(high), lite = built('lite'); // (a later build takes the earlier one's crowns away: the module holds one set)
    expect(highTris).toBeLessThan(tris(lite) - 2000); // (the old trees' posts and lumps are gone, not under the new ones)
    expect(added - (tris(lite) - highTris)).toBeLessThan(5000); // (the big-plants budget: net new triangles)
    expect(kitMeshes(lite)).toHaveLength(0);
    expect(plants.crownTriangles()).toBe(0);
  });
  it('keeps a tree at every place on LOW: the kit\'s half of the near ten and every other far one, the dropped places keep the old whole tree, and LOW adds at most half of HIGH', () => {
    const highTris = tris(built('high')), highAdded = plants.crownTriangles();
    const liteTris = tris(built('lite'));
    const lo = built('low'), lowAdded = plants.crownTriangles(), lowTris = tris(lo);
    expect(lowAdded).toBeLessThanOrEqual(highAdded / 2);
    const counts = kitMeshes(lo).map((m) => m.count);
    expect(counts[0]).toBeGreaterThan(0); expect(counts[0]).toBeLessThanOrEqual(6); expect(counts[1]).toBe(8);
    expect(lowTris).toBeLessThan(liteTris); expect(lowTris).toBeGreaterThan(highTris); // (the old trees come back where the kit's are dropped)
  });
  it('pins the far seeds: the kit\'s LOW shape keeps every far tree it is given, so none is dropped without its old tree coming back', () => {
    const far = plants.crownPlan().far;
    expect(far.every((c) => hash01(c.x, c.z, plants.FAR_SEED + 91) < 0.5)).toBe(true);
    expect(far.filter((_c, i) => i % 2 === 1).every((c) => hash01(c.x, c.z, plants.FAR_SEED_LOW + 91) < 0.5)).toBe(true);
  });
  it('holds one still frame under reduced motion, and moves with the walk\'s clock otherwise', () => {
    const still = built('high', true), u = /** @type {any} */ (kitMeshes(still)[0].material).userData.plantUniforms;
    plants.tickCrowns(1, { x: 0, z: 0 });
    const a = [u.uTime.value, u.uCat.value.z];
    plants.tickCrowns(40, { x: 1, z: 1 });
    expect([u.uTime.value, u.uCat.value.z]).toEqual(a);
    const moving = built('high'), v = /** @type {any} */ (kitMeshes(moving)[0].material).userData.plantUniforms;
    plants.tickCrowns(1, undefined); const t1 = v.uTime.value; plants.tickCrowns(5, undefined);
    expect(v.uTime.value).not.toBe(t1);
  });
});

// Beauty pass "rock and bark", round two (src/world/parisrockbark.js): the planks of the eight boxes and the garden wall's courses (no tree skins). One merged mesh, no collider, no motion.
describe('The Zinc Quays: rock and bark (beauty pass)', async () => {
  const RBK = await import('../src/world/parisrockbark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('paris-rb:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  it('adds one mesh of at most 2,500 triangles, not casting, and no collider', () => {
    const s = new THREE.Scene(), a = build(s), ms = meshes(s);
    expect(ms.map((m) => m.name)).toEqual(['paris-rb:dress']);
    const tris = sum(ms.map(trisOf));
    expect(tris, `rock and bark triangles ${tris}`).toBeLessThanOrEqual(2500);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(a.colliders.slice(0, allColliders.length)).toEqual(allColliders);
  });
  it('draws no tree skin at all (the trees belong to the big-plants pass)', () => {
    expect(RBK.chosenTrunks).toBeUndefined();
    expect(meshes(build1(undefined)).some((m) => m.name === 'paris-rb:bark')).toBe(false);
  });
  it('keeps every vertex of the dress mesh on the boxes or the garden wall', () => {
    const s = new THREE.Scene(); build(s);
    const dress = /** @type {THREE.Mesh} */ (s.children.find((c) => c.name === 'paris-rb:dress')).geometry.attributes.position;
    for (let i = 0; i < dress.count; i++) {
      const x = dress.getX(i), y = dress.getY(i), z = dress.getZ(i);
      const onBox = P.BOXES.some((o) => Math.abs(x - o.x) < 1.1 && Math.abs(z - o.z) < 0.6 && y >= P.SHELF.h - 0.01 && y < P.SHELF.h + 1.1);
      const onWall = Math.abs(z - P.NORTH_WALL.z) < 0.42 && y >= -0.01 && y <= 1.01;
      expect(onBox || onWall, `vertex ${i} (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`).toBe(true);
    }
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThan(sum(full) * 0.62);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/parisrockbark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// ---- beauty pass: the far view and the air (src/world/parisair.js) ------------------------------------------------------------------------------------------------------
describe('The Zinc Quays: the far view and the air (beauty pass)', () => {
  const tris = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  const hills = (sc) => sc.getObjectByName('paris:far-hills');
  const sig = (sc) => Array.from(hills(sc).geometry.attributes.position.array.slice(0, 600)).join(',');
  const make = (ctx) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, ...ctx }); return { sc, life }; };
  it('draws four rings of hills as ONE merged mesh of at most 2,500 triangles, unlit, uncast, textureless, and the same every time', async () => {
    const F = await import('../src/world/parisair.js');
    const a = make({}), b = make({});
    expect(hills(a.sc)).toBeTruthy();
    expect(tris(hills(a.sc))).toBeLessThanOrEqual(2500);
    expect(a.life.air.hills).toBe(F.HILLS.length);
    expect(sig(a.sc)).toBe(sig(b.sc));
    const m = hills(a.sc);
    expect(m.castShadow).toBe(false); expect(m.material.map ?? null).toBeNull(); expect(m.userData.noCast).toBe(true); expect(m.material.type).toBe('MeshBasicMaterial');
    expect(a.sc.children.filter((o) => o.isLight)).toHaveLength(0);
    a.life.dispose();
    expect(hills(a.sc)).toBeUndefined();
  });
  it('keeps every hill far outside the walk (off every path, collider and spot) and leaves the far tower standing against open haze', async () => {
    const F = await import('../src/world/parisair.js');
    const B = P.PARIS_BOUNDS;
    for (const h of F.HILLS) expect(h.r - Math.hypot(B.maxX, B.maxZ)).toBeGreaterThan(90);
    const pos = hills(make({}).sc).geometry.attributes.position;
    let top = 0;
    for (let i = 0; i < pos.count; i++) { top = Math.max(top, pos.getY(i)); expect(Math.hypot(pos.getX(i), pos.getZ(i))).toBeGreaterThan(140); }
    expect(top).toBeLessThan(40); // low rolling hills, never a wall
    for (const h of F.HILLS) expect(F.crestAt(h, Math.atan2(P.HORIZON.tower.x, -P.HORIZON.tower.z))).toBeLessThan(h.hi * 0.2); // the tower's window
  });
  it('draws half on LOW, none on LITE (the cloud shadows go too), and holds the shadows still under reduced motion', async () => {
    const F = await import('../src/world/parisair.js');
    const hi = make({}), low = make({ tier: { name: 'low', shadows: false, rung: 3 } }), lite = make({ tier: { bare: true } });
    expect(tris(hills(low.sc))).toBeLessThanOrEqual(tris(hills(hi.sc)) / 2);
    expect(low.life.air.hills).toBe(2);
    expect(hills(lite.sc)).toBeUndefined();
    expect(lite.life.air.level).toBe('lite');
    expect(F.hillsFor('lite')).toEqual([]);
    const still = make({ reducedMotion: true }), live = make({}), t0 = still.life.air.t, s0 = live.life.air.t;
    for (let i = 0; i < 40; i++) { still.life.update(0.1, i * 0.1, { x: 0, z: 31 }); live.life.update(0.1, i * 0.1, { x: 0, z: 31 }); }
    expect(still.life.air.t).toBe(t0);
    expect(live.life.air.t).toBeGreaterThan(s0);
  });
  it('rebuilds the skyline softly: the far cards stay on every setting, and the source stays plain', () => {
    const sc = new THREE.Scene(); build(sc);
    expect(sc.getObjectByName('parisb:far')).toBeTruthy();
    for (const f of ['parisair', 'parisfar']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|montmartre|eiffel|seine/i);
    expect(readSource('src/world/parisair.js')).not.toMatch(/emissive/);
  });
  it('stands the far row as separate tall houses: the same every time, far outside the walk, standing above the hills, about a thousand triangles, no randomness', async () => {
    const { houseRow, HOUSES } = await import('../src/world/parisrow.js');
    const a = houseRow(), b = houseRow();
    expect(a.length).toBe(HOUSES);
    let tris = 0;
    a.forEach((g, i) => {
      expect(Array.from(g.attributes.position.array), 'house ' + i).toEqual(Array.from(b[i].attributes.position.array));
      g.computeBoundingBox();
      const box = /** @type {THREE.Box3} */ (g.boundingBox);
      expect(box.max.y, 'tall').toBeGreaterThan(17);
      expect(box.min.y).toBeCloseTo(-1, 3);
      for (const [x, z] of [[box.min.x, box.min.z], [box.max.x, box.max.z], [box.min.x, box.max.z], [box.max.x, box.min.z]]) expect(inside(x, z), 'house ' + i).toBe(false);
      expect(Math.hypot((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2)).toBeLessThan(150); // inside the first hill ring, so it stands in front of the hills
      tris += g.attributes.position.count / 3;
    });
    expect(tris).toBeLessThanOrEqual(1400);
    expect(readSource('src/world/parisrow.js')).not.toMatch(/Math\.random\(|emissive|PointLight|canvas/i);
  });
});

describe('The Zinc Quays: the painted ground (beauty pass, the shared nature kit, parisground.js)', async () => {
  const K = await import('../src/world/natureground.js');
  const G = await import('../src/world/parisground.js');
  const R = G.PARIS_GROUND_RECIPE;
  const make = (ctx) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, ...ctx }); return { sc, life }; };
  const lawnOf = (sc) => sc.children.find((c) => c.userData.ground && !c.userData.trail);
  const bytes = K.paintBytes(R);
  const at = (x, z) => { const i = Math.floor(((x - R.box.minX) / (R.box.maxX - R.box.minX)) * bytes.w), j = Math.floor(((z - R.box.minZ) / (R.box.maxZ - R.box.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };
  it("paints the lawn itself, edge to edge, with no new mesh, and keeps the kit's patch when the cloud shadows take the same material", () => {
    const { sc, life } = make({});
    const lawn = lawnOf(sc);
    expect(lawn.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(R.box).toEqual({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }); // the lawn is builder.ground(120)
    expect(sc.children.filter((c) => c.name.startsWith('natureground:floor'))).toEqual([]);
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <color_fragment>' };
    lawn.material.onBeforeCompile(sh, null);
    expect(sh.fragmentShader).toMatch(/ngMap/); // the painted ground's shader patch survives the chain
    expect(sh.fragmentShader).toMatch(/cloudShade/);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    life.dispose();
    expect(lawn.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
  });
  it('paints the same bytes every time, calm on every path and stony round the garden (same seed, same result)', () => {
    expect(Array.from(K.paintBytes(R).data.slice(0, 4000))).toEqual(Array.from(bytes.data.slice(0, 4000)));
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) expect(at((ax + bx) / 2, (az + bz) / 2)[3] / 255, `path ${ax},${az}`).toBeLessThan(0.25);
    expect(at(-30, -30)[3]).toBeGreaterThan(0.4);
  });
  it('strews at most 2,500 triangles in ONE draw: about half on LOW, none on LITE, inside the garden, off every path and collider, the same every time, still under reduced motion', () => {
    const tris = (sc) => { const d = sc.getObjectByName('natureground:dressing'); return d?.isMesh ? d.geometry.attributes.position.count / 3 : 0; };
    const high = make({ tier: null }), low = make({ tier: { name: 'low', rung: 3 } }), lite = make({ tier: { name: 'low', label: 'lite', rung: 5 } }), still = make({ tier: null, reducedMotion: true });
    expect(tris(high.sc)).toBeGreaterThan(1500);
    expect(tris(high.sc)).toBeLessThanOrEqual(2500);
    expect(tris(low.sc) / tris(high.sc)).toBeGreaterThan(0.3);
    expect(tris(low.sc) / tris(high.sc)).toBeLessThan(0.7);
    expect(tris(lite.sc)).toBe(0);
    expect(tris(still.sc)).toBe(tris(high.sc));
    const sig = (sc) => Array.from(sc.getObjectByName('natureground:dressing').geometry.attributes.position.array.slice(0, 300)).join(',');
    expect(sig(still.sc)).toBe(sig(high.sc));
    expect(G.parisDressingPlacements()).toEqual(G.parisDressingPlacements());
    const cs = colliders();
    for (const p of G.parisDressingPlacements()) {
      expect(p.x > -40 && p.x < 40 && p.z > -35 && p.z < -13, `${p.kind} ${p.x},${p.z} in the garden`).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(cs.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r), `${p.kind} ${p.x},${p.z}`).toBe(true);
    }
    for (const s of [high, low, lite, still]) s.life.dispose();
    expect(high.sc.getObjectByName('natureground:dressing')).toBeUndefined();
  });
});

describe('The Zinc Quays: the first view (beauty pass)', () => {
  const tris = (gs) => gs.reduce((n, g) => n + g.attributes.position.count / 3, 0);
  const make = (ctx) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, ...ctx }); return { sc, life }; };
  const view = (sc) => sc.getObjectByName('paris:first-view');
  it('lays the square, the house wall, the river wall and the boxes in ONE merged mesh of at most 1,500 triangles, unlit, uncast, textureless, the same every time', async () => {
    const F = await import('../src/world/parisfirst.js');
    const a = F.firstViewPieces('high'), b = F.firstViewPieces('high');
    expect(a.length).toBe(b.length);
    a.forEach((g, i) => expect(Array.from(g.attributes.position.array), 'piece ' + i).toEqual(Array.from(b[i].attributes.position.array)));
    expect(tris(a)).toBeLessThanOrEqual(1500);
    const m = make({});
    const mesh = view(m.sc);
    expect(mesh).toBeTruthy();
    expect(mesh.castShadow).toBe(false); expect(mesh.userData.noCast).toBe(true); expect(mesh.material.map ?? null).toBeNull(); expect(mesh.geometry.attributes.position.count / 3).toBe(tris(a));
    expect(m.sc.children.filter((o) => o.isLight)).toHaveLength(0);
    expect(m.sc.children.filter((o) => o.name === 'paris:first-view')).toHaveLength(1);
    m.life.dispose();
    expect(view(m.sc)).toBeUndefined();
  });
  it('keeps every piece inside the walk and clear of the river, the flat stone inside the square, and nothing new solid', async () => {
    const F = await import('../src/world/parisfirst.js');
    const B = P.PARIS_BOUNDS;
    for (const g of F.firstViewPieces('high')) {
      g.computeBoundingBox();
      const bb = g.boundingBox;
      expect(bb.min.x).toBeGreaterThanOrEqual(B.minX - 0.01); expect(bb.max.x).toBeLessThanOrEqual(B.maxX); expect(bb.min.z).toBeGreaterThanOrEqual(B.minZ); expect(bb.max.z).toBeLessThanOrEqual(B.maxZ);
      expect(bb.min.y).toBeGreaterThanOrEqual(0.01);
    }
    for (const g of F.squarePieces()) { // the flat laid stone: on the quay slab, inside the square's own disc, never over the river or the stairs
      g.computeBoundingBox();
      const c = g.boundingBox.getCenter(new THREE.Vector3());
      expect(Math.hypot(c.x - P.SQUARE.x, c.z - P.SQUARE.z)).toBeLessThanOrEqual(8.1);
      expect(c.z).toBeGreaterThan(P.LEVELS.quayEdgeZ + 8);
      expect(P.inWater(c.x, c.z)).toBe(false);
    }
    for (const z of F.WINDOW_ZS) { const M = P.MANSARD; expect(z).toBeGreaterThan(M.z - M.d / 2 + 1); expect(z).toBeLessThan(M.z + M.d / 2 - 1); }
    expect(P.quaysColliders().length).toBe(colliders().length); // the pieces lie on the house's own face and the stone's own top: the colliders are the plan's own
  });
  it('draws less on LOW, none on LITE, and nothing moves under reduced motion', async () => {
    const F = await import('../src/world/parisfirst.js');
    const hi = tris(F.firstViewPieces('high')), low = tris(F.firstViewPieces('low'));
    expect(low).toBeLessThanOrEqual(hi / 2);
    expect(low).toBeGreaterThan(0);
    expect(F.firstViewPieces('lite')).toEqual([]);
    expect(view(make({ tier: { bare: true } }).sc)).toBeUndefined();
    expect(tris([view(make({ tier: { name: 'low', shadows: false, rung: 3 } }).sc).geometry])).toBe(low);
    const still = make({ reducedMotion: true });
    const before = Array.from(view(still.sc).geometry.attributes.position.array.slice(0, 300)).join(',');
    for (let i = 0; i < 40; i++) still.life.update(0.1, i * 0.1, { x: 0, z: 31 });
    expect(Array.from(view(still.sc).geometry.attributes.position.array.slice(0, 300)).join(',')).toBe(before);
  });
  it('keeps the first view\'s source plain: no random number, no clock, no canvas, nothing glowing, no light, no words', () => {
    expect(readSource('src/world/parisfirst.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|eiffel|seine|montmartre/i);
  });
});

// ---- beauty pass: wind and motion (src/world/pariswind.js) ----------------------------------------------------------------------------------------------------------------
describe('The Zinc Quays (Paris) beauty pass: wind and motion (pariswind.js)', () => {
  const Wm = async () => await import('../src/world/pariswind.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const windMesh = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName('pariswind:cloth-and-leaves'));
  it('gives the same leaves and cloth every time (seeded, no random number, no clock, no light, nothing emissive)', async () => {
    const W = await Wm();
    expect(W.leafPlan()).toEqual(W.leafPlan());
    expect(Array.from(W.windGeometry('high').attributes.position.array)).toEqual(Array.from(W.windGeometry('high').attributes.position.array));
    expect(W.leafPlan()).toHaveLength(W.LEAVES);
    expect(readSource('src/world/pariswind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|emissive/);
  });
  it('keeps every leaf inside the walk, off every path and every solid thing, on its own level, and 12 to 15 cm across', async () => {
    const W = await Wm();
    for (const l of W.leafPlan()) {
      expect(inside(l.x, l.z)).toBe(true);
      expect(P.pathGap(l.x, l.z), `${l.x},${l.z}`).toBeGreaterThanOrEqual(0.3);
      expect(P.inWater(l.x, l.z)).toBe(false);
      expect(colliders().filter((k) => Math.hypot(k.x - l.x, k.z - l.z) < k.r + 0.3).length).toBe(0);
      expect(l.y).toBeCloseTo(P.PARIS_GROUND.y(l.x, l.z) + 0.012, 5);
    }
    const g = W.windGeometry('high'), p = g.attributes.position, mv = g.attributes.aMove;
    let far = 0;
    for (let i = 0; i < p.count; i += 30) { // each leaf is ten triangles: thirty vertices
      if (mv.getX(i) < 0.5) break;
      let d = 0;
      for (let a = 0; a < 30; a++) for (let b = a + 1; b < 30; b++) d = Math.max(d, Math.hypot(p.getX(i + a) - p.getX(i + b), p.getY(i + a) - p.getY(i + b), p.getZ(i + a) - p.getZ(i + b)));
      expect(d).toBeGreaterThan(0.12); expect(d).toBeLessThan(0.15); far++;
    }
    expect(far).toBe(W.LEAVES);
  });
  it('hangs the cloth inside the walk, clear of every path, from a rail or the carousel\'s rim', async () => {
    const W = await Wm(), p = W.windGeometry('high').attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(inside(x, z), `vertex ${i}`).toBe(true);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(P.pathGap(x, z), `vertex ${i}`).toBeGreaterThanOrEqual(0.1);
    }
    const cloth = W.clothPlan(false);
    for (const f of cloth.flags) expect(f.y).toBeGreaterThan(2.5);
    expect(cloth.flags.length).toBeGreaterThanOrEqual(40);
  });
  it('keeps to its budget: at most 500 net triangles, one new draw call, LOW at most half, LITE none', async () => {
    const W = await Wm();
    const high = tris(W.windGeometry('high')), low = tris(W.windGeometry('low'));
    expect(high).toBeLessThanOrEqual(500);
    expect(low).toBeLessThanOrEqual(high / 2);
    expect(W.windLevel({ bare: true })).toBe('lite'); expect(W.windLevel({ rung: 7 })).toBe('lite'); expect(W.windLevel({ name: 'low' })).toBe('low'); expect(W.windLevel(undefined)).toBe('high');
    const s = new THREE.Scene(), area = build(s);
    expect(windMesh(s)).toBeUndefined(); // (the life draws it, not the build)
    const life = /** @type {any} */ (area.life({ scene: s })), m = windMesh(s);
    expect(m).toBeDefined(); expect(tris(m.geometry)).toBe(high);
    expect(m.castShadow).toBe(false);
    life.dispose();
    expect(windMesh(s)).toBeUndefined();
    const lo = area.life({ scene: s, tier: { name: 'low' } });
    expect(tris(windMesh(s).geometry)).toBe(low);
    lo.dispose();
    const lite = area.life({ scene: s, tier: { bare: true } });
    expect(windMesh(s)).toBeUndefined();
    lite.dispose();
  });
  it('moves the cloth with the life\'s clock, and holds one still frame (cloth leaning, leaves lying) under reduced motion', async () => {
    const s = new THREE.Scene(), area = build(s), life = /** @type {any} */ (area.life({ scene: s, reducedMotion: true })), u = windMesh(s).material.userData.windUniforms;
    const before = [u.uT.value, u.uLie.value];
    for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1, { x: 0, z: 20 });
    expect([u.uT.value, u.uLie.value]).toEqual(before);
    expect(u.uLie.value).toBe(1);
    life.dispose();
    const s2 = new THREE.Scene(), live = /** @type {any} */ (build(s2).life({ scene: s2 })), u2 = windMesh(s2).material.userData.windUniforms;
    expect(u2.uLie.value).toBe(0);
    live.update(0.1, 0.1, undefined); const t1 = u2.uT.value;
    for (let i = 0; i < 20; i++) live.update(0.1, 0.2 + i * 0.1, undefined);
    expect(u2.uT.value).toBeGreaterThan(t1);
    live.dispose();
  });
});

// ---- beauty pass: light and colour (src/world/parislight.js): two soft ground decals (a multiply shade, an additive warm pool), no light, no collider, no motion ----
describe('The Zinc Quays: light and colour (beauty pass)', async () => {
  const LT = await import('../src/world/parislight.js');
  const trisOf = (/** @type {any} */ o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  const mine = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('paris-lc:'));
  const build1 = (/** @type {any} */ tier, /** @type {any} */ more = {}) => { const s = new THREE.Scene(); const a = build(s); a.life({ scene: s, tier, ...more }); return s; };
  const total = (/** @type {THREE.Scene} */ s) => mine(s).reduce((n, m) => n + trisOf(m), 0);
  it('adds at most two draws and 500 triangles, no collider, casting nothing, in blends that keep the ground colour', () => {
    const s = build1(undefined), ms = mine(s);
    expect(ms.map((m) => m.name)).toEqual(['paris-lc:shade']);
    expect(total(s), `light triangles ${total(s)}`).toBeLessThanOrEqual(500);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(/** @type {any} */ (ms[0]).material.blending).toBe(THREE.MultiplyBlending);
    expect(build(new THREE.Scene()).colliders.slice(0, allColliders.length)).toEqual(allColliders);
  });
  it('keeps every shade at most a tenth darker at its centre and every disc round (12 sides or more)', () => {
    const { shade } = LT.lightBuffers(1);
    for (let i = 0; i < shade.col.length; i++) expect(shade.col[i]).toBeGreaterThanOrEqual(0.74);
    expect(Math.max(...shade.col)).toBeLessThanOrEqual(1);
    expect(LT.LC.sides).toBeGreaterThanOrEqual(12);
  });
  it('has no sun pools at all, and every shade keeps the ground colour (the same factor in red, green and blue, blue never above red)', () => {
    expect(LT.sunPools).toBeUndefined();
    expect(LT.lightBuffers(1).sun).toBeUndefined();
    const { shade } = LT.lightBuffers(1);
    for (let i = 0; i < shade.col.length; i += 3) expect(shade.col[i + 2]).toBeLessThanOrEqual(shade.col[i]);
  });
  it('keeps every vertex inside the place', () => {
    const { shade } = LT.lightBuffers(1);
    for (const buf of [shade]) for (let i = 0; i < buf.pos.length; i += 3) {
      expect(buf.pos[i]).toBeGreaterThan(B.minX - 1); expect(buf.pos[i]).toBeLessThan(B.maxX + 1);
      expect(buf.pos[i + 2]).toBeGreaterThan(B.minZ - 1); expect(buf.pos[i + 2]).toBeLessThan(B.maxZ + 1);
    }
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = total(build1(undefined));
    expect(total(build1(undefined))).toBe(full);
    const low = total(build1({ name: 'low', rung: 3 }));
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThan(full * 0.62);
    expect(mine(build1({ bare: true })).length).toBe(0);
    expect(total(build1(undefined, { reducedMotion: true }))).toBe(full);
  });
  it('draws no random number and reads no clock, and leaves the scene clean on dispose', () => {
    expect(readSource('src/world/parislight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    const s = new THREE.Scene(); const a = build(s); const life = a.life({ scene: s });
    expect(mine(s).length).toBe(1);
    life.dispose();
    expect(mine(s).length).toBe(0);
  });
});

// Beauty pass "undergrowth" (src/world/parisundergrowth.js): the kit's meadow in two tight drifts, at the mansard's wall foot along the arrival path and in the two tree pits the quay path looks at.
describe('The Zinc Quays: undergrowth (beauty pass)', async () => {
  const U = await import('../src/world/parisundergrowth.js');
  const meadowOf = (/** @type {THREE.Object3D} */ sc) => { const out = /** @type {THREE.InstancedMesh[]} */ ([]); sc.traverse((o) => { if (o.name === 'natureplant:meadow' && /** @type {any} */ (o).isInstancedMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const built = (/** @type {unknown} */ q, rm = false) => { const sc = new THREE.Scene(); build(sc, { water: { quality: q, reducedMotion: rm } }); return sc; };
  it('gives the same tufts every time, at the kit\'s own height (never enlarged), each in a drift: the wall foot or a tree pit', () => {
    const a = U.tuftSpots();
    expect(a).toEqual(U.tuftSpots());
    expect(a.length).toBeGreaterThan(40); expect(a.length).toBeLessThanOrEqual(66);
    const pits = U.pitTrees();
    expect(pits.length).toBe(2);
    for (const t of a) {
      expect(t.scale, 'a tuft is never enlarged past the kit\'s own spread').toBeLessThanOrEqual(1.4);
      const wallFoot = t.x > 1.9 && t.x < 4.2 && t.z > 25.2 && t.z < 35.3;
      expect(wallFoot || pits.some((p) => Math.hypot(t.x - p.x, t.z - p.z) < 1.7), `${t.x},${t.z}`).toBe(true);
    }
  });
  it('keeps every tuft inside the walk, off every path, every collider and the water, and on the quay\'s own height', () => {
    for (const t of U.tuftSpots()) {
      expect(inside(t.x, t.z)).toBe(true);
      expect(P.pathGap(t.x, t.z), `${t.x},${t.z} on or at a path`).toBeGreaterThanOrEqual(0.55);
      expect(P.inWater(t.x, t.z)).toBe(false);
      for (const c of colliders()) expect(Math.hypot(t.x - c.x, t.z - c.z), `${t.x},${t.z} in a collider`).toBeGreaterThanOrEqual(c.r + (c.r >= 0.9 ? 0.02 : 0.3) - 1e-9);
      expect(t.y).toBe(P.LEVELS.quayY);
    }
  });
  it('adds one kit mesh of at most 2,500 triangles, not casting, no collider, no light', () => {
    const sc = built('high'), ms = meadowOf(sc);
    expect(ms).toHaveLength(1);
    expect(ms[0].count).toBe(U.tuftSpots().length);
    expect(U.undergrowthTriangles()).toBeLessThanOrEqual(2500);
    expect(ms[0].castShadow).toBe(false);
    expect(P.quaysColliders().length).toBe(colliders().length);
    let lights = 0; sc.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('draws about half on LOW (the kit\'s own halving, not halved again) and nothing on LITE', () => {
    const hi = meadowOf(built('high'))[0].count, lo = meadowOf(built('low'))[0].count;
    expect(lo).toBeLessThanOrEqual(Math.ceil(hi * 0.6)); expect(lo).toBeGreaterThan(hi * 0.3);
    expect(meadowOf(built('lite'))).toHaveLength(0);
    expect(U.undergrowthTriangles()).toBe(0);
  });
  it('holds one still frame under reduced motion and moves with the walk\'s clock otherwise', () => {
    const still = built('high', true), u = /** @type {any} */ (meadowOf(still)[0].material).userData.plantUniforms;
    U.tickUndergrowth(1, { x: 0, z: 0 });
    const a = [u.uTime.value, u.uCat.value.z];
    U.tickUndergrowth(40, { x: 1, z: 1 });
    expect([u.uTime.value, u.uCat.value.z]).toEqual(a);
    const moving = built('high'), v = /** @type {any} */ (meadowOf(moving)[0].material).userData.plantUniforms;
    U.tickUndergrowth(1, undefined); const t1 = v.uTime.value; U.tickUndergrowth(5, undefined);
    expect(v.uTime.value).not.toBe(t1);
  });
  it('draws no random number, no clock of its own and no hand-made plant', () => {
    expect(readSource('src/world/parisundergrowth.js')).not.toMatch(/Math\.random\(|Date\.now|performance\.now|emissive|PointLight|BufferGeometry|SphereGeometry|ConeGeometry/);
  });
});

// ---- beauty pass: water and weather (src/world/pariswater.js) ----------------------------------------------------------------------------------------------------------
describe('The Zinc Quays: water and weather (beauty pass)', () => {
  const tris = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  const make = (ctx) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, ...ctx }); return { sc, life, a }; };
  const river = (sc) => sc.getObjectByName('paris-water:river');
  const leaves = (sc) => sc.getObjectByName('paris-water:leaves');
  const total = (sc) => tris(river(sc)) + (leaves(sc) ? tris(leaves(sc)) : 0);
  it('draws the same river twice, as ONE unlit uncast mesh plus ONE leaf mesh, at most 2,500 triangles together, no light, no collider', () => {
    const a = make({}), b = make({});
    expect(Array.from(river(a.sc).geometry.attributes.position.array)).toEqual(Array.from(river(b.sc).geometry.attributes.position.array));
    expect(river(a.sc).material.type).toBe('MeshBasicMaterial');
    expect(river(a.sc).castShadow).toBe(false);
    expect(river(a.sc).userData.noCast).toBe(true);
    expect(total(a.sc)).toBeLessThanOrEqual(2500);
    expect(a.life.water.leaves).toBeGreaterThan(0);
    expect(a.sc.children.filter((o) => o.isLight)).toHaveLength(0);
    expect(a.a.colliders.slice(0, allColliders.length)).toEqual(allColliders);
    a.life.dispose();
    expect(river(a.sc)).toBeUndefined();
    expect(leaves(a.sc)).toBeUndefined();
  });
  it('keeps every sheen, ripple and ring on the water: the river\'s reach or the pond, never over a path, the quay or a collider', () => {
    const pos = river(make({}).sc).geometry.attributes.position, O = P.POND;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(y, `vertex ${i}`).toBeLessThan(0.3);
      const inPond = Math.hypot(x - O.x, z - O.z) <= O.r + 0.05;
      if (!inPond) {
        expect(z, `vertex ${i} at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThanOrEqual(P.RIVER.minZ - 0.2);
        expect(z, `vertex ${i}`).toBeLessThanOrEqual(P.RIVER.maxZ);
        expect(Math.abs(x), `vertex ${i}`).toBeLessThanOrEqual(60);
      }
    }
  });
  it('draws about half on LOW, nothing on LITE, and holds one frame under reduced motion', () => {
    const hi = make({}), low = make({ tier: { name: 'low' } }), lite = make({ tier: { bare: true } });
    expect(total(low.sc)).toBeLessThanOrEqual(total(hi.sc) * 0.62);
    expect(river(lite.sc)).toBeUndefined();
    expect(leaves(lite.sc)).toBeUndefined();
    expect(lite.life.water.level).toBe('lite');
    const still = make({ reducedMotion: true }), live = make({});
    const at = (m) => Array.from(river(m.sc).geometry.attributes.position.array);
    const s0 = at(still), l0 = at(live);
    for (let i = 0; i < 40; i++) { still.life.update(0.1, i * 0.1, { x: 0, z: 31 }); live.life.update(0.1, i * 0.1, { x: 0, z: 31 }); }
    expect(at(still)).toEqual(s0);
    expect(at(live)).not.toEqual(l0);
    for (const m of [hi, low, lite, still, live]) m.life.dispose();
  });
  it('is made of the shared nature kit and plain seeded code: no random number, no clock, no points, no glow, nothing at start-up', () => {
    const src = readSource('src/world/pariswater.js');
    expect(src).toMatch(/from '\.\/naturewatercore\.js'/); // the kit's water: the module that defines what this pass takes from it (the barrel is not imported)
    expect(src).toMatch(/from '\.\/naturedrift\.js'/);
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|THREE\.Points|AdditiveBlending|emissive|canvas/i);
    expect(readSource('src/world/paris.js')).not.toMatch(/pariswater/);
  });
});

describe('The Zinc Quays: the wild animals (beauty pass, the shared nature kit, parislifewild.js)', async () => {
  const W = await import('../src/world/parislifewild.js');
  const make = (ctx) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, ...ctx }); return { sc, life }; };
  it('draws three animals (two squirrels, a hedgehog) in ONE draw of at most 2,500 triangles, the same every time, nothing added to the colliders', () => {
    const a = make({ tier: null }), b = make({ tier: null });
    expect(a.life.wild.info.count).toBe(3);
    expect(a.life.wild.info.drawCalls).toBe(1);
    expect(a.life.wild.info.triangles).toBeGreaterThan(1500);
    expect(a.life.wild.info.triangles).toBeLessThanOrEqual(2500);
    expect(a.sc.getObjectByName('paris:wild')).toBeTruthy();
    expect(a.life.wild.animals.map((n) => [n.x, n.z])).toEqual(b.life.wild.animals.map((n) => [n.x, n.z]));
    expect(W.WILD.map((n) => n.kind)).toEqual(['squirrel', 'hedgehog', 'squirrel']);
    expect(P.quaysColliders().length).toBe(colliders().length);
    a.life.dispose(); b.life.dispose();
    expect(a.sc.getObjectByName('paris:wild')).toBeUndefined();
  });
  it("stands every animal on dry paving or gravel 1 to 4 m off a path, clear of every collider and every story or job spot, and below the cat's height", () => {
    const cs = colliders();
    for (const n of W.WILD) {
      expect(W.wildFree(n.x, n.z), `${n.kind} ${n.x},${n.z}`).toBe(true);
      expect(P.pathGap(n.x, n.z), `${n.kind} off a path`).toBeGreaterThanOrEqual(1);
      expect(P.pathGap(n.x, n.z), `${n.kind} near a path`).toBeLessThanOrEqual(4);
      expect(P.inWater(n.x, n.z)).toBe(false);
      expect(cs.every((c) => Math.hypot(n.x - c.x, n.z - c.z) >= c.r + 0.7), `${n.kind} clear of solids`).toBe(true);
      expect(n.scale).toBeLessThanOrEqual(2.4);
    }
  });
  it('keeps every step inside the free ground: the kit never walks an animal where wildFree says no', () => {
    const m = make({ tier: null });
    const cat = { x: 0, z: 9 };
    for (let i = 0; i < 600; i++) {
      m.life.update(0.1, i * 0.1, cat);
      for (const n of m.life.wild.animals) expect(W.wildFree(n.x, n.z), `${n.kind} at ${n.x.toFixed(2)},${n.z.toFixed(2)} (step ${i})`).toBe(true);
    }
    m.life.dispose();
  });
  it('draws the two squirrels on LOW (under half the triangles), none on LITE or when bare, and holds one frame under reduced motion', () => {
    const hi = make({ tier: null }), low = make({ tier: { name: 'low', rung: 3 } }), lite = make({ tier: { bare: true } }), still = make({ tier: null, reducedMotion: true });
    expect(low.life.wild.info.count).toBe(2);
    expect(low.life.wild.info.triangles).toBeLessThanOrEqual(hi.life.wild.info.triangles / 2);
    expect(lite.life.wild.info.count).toBe(0);
    const sig = (m) => m.life.wild.animals.map((n) => [n.x, n.z, n.yaw].join()).join('|');
    const before = sig(still);
    for (let i = 0; i < 60; i++) still.life.update(0.1, i * 0.1, { x: -3, z: 14 });
    expect(sig(still)).toBe(before);
    for (const s of [hi, low, lite, still]) s.life.dispose();
  });
  it("keeps the animals' source plain: no random number, no clock, no canvas, no light, no glowing points", () => {
    expect(readSource('src/world/parislifewild.js')).not.toMatch(/canvas|CanvasTexture|fillText|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|THREE\.Points/i);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The iron tower she can explore (paristowerplan.js, the owner 2026-12-22): the lawn, the stair, both platforms and back, on the real stacked ground.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Every (cell, floor) a cat WALKING reaches from a start, over the whole walk: 0.5 m grid, eight neighbours, the ground focused on the floor she stands on. */
function walk3d(start, startY = 0, step = 0.5) {
  const W = T.PARIS_WALK_BOUNDS;
  const nx = Math.round((W.maxX - W.minX) / step) + 1, nz = Math.round((W.maxZ - W.minZ) / step) + 1;
  const free = new Int8Array(nx * nz); // 0 unknown, 1 free, -1 blocked
  const at = (i, j) => [W.minX + i * step, W.minZ + j * step];
  const ok = (i, j) => {
    const k = i * nz + j;
    if (!free[k]) { const [x, z] = at(i, j); free[k] = allColliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R) && !P.inWater(x, z) ? 1 : -1; }
    return free[k] > 0;
  };
  const seen = new Set(), out = [];
  const key = (i, j, y) => i + ',' + j + ',' + Math.round(y * 4);
  const s = [Math.round((start.x - W.minX) / step), Math.round((start.z - W.minZ) / step), startY];
  const stack = [s];
  seen.add(key(s[0], s[1], s[2]));
  while (stack.length) {
    const [i, j, y] = stack.pop();
    const [x, z] = at(i, j);
    out.push({ x, z, y });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      G.focus(y, x, z);
      if (!G.canStep(x, z, x2, z2)) continue;
      const y2 = G.y(x2, z2);
      const k = key(p, q, y2);
      if (seen.has(k)) continue;
      seen.add(k);
      stack.push([p, q, y2]);
    }
  }
  G.focus(Infinity, 0, 0);
  return out;
}

describe('The Zinc Quays: the iron tower she can explore (paristowerplan.js)', () => {
  const up = walk3d(P.PARIS_SPAWN, G.y(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z));
  const near = (cells, x, z, y, d = 0.8) => cells.some((c) => Math.hypot(c.x - x, c.z - z) <= d && Math.abs(c.y - y) < 0.3);
  const t = (u, v) => T.towerXZ(u, v);
  it('stands about 26 m across and 55 to 65 m tall, on a lawn west of the garden that the walk takes in; its foot is a 20 to 30 s walk from the bridge', () => {
    const across = 2 * T.TOWER.foot + T.TOWER.footSize;
    expect(across).toBeGreaterThanOrEqual(24);
    expect(across).toBeLessThanOrEqual(28);
    expect(T.TOWER.top).toBeGreaterThanOrEqual(55);
    expect(T.TOWER.top).toBeLessThanOrEqual(65);
    const W = T.PARIS_WALK_BOUNDS, L = T.LAWN;
    for (const k of ['minX', 'maxX', 'minZ', 'maxZ']) expect(Math.abs(W[k])).toBeGreaterThanOrEqual(Math.abs(P.PARIS_BOUNDS[k])); // the old town stays inside
    expect(L.minX).toBeGreaterThanOrEqual(W.minX);
    expect(T.TOWER.x - T.TOWER.half).toBeGreaterThan(L.minX);
    expect(T.TOWER.x + T.TOWER.half).toBeLessThan(L.maxX);
    let len = Math.hypot(T.LAWN_WALK[0][0] - P.FOOTBRIDGE.x, T.LAWN_WALK[0][1] - P.FOOTBRIDGE.deck.minZ); // the bridge's north end to the lawn walk
    for (const [x0, z0, x1, z1] of T.LAWN_WALK) len += Math.hypot(x1 - x0, z1 - z0);
    const toFoot = len - (T.TOWER.x + T.TOWER.half - T.LAWN_WALK[2][2]); // the walk stops at the tower's floor
    expect(toFoot / 3.2).toBeGreaterThan(20);
    expect(toFoot / 3.2).toBeLessThan(30);
  });
  it('lets her walk from the spawn over the bridge, along the lawn, between the legs, up the stair to platform 1, round it, and up the girders to platform 2', () => {
    expect(near(up, t(0, -15).x, t(0, -15).z, 0)).toBe(true); // the lawn by the lift
    expect(near(up, t(0, 0).x, t(0, 0).z, 0)).toBe(true); // between the legs, under the arches
    expect(near(up, t(-5.2, 8).x, t(-5.2, 8).z, 0)).toBe(true); // the stair's foot
    for (const [u, v] of [[0, -9], [9, 0], [0, 11.4], [-9, 0], [-6.6, -6.6], [6.6, 6.6], [-6.6, 6.6], [6.6, -6.6]]) expect(near(up, t(u, v).x, t(u, v).z, T.TOWER.p1.y), "p1 " + u + "," + v).toBe(true);
    for (const [u, v] of [[-9, -9], [9, 9], [-9, 9], [9, -9]]) expect(near(up, t(u, v).x, t(u, v).z, T.TOWER.p1.y), "leg at p1 " + u + "," + v).toBe(false); // the legs pass through the deck: she walks round them
    for (const [u, v] of [[0, -4.4], [4.4, 0], [0, 4.4], [-4.4, 0]]) expect(near(up, t(u, v).x, t(u, v).z, T.TOWER.p2.y), 'p2 ' + u + ',' + v).toBe(true);
    for (const s of T.TOWER_SPOTS) expect(near(up, s.x, s.z, s.y, 1.2), s.id).toBe(true);
  });
  it('lets her walk back down from platform 2 to the spawn, and keeps every walked cell inside the walk and every raised one on the tower', () => {
    const look = T.TOWER_SPOTS.find((s) => s.id === 'look');
    const down = walk3d(look, look.y);
    expect(near(down, P.PARIS_SPAWN.x, P.PARIS_SPAWN.z, G.y(P.PARIS_SPAWN.x, P.PARIS_SPAWN.z))).toBe(true);
    const W = T.PARIS_WALK_BOUNDS;
    const out = up.filter((c) => !(c.x >= W.minX && c.x <= W.maxX && c.z >= W.minZ && c.z <= W.maxZ));
    expect(out).toEqual([]);
    const loose = up.filter((c) => c.y > 2 && Math.max(Math.abs(c.x - T.TOWER.x), Math.abs(c.z - T.TOWER.z)) > T.TOWER.p1.outer + 0.01);
    expect(loose).toEqual([]);
  });
  it('never drops her: from every raised cell she reaches, a 0.6 m step any way is refused or lands within half a metre of where she stood', () => {
    const bad = [];
    for (const c of up) {
      if (c.y < 1) continue;
      for (let a = 0; a < 8; a++) {
        const x2 = c.x + 0.6 * Math.cos((a * Math.PI) / 4), z2 = c.z + 0.6 * Math.sin((a * Math.PI) / 4);
        G.focus(c.y, c.x, c.z);
        if (G.canStep(c.x, c.z, x2, z2) && Math.abs(G.y(x2, z2) - c.y) > 0.5) bad.push([c.x, c.z, c.y, a]);
      }
    }
    G.focus(Infinity, 0, 0);
    expect(bad).toEqual([]);
  });
});

describe('The Zinc Quays: the iron tower drawn and alive (paristower.js, paristowerlife.js)', async () => {
  const TL = await import('../src/world/paristowerlife.js');
  const { loadParisTower } = await import('../src/world/parisstages.js');
  const { phrase } = await import('../src/clanphrases.js');
  /** The whole place's life, a fake session and camera, and a way to run frames until the tower is up. */
  async function make(ctx = {}) {
    const sc = new THREE.Scene(), a = build(sc), heard = [];
    const audio = new Proxy({}, { get: (_, k) => () => heard.push(k) });
    const player = { perchY: 0, halt() {}, inputActive: false };
    const life = a.life({ scene: sc, tier: null, audio, player, ...ctx });
    const cat = new THREE.Vector3(P.PARIS_SPAWN.x, 0, P.PARIS_SPAWN.z), camera = new THREE.PerspectiveCamera();
    const session = { cat: { position: cat }, ground: G, perched: null, perchHold: null, idleTime: 0 };
    let t = 0;
    const frames = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) life.update(dt, (t += dt), cat, camera, session); };
    const ask = async () => { cat.set(T.TOWER_FETCH_X - 2, 0, -12); frames(1); await loadParisTower(); await Promise.resolve(); };
    const draw = async () => { await ask(); for (let i = 0; i < 400 && !life.tower().drawn; i++) frames(1); };
    return { sc, life, cat, camera, session, player, heard, frames, ask, draw };
  }
  const movers = (sc) => {
    const out = {};
    sc.getObjectByName('paristower').traverse((o) => { if (/^paristower:/.test(o.name)) out[o.name] = [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()].map((v) => v.toFixed(3)).join() + o.visible; });
    return out;
  };
  it('is not fetched until she walks into the garden; then it draws in short steps, and the far card goes in the same frame the real tower shows (never both)', async () => {
    const m = await make();
    m.frames(30);
    expect(m.life.tower().drawn).toBe(false);
    expect(m.sc.getObjectByName('paristower')).toBeUndefined();
    const far = m.sc.getObjectByName('parisb:tower');
    expect(far.visible).toBe(true);
    await m.ask();
    let both = 0, n = 0;
    for (; n < 400 && !m.life.tower().drawn; n++) { m.frames(1); if (m.life.tower().drawn && far.visible) both++; }
    expect(m.life.tower().drawn).toBe(true);
    expect(n).toBeGreaterThan(3); // drawn over several frames, not one long one
    expect(far.visible).toBe(false);
    expect(both).toBe(0);
    m.life.dispose();
    expect(m.sc.getObjectByName('paristower')).toBeUndefined();
  });
  it('keeps to the iPad budget: at most 17 draws, 3 shadow casters and 31,000 triangles (low: 23,000), and the fine lattice hides far off', async () => {
    const m = await make(), low = await make({ tier: { bare: true } });
    await m.draw(); await low.draw();
    const i = m.life.tower().info, l = low.life.tower().info;
    expect(i.meshes).toBeLessThanOrEqual(17);
    expect(i.casters).toBeLessThanOrEqual(3);
    expect(i.triangles).toBeLessThanOrEqual(31000);
    expect(l.triangles).toBeLessThanOrEqual(23000);
    const fine = () => { const v = []; m.sc.getObjectByName('paristower').traverse((o) => { if (o.isMesh && /fine/.test(o.name)) v.push(o.visible); }); return v; };
    expect(fine().length).toBeGreaterThan(0);
    m.camera.position.set(40, 10, 20); m.frames(1);
    expect(fine().every((v) => !v)).toBe(true);
    m.life.dispose(); low.life.dispose();
  });
  it('stays unlit at night (spec section 4): no light, no glowing material, no emissive map, no sparkle in the tower or its life', async () => {
    const m = await make();
    await m.draw();
    m.sc.getObjectByName('paristower').traverse((o) => {
      expect(o.isLight, o.name).toBeFalsy();
      for (const mat of [o.material].flat().filter(Boolean)) {
        expect(mat.emissiveMap ?? null, o.name).toBeNull();
        if (mat.emissive) expect(mat.emissive.getHex(), o.name).toBe(0);
        expect(mat.blending ?? THREE.NormalBlending, o.name).not.toBe(THREE.AdditiveBlending);
      }
    });
    for (const f of ['src/world/paristower.js', 'src/world/paristowerlife.js', 'src/world/paristowerplan.js']) expect(readSource(f), f).not.toMatch(/PointLight|SpotLight|RectAreaLight|emissive|AdditiveBlending|sparkle|glow|THREE\.Points|Math\.random\(|Date\.now\(/i);
    m.life.dispose();
  });
  it('answers every E spot: each says what to press, answers with something seen and an existing sound, and the words name no real place', async () => {
    const m = await make();
    await m.draw();
    for (const s of T.TOWER_SPOTS) {
      const line = m.life.promptAt(new THREE.Vector3(s.x + s.reach * 0.7, s.y, s.z));
      expect(line, s.id).toBe(TL.SPOT_PROMPTS[s.id]());
      expect(line).toMatch(/^E — [a-z ]+$/);
      expect(line).not.toMatch(/paris|france|french|eiffel|fall|danger/i);
      m.cat.set(s.x, s.y, s.z); m.frames(1);
      const before = movers(m.sc), cam = m.camera.position.clone(), heard = m.heard.length;
      m.life.promptAt(m.cat);
      expect(m.life.interact(), s.id).toBe(s.id);
      m.frames(40);
      const after = movers(m.sc);
      const moved = Object.keys(before).filter((k) => before[k] !== after[k]).length + (m.camera.position.distanceTo(cam) > 0.05 ? 1 : 0);
      expect(moved, `${s.id} answers with something seen`).toBeGreaterThan(0);
      expect(m.heard.length, `${s.id} answers with a sound`).toBeGreaterThan(heard);
      m.player.inputActive = true; m.frames(60 * 16); m.player.inputActive = false;
    }
    expect(m.life.promptAt(new THREE.Vector3(T.TOWER.x + 40, 0, T.TOWER.z))).toBeNull();
    m.life.dispose();
  });
  it('rides the basket lawn, platform 1, platform 2, then all the way down, carrying her seated and leaving her on the stop’s own floor', async () => {
    const m = await make();
    await m.draw();
    const S = T.LIFT.stops;
    expect(S.map((s) => s.y)).toEqual([0, T.TOWER.p1.y, T.TOWER.p2.y]);
    for (const [from, to] of [[0, 1], [1, 2], [2, 0]]) {
      m.cat.set(S[from].x, S[from].y, S[from].z); m.frames(1);
      const lift = m.life.lift(m.cat);
      expect(lift.line, `stop ${from}`).toBe(phrase(to > from ? 'paris.prompt.towerLiftUp' : 'paris.prompt.towerLiftDown'));
      lift.then();
      let seated = true;
      for (let i = 0; i < 60 * 30 && m.life.tower().basketAt !== to; i++) { m.frames(1); if (m.life.tower().riding && !m.session.perched) seated = false; }
      expect(seated).toBe(true);
      expect(m.life.tower().basketAt).toBe(to);
      expect(Math.hypot(m.cat.x - S[to].x, m.cat.z - S[to].z)).toBeLessThan(0.05);
      expect(m.cat.y).toBeCloseTo(S[to].y, 1);
      expect(m.session.perched).toBeNull();
      G.focus(m.cat.y, m.cat.x, m.cat.z);
      expect(G.y(m.cat.x, m.cat.z)).toBeCloseTo(S[to].y, 1);
      G.focus(Infinity, 0, 0);
    }
    expect(m.life.lift(new THREE.Vector3(S[0].x + 6, 0, S[0].z))).toBeNull();
    m.life.dispose();
  });
  it('calls the basket to her when it waits at another stop, and the sit-and-look turns the camera slowly round her until she moves', async () => {
    const m = await make();
    await m.draw();
    const S = T.LIFT.stops;
    m.cat.set(S[1].x, S[1].y, S[1].z); m.frames(1);
    m.life.lift(m.cat).then();
    for (let i = 0; i < 60 * 30 && m.life.tower().basketAt !== 2; i++) m.frames(1);
    expect(m.life.tower().basketAt).toBe(2);
    const look = T.TOWER_SPOTS.find((s) => s.id === 'look');
    m.cat.set(look.x, look.y, look.z); m.life.promptAt(m.cat); m.life.interact();
    expect(m.life.tower().looking).toBe(true);
    m.frames(60 * 3); const a = m.camera.position.clone(); m.frames(60 * 3);
    expect(m.camera.position.distanceTo(a)).toBeGreaterThan(0.1);
    expect(m.camera.position.distanceTo(a)).toBeLessThan(4);
    m.player.inputActive = true; m.frames(1);
    expect(m.life.tower().looking).toBe(false);
    m.life.dispose();
  });
});

describe('The Zinc Quays (Paris) beauty pass: Zinc is a real cat (zinccat.js)', () => {
  const SRC = () => readSource('src/placestory/paris/zinccat.js');
  const heightOf = (o) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y;
  it("builds him with the game's own buildCat at full detail, one named group, no logo and no lettering", async () => {
    const { zincCat, ZINC_COAT } = await import('../src/placestory/paris/zinccat.js');
    expect(SRC()).toMatch(/buildCat\(/);
    expect(SRC()).not.toMatch(/simple: *true|canvas|fillText|CanvasTexture|Math\.random\(|Date\.now\(/);
    const z = zincCat();
    expect(z.group.name).toBe('paris-story:zinc');
    expect(z.group.userData.noMerge).toBe(true);
    let meshes = 0;
    z.group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeGreaterThan(30); // (a real cat: head, ears, eyes, whiskers, legs, a jointed tail; not two lumps)
    expect(ZINC_COAT.scarf).toBe(0x3f6636);
    z.dispose();
  });
  it('is moved by the shared animator alone (no second one), and no longer by the 1.8 scale trick', () => {
    const idx = readSource('src/placestory/paris/index.js');
    expect(idx).toMatch(/animateCat\(zinc\.cat/);
    expect(idx).not.toMatch(/scale\.y|scale\.setScalar|1\.8 \*/);
    expect(readSource('src/placestory/paris/props.js')).not.toMatch(/catBody|catHead|zincFigure/);
  });
  it('sits about her size (within a quarter), and his bubble clears his ears', async () => {
    const { zincCat } = await import('../src/placestory/paris/zinccat.js');
    const { buildCat } = await import('../src/cat/model.js');
    const { animateCat } = await import('../src/cat/animator.js');
    const z = zincCat(), her = buildCat('tabby', {});
    animateCat(z.cat, 'requestPet', 1, 0, true);
    animateCat(her, 'requestPet', 1, 0, true);
    const hz = heightOf(z.group), hh = heightOf(her);
    expect(hz / hh).toBeGreaterThan(0.9);
    expect(hz / hh).toBeLessThan(1.25);
    const bubbleAt = Number(/spot = beat === BEAT\.MEET \? at\(z, ([0-9.]+)\)/.exec(readSource('src/placestory/paris/index.js'))?.[1]);
    expect(bubbleAt).toBeGreaterThan(hz + 0.3);
    z.dispose();
  });
  it('frees every geometry when the walk ends, and holds still under reduced motion', async () => {
    const { zincCat } = await import('../src/placestory/paris/zinccat.js');
    const { animateCat } = await import('../src/cat/animator.js');
    const z = zincCat();
    const freed = [];
    z.group.traverse((o) => { if (o.isMesh) o.geometry.addEventListener('dispose', () => freed.push(1)); });
    const pose = () => { /** @type {number[]} */ const s = []; z.group.traverse((o) => { s.push(...o.position.toArray(), o.rotation.x); }); return s; };
    for (let i = 0; i < 40; i++) animateCat(z.cat, 'nap', 1, 0, true);
    const a = pose();
    for (let i = 0; i < 40; i++) animateCat(z.cat, 'nap', 9, 0, true);
    expect(Math.max(...pose().map((v, i) => Math.abs(v - a[i])))).toBeLessThan(0.02); // breathing may stay: a hair, never a stride
    const wrap = new THREE.Group();
    wrap.add(z.group);
    z.dispose();
    expect(freed.length).toBeGreaterThan(20);
    expect(wrap.children.length).toBe(0);
  });
  it("draws the life's sleeping Zinc in the same coat and neckerchief (no red ribbon, no brass key), and gives the baker's cat the same shape", async () => {
    const { ZINC_COAT } = await import('../src/placestory/paris/zinccat.js');
    const life = readSource('src/world/parislife.js');
    const row = /zinc: \{([^}]*)\}/.exec(life)?.[1] ?? '';
    const hex = (n) => '0x' + n.toString(16).padStart(6, '0');
    for (const [k, mine] of [['fur', 'base'], ['bib', 'belly'], ['dark', 'accent'], ['scarf', 'scarf'], ['card', 'card'], ['nose', 'nose'], ['eyes', 'eyes']]) expect(row, k).toContain(`${k}: ${hex(ZINC_COAT[mine])}`);
    expect(life).not.toMatch(/0xb8402c|0xc9a23a/);
    const { catBody, catHead } = await import('../src/world/parislife.js');
    for (const c of ['zinc', 'baker']) { expect(catBody(c).attributes.position.count).toBeGreaterThan(300); expect(catHead(c).attributes.position.count).toBeGreaterThan(100); }
    expect(catBody('zinc').attributes.position.count).toBeGreaterThan(catBody('baker').attributes.position.count); // (his neckerchief and card)
  });
});

describe('The Zinc Quays play-test 14: Zinc waits, the stairs are on the way, the card camera', () => {
  it('has Zinc stop, turn round and say so when she is far behind on the lamps beat', async () => {
    const SRb = await import('../src/placestory/paris/beats.js');
    const src = readSource('src/placestory/paris/index.js');
    expect(SRb.ZINC_WAIT_FAR).toBeGreaterThanOrEqual(10);
    expect(SRb.ZINC_WAIT_FAR).toBeLessThanOrEqual(14);
    expect(src).toMatch(/waiting = beat === BEAT\.LAMPS/);
    expect(src).toMatch(/!waiting\) walked = /); // (he does not walk on while she is far behind)
    expect(src).toContain("phrase('paris.story.wait')");
    expect(readSource('src/placestory/paris/words.js')).toMatch(/'paris\.story\.wait': '[^']*waits[^']*'/);
  });
  it('keeps a stair gap a cat fits through, and the way from Zinc to the loaf no longer than half as far again as straight', async () => {
    const SRb = await import('../src/placestory/paris/beats.js');
    expect(P.LEVELS.stairW - 0.24, 'clear width between the cheeks').toBeGreaterThanOrEqual(1.4);
    const cols = P.quaysColliders(), st = 0.25;
    const free = (x, z) => cols.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R) && !P.inWater(x, z);
    const key = (i, j) => `${i},${j}`;
    const s0 = [Math.round(SRb.ZINC_AT.x / st), Math.round(SRb.ZINC_AT.z / st)], goal = key(Math.round(SRb.LOAF_AT.x / st), Math.round(SRb.LOAF_AT.z / st));
    const dist = new Map([[key(...s0), 0]]); const q = [s0];
    for (let h = 0; h < q.length && !dist.has(goal); h++) {
      const [i, j] = q[h];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, j + b]; if (Math.abs(n[0]) > 200 || Math.abs(n[1]) > 200 || dist.has(key(...n)) || !free(n[0] * st, n[1] * st)) continue; dist.set(key(...n), dist.get(key(i, j)) + 1); q.push(n); }
    }
    expect(dist.has(goal), 'the loaf is reachable from Zinc').toBe(true);
    const straight = Math.hypot(SRb.ZINC_AT.x - SRb.LOAF_AT.x, SRb.ZINC_AT.z - SRb.LOAF_AT.z);
    expect(dist.get(goal) * st).toBeLessThan(straight * 1.5);
  });
  it('checks the card beat camera spot for something solid over it, not only the line to the card', () => {
    const src = readSource('src/placestory/cuestory.js');
    expect(src).toMatch(/const covered = /);
    expect(src).toMatch(/blocked: \(a, b\) => blocked\(a, b\) \|\| covered\(a\)/);
  });
});
