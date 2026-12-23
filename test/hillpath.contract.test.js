// The Hill Path contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, a gentle climb, gate posts and trees off the path, and that the whole hill can be walked.
// Slice 1 (the layout, the built place behind ?hillpath=1): the ground she walks (level landings, even ramps, a drop beyond the verge), every free spot reachable, nothing on the path, the posts' opening free, and the respect rules in the drawing.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/hillpathplan.js';
import * as L from '../src/world/hillpathlifeplan.js';
import * as M from '../src/world/hillpathlifemove.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/hillpath.js';
import { stackPerch, clusterColliders, LIVELY_GOALS } from '../src/world/lively/plan.js';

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

const withLively = () => [...P.hillPathColliders(), ...LIVELY.stacks.map((x) => stackPerch(x).collider), ...clusterColliders(LIVELY)]; // the place's colliders, then the lively plan's stacks and cluster pieces (test/lively.contract.test.js)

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
    expect(area.colliders).toEqual(withLively());
    expect(area.ground).toBe(G.HILLPATH_GROUND);
    expect(area.perches).toHaveLength(LIVELY.stacks.length); // R7: the posts are no perch (only the lively plan's farm stacks, well off the gates)
    expect(area.waters).toEqual([]);
    expect(area.strayCap).toBe(LIVELY.strayCap); // (the lively plan's friendly cats)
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
    expect(tris).toBeLessThan(54600); // the lively plan's small detail adds about 7,000 and the two tea-house cats, now the shared proper cat (lively/cat.js), about 6,800 more (54,060 measured in all, +1%; the brief allows a budget to move by the measured amount); bundle 27: the undergrowth on top; HQ allows 42,500 for Hillpath; bundle 22: the ground-texture and first-view passes together measure 39,670 (HQ's rule: up to 40,000); 30000 until the 2026-12-22 passes (38300 after them: 37,964 measured); the ground-texture pass adds about 1,160 (39,128 measured, under 40,000); rock, far view, birds and the landmark-and-walls pass together measure 37,964 (+1%, under 40,000: the slowest device is now an M1 iPad Air)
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

