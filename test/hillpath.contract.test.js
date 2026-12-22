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
    expect(tris).toBeLessThan(32500); // was 30000: the wild small animals (the beauty pass, hillpathwild.js, at most 2,500) join the scene when the life is made above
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

// ---- beauty pass: the wild small animals (a Japanese toad, a skink, a field mouse; hillpathwild*.js) ------------------------------------------------------------------------
describe('Hill Path: the wild small animals (beauty pass)', () => {
  const mk = async (opts = {}) => {
    const { createHillpathWild } = await import('../src/world/hillpathwild.js');
    const scene = new THREE.Scene();
    return { scene, wild: createHillpathWild({ scene, ...opts }) };
  };
  const trisOf = (scene) => {
    let n = 0, calls = 0;
    scene.traverse((o) => {
      const m = /** @type {THREE.InstancedMesh} */ (o);
      if (!m.isMesh) return;
      calls++;
      n += ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);
    });
    return { tris: n, calls };
  };
  it('is the same list every time (seeded), a few of each kind, capped', async () => {
    const W = await import('../src/world/hillpathwildplan.js');
    expect(W.wildSpots()).toEqual(W.wildSpots());
    for (const k of W.KINDS) expect(W.wildSpots().filter((s) => s.kind === k).length, k).toBe(W.WILD_COUNT[k]);
    expect(W.wildSpots().length).toBeLessThanOrEqual(10);
  });
  it('rests inside the world, beside the path and never on it, off every collider, story point and sound spot, on the level verge', async () => {
    const W = await import('../src/world/hillpathwildplan.js');
    for (const s of W.wildSpots()) {
      for (const [x, z] of [[s.ax, s.az], [s.bx, s.bz]]) {
        expect([s.id, inside(x, z)]).toEqual([s.id, true]);
        expect([s.id, P.onPath(x, z)]).toEqual([s.id, false]);
        expect(P.pathGap(x, z), s.id).toBeGreaterThanOrEqual(0.45);
        for (const c of colliders()) expect(Math.hypot(x - c.x, z - c.z), s.id).toBeGreaterThan(c.r + 0.5);
        for (const p of [...P.HILLPATH_POIS, ...L.SOUND_SPOTS]) expect(Math.hypot(x - p.x, z - p.z), s.id).toBeGreaterThan(2);
        expect(G.nearShape(x, z).gap, s.id).toBeLessThan(0);
      }
    }
  });
  it('is drawn as three instanced meshes (one a kind), at most 2,500 triangles, nothing casting, no light, no texture', async () => {
    const { scene, wild } = await mk();
    const { tris, calls } = trisOf(scene);
    expect(calls).toBe(3);
    expect(tris).toBeLessThanOrEqual(2500);
    scene.traverse((o) => {
      expect(o.isLight).toBeFalsy();
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh) return;
      expect(m.castShadow, m.name).toBe(false);
      expect(/** @type {THREE.MeshStandardMaterial} */ (m.material).map ?? null, m.name).toBeNull();
    });
    wild.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('keeps at most half on LOW and none on LITE', async () => {
    const W = await import('../src/world/hillpathwildplan.js');
    const full = await mk(), low = await mk({ tier: { name: 'low', rung: 3 } }), lite = await mk({ tier: { shadows: false } }), bare = await mk({ tier: { bare: true } });
    const count = (w) => W.KINDS.reduce((n, k) => n + w.wild.state().kinds[k].length, 0);
    expect(count(low)).toBeLessThanOrEqual(count(full) / 2);
    expect(count(low)).toBeGreaterThan(0);
    expect(trisOf(low.scene).tris).toBeLessThanOrEqual(trisOf(full.scene).tris / 2);
    expect(count(lite)).toBe(0);
    expect(trisOf(lite.scene)).toEqual({ tris: 0, calls: 0 });
    expect(count(bare)).toBe(0);
    for (const w of [full, low, lite, bare]) w.wild.dispose();
  });
  it('gives the same result for the same clock, holds one still frame under reduced motion, and moves otherwise', async () => {
    const run = async (opts) => {
      const { wild } = await mk(opts);
      for (let i = 0; i < 400; i++) wild.update(0.1, i * 0.1, { x: 0, z: 70 });
      return JSON.stringify(wild.state().kinds);
    };
    expect(await run({ reducedMotion: false })).toBe(await run({ reducedMotion: false }));
    const still = await mk({ reducedMotion: true }), first = JSON.stringify(still.wild.state().kinds);
    for (let i = 0; i < 300; i++) still.wild.update(0.1, i * 0.1, { x: 0, z: 40 });
    expect(JSON.stringify(still.wild.state().kinds)).toBe(first);
    expect(still.wild.state().frames).toBe(0);
    const live = await mk({ reducedMotion: false });
    for (let i = 0; i < 600; i++) live.wild.update(0.1, i * 0.1, undefined);
    expect(JSON.stringify(live.wild.state().kinds)).not.toBe(first);
  });
  it('stays between its two resting places, off the path, whatever the cat does, and never moves faster than a trot', async () => {
    const W = await import('../src/world/hillpathwildplan.js');
    for (const s of W.wildSpots()) {
      const a = W.wildState(s);
      let T = 0, fastest = 0;
      for (let i = 0; i < 1500; i++, T += 0.1) {
        const x0 = a.x, z0 = a.z;
        W.stepWild(a, 0.1, T, i % 400 < 200 ? { x: s.ax + 0.8, z: s.az + 0.3 } : undefined);
        fastest = Math.max(fastest, Math.hypot(a.x - x0, a.z - z0) / 0.1);
        expect(Math.hypot(a.x - s.ax, a.z - s.az), s.id).toBeLessThanOrEqual(Math.hypot(s.bx - s.ax, s.bz - s.az) + 0.05);
        expect([s.id, P.onPath(a.x, a.z)]).toEqual([s.id, false]);
      }
      expect(fastest, s.id).toBeLessThan(0.7);
    }
  });
  it('is plain: no clock, no random number, no text, no people, no light', () => {
    for (const f of ['src/world/hillpathwildplan.js', 'src/world/hillpathwildparts.js', 'src/world/hillpathwild.js']) {
      expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|CanvasTexture|fillText|src\/people|worship|shrine|sacred|pray|temple|statue|PointLight|emissive/i);
    }
    expect(readSource('src/world/hillpathwildplan.js')).not.toMatch(/from 'three'/);
  });
});
