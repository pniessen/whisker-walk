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
import { PLAN as LIVELY } from '../src/world/lively/plans/canallock.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';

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
const withLively = [...solids, ...LIVELY.stacks.map((st) => stackPerch(st).collider), ...clusterColliders(LIVELY)]; // what the built place holds: the plan's solids, then the lively plan's stacks and its clusters' solid pieces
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
    expect(area.colliders).toEqual(withLively);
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
  it('has no story: no jobs, no map circle (the lively plan\'s finds, animals and perches only: test/lively.contract.test.js)', () => {
    expect(area.collectibles.map((c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id));
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length);
    expect(area.perches).toHaveLength(LIVELY.stacks.length);
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
  it('offers only errands that can be finished here (with the lively plan: finds, scenics, a yarn ball, boxes and friends; still no story)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(['collectible', 'critter', 'friend', 'hunt', 'mischief', 'photo', 'play', 'scenic', 'sits', 'treasure']);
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
    const row = JSON.parse(readFileSync(new URL('../features/worlds/canallock.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, map: null, region: null });
    expect(readSource('src/reservedplaces.js')).toMatch(/'canallock'/);
  });
  it('uses only its own names: no real canal, lock, boat, brand or place in the place\'s files', () => {
    const banned = /grand union|regent's|kennet|llangollen|monmouth|braunston|foxton|devizes|caen hill|thames/i;
    for (const f of ['canallockplan', 'canallockground', 'canallock', 'canallockbuild', 'canallockscenery', 'canallockkit', 'canallockstageb', 'canallockstages']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

// ---- Slice 2: the life (ambient animals and people; behind ?canallock=1; src/world/canallocklife.js, canallocklifepose.js) ----
import * as LP from '../src/world/canallocklifeplan.js';
import * as Q from '../src/world/canallocklifepose.js';

describe('Canal Lock: the life (slice 2)', () => {
  const run = (reducedMotion, cat, steps = 40) => {
    const s = new THREE.Scene(), life = build(s).life({ reducedMotion });
    const strip = (s) => JSON.stringify({ ...s, frames: 0 }), first = strip(life.state());
    for (let i = 0; i < steps; i++) life.update(0.1, i * 0.1, cat);
    const out = { first, last: strip(life.state()), state: life.state(), names: life.group.children.map((c) => c.name) };
    life.dispose();
    return out;
  };
  it('places six ducks, the heron, Tansy and the keeper in the world, on their plan, and disposes cleanly, twice', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = a.life({});
    expect(s.children.length).toBe(before + 2); // the life's group and the wild animals' one mesh (canallockwild.js)
    expect(life.group.children.map((c) => c.name).filter((n) => !n.startsWith('natureplant:'))).toEqual([...LP.DUCKS.map((_, i) => `canallock:duck:${i}`), 'canallock:heron', 'canallock:tansy', 'canallock:keeper']);
    expect(life.state().ducks).toHaveLength(LP.LIFE_COUNTS.ducks);
    expect(() => { life.update(0.016, 0, { x: -52, z: 28 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('is a pure function of the one clock: the same clock and cat give the same poses, and the heron and Tansy never leave their plan\'s ground', () => {
    const a = {}, b = {};
    expect(Q.duckPose(2, 31.7, undefined, a)).toEqual(Q.duckPose(2, 31.7, undefined, b));
    for (let T = 0; T < 200; T += 3.7) {
      for (let i = 0; i < LP.DUCKS.length; i++) {
        const p = Q.duckPose(i, T, undefined), pts = [LP.DUCKS[i].spot, ...LP.DUCKS[i].route];
        const x0 = Math.min(...pts.map((q) => q.x)), x1 = Math.max(...pts.map((q) => q.x)), z0 = Math.min(...pts.map((q) => q.z)), z1 = Math.max(...pts.map((q) => q.z));
        expect([i, p.x >= x0 - 1e-9 && p.x <= x1 + 1e-9 && p.z >= z0 - 1e-9 && p.z <= z1 + 1e-9]).toEqual([i, true]); // never off the route's own box: on dry bank
      }
      const t = Q.tansyPose(T, undefined), k = Q.keeperPose(T, undefined);
      expect(Number.isFinite(t.x + t.z + k.x + k.z)).toBe(true);
      expect(P.inWater(t.x, t.z) || P.inWater(k.x, k.z)).toBe(false);
    }
  });
  it('moves with the clock, and holds perfectly still under reduced motion', () => {
    const moving = run(false, undefined, 400), still = run(true, undefined, 400);
    expect(moving.last).not.toBe(moving.first);
    expect(still.last).toBe(still.first);
  });
  it('answers the cat gently, only within the radii: the heron freezes, Tansy lifts her tail, the keeper waves, a duck turns; far away they carry on', () => {
    const at = (p, d) => ({ x: p.x + d, z: p.z });
    expect(Q.heronPose(5, at(LP.HERON, 3)).freeze).toBeGreaterThan(0.4);
    expect(Q.heronPose(5, at(LP.HERON, 30)).freeze).toBe(0);
    const t = Q.tansyPose(5, at(Q.tansyPose(5, undefined), 2)), tf = Q.tansyPose(5, at(Q.tansyPose(5, undefined), 40));
    expect(t.tail).toBe(1); expect(t.moving).toBe(false); expect(tf.tail).toBeLessThan(1);
    const k = Q.keeperPose(5, at(Q.keeperPose(5, undefined), 3));
    expect(k.near).toBe(true); expect(k.wave).toBeGreaterThanOrEqual(0); expect(k.wave).toBeLessThanOrEqual(1);
    expect(Q.keeperPose(5, at(Q.keeperPose(5, undefined), 40)).wave).toBe(0);
    const d = Q.duckPose(0, 5, undefined), dn = Q.duckPose(0, 5, at(d, 2));
    expect(dn.near).toBe(true); expect(Q.duckPose(0, 5, at(d, 40)).near).toBe(false);
    const r = run(false, at(LP.HERON, 2), 5).state;
    expect(r.heron.freeze).toBeGreaterThan(0);
  });
  it('lights the sound spots by nearness (existing ambient layers only, no new sound files)', () => {
    const m = Q.soundMix(LP.SOUND_SPOTS[0]);
    expect(m).toHaveLength(LP.SOUND_SPOTS.length);
    expect(m[0]).toBe(1);
    expect(Q.soundMix({ x: 1000, z: 1000 }).every((v) => v === 0)).toBe(true);
    expect(Q.soundMix(undefined).every((v) => v === 0)).toBe(true);
    expect(readSource('src/audioambient.js')).toMatch(/areaKey === 'canallock'/);
  });
  it('keeps the life seeded, pure, lazy and wordless: no clock, no random, no words, no real names, no three in the pose file, not in the start-up chunk', () => {
    for (const f of ['canallocklife', 'canallocklifepose', 'canallocklifeplan']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/canallocklifepose.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/canallocklife.js')).not.toMatch(/innerHTML|fillText|speak|\bsay\(/);
    expect(readSource('src/world/canallock.js')).not.toMatch(/canallocklife/);
    expect(readSource('src/world/canallockstageb.js')).toMatch(/canallocklife\.js/);
  });
});

// ---- slice 3: the story (The Boat That Must Reach the Top, src/placestory/canallock/) --------------------------------------------------------------------------------------------------
const { storyRow } = await import('../src/placestory/hook.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { start: startStory } = await import('../src/placestory/canallock/index.js');
const SR = await import('../src/placestory/canallock/beats.js');
const { CANALLOCK_LINES } = await import('../src/placestory/canallock/words.js');
const { setCanallock } = await import('../src/canallockflag.js');

describe('Canal Lock: the story (The Boat That Must Reach the Top, slice 3)', () => {

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    setCanallock(true);
    const sc = new THREE.Scene();
    const a = build(sc);
    const life = a.life({ reducedMotion });
    const cat = new THREE.Object3D();
    const writes = [], said = [], items = new Map(), held = { id: null };
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'canallock', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
      walk: { audio: { chime() {}, findChime() {}, creak() {} } },
      ground: a.ground,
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
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    const rig = {
      a, sc, life, cat, writes, said, items, held, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => { cat.position.set(p.x, 0, p.z); frame(); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
      /** the whole story, by the player's own steps */
      play() {
        this.pick('crank'); this.at(SR.WINDLASS); this.press();
        this.at(SR.WINDLASS); this.press(); this.at(SR.BEAM); this.press(); this.frames(SR.RISE_S + 0.5);
        this.at(SR.TOP); this.frame();
        for (const l of SR.LANTERNS) { this.at(l); this.press(); }
        this.at(SR.BOWL); this.press(); this.frames(4);
      },
    };
    return rig;
  }

  it('is registered like the other walk-scoped stories, behind ?canallock=1, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(storyRow('canallock')).toBeTruthy();
    expect(STORY_PLACE_IDS).toContain('canallock');
    expect(Object.keys(cleanPlaceStories({ canallock: { step: 2, flags: 1 } }))).toEqual(['canallock']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/canallock/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/canallock/beats.js')).not.toMatch(/from 'three'/);
    setCanallock(false);
    expect(startStory({ place: 'canallock' })).toBeNull(); // (the switch is off: no story, nothing touched)
    setCanallock(null);
  });
  it('has every spot on dry ground she can walk to, clear of every collider', () => {
    const rig = storyRig();
    const spots = { crank: SR.CRANK, top: SR.TOP, bowl: SR.BOWL, ...Object.fromEntries(SR.LANTERNS.map((l, i) => [`lamp${i}`, l])) };
    const F = flood();
    for (const [name, p] of Object.entries({ ...spots, windlass: SR.WINDLASS, beam: SR.BEAM, gauge: SR.GAUGE })) expect(F.near(p.x, p.z, 1.5), `${name} is reached from the spawn`).toBe(true);
    for (const [name, p] of Object.entries(spots)) {
      expect(P.inWater(p.x, p.z), `${name} is dry`).toBe(false);
      expect(isWalkableAt(rig.a, p.x, p.z), `${name} is walkable`).toBe(true);
    }
    for (const [name, p] of Object.entries({ crank: SR.CRANK, top: SR.TOP, bowl: SR.BOWL, ...Object.fromEntries(SR.LANTERNS.map((l, i) => [`lamp${i}`, l])) })) {
      for (const c of rig.a.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${name} clear of a collider`).toBeGreaterThan(0.5);
    }
    for (const [name, p] of [['windlass', SR.WINDLASS], ['beam', SR.BEAM]]) { // (the posts are solid: she stands beside them, within the press reach)
      expect([0, 1, 2, 3, 4, 5, 6, 7].some((k) => isWalkableAt(rig.a, p.x + 1.2 * Math.cos(k * Math.PI / 4), p.z + 1.2 * Math.sin(k * Math.PI / 4))), `${name} has a free side`).toBe(true);
    }
    for (const p of [SR.WINDLASS, SR.BEAM]) expect(Math.hypot(p.x - SR.GAUGE.x, p.z - SR.GAUGE.z)).toBeGreaterThan(SR.POST_REACH);
    expect(Math.hypot(SR.WINDLASS.x - SR.BEAM.x, SR.WINDLASS.z - SR.BEAM.z)).toBeGreaterThan(SR.POST_REACH * 2); // (one press, one post)
  });
  it('plays whole, in the story\'s order, with no save write', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(CANALLOCK_LINES['canallock.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.CRANK);
    rig.at(SR.WINDLASS);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the crank comes first)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ fitted: true, wound: true, beamed: true, risen: true, topped: true, lit: [true, true, true], supper: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['crank', 'water', 'top', 'told'].map((k) => CANALLOCK_LINES[`canallock.story.${k}`])));
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    setCanallock(null);
  });
  it('says what to press at each thing, never before it is ready, and the beam answers "not yet" before the windlass is wound', () => {
    const rig = storyRig();
    rig.pick('crank'); rig.at(SR.WINDLASS);
    expect(rig.story.prompt(rig.cat.position)).toBe(CANALLOCK_LINES['canallock.prompt.fit']);
    rig.press();
    rig.at(SR.BEAM);
    expect(rig.press()).toBe(CANALLOCK_LINES['canallock.prompt.beam']);
    expect(rig.story.state.beamed).toBe(false);
    expect(rig.said.length).toBeGreaterThan(0);
    rig.at(SR.WINDLASS);
    expect(rig.story.prompt(rig.cat.position)).toBe(CANALLOCK_LINES['canallock.prompt.wind']);
    for (const [id, line] of Object.entries(CANALLOCK_LINES)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
    setCanallock(null);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the lanterns lit', () => {
    const rig = storyRig();
    rig.at(SR.CRANK);
    rig.frames(SR.NUDGE_S * 12, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    setCanallock(null);
  });
  it('gives the cue marks a goal at every beat, Tansy as the caller, and none once the lanterns glow', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SR.CRANK);
    rig.pick('crank');
    expect(rig.story.cue().goal).toEqual(SR.WINDLASS);
    rig.at(SR.WINDLASS); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.WINDLASS);
    rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.BEAM);
    expect(rig.story.cue().caller).toEqual(expect.objectContaining({ x: expect.any(Number), z: expect.any(Number) }));
    rig.at(SR.BEAM); rig.press(); rig.frames(SR.RISE_S + 0.5);
    expect(rig.story.cue().goal).toEqual(SR.TOP);
    rig.at(SR.TOP); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.LANTERNS[0]);
    for (const l of SR.LANTERNS) { rig.at(l); rig.press(); }
    expect(rig.story.cue().goal).toEqual(SR.BOWL);
    rig.at(SR.BOWL); rig.press(); rig.frames(1);
    expect(rig.story.cue()).toBeNull();
    setCanallock(null);
  });
  it('has every line in the phrase table (no series words, no foreign words) and disposes twice', async () => {
    const { phrase } = await import('../src/clanphrases.js');
    for (const id of Object.keys(CANALLOCK_LINES)) expect(phrase(id), id).toBe(CANALLOCK_LINES[id]);
    expect(Object.values(CANALLOCK_LINES).join(' ')).not.toMatch(/\b(clan|warrior|StarClan)\b/i);
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
    setCanallock(null);
  });
});

// ---- beauty pass: the ground texture (src/world/canallockdirtplan.js, canallockdirt.js): worn tracks, grass clumps (meadow and path edges), flints, willow leaves ----
import * as D from '../src/world/canallockdirtplan.js';
const DM = await import('../src/world/canallockdirt.js');

describe('Canal Lock: the ground texture (beauty pass)', () => {
  const high = D.dirtPlan('high'), low = D.dirtPlan('low'), lite = D.dirtPlan('lite');
  const upright = [...high.tufts, ...high.stones, ...high.leaves];
  const everything = [...upright, ...high.aprons, ...high.flecks, ...high.mud];
  it('is the same ground every time (a seeded stream, no clock, no random number, no THREE in the plan)', () => {
    expect(D.dirtPlan('high')).toEqual(high);
    expect(readSource('src/world/canallockdirtplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/canallockdirt.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps every piece inside the bounds, on dry level ground, off the water, the lock and the cottage', () => {
    for (const p of everything) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.inWater(p.x, p.z), `${p.x},${p.z}`).toBe(false);
      expect(p.x >= GR.BLOCK.minX && p.x <= GR.BLOCK.maxX && p.z >= GR.BLOCK.minZ && p.z <= GR.BLOCK.maxZ).toBe(false);
      expect(Math.hypot(p.x - P.COTTAGE.x, p.z - P.COTTAGE.z)).toBeGreaterThan(6);
    }
  });
  it('keeps what stands up (clumps, flints, leaves) off the paths and off every collider', () => {
    for (const p of upright) {
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z}`).toBeGreaterThan(0);
      for (const c of solids) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThanOrEqual(c.r + 0.1);
    }
  });
  it('lays nothing over the paths but their own tracks, and stands grass clumps along their edges (round two)', () => {
    expect(Object.keys(high).sort()).toEqual(['aprons', 'flecks', 'leaves', 'level', 'mud', 'stones', 'tufts']);
    expect(high.tufts.filter((t) => P.pathGap(t.x, t.z) < 0.9).length).toBeGreaterThan(60);
  });
  it('has counts under their caps and the triangles under 2,500; LOW draws about half, LITE none', () => {
    for (const [k, cap] of [['aprons', D.CAPS.apron], ['tufts', D.CAPS.tufts], ['stones', D.CAPS.stones], ['leaves', D.CAPS.leaves], ['flecks', D.CAPS.flecks], ['mud', D.CAPS.mud]]) expect(high[k].length, k).toBeLessThanOrEqual(cap);
    expect(D.planTriangles(high)).toBeLessThanOrEqual(2500);
    expect(D.planTriangles(high)).toBeGreaterThan(1500);
    expect(D.planTriangles(low)).toBeLessThanOrEqual(D.planTriangles(high) / 2 + 12);
    expect(D.planTriangles(lite)).toBe(0);
    expect(D.dirtLevel(null)).toBe('high');
    expect(D.dirtLevel({ name: 'low' })).toBe('low');
    expect(D.dirtLevel({ shadows: false })).toBe('low');
    expect(D.dirtLevel({ bare: true })).toBe('lite');
    expect(D.dirtLevel({ rung: 7 })).toBe('lite');
  });
  it('is two draw calls whose triangles match the plan, lying on the ground, and LITE adds nothing', () => {
    const geos = DM.dirtGeometries(high);
    expect(geos.flat.attributes.position.count / 3 + geos.blades.attributes.position.count / 3).toBe(D.planTriangles(high));
    const scene = new THREE.Scene();
    const meshes = DM.addGroundTexture(scene, 'high');
    expect(meshes.map((c) => c.name)).toEqual(['canallock:dirt', 'canallock:tufts']);
    for (const m of meshes) { expect(m.castShadow).toBe(false); expect(m.userData.noCast).toBe(true); }
    const pos = geos.flat.attributes.position;
    for (let i = 0; i < pos.count; i += 7) expect(Math.abs(pos.getY(i) - G.y(pos.getX(i), pos.getZ(i)))).toBeLessThan(0.45);
    const tris = (/** @type {THREE.Mesh[]} */ ms) => ms.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    const lowScene = new THREE.Scene();
    expect(tris(DM.addGroundTexture(lowScene, 'low'))).toBeLessThanOrEqual(tris(meshes) / 2 + 12);
    const sceneLite = new THREE.Scene();
    expect(DM.addGroundTexture(sceneLite, { bare: true })).toEqual([]);
    expect(DM.addGroundTexture(sceneLite, { rung: 7 })).toEqual([]);
    expect(sceneLite.children).toHaveLength(0);
  });
  it('is part of the built place (high), halves at LOW, is absent at LITE, and holds one still frame (nothing moves; the world never reads the clock)', () => {
    const named = (/** @type {any} */ quality) => { const s = new THREE.Scene(); build(s, { water: { quality } }); return ['canallock:dirt', 'canallock:tufts'].map((n) => /** @type {THREE.Mesh | undefined} */ (s.getObjectByName(n))); };
    const [dirt, tufts] = named('high');
    expect(dirt?.isMesh && tufts?.isMesh).toBe(true);
    const [lowDirt] = named('low');
    expect(lowDirt.geometry.attributes.position.count).toBeLessThan(dirt.geometry.attributes.position.count * 0.55);
    expect(named({ bare: true })).toEqual([undefined, undefined]);
    const a = Array.from(dirt.geometry.attributes.position.array).join();
    expect(Array.from(named('high')[0].geometry.attributes.position.array).join()).toBe(a);
  });
  it('paints the whole floor with the shared ground kit (round two): the lawn and the terrace grass wear the painted meadow, no new draw call, the same every build', async () => {
    const { paintCanalLockGround, CANALLOCK_GROUND_RECIPE } = await import('../src/world/canallockgroundkit.js');
    const painted = (/** @type {any} */ quality) => { const s = new THREE.Scene(); build(s, { water: { quality } }); const names = []; s.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && String(m.material.name).startsWith('natureground:')) names.push(m.name + '|' + m.material.name); }); return { s, names }; };
    const { names } = painted('high');
    expect(names.length).toBe(2); // the lawn and the terrace's grass: each has its own mesh already, so the kit adds none
    expect(names.every((n) => n.endsWith('natureground:meadow'))).toBe(true);
    expect(names.some((n) => n.startsWith('canallock:grass'))).toBe(true);
    expect(painted('high').names).toEqual(names);
    expect(painted({ bare: true }).names.length).toBe(2); // LITE: still the colours, the grain is off (the kit's tier)
    expect(paintCanalLockGround(new THREE.Scene(), 'high')).toEqual([]); // nothing to paint in an empty scene
    expect(CANALLOCK_GROUND_RECIPE.grain).toBeGreaterThan(0.4); // a medium grass grain
    expect(readSource('src/world/canallockgroundkit.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "rock and bark" (canallockwear.js): the weathering of the stone, brick, slate and willow bark. One more draw call, nothing solid, nothing moving.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: rock and bark (weathering)', async () => {
  const W = await import('../src/world/canallockwear.js');
  const K = await import('../src/world/hollowkit.js');
  const { canalLockMaterials } = await import('../src/world/canallockkit.js');
  const { ST: STAGE } = await import('../src/world/canallockstages.js');
  const LOW = { name: 'low', rung: 3, shadows: true }, LITE = { name: 'low', rung: 5, shadows: false };
  const wear = (/** @type {unknown} */ tier) => {
    const kit = K.createKit('canallock');
    const n = W.drawWear(kit, canalLockMaterials(), tier);
    const all = kit.meshes();
    return { n, count: all.length, mesh: all.find((m) => m.name === 'canallock:wear') };
  };
  const tris = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  it('draws the same stones every time (seeded, no random number), as one mesh', () => {
    const a = wear(null), b = wear(null);
    expect(a.mesh).toBeTruthy();
    expect(a.count).toBe(1); // one new draw call
    expect(Array.from(a.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.mesh.geometry.attributes.position.array));
    expect(Array.from(a.mesh.geometry.attributes.color.array)).toEqual(Array.from(b.mesh.geometry.attributes.color.array));
  });
  it('stays inside the place, on the surfaces it dresses (nothing floats away, nothing is solid or lit)', () => {
    const { mesh } = wear(null), p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i)).toBeGreaterThan(B.minX - 1); expect(p.getX(i)).toBeLessThan(B.maxX + 1);
      expect(p.getZ(i)).toBeGreaterThan(B.minZ - 1); expect(p.getZ(i)).toBeLessThan(B.maxZ + 1);
      expect(p.getY(i)).toBeGreaterThan(-0.2); expect(p.getY(i)).toBeLessThan(8);
    }
    expect(mesh.castShadow).toBe(false); // it lies flat on walls that already cast
    expect(/** @type {any} */ (mesh).isLight).toBeUndefined();
    expect(STAGE.b.colliders()).toEqual([]); // no new collider
  });
  it('keeps to the triangle cap, LOW at most half, LITE none, and reduced motion is the same still picture', () => {
    const hi = wear(null), lo = wear(LOW), lite = wear(LITE);
    expect(tris(hi.mesh)).toBeGreaterThan(1800);
    expect(tris(hi.mesh)).toBeLessThanOrEqual(2500);
    expect(tris(lo.mesh)).toBeLessThanOrEqual(tris(hi.mesh) / 2);
    expect(tris(lo.mesh)).toBeGreaterThan(0);
    expect(lite.mesh).toBeUndefined(); expect(lite.n).toBe(0);
    expect(W.wearAmount({ name: 'high', rung: 0, shadows: true })).toBe(1);
    expect(W.wearAmount('low')).toBe(0.5);
    expect(typeof (/** @type {any} */ (hi.mesh).update)).toBe('undefined'); // nothing in it moves, so reduced motion holds the same frame
    expect(readSource('src/world/canallockwear.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('is in the built place as one more mesh, and the walk is as before (the same colliders)', () => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    expect(scene.children.filter((o) => o.name === 'canallock:wear')).toHaveLength(1);
    const low = new THREE.Scene();
    build(low, { water: { quality: LOW } });
    expect(low.children.filter((o) => o.name === 'canallock:wear')).toHaveLength(1);
    const lite = new THREE.Scene();
    build(lite, { water: { quality: LITE } });
    expect(lite.children.filter((o) => o.name === 'canallock:wear')).toHaveLength(0);
    expect(area.colliders).toEqual(withLively);
  });
});

// Beauty pass "big plants" (canallockplants.js): the sixteen willows nearest the paths wear the nature kit's trees (two instanced draws, drawn with the place); the rest keep their simple crowns. Round 2: the trees that
// stand on the line of sight to the brick cottage are grown smaller, and every tree keeps a crown on every setting (the ones the kit drops on LOW keep their old crown).
describe('Canal Lock: big plants (the nature kit\'s willows and alders)', async () => {
  const T = await import('../src/world/canallockplants.js');
  const { ST: STAGE } = await import('../src/world/canallockstages.js');
  /** One place at a time: building another replaces the trees of the one before (they are the world's, not the scene's). */
  const drawn = (/** @type {string} */ quality) => {
    const scene = new THREE.Scene(), area = build(scene, { water: { quality } });
    /** @type {any[]} */ const kit = [];
    scene.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:crown-')) kit.push(o); });
    return { scene, area, kit };
  };
  const tri = (/** @type {any[]} */ kit) => kit.reduce((n, m) => n + m.count * ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3), 0);
  const oldCrownTris = (/** @type {THREE.Scene} */ scene) => /** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:crown')).geometry.attributes.position.count / 3;
  it('picks the same trees every time, inside the place, off every path, each one of the plan\'s own willows', () => {
    const a = T.heroTrees();
    expect(T.heroTrees()).toEqual(a);
    expect(a).toHaveLength(16);
    const all = new Set(P.willows().map((w) => `${w.x},${w.z}`));
    for (const h of a) {
      expect(all.has(`${h.x},${h.z}`)).toBe(true);
      expect(inside(h.x, h.z)).toBe(true);
      expect(P.pathGap(h.x, h.z)).toBeGreaterThan(1);
      expect(P.inWater(h.x, h.z)).toBe(false);
    }
    expect(a.filter((h) => h.kind === 'broadleaf').length).toBe(3);
    expect(new Set(a.map((h) => h.s)).size).toBeGreaterThan(8); // many sizes, never copies
  });
  it('is two instanced draws, under the triangle cap, LOW at most half (the dropped ones keep their old crowns), LITE none', () => {
    const hi = drawn('high'), lo = drawn('low'), lite = drawn('lite');
    expect(hi.kit).toHaveLength(2);
    expect(tri(hi.kit)).toBeGreaterThan(8000);
    expect(tri(hi.kit)).toBeLessThan(11000); // the old crowns and fronds they replace were about 5,300 of these
    expect(tri(lo.kit)).toBeLessThanOrEqual(tri(hi.kit) / 2 + 1);
    expect(tri(lo.kit)).toBeGreaterThan(0);
    expect(tri(lite.kit)).toBe(0);
    expect(oldCrownTris(lo.scene)).toBeGreaterThan(oldCrownTris(hi.scene)); // no tree stands bare: what the kit drops keeps its crown
    expect(oldCrownTris(lite.scene)).toBeGreaterThan(oldCrownTris(lo.scene));
  });
  it('gives each willow exactly one crown, the old one or the kit\'s, on every setting', () => {
    const perOld = oldCrownTris(drawn('lite').scene) / P.willows().length; // one old crown is the same size on every willow
    for (const quality of ['high', 'low', 'lite']) {
      const { scene, kit } = drawn(quality);
      expect(Math.round(oldCrownTris(scene) / perOld) + kit.reduce((n, m) => n + m.count, 0)).toBe(P.willows().length);
    }
  });
  it('grows the trees that stand between the towpath and the brick cottage smaller, so the house shows', () => {
    const near = T.heroTrees().filter((h) => T.hidesHouse(h));
    expect(near.length).toBeGreaterThan(0);
    expect(near.length).toBeLessThan(6);
    for (const h of near) expect(h.kind).toBe('willow'); // an alder's trunk would stand out of its small crown
    expect(T.SHRUNK).toBeLessThan(0.8);
    expect(T.SHRUNK).toBeGreaterThan(0.55); // not so small that the old trunk stands out of the top
  });
  it('moves with the walk\'s clock, holds one still frame under reduced motion, and adds no collider', () => {
    const uni = (/** @type {{ scene: THREE.Scene }} */ w) => { /** @type {any} */ let m; w.scene.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:crown-') && !m) m = o; }); return m.material.userData.plantUniforms; };
    const live = drawn('high'), l = live.area.life({ reducedMotion: false });
    l.update(0.1, 2, { x: 0, z: 4 }); l.update(0.1, 9, { x: 1, z: 4 });
    expect(uni(live).uTime.value).toBe(9);
    l.dispose();
    const held = drawn('high'), h = held.area.life({ reducedMotion: true }); // the life holds them still
    h.update(0.1, 2, { x: 0, z: 4 });
    const still = uni(held).uTime.value;
    h.update(0.1, 9, { x: 1, z: 4 });
    expect(uni(held).uTime.value).toBe(still);
    expect(STAGE.b.colliders()).toEqual([]);
    expect(readSource('src/world/canallockplants.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
    h.dispose();
  });
  it('leaves their trunks to the scenery (the bark wear is on them) and only their old crowns out', () => {
    const { scene } = drawn('high');
    const heroes = T.heroTrees().length, others = P.willows().length - heroes;
    expect(oldCrownTris(scene)).toBeGreaterThan(others * 100); // the far willows keep theirs
    expect(oldCrownTris(scene)).toBeLessThan(P.willows().length * 3 * 80); // and the heroes' are gone
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "first view" (canallockfirst.js): the hay meadow over the arrival lawn. One new draw call (its own mesh, canallock:meadow), nothing solid, nothing moving.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: first view (the arrival meadow)', async () => {
  const F = await import('../src/world/canallockfirst.js');
  const LOW = { name: 'low', rung: 3, shadows: true }, LITE = { name: 'low', rung: 5, shadows: false };
  const make = (/** @type {unknown} */ tier) => {
    /** @type {THREE.BufferGeometry[]} */ const got = [];
    const n = F.drawFirstView(/** @type {any} */ ({ put: (/** @type {string} */ k, /** @type {unknown} */ _m, /** @type {THREE.BufferGeometry} */ g) => { expect(k).toBe('meadow'); got.push(g); } }), /** @type {any} */ ({ paint: null }), tier);
    return { n, got };
  };
  it('lays the same meadow every time (seeded, no random number, no clock)', () => {
    const a = make(null), b = make(null);
    expect(a.got).toHaveLength(1);
    expect(Array.from(a.got[0].attributes.position.array)).toEqual(Array.from(b.got[0].attributes.position.array));
    expect(Array.from(a.got[0].attributes.color.array)).toEqual(Array.from(b.got[0].attributes.color.array));
    expect(readSource('src/world/canallockfirst.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('stays in its zone, off the paths, the water and the spawn, and the willows keep their ground', () => {
    const p = make(null).got[0].attributes.position, Z = F.FIRST_ZONE;
    for (let i = 0; i < p.count; i += 3) { // a triangle's first corner is its foot or its middle: inside the zone (plus a metre of lean)
      expect(p.getX(i)).toBeGreaterThan(Z.minX - 1); expect(p.getX(i)).toBeLessThan(Z.maxX + 1);
      expect(p.getZ(i)).toBeGreaterThan(Z.minZ - 1); expect(p.getZ(i)).toBeLessThan(Z.maxZ + 1);
      expect(p.getY(i)).toBeGreaterThan(-0.1); expect(p.getY(i)).toBeLessThan(1.6);
    }
    expect(F.firstRoom(-52, 20)).toBe(false); // the meadow path
    expect(F.firstRoom(-52, 28)).toBe(false); // the spawn
    expect(F.firstRoom(-45, 5)).toBe(false); // the towpath and the water
    expect(F.firstRoom(-45, 20)).toBe(true);
    expect(F.firstRoom(0, 0)).toBe(false); // outside the zone
  });
  it('keeps to the triangle cap, LOW at most half, LITE none, and reduced motion is the same still picture', () => {
    const hi = make(null), lo = make(LOW), lite = make(LITE);
    expect(hi.n).toBeGreaterThan(900);
    expect(hi.n).toBeLessThanOrEqual(1500);
    expect(lo.n).toBeLessThanOrEqual(hi.n / 2 + 1);
    expect(lo.n).toBeGreaterThan(0);
    expect(lite.n).toBe(0); expect(lite.got).toHaveLength(0);
    expect(F.firstAmount('low')).toBe(0.5);
    expect(F.firstTriangles(null)).toBe(hi.n);
  });
  it('is in the built place with no new mesh and no new collider', () => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    expect(scene.children.filter((o) => o.name === 'canallock:meadow')).toHaveLength(1);
    expect(area.colliders).toEqual(withLively);
    const lite = new THREE.Scene();
    build(lite, { water: { quality: LITE } });
    expect(lite.children.filter((o) => o.name === 'canallock:meadow')).toHaveLength(0);
    expect(/** @type {THREE.Mesh} */ (scene.children.find((o) => o.name === 'canallock:meadow')).geometry.attributes.position.count / 3).toBe(F.firstTriangles(null));
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "landmark and walls" (canallocklandmark.js): the cottage's joinery and eaves, the lock gates, coping and pilasters, the boats' bands, the footbridge planks, the shed's battens.
// One more draw call, flat quads and plain boxes, nothing solid, nothing moving.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: landmark and walls', async () => {
  const LM = await import('../src/world/canallocklandmark.js');
  const K = await import('../src/world/hollowkit.js');
  const { canalLockMaterials } = await import('../src/world/canallockkit.js');
  const { ST: STAGE } = await import('../src/world/canallockstages.js');
  const LOW = { name: 'low', rung: 3, shadows: true }, LITE = { name: 'low', rung: 5, shadows: false };
  const mk = (/** @type {unknown} */ tier) => {
    const kit = K.createKit('canallock');
    const n = LM.drawLandmark(kit, canalLockMaterials(), tier);
    const all = kit.meshes();
    return { n, count: all.length, mesh: all.find((m) => m.name === 'canallock:landmark') };
  };
  const tris = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  it('draws the same pieces every time (seeded, no random number, no clock), as one mesh', () => {
    const a = mk(null), b = mk(null);
    expect(a.mesh).toBeTruthy();
    expect(a.count).toBe(1); // one new draw call
    expect(Array.from(a.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.mesh.geometry.attributes.position.array));
    expect(Array.from(a.mesh.geometry.attributes.color.array)).toEqual(Array.from(b.mesh.geometry.attributes.color.array));
    expect(readSource('src/world/canallocklandmark.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('stays inside the place, off the towpath and the meadow path, nothing lit or casting, no new collider', () => {
    const { mesh } = mk(null), p = mesh.geometry.attributes.position;
    const onPath = (/** @type {number} */ x, /** @type {number} */ z) => P.PATHS.slice(0, 2).some((g) => g.segs.some(([ax, az, bx, bz]) => {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < g.w / 2;
    }));
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i)).toBeGreaterThan(B.minX); expect(p.getX(i)).toBeLessThan(B.maxX);
      expect(p.getZ(i)).toBeGreaterThan(B.minZ); expect(p.getZ(i)).toBeLessThan(B.maxZ);
      expect(p.getY(i)).toBeGreaterThan(-0.7); expect(p.getY(i)).toBeLessThan(12); // the cottage stands on the terrace
      if (p.getY(i) > 0.05 && p.getY(i) < 0.5) expect(onPath(p.getX(i), p.getZ(i))).toBe(false);
    }
    expect(mesh.castShadow).toBe(false);
    expect(/** @type {any} */ (mesh).isLight).toBeUndefined();
    expect(STAGE.b.colliders()).toEqual([]);
  });
  it('keeps to its 1,500 net triangles, LOW at most half, LITE none, and reduced motion is the same still picture', () => {
    const hi = mk(null), lo = mk(LOW), lite = mk(LITE);
    expect(tris(hi.mesh)).toBeGreaterThan(1000);
    expect(tris(hi.mesh)).toBeLessThanOrEqual(1500);
    expect(tris(lo.mesh)).toBeLessThanOrEqual(tris(hi.mesh) / 2);
    expect(tris(lo.mesh)).toBeGreaterThan(0);
    expect(LM.landmarkTriangles(null)).toBe(tris(hi.mesh));
    expect(lite.mesh).toBeUndefined(); expect(lite.n).toBe(0);
    expect(typeof (/** @type {any} */ (hi.mesh).update)).toBe('undefined'); // nothing moves
  });
  it('is in the built place as one more mesh on HIGH and LOW, none on LITE, and the walk is as before', () => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    expect(scene.children.filter((o) => o.name === 'canallock:landmark')).toHaveLength(1);
    const low = new THREE.Scene(); build(low, { water: { quality: LOW } });
    expect(low.children.filter((o) => o.name === 'canallock:landmark')).toHaveLength(1);
    const lite = new THREE.Scene(); build(lite, { water: { quality: LITE } });
    expect(lite.children.filter((o) => o.name === 'canallock:landmark')).toHaveLength(0);
    expect(area.colliders).toEqual(withLively);
  });
});

describe('Canal Lock: wind and motion', async () => {
  const WI = await import('../src/world/canallockwind.js');
  const K = await import('../src/world/hollowkit.js');
  const { ST: STAGE } = await import('../src/world/canallockstages.js');
  const { WIND_DIR } = await import('../src/render/grass.js');
  /** One place and its life at a time (the reeds and the leaves are the world's, not the scene's). */
  const alive = (/** @type {string} */ quality, reducedMotion = false) => {
    const scene = new THREE.Scene();
    build(scene, { water: { quality } });
    const life = STAGE.b.life({ scene, reducedMotion, tier: quality });
    /** @type {any[]} */ const reeds = [], leaves = [];
    scene.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:reeds')) reeds.push(o); if (o.isInstancedMesh && o.name === 'natureplant:leaves') leaves.push(o); });
    return { scene, life, reeds, leaves };
  };
  const tri = (/** @type {any[]} */ list) => list.reduce((n, m) => n + m.count * (m.geometry.attributes.position.count / 3), 0);
  const cloth = () => { const kit = K.createKit('t'); WI.drawCloth(kit, { paint: /** @type {any} */ (null) }); return kit.meshes().map((m) => m.geometry); };

  it('is seeded: the same reeds, leaves and cloth every time, and no random number or clock of its own', () => {
    expect(WI.heroReeds()).toEqual(WI.heroReeds());
    expect(WI.leafSpots()).toEqual(WI.leafSpots());
    const a = cloth()[0], b = cloth()[0];
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(readSource('src/world/canallockwind.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('an old reed head moves exactly as its stalk top does (no shearing off)', () => {
    /** @type {Record<string, THREE.BufferGeometry>} */ const got = {};
    const wk = WI.windKit(/** @type {any} */ ({ put: (/** @type {string} */ key, /** @type {any} */ _m, /** @type {THREE.BufferGeometry} */ geo) => { got[key] = geo; } }));
    wk.put('reed', /** @type {any} */ (null), new THREE.BoxGeometry(0.05, 1.2, 0.05).translate(0, 0.6, 0), undefined);
    wk.put('reedhead', /** @type {any} */ (null), new THREE.BoxGeometry(0.09, 0.28, 0.09).translate(0, 1.18, 0), undefined);
    const w = (/** @type {THREE.BufferGeometry} */ g) => Array.from(g.attributes.uv.array).filter((_, i) => i % 2 === 0);
    const stalkTop = Math.max(...w(got.reed));
    for (const v of w(got.reedhead)) expect(v).toBeCloseTo(stalkTop, 6);
  });
  it('stands inside the place, off the paths and the colliders', () => {
    const all = new Set(P.reeds().map((r) => `${r.x},${r.z}`));
    for (const r of WI.heroReeds()) { expect(all.has(`${r.x},${r.z}`)).toBe(true); expect(P.pathGap(r.x, r.z)).toBeGreaterThanOrEqual(0.5); }
    const L = WI.LINE;
    for (const x of [L.x0, L.x1]) { // the two posts of the washing line: inside the bounds, clear of every path and of the cottage's colliders
      expect(x).toBeGreaterThan(B.minX); expect(x).toBeLessThan(B.maxX - 0.5);
      expect(P.pathGap(x, L.z)).toBeGreaterThan(1);
      for (const c of P.canalLockColliders()) expect(Math.hypot(x - c.x, L.z - c.z)).toBeGreaterThan(c.r + 0.3);
    }
    for (const g of cloth()) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { expect(p.getX(i)).toBeGreaterThan(B.minX); expect(p.getX(i)).toBeLessThan(B.maxX); expect(p.getZ(i)).toBeGreaterThan(B.minZ); expect(p.getZ(i)).toBeLessThan(B.maxZ); }
    }
    for (const s of WI.leafSpots()) { expect(s.x).toBeGreaterThan(B.minX); expect(s.x).toBeLessThan(B.maxX); expect(s.z).toBeGreaterThan(B.minZ); expect(s.z).toBeLessThan(B.maxZ); expect(s.y - G.y(s.x, s.z)).toBeGreaterThan(1.5); expect(s.size).toBeGreaterThanOrEqual(0.12); expect(s.size).toBeLessThanOrEqual(0.15); }
  });
  it('keeps to its counts: two new draws (the reeds, the leaves), cloth in an existing mesh, no collider or light, LOW at most half, LITE none', () => {
    const hi = alive('high'), reedsHi = tri(hi.reeds), leavesHi = WI.leafTriangles();
    expect(hi.reeds).toHaveLength(1); expect(hi.leaves).toHaveLength(1);
    expect(reedsHi).toBeGreaterThan(300); expect(reedsHi).toBeLessThanOrEqual(1400);
    expect(leavesHi).toBe(WI.LEAF_COUNT * 8); expect(leavesHi).toBeLessThanOrEqual(160);
    expect(cloth()).toHaveLength(1); // the 'hedge' bucket: no mesh of its own
    expect(cloth()[0].attributes.position.count / 3).toBeLessThanOrEqual(200);
    expect(STAGE.b.colliders()).toEqual([]);
    expect(/** @type {any} */ (hi.leaves[0]).isLight).toBeUndefined(); expect(hi.leaves[0].castShadow).toBe(false);
    hi.life.dispose();
    const lo = alive('low');
    expect(tri(lo.reeds)).toBeGreaterThan(0); expect(tri(lo.reeds)).toBeLessThanOrEqual(reedsHi / 2);
    expect(WI.leafTriangles()).toBeGreaterThan(0); expect(WI.leafTriangles()).toBeLessThanOrEqual(leavesHi / 2);
    lo.life.dispose();
    const lite = alive('lite');
    expect(lite.reeds).toHaveLength(0); expect(lite.leaves).toHaveLength(0); expect(WI.leafTriangles()).toBe(0);
    lite.life.dispose();
  });
  it('never leaves a hole: the clumps the kit does not draw keep their old stems, on every setting', () => {
    for (const q of ['high', 'low', 'lite']) {
      const scene = new THREE.Scene();
      build(scene, { water: { quality: q } });
      const stems = /** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:reed')).geometry.attributes.position.count / 3;
      let kit = 0;
      scene.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:reeds')) kit += o.count; });
      expect(Math.round(stems / 60) + kit).toBe(P.reeds().length); // the 'reed' mesh holds five stems a clump, five boxes of 12 triangles
    }
  });
  it('holds one steady frame under reduced motion: no drifting leaf, the reeds do not move with the clock', () => {
    const a = alive('high', true);
    expect(a.leaves).toHaveLength(0); expect(WI.leafTriangles()).toBe(0);
    const at = () => a.reeds.map((m) => Array.from(m.instanceMatrix.array.slice(0, 32)).join());
    const before = at();
    a.life.update(0.1, 3, { x: -52, z: 28 }); a.life.update(0.1, 11, { x: -52, z: 28 });
    expect(at()).toEqual(before);
    a.life.dispose();
  });
  it('moves with the clock when it may: the breeze, the boats and the cloth ride on one wind material, driven by the walk\'s time', () => {
    const scene = new THREE.Scene();
    build(scene, {});
    const wind = ['hedge', 'crown', 'whips', 'boat', 'reed'].map((k) => /** @type {THREE.Mesh} */ (scene.getObjectByName(`canallock:${k}`)));
    for (const m of wind) { expect(m).toBeTruthy(); expect(m.material).toBe(wind[0].material); }
    expect(/** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:stone')).material).not.toBe(wind[0].material); // the stone and the walls stand still
    const hedge = /** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:hedge')).geometry.attributes.uv;
    let max = 0;
    for (let i = 0; i < hedge.count; i++) max = Math.max(max, hedge.getX(i));
    expect(max).toBeGreaterThan(0); expect(max).toBeLessThanOrEqual(0.2); // a small push at the top of a bush: roots stay put
    expect(Math.hypot(WIND_DIR[0], WIND_DIR[1])).toBeCloseTo(1, 5);
    expect(() => WI.tickWind(12.5, { x: -52, z: 28 })).not.toThrow();
  });
});


// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "light and color" (canallocklight.js, canallocklawn.js): sunlit patches on the meadow, warm and cool baked into the drawn pieces, soft pools of shade. One more draw call, nothing solid, nothing moving.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: light and color', async () => {
  const L = await import('../src/world/canallocklight.js');
  const { lawnLight } = await import('../src/world/canallocklawn.js');
  const LOW = { name: 'low', rung: 3, shadows: true }, LITE = { name: 'low', rung: 5, shadows: false };
  const shade = (/** @type {unknown} */ tier) => {
    const scene = new THREE.Scene();
    const n = L.drawShade(scene, tier);
    return { n, scene, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('canallock:shade')) };
  };
  it('draws the same pools every time (seeded, no random number, no clock), as one mesh', () => {
    const a = shade(null), b = shade(null);
    expect(a.mesh).toBeTruthy();
    expect(a.scene.children).toHaveLength(1); // one new draw call
    expect(Array.from(a.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.mesh.geometry.attributes.position.array));
    expect(lawnLight(3, 4, [1, 1, 1], [0, 0, 0])).toEqual(lawnLight(3, 4, [1, 1, 1], [0, 0, 0]));
    const src = readSource('src/world/canallocklight.js') + readSource('src/world/canallocklawn.js');
    expect(src).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('keeps every pool inside the place, on the ground, with no collider and no light', () => {
    const { mesh } = shade(null), p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i)).toBeGreaterThan(B.minX - 1); expect(p.getX(i)).toBeLessThan(B.maxX + 1);
      expect(p.getZ(i)).toBeGreaterThan(B.minZ - 1); expect(p.getZ(i)).toBeLessThan(B.maxZ + 1);
      expect(Math.abs(p.getY(i) - GR.CANALLOCK_GROUND.y(p.getX(i), p.getZ(i)) - 0.04)).toBeLessThan(1e-3); // lifted a hair over the ground, never floating
    }
    for (const t of P.willows()) expect(P.onPath(t.x, t.z)).toBe(false); // each pool's middle (its tree) is off the paths
    expect(mesh.castShadow).toBe(false);
    expect(/** @type {any} */ (mesh).isLight).toBeUndefined();
    expect(GR.canalLockSolids()).toEqual(solids); // no new collider
  });
  it('stays under 500 triangles, LOW at most half, LITE none, and reduced motion is the same still picture', () => {
    const hi = shade(null), lo = shade(LOW), lite = shade(LITE);
    expect(hi.n).toBeGreaterThan(300);
    expect(hi.n).toBeLessThanOrEqual(500);
    expect(lo.n).toBeLessThanOrEqual(hi.n / 2);
    expect(lo.n).toBeGreaterThan(0);
    expect(lite.mesh).toBeUndefined(); expect(lite.n).toBe(0);
    expect(typeof (/** @type {any} */ (hi.mesh).update)).toBe('undefined'); // nothing in it moves
    expect(/** @type {THREE.MeshBasicMaterial} */ (hi.mesh.material).blending).toBe(THREE.NormalBlending); // soft alpha, no big see-through layer
  });
  it('makes every pool round (12 sides) and faint (never more than half opaque), clear at the rim', () => {
    const c = shade(null).mesh.geometry.attributes.color;
    expect(c.itemSize).toBe(4);
    let max = 0; for (let i = 0; i < c.count; i++) max = Math.max(max, c.getW(i));
    expect(max).toBeLessThanOrEqual(0.5);
    expect(readSource('src/world/canallocklight.js')).toMatch(/i < 12; i\+\+/);
  });
  it('is in the built place as one more mesh (none on LITE), bakes warm and cool into the pieces, and keeps the walk as before', () => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    expect(scene.children.filter((o) => o.name === 'canallock:shade')).toHaveLength(1);
    const lite = new THREE.Scene();
    build(lite, { water: { quality: LITE } });
    expect(lite.children.filter((o) => o.name === 'canallock:shade')).toHaveLength(0);
    const low = new THREE.Scene();
    build(low, { water: { quality: LOW } });
    expect(low.children.filter((o) => o.name === 'canallock:shade')).toHaveLength(1);
    const stone = /** @type {THREE.Mesh} */ (scene.getObjectByName('canallock:stone')), n = stone.geometry.attributes.normal, col = stone.geometry.attributes.color;
    let lit = 0, dark = 0; // a face toward the sun is warmer (red over blue) than one turned away
    for (let i = 0; i < n.count; i++) { const k = n.getX(i) * -0.79 + n.getZ(i) * -0.53, warm = col.getX(i) / col.getZ(i); if (k > 0.7) lit = Math.max(lit, warm); if (k < -0.7) dark = Math.max(dark, warm); }
    expect(lit).toBeGreaterThan(dark);
    expect(area.colliders).toEqual(withLively);  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "nature corners" (canallockcorners.js): a fallen willow log with bracket fungi, a mossy stump, a fairy ring round a fallen stone. One merged mesh of its own (canallock:corners) plus the kit's ferns (one
// instanced draw), no collider, nothing solid. Seeded; the ferns breathe on the walk's clock and hold one still frame under reduced motion; LOW at most half; LITE none.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: nature corners (log, stump, fairy ring)', async () => {
  const C = await import('../src/world/canallockcorners.js');
  const { ST: STAGE } = await import('../src/world/canallockstages.js');
  const LOW = { name: 'low', rung: 3, shadows: true }, LITE = { name: 'low', rung: 5, shadows: false };
  const make = (/** @type {unknown} */ tier) => {
    /** @type {THREE.BufferGeometry[]} */ const got = [];
    const n = C.drawCorners(/** @type {any} */ ({ put: (/** @type {string} */ k, /** @type {unknown} */ _m, /** @type {THREE.BufferGeometry} */ g) => { expect(k).toBe('corners'); got.push(g); } }), /** @type {any} */ ({ paint: null }), tier);
    return { n, got };
  };
  const ferns = (/** @type {THREE.Scene} */ scene) => /** @type {any[]} */ (scene.children.filter((o) => o.name === 'natureplant:fern'));
  it('lays the same corners every time (seeded, no random number, no clock)', () => {
    const a = make(null), b = make(null);
    expect(a.got).toHaveLength(1);
    expect(Array.from(a.got[0].attributes.position.array)).toEqual(Array.from(b.got[0].attributes.position.array));
    expect(Array.from(a.got[0].attributes.color.array)).toEqual(Array.from(b.got[0].attributes.color.array));
    expect(C.fernPlacements()).toEqual(C.fernPlacements());
    expect(readSource('src/world/canallockcorners.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('stands 1.5 to 3 m beside the way, clear of every path, the water, the spawn, the willows and every collider', () => {
    const solids = GR.canalLockSolids();
    for (const c of C.CORNERS) {
      expect(P.pathGap(c.x, c.z)).toBeGreaterThan(1.2); expect(P.pathGap(c.x, c.z)).toBeLessThan(3.2);
      expect(P.inWater(c.x, c.z)).toBe(false);
      expect(Math.hypot(c.x - P.CANALLOCK_SPAWN.x, c.z - P.CANALLOCK_SPAWN.z)).toBeGreaterThan(4);
      for (const t of P.willows()) expect(Math.hypot(c.x - t.x, c.z - t.z)).toBeGreaterThan(0.7 * t.s + c.r);
      for (const s of solids) expect(Math.hypot(c.x - s.x, c.z - s.z)).toBeGreaterThan(s.r + c.r);
    }
    for (const f of C.fernPlacements()) { expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.8); expect(P.inWater(f.x, f.z)).toBe(false); expect(inside(f.x, f.z)).toBe(true); }
    const p = make(null).got[0].attributes.position;
    for (let i = 0; i < p.count; i++) { // every vertex is at a corner, near the ground: nothing hovers, nothing strays onto a path
      expect(P.pathGap(p.getX(i), p.getZ(i))).toBeGreaterThan(0.5);
      expect(p.getY(i)).toBeGreaterThan(-0.35); expect(p.getY(i)).toBeLessThan(1.0);
      expect(C.CORNERS.some((c) => Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z) < 2.2)).toBe(true);
    }
  });
  it('keeps to the triangle cap (geometry and ferns together), LOW at most half, LITE none', () => {
    const scene = new THREE.Scene(), lowScene = new THREE.Scene(), liteScene = new THREE.Scene();
    const hi = make(null), lo = make(LOW), lite = make(LITE);
    C.drawCornerFerns(scene, null); const hiFern = C.fernTriangles();
    C.drawCornerFerns(lowScene, LOW); const loFern = C.fernTriangles();
    C.drawCornerFerns(liteScene, LITE); const liteFern = C.fernTriangles();
    expect(hi.n).toBeGreaterThan(900);
    expect(hi.n + hiFern).toBeLessThanOrEqual(2500);
    expect(lo.n + loFern).toBeLessThanOrEqual((hi.n + hiFern) / 2 + 1);
    expect(lo.n).toBeGreaterThan(0);
    expect(lite.n).toBe(0); expect(lite.got).toHaveLength(0); expect(liteFern).toBe(0);
    expect(hiFern).toBeGreaterThan(0);
    expect(ferns(scene)).toHaveLength(1); expect(ferns(liteScene)).toHaveLength(0);
    expect(C.cornersTriangles(null)).toBe(hi.n);
    C.drawCornerFerns(new THREE.Scene(), LITE);
  });
  it('is in the built place as one more mesh and one more instanced draw, with no new collider', () => {
    const scene = new THREE.Scene(), area = build(scene, {});
    const mesh = /** @type {THREE.Mesh} */ (scene.children.find((o) => o.name === 'canallock:corners'));
    expect(scene.children.filter((o) => o.name === 'canallock:corners')).toHaveLength(1);
    expect(mesh.geometry.attributes.position.count / 3).toBe(C.cornersTriangles(null));
    expect(mesh.castShadow).toBe(false);
    expect(ferns(scene)).toHaveLength(1);
    expect(area.colliders).toEqual(withLively);
    expect(STAGE.b.colliders()).toEqual([]);
    const lite = new THREE.Scene();
    build(lite, { water: { quality: LITE } });
    expect(lite.children.filter((o) => o.name === 'canallock:corners')).toHaveLength(0);
    expect(ferns(lite)).toHaveLength(0);
    const low = new THREE.Scene();
    build(low, { water: { quality: LOW } });
    expect(low.children.filter((o) => o.name === 'canallock:corners')).toHaveLength(1); // the log and the stump stay on LOW (plainer), never a hole
  });
  it('moves the ferns with the walk\'s clock and holds one still frame under reduced motion', () => {
    const uni = (/** @type {THREE.Scene} */ scene) => { /** @type {any} */ let m; scene.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name === 'natureplant:fern' && !m) m = o; }); return m.material.userData.plantUniforms; };
    const live = new THREE.Scene(), a = build(live, {}), l = a.life({ reducedMotion: false });
    l.update(0.1, 2, { x: -52, z: 28 }); l.update(0.1, 9, { x: -52, z: 27 });
    expect(uni(live).uTime.value).toBe(9);
    l.dispose();
    const held = new THREE.Scene(), b = build(held, {}), h = b.life({ reducedMotion: true });
    h.update(0.1, 2, { x: -52, z: 28 });
    const still = uni(held).uTime.value;
    h.update(0.1, 9, { x: -52, z: 27 });
    expect(uni(held).uTime.value).toBe(still);
    h.dispose();
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Beauty pass "wild animals" (canallockwild.js): two otters and a hedgehog, the nature kit's bodies. One draw call (canallock:wild), nothing solid, clock-driven.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
describe('Canal Lock: wild animals (the nature kit\'s otter and toads)', async () => {
  const W = await import('../src/world/canallockwild.js');
  const wildOf = (/** @type {unknown} */ tier, reducedMotion = false) => { const scene = new THREE.Scene(); const w = W.createCanalLockWild({ tier, reducedMotion }); scene.add(w.object); return w; };
  it('stands the same animals every time, in the place, 1 to 4 m off the paths, clear of water, zones, trees, reeds and colliders', () => {
    expect(W.WILD.length).toBeLessThanOrEqual(4);
    expect(new Set(W.WILD.map((w) => w.kind))).toEqual(new Set(['otter', 'hedgehog']));
    for (const w of W.WILD) {
      expect(inside(w.x, w.z)).toBe(true);
      expect(P.pathGap(w.x, w.z)).toBeGreaterThan(1);
      expect(P.pathGap(w.x, w.z)).toBeLessThan(4);
      expect(W.wildFree(w.x, w.z), `${w.kind} ${w.x},${w.z}`).toBe(true);
    }
    expect(wildOf('high').animals.map((a) => [a.x, a.z])).toEqual(wildOf('high').animals.map((a) => [a.x, a.z]));
  });
  it('is one draw call under 2,500 triangles, LOW at most half, LITE none', () => {
    const hi = wildOf('high'), lo = wildOf('low'), lite = wildOf('lite');
    expect(hi.info.drawCalls).toBe(1);
    expect(hi.info.triangles).toBeLessThanOrEqual(2500);
    expect(lo.info.count).toBeGreaterThan(0);
    expect(lo.info.count).toBeLessThan(hi.info.count);
    expect(lo.info.triangles).toBeLessThanOrEqual(hi.info.triangles / 2 + 1);
    expect(lite.info.count).toBe(0);
  });
  it('moves with the clock, holds one still frame under reduced motion, adds no collider, and uses no random number or clock of its own', () => {
    const moved = wildOf('high'), held = wildOf('high', true);
    const spot = (/** @type {any} */ w) => w.animals.map((/** @type {any} */ a) => [a.x, a.z, a.yaw]);
    const before = JSON.stringify(spot(held));
    for (let t = 0; t < 60; t += 0.5) { moved.update(t, null); held.update(t, null); }
    expect(JSON.stringify(spot(held))).toBe(before);
    for (const w of [moved, held]) for (const a of w.animals) expect(W.wildFree(a.x, a.z)).toBe(true);
    expect(readSource('src/world/canallockwild.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
    moved.dispose(); held.dispose();
  });
  it('is in the built place on its own clock (life), and gone at LITE', () => {
    const count = (/** @type {string} */ q) => { const scene = new THREE.Scene(); const a = build(scene, { water: { quality: q } }); const l = a.life({ reducedMotion: false, tier: q === 'lite' ? { bare: true } : { name: q, rung: q === 'low' ? 3 : 0 } }); const n = !!scene.getObjectByName('canallock:wild'); l.dispose(); return n && !scene.getObjectByName('canallock:wild'); };
    expect(count('high')).toBe(true);
  });
});

describe('Canal Lock: the story words (play-test 2026-12-22: say the action, the thing and where)', async () => {
  const { canallockCue } = await import('../src/placestory/canallock/cue.js');
  const base = { tansy: { x: 0, z: 0 }, holding: null, crankOut: true, wound: false, beamed: false, lit: [false, false, false] };
  it('the first step leads by a way-point on the towpath, not straight over the water', () => {
    const c = canallockCue({ ...base, beat: 1 });
    expect(c?.via).toMatchObject({ x: -52, z: 6 });
    expect(c?.cueText).toMatch(/towpath/);
  });
  it('every step says what to do', () => {
    for (const n of [{ beat: 1 }, { beat: 1, holding: 'crank' }, { beat: 2 }, { beat: 2, wound: true }, { beat: 3 }, { beat: 4 }, { beat: 4, lit: [true, true, true] }]) {
      expect(canallockCue({ ...base, ...n })?.cueText, JSON.stringify(n)).toMatch(/^(Walk|Carry|Go) /);
    }
  });
});