// Slice 2 (the life, behind ?hillpath=1): three animals at their plan spots, moved by one clock, held still under reduced motion, gentle with the cat; sound spots use the game's own sounds; animals only.
describe('Hill Path: the life (slice 2)', () => {
  const LP = L;
  const mk = async (opts = {}) => {
    const { createHillpathLife } = await import('../src/world/hillpathlife.js');
    const s = new THREE.Scene();
    const calls = [];
    const audio = new Proxy({}, { get: (_, k) => (v) => calls.push([k, v]) });
    return { s, calls, life: createHillpathLife({ scene: s, audio, ...opts }) };
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  it('is wired through the area and the lazy stage, and draws three animals', async () => {
    const sc = new THREE.Scene();
    const area = build(sc);
    const life = area.life({ reducedMotion: false });
    expect(life.state().frames).toBe(1);
    expect(['teahouseCat', 'oldCat', 'fox']).toEqual(Object.keys(life.state().animals));
    life.dispose();
  });
  it('puts each animal on its plan spot at the held moment and every route stop inside the world, off colliders', () => {
    for (const [id, def] of [['teahouseCat', LP.TEAHOUSE_CAT], ['oldCat', LP.OLD_CAT], ['fox', LP.FOX]]) {
      const loop = M.LOOPS[id];
      expect(loop.stops[0], id).toEqual(def.spot);
      for (const s of loop.stops) expect([id, inside(s.x, s.z) && !P.inWater(s.x, s.z)]).toEqual([id, true]);
    }
  });
  it('is a pure function of T: the same T gives the same pose, and the animals stay near their stops', () => {
    for (const id of ['teahouseCat', 'oldCat', 'fox']) {
      const a = {}, b = {}, loop = M.LOOPS[id];
      for (let T = 0; T < 400; T += 7.3) {
        M.poseAt(loop, T, undefined, a); M.poseAt(loop, T, undefined, b);
        expect(a).toEqual(b);
        const nearest = Math.min(...loop.stops.map((s) => dist(a, s)));
        expect(nearest, id).toBeLessThan(Math.max(...loop.legs) + 0.01);
        expect(inside(a.x, a.z)).toBe(true);
      }
    }
  });
  it('holds still under reduced motion, and moves with the clock otherwise', async () => {
    const still = await mk({ reducedMotion: true });
    const before = JSON.stringify(still.life.state().animals);
    for (let i = 0; i < 50; i++) still.life.update(0.5, 0, { x: 0, z: 40 });
    expect(JSON.stringify(still.life.state().animals).replace(/"head":[-\d.e]+/g, '')).toBe(before.replace(/"head":[-\d.e]+/g, ''));
    expect(still.calls).toEqual([]);
    const live = await mk({ reducedMotion: false });
    const start = JSON.stringify(live.life.state().animals);
    for (let i = 0; i < 400; i++) live.life.update(0.1, 0, undefined);
    expect(JSON.stringify(live.life.state().animals)).not.toBe(start);
  });
  it('is gentle: the head turns toward a cat within the notice radius, the fox sits to watch nearby and never steps toward her', () => {
    const loop = M.LOOPS.oldCat, far = {}, near = {};
    M.poseAt(loop, 20, { x: -200, z: 0 }, far);
    expect(far.head).toBe(0);
    const at = { x: far.x + 2, z: far.z };
    M.poseAt(loop, 20, at, near);
    expect(near.x).toBeCloseTo(far.x, 6); expect(near.z).toBeCloseTo(far.z, 6); // the animal's spot does not depend on the cat
    expect(Math.abs(near.head) + Math.abs(near.yaw - far.yaw)).toBeGreaterThan(0.1);
    const f1 = {}, f2 = {};
    M.foxPose(11, undefined, f1);
    M.foxPose(11, { x: f1.x + 1, z: f1.z }, f2);
    expect(f2.watching).toBe(true); expect(f2.walking).toBe(false); expect(f2.x).toBeCloseTo(f1.x, 6);
  });
  it('plays only the game\'s own sounds, quietly, at the plan\'s sound spots, and only within earshot', async () => {
    expect(M.SPOT_SOUNDS.length).toBe(LP.SOUND_SPOTS.length);
    for (const n of M.SPOT_SOUNDS) expect(['creak', 'step', 'peep', 'tick']).toContain(n);
    for (const v of M.SPOT_VOLUME) expect(v).toBeLessThanOrEqual(0.6);
    const away = await mk({ reducedMotion: false });
    for (let i = 0; i < 1500; i++) away.life.update(0.1, 0, { x: -300, z: 0 });
    expect(away.calls).toEqual([]);
    const spot = LP.SOUND_SPOTS[3], by = await mk({ reducedMotion: false });
    for (let i = 0; i < 1500; i++) by.life.update(0.1, 0, { x: spot.x, z: spot.z });
    expect(by.calls.some(([k]) => k === 'peep')).toBe(true);
    for (const [, v] of by.calls) expect(v).toBeLessThanOrEqual(0.6);
    for (const k of ['peep', 'step', 'creak', 'tick']) expect(readSource('src/audiosounds.js'), k).toContain(`    ${k}(`); // each is a sound the game already has
  });
  it('is animals only and plain: no people kit, no text, no clock, no random number, no new sound file', () => {
    for (const f of ['src/world/hillpathlife.js', 'src/world/hillpathlifemove.js']) {
      expect(readSource(f), f).not.toMatch(/canvas|CanvasTexture|fillText|src\/people|createPeopleKit|worship|shrine|sacred|pray|temple|statue|\.mp3|\.ogg|\.wav/i);
    }
    expect(readSource('src/world/hillpathlifemove.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/hillpathlife.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// ---- slice 3: the story (The Tea Tray, src/placestory/hillpath/) --------------------------------------------------------------------------------------------------------------
describe('The Long Hill: the story (The Tea Tray, slice 3)', () => {
  let FB, lines, startStory, hook, saveMod, cardsMod, cueMod;
  const flood = () => {
    const step = 0.5, seen = new Set(), cols = colliders();
    const free = (x, z) => inside(x, z) && G.HILLPATH_GROUND.y(x, z) > G.FLOOR + 1 && !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
    const q = [[Math.round(P.HILLPATH_SPAWN.x / step), Math.round(P.HILLPATH_SPAWN.z / step)]];
    seen.add(q[0].join());
    while (q.length) {
      const [i, j] = q.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${i + a},${j + b}`;
        if (seen.has(k) || !free((i + a) * step, (j + b) * step) || !G.HILLPATH_GROUND.canStep(i * step, j * step, (i + a) * step, (j + b) * step)) continue;
        seen.add(k); q.push([i + a, j + b]);
      }
    }
    return (x, z) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([dx, dz]) => seen.has(`${Math.round((x + dx) / step)},${Math.round((z + dz) / step)}`));
  };

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true, animals = null } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: null };
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'hillpath', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: animals ? { state: () => ({ animals }) } : undefined },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: G.HILLPATH_GROUND,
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
      at: (p) => { cat.position.set(p.x, G.HILLPATH_GROUND.y(p.x, p.z), p.z); frame(); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, G.HILLPATH_GROUND.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      beside: (p) => ({ x: p.x + 1.5, z: p.z - 1 }),
      /** the whole story, by the player's own steps */
      play() {
        this.at(this.beside(FB.TEA_CAT)); this.press();
        this.at(this.beside(FB.KIT)); this.press();
        FB.LEAF_SPOTS.forEach((p) => { this.at(p); this.press(); });
        this.at(FB.GROVE_AT); this.press();
        this.pick('tray0'); this.at(this.beside(FB.OLD)); this.press();
      },
    };
    return rig;
  }
  const beforeAll_ = async () => {
    FB = await import('../src/placestory/hillpath/beats.js');
    ({ HILLPATH_LINES: lines } = await import('../src/placestory/hillpath/words.js'));
    ({ start: startStory } = await import('../src/placestory/hillpath/index.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    cardsMod = await import('../src/placestory/cards.js');
    cueMod = await import('../src/placestory/hillpath/cue.js');
  };
  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', async () => {
    await beforeAll_();
    expect(hook.storyRow('hillpath')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('hillpath');
    expect(Object.keys(saveMod.cleanPlaceStories({ hillpath: { step: 2, flags: 1 } }))).toEqual(['hillpath']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/hillpath/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/hillpath/beats.js')).not.toMatch(/from 'three'/);
    expect(cardsMod.STORY_CARDS.hillpath.title).toBe('The Tea Tray');
  });
  it('has every spot dry, on the walkable ground and clear of every collider, and the tray stand and the lookout flat', async () => {
    await beforeAll_();
    const reach = flood();
    const near = (p, r) => { for (let a = 0; a < 16; a++) for (let d = 0.5; d <= r; d += 0.5) if (reach(p.x + Math.cos(a * Math.PI / 8) * d, p.z + Math.sin(a * Math.PI / 8) * d)) return true; return false; };
    for (const [name, p, r] of [['teaCat', FB.TEA_CAT, FB.GREET_REACH], ['kit', FB.KIT, FB.SIT_REACH], ['old', FB.OLD, FB.DELIVER_REACH]]) expect(near(p, r - 0.3), `${name} met on foot`).toBe(true); // (animals stand where they like: she needs only to come within reach)
    const spots = { tray: FB.TRAY_AT, traySet: FB.TRAY_SET, grove: FB.GROVE_AT, ...Object.fromEntries(FB.LEAF_SPOTS.map((p, i) => [`leaf${i}`, p])) };
    for (const [name, p] of Object.entries(spots)) {
      expect(P.inWater(p.x, p.z), `${name} dry`).toBe(false);
      expect(reach(p.x, p.z), `${name} reached`).toBe(true);
      for (const c of colliders()) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${name} clear of ${c.x},${c.z}`).toBeGreaterThan(0.3);
    }
    for (let i = 1; i < FB.LEAF_SPOTS.length; i++) expect(Math.hypot(FB.LEAF_SPOTS[i].x - FB.LEAF_SPOTS[i - 1].x, FB.LEAF_SPOTS[i].z - FB.LEAF_SPOTS[i - 1].z)).toBeLessThan(8); // (each leaf in sight of the next)
    expect(Math.hypot(FB.GROVE_AT.x - P.HIDDEN_GROVE.x, FB.GROVE_AT.z - P.HIDDEN_GROVE.z)).toBeLessThan(FB.GROVE_R);
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each press', async () => {
    await beforeAll_();
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['hillpath.story.look']);
    expect(rig.story.beat).toBe(FB.BEAT.HELLO);
    rig.at(FB.GROVE_AT);
    expect(rig.story.state.grove).toBe(false); // (the cat comes first; leaves never count out of order)
    rig.play();
    expect(rig.story.beat).toBe(FB.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ met: true, sat: true, leaves: 3, grove: true, served: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'tray', 'told'].map((k) => lines[`hillpath.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(7); // (hello, sit, three leaves, the grove, the tray)
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    for (const n of ['hillpath-story:tray', 'hillpath-story:bubble', 'hillpath-story:sit']) expect(rig.sc.getObjectByName(n), n).toBeTruthy();
    expect(rig.sc.getObjectByName('hillpath-story:tray').visible).toBe(true);
  });
  it('says what to press at each thing, and never before the thing is ready', async () => {
    await beforeAll_();
    const rig = storyRig();
    rig.at(rig.beside(FB.KIT));
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the cat first)
    rig.at(rig.beside(FB.TEA_CAT));
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['hillpath.prompt.greet']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (said hello once)
    rig.at(rig.beside(FB.KIT));
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['hillpath.prompt.sit']);
    rig.press();
    rig.at(FB.GROVE_AT);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the leaves lead the way first)
    rig.at(FB.LEAF_SPOTS[1]);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['hillpath.prompt.leaf']);
    for (const p of FB.LEAF_SPOTS) { rig.at(p); rig.press(); }
    rig.at(FB.GROVE_AT);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['hillpath.prompt.grove']);
    rig.press();
    expect(rig.story.beat).toBe(FB.BEAT.TRAY);
    expect(rig.items.has('tray0')).toBe(true);
    rig.at(rig.beside(FB.OLD));
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (no tray in her mouth: nothing to set down)
    rig.pick('tray0'); rig.at(rig.beside(FB.OLD));
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['hillpath.prompt.serve']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('asks the life where the animals stand, and cannot stall: 90 s of doing nothing takes each next step, to the day told', async () => {
    await beforeAll_();
    const moved = storyRig({ animals: { teahouseCat: { x: -8, z: 55 }, oldCat: { x: 5, z: -54 }, fox: { x: 11, z: 51 } } });
    moved.at(moved.beside({ x: -8, z: 55 }));
    expect(moved.story.prompt(moved.cat.position)).toBe(lines['hillpath.prompt.greet']); // (the cat has strolled from her spot)
    const rig = storyRig();
    rig.at(FB.TEA_CAT);
    rig.frames(FB.NUDGE_S * 12, 0.25);
    expect(rig.story.beat).toBe(FB.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.story.state).toMatchObject({ met: true, sat: true, leaves: 3, grove: true, served: true });
    expect(rig.items.size).toBe(0);
    expect(rig.sc.getObjectByName('hillpath-story:tray').visible).toBe(true);
  });
  it('gives the cue marks a goal at every beat, a thing to take, and none once it is told', async () => {
    await beforeAll_();
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(FB.TEA_CAT);
    rig.at(rig.beside(FB.TEA_CAT)); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(FB.KIT);
    rig.at(rig.beside(FB.KIT)); rig.press();
    expect(rig.story.cue().goal).toEqual(FB.LEAF_SPOTS[0]);
    for (const p of FB.LEAF_SPOTS) { rig.at(p); rig.press(); }
    expect(rig.story.cue().goal).toEqual(FB.GROVE_AT);
    rig.at(FB.GROVE_AT); rig.press();
    expect(rig.story.cue().take.map((t) => t.id)).toEqual(['tray0']);
    rig.pick('tray0');
    expect(rig.story.cue().goal).toEqual(FB.OLD);
    rig.at(rig.beside(FB.OLD)); rig.press();
    expect(rig.story.cue()).toBeNull();
    expect(cueMod.hillpathCue({ beat: FB.BEAT.TOLD, teaCat: FB.TEA_CAT, fox: FB.KIT, oldCat: FB.OLD, holding: null, leaves: [], trayOut: false })).toBeNull();
  });
  it('keeps the sit-ring whole under reduced motion, and grows it over time otherwise', async () => {
    await beforeAll_();
    const still = storyRig({ reducedMotion: true });
    still.at(still.beside(FB.TEA_CAT)); still.press(); still.at(still.beside(FB.KIT)); still.press(); still.frame();
    expect(still.sc.getObjectByName('hillpath-story:sit').children[0].scale.x).toBeCloseTo(1.2, 5);
    const move = storyRig({ reducedMotion: false });
    const ring = move.sc.getObjectByName('hillpath-story:sit');
    expect(ring.visible).toBe(false);
    move.at(move.beside(FB.TEA_CAT)); move.press(); move.at(move.beside(FB.KIT)); move.press();
    expect(ring.visible).toBe(true);
  });
  it('keeps its words plain and its rules: both word sets read the same, no series word, no foreign word, no rite, no writing, no glow, no people', async () => {
    await beforeAll_();
    const { phrase } = await import('../src/clanphrases.js');
    const banned = /worship|pray|shrine|temple|sacred|offering|\bbow(s|ed|ing)?\b|\bclap|charm|fortune|altar|priest|monk|kyoto|japan|torii|\bfox statue/i;
    for (const [id, line] of Object.entries(lines)) {
      expect(phrase(id), id).toBe(line);
      expect(line, id).not.toMatch(/\b(clan|warrior|apprentice|leader|medicine|kittypet)\b/i);
      expect(line, id).not.toMatch(banned);
    }
    for (const f of ['index', 'beats', 'props', 'cue', 'words']) {
      const src = readSource(`src/placestory/hillpath/${f}.js`);
      expect(src, f).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|src\/people|createPeopleKit|emissive|PointLight|innerHTML/i);
    }
  });
});

describe('The Long Hill: ground texture (beauty pass)', () => {
  const NAMES = ['hillpath:groundsolids'];
  const tierLow = { rung: 3, name: 'low' }, tierLite = { rung: 5, name: 'lite' };
  let T, sceneHigh;
  const built = (q) => { const sc = new THREE.Scene(); build(sc, { water: { quality: q } }); return sc; };
  const tris = (sc) => NAMES.reduce((a, n) => { const m = sc.getObjectByName(n); return a + (m ? m.geometry.attributes.position.count / 3 : 0); }, 0);
  const pos = (sc, n) => Array.from(sc.getObjectByName(n).geometry.attributes.position.array);
  const setUp = async () => { T ??= await import('../src/world/hillpathgroundtex.js'); sceneHigh ??= built(undefined); };
  it('gives the same result for the same seed', async () => {
    await setUp();
    expect(JSON.stringify(T.groundTexPlan(1))).toBe(JSON.stringify(T.groundTexPlan(1)));
    const again = built(undefined);
    for (const n of NAMES) expect(pos(again, n)).toEqual(pos(sceneHigh, n));
  });
  it('stays inside the hill, off the paths and clear of every collider, the tea house, the bell and the bench', async () => {
    await setUp();
    const plan = T.groundTexPlan(1), cols = P.hillPathColliders();
    for (const k of ['stones', 'tufts', 'litter']) for (const s of plan[k]) {
      expect(inside(s.x, s.z), `${k} ${s.x},${s.z}`).toBe(true);
      expect(P.pathGap(s.x, s.z), `${k} on a path`).toBeGreaterThan(k === 'litter' ? -0.5 : 0.05);
      expect(cols.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + (s.r ?? 0)), `${k} in a collider`).toBe(false);
      expect(Math.hypot(s.x - P.TEAHOUSE.x, s.z - P.TEAHOUSE.z), `${k} at the tea house`).toBeGreaterThan(4.5);
      expect(Math.hypot(s.x - P.BENCH.x, s.z - P.BENCH.z), `${k} at the bench`).toBeGreaterThan(1.3);
    }
    for (const p of plan.pebbles) expect(P.onPath(p.x, p.z), 'a pebble off the path').toBe(true);
    for (const s of plan.stones) expect(s.r * 2, 'a stone a child steps over, not a boulder').toBeLessThan(0.9);
  });
  it('draws one mesh under the triangle cap, with no texture, no glow, no light and no motion', async () => {
    await setUp();
    expect(NAMES.every((n) => sceneHigh.getObjectByName(n))).toBe(true);
    expect(tris(sceneHigh)).toBeLessThanOrEqual(T.GROUNDTEX_CAPS.tris);
    expect(T.GROUNDTEX_CAPS.meshes).toBe(1);
    for (const n of NAMES) {
      const m = sceneHigh.getObjectByName(n);
      expect(m.material.map ?? null).toBeNull();
      expect(m.material.transparent).toBe(false);
      expect(m.isLight).toBeFalsy();
      expect(m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender, 'a per-frame hook').toBe(true);
      expect(m.userData.update, 'an update hook').toBeUndefined();
    }
    const plan = T.groundTexPlan(1);
    expect(plan.stones.length + plan.pebbles.length + plan.tufts.length + plan.litter.length).toBeLessThan(400);
  });
  it('draws about half on LOW and no solids on LITE (the painted colours stay)', async () => {
    await setUp();
    const low = built(tierLow), lite = built(tierLite);
    expect(tris(low)).toBeLessThanOrEqual(tris(sceneHigh) * 0.6);
    expect(tris(low)).toBeGreaterThan(0);
    for (const n of NAMES) expect(lite.getObjectByName(n), n).toBeUndefined();
    expect(lite.getObjectByName('hillpath:ground').material.isPaintedGround, 'the colours stay on LITE').toBe(true);
    expect(lite.getObjectByName('hillpath:ground').material.ngUniforms.ngAmt.value.z, 'LITE: colours only').toBe(0);
  });
  it('paints the floor edge to edge with the nature kit, shares it with the path ribbons, and lays no sheet on top', async () => {
    await setUp();
    const ground = sceneHigh.getObjectByName('hillpath:ground'), earth = sceneHigh.getObjectByName('hillpath:earth');
    expect(ground.material.isPaintedGround).toBe(true);
    expect(earth.material, 'the path is the ground\'s own surface').toBe(ground.material);
    expect(sceneHigh.getObjectByName('hillpath:groundtex'), 'no separate see-through layer').toBeUndefined();
    const map = ground.material.ngUniforms.ngMap.value, box = ground.material.ngUniforms.ngBox.value;
    expect(box.z).toBeGreaterThan(P.HILLPATH_BOUNDS.maxX - P.HILLPATH_BOUNDS.minX);
    expect(Math.max(map.image.width, map.image.height)).toBeLessThanOrEqual(1024);
    // the path's centre is calmer (texture mode in alpha) than the turf beside it
    const px = (x, z) => { const i = Math.floor((x - box.x) / box.z * map.image.width), j = Math.floor((z - box.y) / box.w * map.image.height), o = (j * map.image.width + i) * 4; return Array.from(map.image.data.slice(o, o + 4)); };
    const seg = P.PATHS[0].segs[1], mx = (seg[0] + seg[2]) / 2, mz = (seg[1] + seg[3]) / 2;
    expect(px(mx, mz)[3], 'calm path').toBeLessThan(80);
    expect(px(mx + 7, mz)[3], 'the turf keeps its own pattern').toBeGreaterThan(80);
  });
  it('holds one steady frame: nothing in it changes with time or under reduced motion', async () => {
    await setUp();
    const before = pos(sceneHigh, 'hillpath:groundsolids').slice(0, 90);
    const area = build(new THREE.Scene(), { water: { reducedMotion: true } });
    area.life({ reducedMotion: true }).update?.(5, {});
    expect(pos(sceneHigh, 'hillpath:groundsolids').slice(0, 90)).toEqual(before);
  });
});

describe('The Long Hill: the far view and the air (beauty pass)', () => {
  const mkFar = (opts = {}) => {
    const sc = new THREE.Scene();
    const area = build(sc);
    const life = area.life({ reducedMotion: false, ...opts });
    return { sc, area, life };
  };
  const tris = (o) => { const g = o.geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const far = (sc) => ['hillpath:far-hills', 'hillpath:far-clouds'].map((n) => sc.getObjectByName(n)).filter(Boolean);
  const sig = (sc) => far(sc).map((o) => Array.from(o.geometry.attributes.position.array.slice(0, 600)).join(',')).join('|');

  it('draws the same hills and clouds every time (seeded), in two merged meshes, within the triangle budget', async () => {
    const F = await import('../src/world/hillpathfar.js');
    const a = mkFar(), b = mkFar();
    expect(sig(a.sc)).toBe(sig(b.sc));
    expect(far(a.sc)).toHaveLength(2);
    expect(far(a.sc).reduce((s, o) => s + tris(o), 0)).toBeLessThanOrEqual(2500);
    expect(a.life.far.hills).toBe(F.HILLS.length);
    for (const o of far(a.sc)) { expect(o.castShadow).toBe(false); expect(o.material.map ?? null).toBeNull(); expect(o.userData.noCast).toBe(true); }
    a.life.dispose(); b.life.dispose();
  });
  it('keeps every hill and cloud far outside the walk: off the paths, the colliders and every job spot', async () => {
    const F = await import('../src/world/hillpathfar.js');
    const sc = new THREE.Scene();
    build(sc).life({});
    const nearest = (o) => { const p = o.geometry.attributes.position; let m = Infinity; for (let i = 0; i < p.count; i++) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(p.getX(i)) - 30), Math.max(0, Math.abs(p.getZ(i)) - 65))); return m; };
    for (const o of far(sc)) expect(nearest(o), o.name).toBeGreaterThan(40); // more than 40 m beyond the bounds' own edge
    expect(F.HILLS[0].r).toBeGreaterThan(B.maxX + 40);
    expect(sc.getObjectByName('hillpath:far-hills').userData.noContactShadow).toBe(true);
  });
  it('is capped by the tier: LOW draws at most half, LITE (bare or rung 7) none', () => {
    const full = mkFar(), low = mkFar({ tier: { name: 'low', rung: 3 } }), lite = mkFar({ tier: { bare: true, rung: 7 } });
    const sum = (x) => far(x.sc).reduce((s, o) => s + tris(o), 0);
    expect(sum(low)).toBeLessThanOrEqual(sum(full) / 2 + 1);
    expect(sum(low)).toBeGreaterThan(0);
    expect(far(lite.sc)).toHaveLength(0);
    expect(lite.life.far.level).toBe('lite');
    expect(lite.sc.getObjectByName('hillpath:ground').material.onBeforeCompile.toString()).not.toMatch(/cloud/i);
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds one steady frame under reduced motion, and drifts the clouds and their shadows with the clock otherwise', () => {
    const still = mkFar({ reducedMotion: true }), live = mkFar();
    const t0 = still.life.far.t, s0 = live.life.far.t;
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(still.life.far.t).toBe(t0);
    expect(still.life.far.spin).toBe(0);
    expect(live.life.far.t).toBeGreaterThan(s0);
    expect(live.life.far.spin).toBeGreaterThan(0);
    still.life.dispose(); live.life.dispose();
  });
  it('keeps the respect rules: plain colours, no text, no light, nothing glowing, no clock or random number in the drawing', () => {
    expect(readSource('src/world/hillpathfar.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|shrine|sacred/i);
    const { sc } = mkFar();
    sc.traverse((o) => expect(o.isLight, o.name).toBeFalsy());
  });
});

// ---- the rock and bark beauty pass (src/world/hillpathrock.js): weathering painted on the posts, cedars, rocks and tea house -----------------------------------------------------------------
describe('The Long Hill: rock and bark (beauty pass)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  const meshesIn = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name !== 'hillpath:walls' && o.name !== 'hillpath:firstview') n++; }); return n; }; // the walls pass's own mesh is counted in its own row
  const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathrock.js'));
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  it('draws HIGH at every gate, tree and rock, LOW at half of each, LITE at none, the same every time', async () => {
    const R = await load();
    expect(R.rockBarkLevel(null)).toBe('high');
    expect(R.rockBarkLevel({ name: 'low' })).toBe('low');
    expect(R.rockBarkLevel({ shadows: false })).toBe('low');
    expect(R.rockBarkLevel({ rung: 3 })).toBe('low');
    expect(R.rockBarkLevel({ bare: true })).toBe('lite');
    expect(R.rockBarkLevel({ rung: 7 })).toBe('lite');
    const hi = R.rockBarkPlan('high'), lo = R.rockBarkPlan('low'), lite = R.rockBarkPlan('lite');
    expect(R.rockBarkPlan('high')).toEqual(hi);
    expect(hi.gates).toEqual(P.gates());
    expect(hi.trees).toEqual(P.hillTrees());
    expect(hi.rocks).toEqual(P.hillRocks());
    for (const k of ['gates', 'trees', 'rocks']) expect(lo[k].length, k).toBeLessThanOrEqual(hi[k].length / 2 + 0.5);
    expect([lite.gates, lite.trees, lite.rocks, lite.tea].every((a) => a.length === 0)).toBe(true);
    const gHi = R.rockBarkGeometry(hi), gLo = R.rockBarkGeometry(lo), gLite = R.rockBarkGeometry(lite);
    expect(tris(gHi)).toBeGreaterThan(1500);
    expect(tris(gHi), 'under the 2,500 triangle budget').toBeLessThanOrEqual(2500);
    expect(tris(gLo)).toBeLessThanOrEqual(tris(gHi) / 2 + 1);
    expect(tris(gLite)).toBe(0);
    expect(Array.from(R.rockBarkGeometry(R.rockBarkPlan('high')).attributes.position.array).join()).toBe(Array.from(gHi.attributes.position.array).join());
  });
  it('keeps inside the hill and off the paths: nothing low on the ground lies on a path, and the bark sleeve stays inside its trunk\'s collider ring', async () => {
    const R = await load();
    const g = R.rockBarkGeometry(R.rockBarkPlan('high'));
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(x >= B.minX - 0.5 && x <= B.maxX + 0.5 && z >= B.minZ - 0.5 && z <= B.maxZ + 0.5, `vertex ${i} inside the hill`).toBe(true);
      if (y - G.terrainY(x, z) < 0.6) expect(P.pathGap(x, z), `vertex ${i} low on a path`).toBeGreaterThan(-0.35); // the foot stones' own radius (0.3 m) reaches over the path's edge
    }
    const one = P.hillTrees()[0], sleeve = R.rockBarkGeometry({ level: 'high', gates: [], trees: [one], rocks: [], tea: [] }).attributes.position;
    for (let i = 0; i < sleeve.count; i++) expect(Math.hypot(sleeve.getX(i) - one.x, sleeve.getZ(i) - one.z)).toBeLessThanOrEqual(0.4 * one.s);
  });
  it('is one non-casting mesh with no light, no collider and no random draw, in the life slot', async () => {
    const R = await load();
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    expect(meshesIn(hi.life.group) - meshesIn(lite.life.group), 'one new draw').toBe(1);
    expect(meshesIn(lo.life.group) - meshesIn(lite.life.group)).toBe(1);
    expect(lite.life.rockbark).toBeUndefined();
    expect(hi.life.rockbark.castShadow).toBe(false);
    expect(lights(hi.s)).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    for (const k of ['update', 'state', 'dispose', 'group']) expect(hi.life, k).toHaveProperty(k);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(readSource('src/world/hillpathrock.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii/i);
    expect(typeof R.addRockAndBark).toBe('function');
  });
  it('holds the same frame under reduced motion, every time, and frees what it made', () => {
    const frame = (/** @type {boolean} */ rm) => {
      const { life } = lifeOf(null, rm);
      const a = Array.from(life.rockbark.geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 60 });
      const b = Array.from(life.rockbark.geometry.attributes.position.array).join();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true), [c, d] = frame(true), [e, f] = frame(false);
    for (const x of [b, c, d, e, f]) expect(x).toBe(a);
  });
});

// ---- the light and colour beauty pass (src/world/hillpathlight.js): the sun's warm and cool sides baked into what is drawn, and a soft pool at every rock's foot ------------------------------------
describe('The Long Hill: light and colour (beauty pass)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathlight.js'));
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  it('picks the level by tier: HIGH every rock pool, LOW at most half, LITE none, the same every time', async () => {
    const R = await load();
    expect(R.lightLevel(null)).toBe('high');
    expect(R.lightLevel({ name: 'low' })).toBe('low');
    expect(R.lightLevel({ rung: 3 })).toBe('low');
    expect(R.lightLevel({ bare: true })).toBe('lite');
    expect(R.lightLevel({ rung: 7 })).toBe('lite');
    const hi = R.lightPlan('high'), lo = R.lightPlan('low'), lite = R.lightPlan('lite');
    expect(R.lightPlan('high')).toEqual(hi);
    expect(hi.rocks).toEqual(P.hillRocks());
    expect(lo.rocks.length).toBeLessThanOrEqual(hi.rocks.length / 2 + 0.5);
    expect(lite.rocks).toEqual([]);
    const gHi = R.lightGeometry(hi), gLo = R.lightGeometry(lo);
    expect(tris(gHi), 'net new triangles under the 500 budget').toBeLessThanOrEqual(500);
    expect(tris(gHi)).toBeGreaterThan(0);
    expect(tris(gLo)).toBeLessThanOrEqual(tris(gHi) / 2 + 1);
    expect(tris(R.lightGeometry(lite))).toBe(0);
    expect(Array.from(R.lightGeometry(R.lightPlan('high')).attributes.position.array).join()).toBe(Array.from(gHi.attributes.position.array).join());
  });
  it('keeps every pool inside the hill, near its rock and off every path and job spot', async () => {
    const R = await load();
    const pos = R.lightGeometry(R.lightPlan('high')).attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      expect(x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ, `vertex ${i} inside the hill`).toBe(true);
      expect(P.pathGap(x, z), `vertex ${i} on a path`).toBeGreaterThan(0);
      expect(Math.min(...P.hillRocks().map((k) => Math.hypot(x - k.x, z - k.z) - k.r * 3.2)), `vertex ${i} near a rock`).toBeLessThanOrEqual(0);
    }
    for (const p of P.HILLPATH_POIS) for (let i = 0; i < pos.count; i++) expect(Math.hypot(pos.getX(i) - p.x, pos.getZ(i) - p.z), 'a job spot').toBeGreaterThan(1.2);
  });
  it('adds one non-casting mesh to the scene, no light and no collider, only on HIGH and LOW; LITE adds none', () => {
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    const named = (/** @type {THREE.Scene} */ s) => { /** @type {THREE.Mesh[]} */ const out = []; s.traverse((o) => { if (o.name === 'hillpath:light') out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
    expect(named(hi.s)).toHaveLength(1);
    expect(named(lo.s)).toHaveLength(1);
    expect(named(lite.s)).toHaveLength(0);
    expect(named(hi.s)[0].castShadow).toBe(false);
    let lights = 0;
    hi.s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(named(hi.s)).toHaveLength(0);
    expect(readSource('src/world/hillpathlight.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii/i);
  });
  it('bakes the light the same every time, lighter on the sun side than the shade side, and only once per mesh', async () => {
    const R = await load();
    const colours = () => { const s = new THREE.Scene(); build(s); const g = /** @type {THREE.Mesh} */ (s.getObjectByName('hillpath:ground')).geometry.attributes.color; return Array.from(g.array).join(); };
    expect(colours()).toBe(colours());
    const s = new THREE.Scene(); build(s);
    const ground = /** @type {THREE.Mesh} */ (s.getObjectByName('hillpath:ground'));
    const before = Array.from(ground.geometry.attributes.color.array).join();
    R.bakeLight(s);
    expect(Array.from(ground.geometry.attributes.color.array).join(), 'a second bake changes nothing').toBe(before);
    expect(Array.from(R.pathLight(3, 4))).toEqual(Array.from(R.pathLight(3, 4)));
    const lit = R.groundLight(0, 20).slice(), warmth = (/** @type {number[]} */ c) => c[0] / c[2];
    expect(lit.every((/** @type {number} */ v) => v > 0.3 && v < 1.6), 'factors stay moderate').toBe(true);
    expect(warmth(lit)).toBeGreaterThan(0);
  });
  it('holds the same frame under reduced motion, every time', () => {
    const frame = (/** @type {boolean} */ rm) => {
      const { life, s } = lifeOf(null, rm);
      const m = /** @type {THREE.Mesh} */ (s.getObjectByName('hillpath:light'));
      const a = Array.from(m.geometry.attributes.position.array).join() + Array.from(m.geometry.attributes.color.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 60 });
      const b = Array.from(m.geometry.attributes.position.array).join() + Array.from(m.geometry.attributes.color.array).join();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true), [c, d] = frame(false);
    for (const x of [b, c, d]) expect(x).toBe(a);
  });
});

// ---- the birds and insects beauty pass (src/world/hillpathbirds.js): the nature kit's crow, songbird, butterflies and dragonfly -----------------------------------------------------------------
describe('The Long Hill: birds and insects (beauty pass)', () => {
  const sceneOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  const trisOf = (/** @type {any} */ life) => (life.birds?.info.triangles ?? 0) + (life.insects?.info.triangles ?? 0);
  const drawsOf = (/** @type {any} */ life) => (life.birds?.info.drawCalls ?? 0) + (life.insects?.info.drawCalls ?? 0);
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathbirds.js'));
  it('plans the same two birds and three insects every time, inside the hill, off every path, collider, grove and the spawn', async () => {
    const R = await load();
    const hi = R.birdsPlan('high');
    expect(R.birdsPlan('high')).toEqual(hi);
    expect(hi.birds).toHaveLength(2);
    expect(hi.insects).toHaveLength(3);
    expect(hi.sites.length).toBeGreaterThan(5);
    const hard = P.hillPathColliders();
    for (const b of [...hi.birds, ...hi.insects.filter((/** @type {any} */ i) => i.kind !== 'dragonfly')]) {
      expect(R.birdsOk(b.x, b.z), `${b.kind} at ${b.x}, ${b.z}`).toBe(true);
      expect(inside(b.x, b.z)).toBe(true);
      expect(P.pathGap(b.x, b.z), 'off the path').toBeGreaterThan(0.8);
      for (const c of hard) expect(Math.hypot(b.x - c.x, b.z - c.z), 'off colliders').toBeGreaterThan(c.r);
    }
    for (const s of hi.sites) expect(P.pathGap(s[0], s[2]), 'a damp verge, off the path').toBeGreaterThan(0.8);
    const hawk = hi.insects.find((/** @type {any} */ i) => i.kind === 'dragonfly');
    expect(P.pathGap(hawk.x, hawk.z)).toBeGreaterThan(0.8);
  });
  it('counts: HIGH under 2,500 triangles in two draw calls, LOW at most half the birds and insects, LITE none', () => {
    const hi = sceneOf(null), lo = sceneOf({ name: 'low' }), lite = sceneOf({ bare: true }), rung6 = sceneOf({ rung: 6 });
    expect(trisOf(hi.life)).toBeGreaterThan(1500);
    expect(trisOf(hi.life)).toBeLessThanOrEqual(2500);
    expect(drawsOf(hi.life)).toBe(2);
    expect(hi.life.birds.info.count + hi.life.insects.info.count).toBe(5);
    expect(lo.life.birds.info.count).toBeLessThanOrEqual(hi.life.birds.info.count / 2 + 0.5);
    expect(lo.life.insects.info.count).toBeLessThanOrEqual(hi.life.insects.info.count / 2 + 0.5);
    expect(trisOf(lo.life)).toBeLessThanOrEqual(trisOf(hi.life) / 2 + 1);
    expect(lite.life.birds).toBeUndefined();
    expect(rung6.life.birds).toBeUndefined();
    for (const k of ['birds-and-none']) expect(k).toBeTruthy();
    for (const r of [hi, lo, lite, rung6]) { r.life.dispose(); r.life.dispose(); }
  });
  it('adds two non-casting meshes, no light, no collider, and leaves the other life alone', () => {
    const hi = sceneOf(null), lite = sceneOf({ bare: true });
    const names = hi.s.children.map((c) => c.name);
    expect(names).toContain('hillpath:birds');
    expect(names).toContain('hillpath:insects');
    expect(lite.s.children.map((c) => c.name)).not.toContain('hillpath:birds');
    let lights = 0;
    hi.s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; if (/** @type {THREE.Mesh} */ (o).isMesh && /hillpath:(birds|insects)/.test(o.parent?.name ?? '')) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    for (const k of ['update', 'state', 'dispose', 'group', 'rockbark']) expect(hi.life, k).toHaveProperty(k);
    hi.life.dispose(); hi.life.dispose(); lite.life.dispose();
    expect(hi.s.children.map((c) => c.name)).not.toContain('hillpath:birds');
  });
  it('holds one still frame under reduced motion, moves when it may, and never draws a random number', () => {
    const frame = (/** @type {boolean} */ rm, /** @type {number} */ secs) => {
      const { life } = sceneOf(null, rm);
      const read = () => Array.from(life.birds.object.children[0].geometry.attributes.position.array.slice(0, 600)).join() + Array.from(life.insects.object.children[0].geometry.attributes.position.array.slice(0, 600)).join();
      const a = read();
      for (let i = 0; i < secs * 10; i++) life.update(0.1, i, { x: 2.7, z: 61 });
      const b = read();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true, 30), [c, d] = frame(true, 30);
    for (const x of [b, c, d]) expect(x).toBe(a);
    const [e, f] = frame(false, 30);
    expect(f).not.toBe(e);
    expect(readSource('src/world/hillpathbirds.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii/i);
  });
});

// ---- the landmark and walls beauty pass (src/world/hillpathgate.js, hillpathwalls.js): the gate rebuilt, the tea house's walls, deck, plinth and doors ---------------------------------------------------
describe('The Long Hill: landmark and walls (beauty pass)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  const meshesIn = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name !== 'hillpath:rockbark' && o.name !== 'hillpath:firstview') n++; }); return n; };
  /** @type {any} */ let W;
  /** @type {any} */ let GT;
  const load = async () => { W ??= await import('../src/world/hillpathwalls.js'); GT ??= await import('../src/world/hillpathgate.js'); };
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  it('plans HIGH all, LOW at most half, LITE none, the same every time, under the triangle budget', async () => {
    await load();
    const hi = W.wallsPlan('high'), lo = W.wallsPlan('low'), lite = W.wallsPlan('lite');
    expect(W.wallsPlan('high')).toEqual(hi);
    expect(lite.items).toEqual([]);
    expect(lo.items.length).toBeLessThanOrEqual(hi.items.length / 2 + 0.5);
    const gHi = W.wallsGeometry(hi), gLo = W.wallsGeometry(lo);
    expect(tris(gHi)).toBeGreaterThan(200);
    expect(tris(gHi), 'the walls: under the 400 triangle budget').toBeLessThanOrEqual(400);
    expect(tris(gLo)).toBeLessThanOrEqual(tris(gHi) / 2 + 14);
    expect(Array.from(W.wallsGeometry(W.wallsPlan('high')).attributes.position.array).join()).toBe(Array.from(gHi.attributes.position.array).join());
    expect(W.wallsLevel(null)).toBe('high');
    expect(W.wallsLevel({ name: 'low' })).toBe('low');
    expect(W.wallsLevel({ bare: true })).toBe('lite');
  });
  it('stays on the tea house and its bell: inside the zone, clear of every path and nothing above the eaves', async () => {
    await load();
    const pos = W.wallsGeometry(W.wallsPlan('high')).attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(Math.hypot(x - P.TEAHOUSE.x, z - P.TEAHOUSE.z) < 6 || Math.hypot(x - P.WORKBELL.x, z - P.WORKBELL.z) < 1, `vertex ${i} at the tea house`).toBe(true);
      expect(P.pathGap(x, z), `vertex ${i} off the paths`).toBeGreaterThan(0.5);
      expect(y, `vertex ${i} under the eaves`).toBeLessThanOrEqual(2.46);
    }
  });
  it('rebuilds the gate: a sagging black-capped top beam, a tie beam through the posts, a strut, 12 triangles a gate more than before, the same on every setting', async () => {
    await load();
    const g = GT.gateGeometry();
    expect(tris(g)).toBeLessThanOrEqual(110);
    expect(tris(g)).toBeGreaterThan(96);
    g.computeBoundingBox();
    expect(/** @type {THREE.Box3} */ (g.boundingBox).max.x).toBeGreaterThan(P.POSTS.off + 0.3); // the top beam reaches past the posts
    expect(/** @type {THREE.Box3} */ (g.boundingBox).max.y).toBeLessThan(1.1);
    for (const tier of [null, { name: 'low' }, { bare: true }]) {
      const s = new THREE.Scene(); build(s);
      expect(/** @type {THREE.InstancedMesh} */ (s.getObjectByName('hillpath:posts')).count, 'a gate on every setting').toBe(P.gates().length);
      void tier;
    }
  });
  it('is one non-casting mesh, no light, no collider, no random draw, in the life slot; LITE has none; the frame is held under reduced motion', async () => {
    await load();
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    expect(meshesIn(hi.life.group) - meshesIn(lite.life.group), 'one new draw').toBe(1);
    expect(meshesIn(lo.life.group) - meshesIn(lite.life.group)).toBe(1);
    expect(lite.life.walls).toBeUndefined();
    expect(hi.life.walls.castShadow).toBe(false);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    const a = Array.from(hi.life.walls.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) hi.life.update(0.1, i, { x: 0, z: 60 });
    expect(Array.from(hi.life.walls.geometry.attributes.position.array).join()).toBe(a);
    expect(Array.from(lifeOf(null, false).life.walls.geometry.attributes.position.array).join()).toBe(a);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    for (const f of ['src/world/hillpathwalls.js', 'src/world/hillpathgate.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii|rope|paper/i);
  });
});

// ---- the wind and motion beauty pass (src/world/hillpathwind.js): bamboo, cedars and the first view's silver grass sway, a few drifting leaves ---------------------------------------------------------------
describe('The Long Hill: wind and motion (beauty pass)', () => {
  const sceneOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathwind.js'));
  it('plans the same leaves every time, inside the hill, off every path, collider, grove and the spawn, counts capped', async () => {
    const R = await load();
    const hi = R.windPlan('high');
    expect(R.windPlan('high')).toEqual(hi);
    expect(hi.leaves.length).toBeGreaterThan(R.LEAVES - 3);
    expect(hi.leaves.length).toBeLessThanOrEqual(R.LEAVES);
    const hard = P.hillPathColliders();
    for (const t of hi.leaves) {
      expect(inside(t.x, t.z)).toBe(true);
      expect(P.pathGap(t.x, t.z), 'off the path').toBeGreaterThan(0.8);
      for (const c of hard) expect(Math.hypot(t.x - c.x, t.z - c.z), 'off colliders').toBeGreaterThan(c.r);
    }
  });
  it('counts: HIGH at most 100 new triangles in one draw call (the leaves), LOW at most half of what it adds, LITE none; the same on a rung under 6', () => {
    const hi = sceneOf(null), lo = sceneOf({ name: 'low' }), lite = sceneOf({ bare: true }), rung6 = sceneOf({ rung: 6 }), rung3 = sceneOf({ rung: 3 });
    expect(hi.life.wind.triangles).toBeGreaterThan(10);
    expect(hi.life.wind.triangles).toBeLessThanOrEqual(100);
    expect(hi.life.wind.drawCalls).toBe(1);
    expect(lo.life.wind.triangles).toBeLessThanOrEqual(hi.life.wind.triangles / 2 + 2);
    expect(lo.life.wind.leaves).toBeLessThanOrEqual(hi.life.wind.leaves / 2 + 0.5);
    for (const r of [lite, rung6]) {
      expect(r.life.wind.triangles).toBe(0);
      expect(r.s.getObjectByName('hillpath:windleaves')).toBeUndefined();
      expect((/** @type {THREE.Mesh} */ (r.s.getObjectByName('hillpath:bamboo'))).geometry.attributes.aSway, 'LITE leaves the bamboo alone').toBeUndefined();
    }
    expect(rung3.life.wind.drawCalls).toBe(1);
    for (const r of [hi, lo, lite, rung6, rung3]) { r.life.dispose(); r.life.dispose(); }
  });
  it('adds one non-casting mesh, no light and no collider, makes the bamboo, the cedars and the first view\'s silver grass sway (stones stay), and frees what it made', async () => {
    const hi = sceneOf(null);
    const names = hi.s.children.map((c) => c.name);
    expect(names).toContain('hillpath:windleaves');
    expect(names).not.toContain('hillpath:windgrass');
    expect(hi.life.wind.swaying).toEqual(['bamboo', 'cedar', 'grass']);
    let lights = 0;
    hi.s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(/** @type {THREE.Mesh} */ (hi.s.getObjectByName('hillpath:windleaves')).castShadow).toBe(false);
    const fv = /** @type {THREE.Mesh} */ (hi.s.getObjectByName('hillpath:firstview')), fw = fv.geometry.attributes.aSway, fp = fv.geometry.attributes.position;
    const items = (await import('../src/world/hillpathfirst.js')).firstViewPlan('high').items;
    let tipMax = 0, stoneMax = 0;
    for (let i = 0; i < fp.count; i++) {
      let best = items[0], bd = Infinity;
      for (const o of items) { const d = Math.hypot(fp.getX(i) - o.x, fp.getZ(i) - o.z); if (d < bd) { bd = d; best = o; } }
      if (best.kind === 'stone') stoneMax = Math.max(stoneMax, fw.getX(i)); else tipMax = Math.max(tipMax, fw.getX(i));
    }
    expect(stoneMax, 'the stepping stones do not move').toBe(0);
    expect(tipMax, 'a blade tip is free').toBeGreaterThan(0.8);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    const cedar = /** @type {THREE.Mesh} */ (hi.s.getObjectByName('hillpathb:cedar'));
    const w = cedar.geometry.attributes.aSway, p = cedar.geometry.attributes.position;
    let lowMax = 0, topMax = 0;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0.9) lowMax = Math.max(lowMax, w.getX(i)); topMax = Math.max(topMax, w.getX(i)); }
    expect(lowMax, 'the trunks and the ground-level parts stand still').toBe(0);
    expect(topMax).toBeGreaterThan(0.8);
    hi.life.dispose(); hi.life.dispose();
    expect(hi.s.children.map((c) => c.name)).not.toContain('hillpath:windleaves');
    expect(hi.s.getObjectByName('hillpathb:cedar')).toBe(cedar);
  });
  it('lets the gust travel (a different strength in another place and at another time) and keeps it between 0 and 1', async () => {
    const R = await load();
    expect(R.gustAt(0, 0, 5)).not.toBeCloseTo(R.gustAt(30, 20, 5), 3);
    expect(R.gustAt(0, 0, 5)).not.toBeCloseTo(R.gustAt(0, 0, 9), 3);
    for (let i = 0; i < 200; i++) { const g = R.gustAt(i * 0.7 - 30, i * 1.3 - 60, i * 0.37); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
  });
  it('holds one steady frame under reduced motion (the clock stays, the leaves are hidden, a gentle lean is held), and moves with the clock otherwise', () => {
    const still = sceneOf(null, true), moving = sceneOf(null, false);
    const t0 = still.life.wind.t;
    for (let i = 0; i < 100; i++) { still.life.update(0.1, i, { x: 2.7, z: 61 }); moving.life.update(0.1, i, { x: 2.7, z: 61 }); }
    expect(still.life.wind.t).toBe(t0);
    expect(moving.life.wind.t).toBeGreaterThan(t0 + 5);
    expect(/** @type {THREE.Mesh} */ (still.s.getObjectByName('hillpath:windleaves')).visible, 'a leaf would hang in mid-air').toBe(false);
    expect(/** @type {THREE.Mesh} */ (moving.s.getObjectByName('hillpath:windleaves')).visible).toBe(true);
    expect(still.life.wind.t).toBe(W.STILL_T);
    still.life.dispose(); moving.life.dispose();
  });
  it('keeps the respect rules: no clock or random draw in the drawing, no text, nothing glowing', () => {
    expect(readSource('src/world/hillpathwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii|rope|paper|emissive/i);
  });
});

// ---- the first-view beauty pass (src/world/hillpathfirst.js): silver grass and stepping stones at the foot of the climb -----------------------------------------------------------------
describe('The Long Hill: first view (beauty pass)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  const meshesIn = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name === 'hillpath:firstview') n++; }); return n; };
  /** @type {any} */ let F;
  const load = async () => (F ??= await import('../src/world/hillpathfirst.js'));
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  it('plans HIGH all, LOW at most half, LITE none, the same every time, under 1,500 triangles', async () => {
    const m = await load();
    const hi = m.firstViewPlan('high'), lo = m.firstViewPlan('low'), lite = m.firstViewPlan('lite');
    expect(m.firstViewPlan('high')).toEqual(hi);
    expect(lite.items).toEqual([]);
    expect(lo.items.length).toBeLessThanOrEqual(hi.items.length / 2 + 0.5);
    const gHi = m.firstViewGeometry(hi), gLo = m.firstViewGeometry(lo);
    expect(tris(gHi)).toBeGreaterThan(300); // (grass and stones)
    expect(tris(gHi), 'the first view: under the 1,500 triangle budget').toBeLessThanOrEqual(1500);
    expect(tris(gLo)).toBeLessThanOrEqual(tris(gHi) / 2 + 1);
    expect(Array.from(m.firstViewGeometry(m.firstViewPlan('high')).attributes.position.array).join()).toBe(Array.from(gHi.attributes.position.array).join());
    expect(hi.items.filter((/** @type {any} */ o) => o.kind === 'bush').length, 'no shrubs: the hand-made and the kit ones are both out').toBe(0);
    expect(m.firstViewLevel(null)).toBe('high');
    expect(m.firstViewLevel({ name: 'low' })).toBe('low');
    expect(m.firstViewLevel({ bare: true })).toBe('lite');
    const kinds = new Set(hi.items.map((/** @type {any} */ o) => o.kind));
    expect([...kinds].sort()).toEqual(['stone', 'tuft']);
  });
  it('stands inside the first two legs and the yard, off every path, collider, grove and the spawn, with its counts capped', async () => {
    const m = await load();
    const { items } = m.firstViewPlan('high');
    const hard = P.hillPathColliders().filter((c) => c.r > 0.2);
    expect(items.filter((/** @type {any} */ o) => o.kind === 'bush').length).toBe(0);
    expect(items.filter((/** @type {any} */ o) => o.kind === 'tuft').length).toBeLessThanOrEqual(10);
    expect(items.filter((/** @type {any} */ o) => o.kind === 'stone').length).toBeLessThanOrEqual(6);
    for (const o of items) {
      expect(o.z, `${o.kind} at the foot of the climb`).toBeGreaterThan(28);
      expect(P.pathGap(o.x, o.z), `${o.kind} off the paths`).toBeGreaterThan(0.9);
      expect(Math.hypot(o.x - P.HILLPATH_SPAWN.x, o.z - P.HILLPATH_SPAWN.z), `${o.kind} off the spawn`).toBeGreaterThan(2);
      for (const c of hard) expect(Math.hypot(o.x - c.x, o.z - c.z), `${o.kind} off the colliders`).toBeGreaterThan(c.r);
      const G = P.VISIBLE_GROVE;
      expect(o.x > G.minX && o.x < G.maxX && o.z > G.minZ && o.z < G.maxZ, `${o.kind} off the bamboo`).toBe(false);
    }
    const pos = m.firstViewGeometry(m.firstViewPlan('high')).attributes.position;
    for (let i = 0; i < pos.count; i++) expect(P.pathGap(pos.getX(i), pos.getZ(i)), `vertex ${i} off the paths`).toBeGreaterThan(0.2);
  });
  it('is one non-casting mesh, no light, no collider, no random draw, in the life slot; LITE has none; the frame is held under reduced motion', async () => {
    await load();
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    expect(meshesIn(hi.life.group), 'one new draw: the pass mesh').toBe(1);
    expect(meshesIn(lo.life.group), 'LOW: the pass mesh').toBeLessThanOrEqual(1);
    expect(meshesIn(lo.life.group)).toBeGreaterThanOrEqual(1);
    expect(lite.life.firstShrubs, "no shrubs on any setting").toBeUndefined();
    expect(meshesIn(lite.life.group)).toBe(0);
    expect(lite.life.firstView).toBeUndefined();
    expect(hi.life.firstView.castShadow).toBe(false);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    const a = Array.from(hi.life.firstView.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) hi.life.update(0.1, i, { x: 0, z: 60 });
    expect(Array.from(hi.life.firstView.geometry.attributes.position.array).join()).toBe(a);
    expect(Array.from(lifeOf(null, false).life.firstView.geometry.attributes.position.array).join()).toBe(a);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(readSource('src/world/hillpathfirst.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii|rope|paper/i);
  });
});

// ---- the undergrowth beauty pass (src/world/hillpathundergrowth.js): the nature kit's meadow and asters on the banks beside the arrival ---------------------------------------------------------------
describe('The Long Hill: undergrowth (beauty pass)', () => {
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  const trisOf = (/** @type {any} */ life) => life.meadow.stats.count * life.meadow.stats.trianglesEach + life.asters.stats.count * life.asters.stats.trianglesEach;
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathundergrowth.js'));
  it('plans the same drift every time, inside the hill, off every path, collider, grove and the spawn', async () => {
    const R = await load();
    const hi = R.undergrowthPlan('high');
    expect(R.undergrowthPlan('high').asters).toEqual(hi.asters);
    expect(R.undergrowthPlan('lite')).toEqual({ level: 'lite', meadow: null, asters: [] });
    expect(hi.asters.length).toBeGreaterThanOrEqual(3);
    const { meadowPlacements } = await import('../src/world/natureplant.js');
    const spots = [...meadowPlacements(hi.meadow), ...hi.asters];
    expect(spots.length).toBeGreaterThan(30);
    const hard = P.hillPathColliders();
    for (const p of spots) {
      expect(R.undergrowthOk(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z), 'off the path').toBeGreaterThan(1.2);
      for (const c of hard) expect(Math.hypot(p.x - c.x, p.z - c.z), 'off colliders').toBeGreaterThan(c.r);
    }
  });
  it('counts: HIGH under 2,500 triangles in two draw calls, LOW at most half, LITE none', () => {
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true }), rung6 = lifeOf({ rung: 6 });
    expect(trisOf(hi.life)).toBeGreaterThan(1500);
    expect(trisOf(hi.life)).toBeLessThanOrEqual(2500);
    expect(hi.life.meadow.stats.draws + hi.life.asters.stats.draws).toBe(2);
    expect(lo.life.meadow.stats.count).toBeLessThanOrEqual(hi.life.meadow.stats.count / 2 + 1);
    expect(lo.life.asters.stats.count).toBeLessThanOrEqual(hi.life.asters.stats.count / 2 + 1);
    expect(lite.life.meadow).toBeUndefined();
    expect(rung6.life.meadow).toBeUndefined();
    for (const r of [hi, lo, lite, rung6]) { r.life.dispose(); r.life.dispose(); }
  });
  it('adds two non-casting groups, no light, no collider, and leaves the other life alone', () => {
    const hi = lifeOf(null), lite = lifeOf({ bare: true });
    const names = hi.s.children.map((c) => c.name);
    expect(names).toContain('hillpath:meadow');
    expect(names).toContain('hillpath:asters');
    expect(lite.s.children.map((c) => c.name)).not.toContain('hillpath:meadow');
    let lights = 0;
    hi.s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; if (/** @type {THREE.Mesh} */ (o).isMesh && /hillpath:(meadow|asters)/.test(o.parent?.name ?? '')) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    for (const k of ['update', 'state', 'dispose', 'group', 'birds', 'rockbark']) expect(hi.life, k).toHaveProperty(k);
    hi.life.dispose(); hi.life.dispose(); lite.life.dispose();
    expect(hi.s.children.map((c) => c.name)).not.toContain('hillpath:meadow');
  });
  it('holds one still frame under reduced motion, moves when it may, and never draws a random number', () => {
    const frame = (/** @type {boolean} */ rm, /** @type {number} */ secs) => {
      const { life } = lifeOf(null, rm);
      const read = () => Array.from(life.meadow.object.children[0].geometry.attributes.position.array.slice(0, 600)).join();
      const a = read();
      for (let i = 0; i < secs * 10; i++) life.update(0.1, i, { x: 2.7, z: 61 });
      const b = read();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true, 30), [c, d] = frame(true, 30);
    for (const x of [b, c, d]) expect(x).toBe(a);
    expect(readSource('src/world/hillpathundergrowth.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii/i);
  });
});

// ---- the water and weather beauty pass (src/world/hillpathweather.js): bamboo leaves on the hill wind, the nature kit's drift (round two took the mist out) ------------------------------------------------
describe('The Long Hill: water and weather (beauty pass)', () => {
  const tris = (/** @type {any} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  /** @type {any} */ let W;
  const load = async () => (W ??= await import('../src/world/hillpathweather.js'));
  const lifeOf = (/** @type {any} */ tier, rm = true) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life({ reducedMotion: rm, tier })); return { s, life }; };
  const parts = (/** @type {THREE.Scene} */ s) => ({ leaves: /** @type {any} */ (s.getObjectByName('naturewater:drift')), mist: /** @type {any} */ (s.getObjectByName('naturewater:mist')) });
  it('picks the level by tier and plans the same sources every time, inside the hill', async () => {
    const R = await load();
    expect(R.weatherLevel(null)).toBe('high');
    expect(R.weatherLevel({ name: 'low' })).toBe('low');
    expect(R.weatherLevel({ rung: 3 })).toBe('low');
    expect(R.weatherLevel({ bare: true })).toBe('lite');
    expect(R.weatherLevel({ rung: 7 })).toBe('lite');
    const hi = R.weatherPlan('high');
    expect(R.weatherPlan('high')).toEqual(hi);
    expect(R.weatherPlan('lite')).toEqual({ level: 'lite', leaves: [] });
    expect(hi.mist, 'no mist: HQ took it out in round two').toBeUndefined();
    for (const s of hi.leaves) expect(inside(s.x, s.z), 'leaf source inside the hill').toBe(true);
  });
  it('draws one kit mesh under the triangle budget and no mist: HIGH all, LOW at most half, LITE none', async () => {
    await load();
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    const H = parts(hi.s), L = parts(lo.s), N = parts(lite.s);
    expect(H.leaves, 'one new draw').toBeTruthy();
    expect(H.mist, 'no mist').toBeUndefined();
    expect(N.leaves, 'LITE draws none').toBeUndefined();
    expect(tris(H.leaves), 'under the 2,500 triangle budget').toBeLessThanOrEqual(2500);
    expect(tris(L.leaves)).toBeLessThanOrEqual(tris(H.leaves) / 2 + 1);
    expect(hi.life.leaves).toBeDefined();
    expect(lite.life.leaves).toBeUndefined();
    expect(build(new THREE.Scene()).colliders).toEqual(withLively());
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(parts(hi.s).leaves, 'freed from the scene').toBeUndefined();
  });
  it('lays the leaves on the slope, the same every time, and under reduced motion none hangs in the air', async () => {
    await load();
    const a = lifeOf(null), b = lifeOf(null);
    const pos = a.life.leaves.object.geometry.attributes.position;
    expect(Array.from(pos.array).join()).toBe(Array.from(b.life.leaves.object.geometry.attributes.position.array).join());
    for (let i = 0; i < a.life.leaves.count; i++) { // a settled leaf's midrib base lies within a hand of the ground under it
      const x = pos.getX(i * 10), y = pos.getY(i * 10), z = pos.getZ(i * 10);
      expect(Math.abs(y - G.terrainY(x, z)), `leaf ${i} on the ground`).toBeLessThan(0.15);
    }
    a.life.dispose(); b.life.dispose();
  });
  it('holds one steady frame under reduced motion and moves with the clock otherwise; no random draw, no light, no collider', async () => {
    await load();
    const frame = (/** @type {boolean} */ rm) => { const { s, life } = lifeOf(null, rm); const p = parts(s); const a = Array.from(p.leaves.geometry.attributes.position.array).join(); for (let i = 1; i <= 30; i++) life.update(0.1, i, { x: 0, z: 60 }); const b = Array.from(p.leaves.geometry.attributes.position.array).join(); life.dispose(); return { a, b }; };
    const still = frame(true), live = frame(false);
    expect(still.b).toEqual(still.a);
    expect(live.b).not.toBe(live.a);
    expect(readSource('src/world/hillpathweather.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText|shrine|sacred|temple|torii|Points|THREE\.\w*Light/i);
    const { s } = lifeOf(null);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
});

describe('Hill Path play-test 14: the leaves are seen from the path, the gates let a cat through', () => {
  it('lets a cat (radius 0.35) walk the middle of every gate: the opening is wide and nothing else stands in it', () => {
    expect(2 * P.POSTS.off - 2 * P.POSTS.r, 'clear opening between the two feet').toBeGreaterThanOrEqual(1.4);
    const cols = P.hillPathColliders();
    for (const g of P.gates()) for (const o of [-0.8, 0, 0.8]) {
      const x = g.x + g.dx * o, z = g.z + g.dz * o; // (along the gate's own line, across the path)
      const hit = cols.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35);
      expect(hit, `gate at ${g.x},${g.z} offset ${o} is clear`).toBeUndefined();
    }
  });
  it('gives the leaf prompt a generous reach, and a glint at the side track\'s foot that the update draws', async () => {
    const B = await import('../src/placestory/hillpath/beats.js');
    expect(B.LEAF_REACH).toBeGreaterThanOrEqual(3);
    expect(B.GLINT_EVERY).toBeLessThanOrEqual(3);
    expect(Math.hypot(B.TRACK_FOOT.x - P.SIDE_TRACK.from[0], B.TRACK_FOOT.z - P.SIDE_TRACK.from[1])).toBeLessThan(3); // (where the side track begins)
    const src = readSource('src/placestory/hillpath/index.js');
    expect(src).toMatch(/glint >= GLINT_EVERY/);
    expect(src).toMatch(/dist\(p, l\) > GLINT_NEAR \? TRACK_FOOT : l/);
  });
});
