// The Rock Canyon contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the world builder uses the plan (test/rockcanyon.contract.test.js holds the plan's own numbers); here the walk is checked on the real ground: every free point reachable from the
// spawn, the carved stair never drops her, nothing stands on a path, the walls have no gap, the facades and the water sit where the plan says, and the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/canyonplan.js';
import * as R from '../src/world/rockcanyonplan.js';
import { createCanyonGround } from '../src/world/canyonground.js';

stubCanvasDocument();
const { loadCanyonStages } = await import('../src/world/canyonstages.js');
await loadCanyonStages();
const { build } = await import('../src/world/canyon.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

const ground = createCanyonGround();
const colliders = P.canyonColliders();
const inCollider = (x, z) => colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
const free = (x, z) => P.canWalk(x, z) && !inCollider(x, z);

describe('Rock Canyon: the plan, as the world uses it', () => {
  it('takes its name, bounds, spawn and places of interest from the plan file, not a copy', () => {
    expect(P.CANYON_NAME).toBe(R.ROCKCANYON_NAME);
    expect(P.CANYON_BOUNDS).toBe(R.ROCKCANYON_BOUNDS);
    expect(P.CANYON_SPAWN).toBe(R.ROCKCANYON_SPAWN);
    expect(P.CANYON_POIS).toBe(R.ROCKCANYON_POIS);
    expect(P.CANYON_POIS.length).toBeGreaterThanOrEqual(2);
  });
  it('keeps the plan plain: no THREE, no clock, no Math.random in the plan, the heights or the ground', () => {
    for (const f of ['src/world/rockcanyonplan.js', 'src/world/canyonplan.js', 'src/world/canyonground.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|from 'three'/);
    for (const f of ['src/world/canyon.js', 'src/world/canyonland.js', 'src/world/canyonprops.js', 'src/world/canyonstageb.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Rock Canyon: walking it', () => {
  // a 0.25 m flood over the real ground: a step counts only if the cat's own rule (ground.canStep) allows it
  const step = 0.25, B = P.CANYON_BOUNDS;
  const seen = new Set();
  const key = (i, j) => `${i},${j}`;
  const q = [[Math.round(P.CANYON_SPAWN.x / step), Math.round(P.CANYON_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    if (seen.has(key(i, j)) || !free(i * step, j * step)) continue;
    seen.add(key(i, j));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ground.canStep(i * step, j * step, (i + a) * step, (j + b) * step)) q.push([i + a, j + b]);
  }
  it('reaches every free point of the floor, the stair and the terrace from the spawn', () => {
    const lost = [];
    for (let x = B.minX; x <= B.maxX; x += step) for (let z = B.minZ; z <= B.maxZ; z += step) if (free(x, z) && !seen.has(key(Math.round(x / step), Math.round(z / step)))) lost.push([x, z]);
    expect(lost.slice(0, 5)).toEqual([]);
    expect(seen.size).toBeGreaterThan(18000); // about 1,200 m2 of floor, stair and terrace
  });
  it('reaches the spring, the points of interest, the echo stones, the lamp, the hall door and the cistern rim', () => {
    const reach = (p) => seen.has(key(Math.round(p.x / step), Math.round(p.z / step)));
    for (const p of [...P.CANYON_POIS, ...P.ECHO_STONES, P.LAMP_WALL, { x: P.SPRING.x, z: P.SPRING.z - 1.5 }, { x: P.CISTERN.x, z: P.CISTERN.z + P.CISTERN.r + 0.8 }]) expect(reach(p), `${p.x},${p.z}`).toBe(true);
  });
  it('rolls the floor gently (0.6 m at most, never steeper than 1 in 3) and starts the stair from level ground', () => {
    let hi = -Infinity, lo = Infinity, steepest = 0;
    for (const f of P.FLOOR) {
      for (let x = f.minX; x <= f.maxX; x += 0.5) for (let z = f.minZ; z <= f.maxZ; z += 0.5) {
        if (P.onStair(x, z) || !P.onFloor(x, z)) continue;
        const y = P.relief(x, z);
        hi = Math.max(hi, y); lo = Math.min(lo, y);
        steepest = Math.max(steepest, Math.abs(P.relief(x + 0.1, z) - y) / 0.1, Math.abs(P.relief(x, z + 0.1) - y) / 0.1);
      }
    }
    expect(hi - lo).toBeLessThanOrEqual(P.RELIEF_MAX);
    expect(steepest).toBeLessThan(1 / 3);
    expect(P.relief(P.STAIR.x, P.STAIR.fromZ)).toBeCloseTo(0, 9);
  });
  it('carves the stair in 0.2 m risers she walks both ways, and never drops her', () => {
    expect(P.RISER).toBe(0.2);
    const x = P.STAIR.x;
    let prev = P.canyonY(x, P.STAIR.fromZ + 0.5), risers = 0;
    for (let z = P.STAIR.fromZ + 0.5; z >= P.TERRACE.minZ + 1; z -= 0.05) {
      const y = P.canyonY(x, z);
      const d = y - prev;
      expect(d, `z ${z}`).toBeGreaterThanOrEqual(-1e-9); // up, never down
      if (d > 1e-9) { risers += 1; expect(d).toBeLessThanOrEqual(P.RISER + 1e-9); }
      expect(ground.canStep(x, z + 0.05, x, z), `up at ${z}`).toBe(true);
      expect(ground.canStep(x, z, x, z + 0.05), `down at ${z}`).toBe(true);
      prev = y;
    }
    expect(prev).toBeCloseTo(P.TERRACE_Y, 9);
    expect(P.TERRACE_Y).toBeCloseTo(P.STEPS * P.RISER, 9); // nine 0.2 m risers: eight treads and the terrace's lip
    // each riser is one slope of RAMP metres, under the ground's own grade limit, so a frame's 0.05 m move is legal (src/ground.js)
    expect(P.RISER / P.RAMP).toBeLessThan(0.5);
    expect(risers).toBeGreaterThanOrEqual(P.STEPS * Math.floor(P.RAMP / 0.05) - 2 * P.STEPS);
    for (const dx of [-1.2, 0, 1.2]) for (let z = P.STAIR.fromZ + 0.5; z > P.TERRACE.maxZ + 1; z -= 0.1) expect(ground.canStep(P.STAIR.x + dx, z, P.STAIR.x + dx, z - 0.1)).toBe(true);
  });
  it('is walled in: rock beside the walk stops her both ways, and the outline is one closed loop with ground inside every edge and none outside', () => {
    const loop = P.outline();
    expect(loop.length).toBeGreaterThanOrEqual(8);
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length], len = Math.hypot(b.x - a.x, b.z - a.z);
      for (let u = 0.05; u < 1; u += 0.1) {
        const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
        expect(P.canWalk(x - a.nx * 0.2, z - a.nz * 0.2), `inside ${x},${z}`).toBe(true);
        expect(P.canWalk(x + a.nx * 0.2, z + a.nz * 0.2), `outside ${x},${z}`).toBe(false);
        expect(ground.canStep(x - a.nx * 0.2, z - a.nz * 0.2, x + a.nx * 0.4, z + a.nz * 0.4), `wall ${x},${z}`).toBe(false);
      }
      expect(len).toBeGreaterThan(0);
      expect(b.x === a.x || b.z === a.z).toBe(true); // axis-aligned, so the loop joins end to end
    });
    expect(P.canyonY(B_OUT.x, B_OUT.z)).toBe(P.WALL_Y);
  });
  it('keeps the spawn on the floor and on the first path', () => {
    expect(P.onFloor(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(free(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z)).toBe(true);
  });
});
const B_OUT = { x: -54, z: 20 }; // well outside the chain, in the rock

describe('Rock Canyon: what stands where', () => {
  it('puts nothing on a path: no collider across any path\'s middle, and every rock and bush off it', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
      for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; expect(inCollider(x, z), `path ${ax},${az} at ${x},${z}`).toBe(false); }
    }
    for (const r of [...P.canyonRocks(), ...P.oleanders()]) expect(P.pathGap(r.x, r.z)).toBeGreaterThan(0);
  });
  it('keeps every path on ground she can walk', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.02) expect(P.canWalk(ax + (bx - ax) * t, az + (bz - az) * t), `${ax},${az}`).toBe(true);
  });
  it('stands each of the twelve facades on a straight stretch of wall at least 5 m long, facing the floor', () => {
    expect(P.FACADES).toHaveLength(12);
    for (const f of P.FACADES) {
      const into = P.facadeFacing(f); // +1: the floor is south of the facade's wall (row A)
      for (const dx of [-2.5, -1, 0, 1, 2.5]) {
        expect(P.canWalk(f.x + dx, f.z + into * 0.2), `${f.row} ${f.x} floor at ${dx}`).toBe(true);
        expect(P.canWalk(f.x + dx, f.z - into * 0.2), `${f.row} ${f.x} rock at ${dx}`).toBe(false);
      }
    }
  });
  it('runs the water channel and the spring on the floor, up the stair\'s west edge, into the cistern', () => {
    expect(P.CHANNEL.width).toBe(0.4);
    expect(P.CHANNEL.depth).toBe(0.15);
    const pts = P.CHANNEL.pts;
    for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t <= 1; t += 0.05) expect(P.canWalk(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t), `segment ${i}`).toBe(true);
    const end = pts[pts.length - 1];
    expect(Math.hypot(end[0] - P.CISTERN.x, end[1] - P.CISTERN.z)).toBeLessThan(P.CISTERN.r);
    expect(pts[0]).toEqual([P.SPRING.x, P.SPRING.z]);
  });
});

describe('Rock Canyon: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the raised ground, the evening look, nothing alive', () => {
    expect(area.name).toBe('Rock Canyon');
    expect(area.bounds).toEqual(P.CANYON_BOUNDS);
    expect(area.spawn).toEqual(P.CANYON_SPAWN);
    expect(area.colliders).toEqual(colliders);
    expect(area.pois).toHaveLength(P.CANYON_POIS.length);
    expect(area.ground.flat).toBe(false);
    expect(area.ground.y(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z)).toBe(P.relief(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z));
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
    for (const k of ['collectibles', 'scenics', 'critterSpawns', 'moments', 'waters', 'perches']) expect(area[k], k).toHaveLength(0);
  });
  it('draws the land, the walls, the facades and the water in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['canyon:floor', 'canyon:terrace', 'canyon:walls', 'canyon:facade', 'canyon:water', 'canyon:stair', 'canyon:rocks']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(15000); // the design's world total, about 15,000 with the life to come
    expect(scene.children.length).toBeLessThan(30);
  });
  it('has no NaN in any mesh (a bad corner would draw nothing and say nothing)', () => {
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) for (const v of m.geometry.attributes.position.array) if (!Number.isFinite(v)) throw new Error(`${m.name} has a NaN`); });
  });
  it('has life (slice 2) but no jobs and no story yet (later slices)', () => {
    expect(typeof area.life).toBe('function');
    expect(area.jobFlags).toBeUndefined();
  });
});

describe('Rock Canyon: the life (slice 2)', () => {
  const poseMod = import('../src/world/canyonlifepose.js');
  it('puts the animals on the plan\'s spots when still, and nowhere else', async () => {
    const Zp = await poseMod, plan = await import('../src/world/rockcanyonlifeplan.js');
    const out = { x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 };
    Zp.kitPose(0, undefined, out);
    expect([out.x, out.z]).toEqual([plan.FOX_KIT.spot.x, plan.FOX_KIT.spot.z]);
    Zp.camelPose(plan.CAMEL_CALF, 0, undefined, out);
    expect([out.x, out.z]).toEqual([plan.CAMEL_CALF.spot.x, plan.CAMEL_CALF.spot.z]);
    plan.FAR_CAMELS.forEach((c) => { Zp.camelPose(c, 0, undefined, out); expect([out.x, out.z]).toEqual([c.spot.x, c.spot.z]); });
  });
  it('keeps every animal on its route, inside the bounds, for a long stretch of the clock (a pure function of T)', async () => {
    const Zp = await poseMod, plan = await import('../src/world/rockcanyonlifeplan.js');
    const B = R.ROCKCANYON_BOUNDS, out = { x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 }, again = { ...out };
    for (let T = 0; T < 600; T += 1.7) {
      for (const f of [() => Zp.kitPose(T, undefined, out), () => Zp.camelPose(plan.CAMEL_CALF, T, undefined, out), ...plan.FAR_CAMELS.map((c) => () => Zp.camelPose(c, T, undefined, out))]) {
        f();
        expect(Number.isFinite(out.x + out.z + out.yaw)).toBe(true);
        expect(out.x >= B.minX && out.x <= B.maxX && out.z >= B.minZ && out.z <= B.maxZ).toBe(true);
      }
      Zp.kitPose(T, undefined, out); Zp.kitPose(T, undefined, again);
      expect(again).toEqual(out);
    }
  });
  it('moves the kit along its route and gently turns its head to her within the radius, never beyond it', async () => {
    const Zp = await poseMod, plan = await import('../src/world/rockcanyonlifeplan.js');
    const a = { x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 }, b = { ...a };
    Zp.kitPose(0, undefined, a); Zp.kitPose(10, undefined, b);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5);
    Zp.kitPose(10, { x: b.x + 3, z: b.z + 3 }, a);
    expect([a.x, a.z]).toEqual([b.x, b.z]); // (she never changes where it is: nothing chases, nothing flees)
    expect(a.look).not.toBe(0);
    expect(Math.abs(a.look)).toBeLessThanOrEqual(1);
    Zp.kitPose(10, { x: b.x + Zp.LOOK_R + 1, z: b.z }, a);
    expect(a.look).toBe(0);
    expect(plan.CAST_COUNTS.people).toBe(0);
  });
  it('keeps every camel the plan\'s 1.5 m from her, whatever the time', async () => {
    const Zp = await poseMod, plan = await import('../src/world/rockcanyonlifeplan.js');
    const out = { x: 0, z: 0, yaw: 0, look: 0, moving: false, wag: 0 };
    for (const c of [plan.CAMEL_CALF, ...plan.FAR_CAMELS]) for (let T = 0; T < 200; T += 7) {
      Zp.camelPose(c, T, undefined, out);
      const cat = { x: out.x - 0.4, z: out.z };
      Zp.camelPose(c, T, cat, out);
      expect(Math.hypot(out.x - cat.x, out.z - cat.z)).toBeGreaterThanOrEqual(plan.CAMEL_CARE.keepDistance - 1e-9);
    }
  });
  it('builds, holds still under reduced motion, plays only existing quiet sounds, and disposes twice', async () => {
    const plan = await import('../src/world/rockcanyonlifeplan.js');
    const play = (reducedMotion, audio) => {
      const s = new THREE.Scene(), life = build(s).life({ reducedMotion, audio });
      for (let i = 0; i < 80; i++) life.update(0.1, i * 0.1, { x: plan.FOX_KIT.spot.x + 1, z: plan.FOX_KIT.spot.z });
      const st = life.state();
      expect(life.group.children.map((c) => c.name)).toEqual(expect.arrayContaining(['canyon:fox-cub', 'canyon:camel-calf', 'canyon:trough', 'canyon:far-camel-0', 'canyon:far-camel-1']));
      life.group.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) for (const v of m.geometry.attributes.position.array) if (!Number.isFinite(v)) throw new Error(`${m.name} has a NaN`); });
      expect(() => { life.dispose(); life.dispose(); life.update(0.1, 0, undefined); }).not.toThrow();
      return st;
    };
    const calls = [];
    const audio = { meow: (...a) => calls.push(a), cluck() {}, crow() {} };
    const moving = play(false, audio), still = play(true, undefined);
    expect([still.kit.x, still.kit.z]).toEqual([plan.FOX_KIT.spot.x, plan.FOX_KIT.spot.z]);
    expect(moving.kit.x === still.kit.x && moving.kit.z === still.kit.z).toBe(false);
    expect(calls.length).toBeGreaterThan(0);
    for (const [vol] of calls) expect(vol).toBeLessThanOrEqual(0.2);
    expect(moving.sounds).toBe(calls.length);
  });
  it('is pure: no clock, no random number, no THREE in the pose file, nothing frightening in the sources', () => {
    for (const f of ['src/world/canyonlifepose.js', 'src/world/canyonlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/canyonlifepose.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/canyonlife.js').replace(/\/\/.*$/gm, '')).not.toMatch(/\b(whip|rider|saddle|caravan|tent)\b/i);
  });
});

describe('Rock Canyon: the switch', () => {
  it('is reached only by ?canyon=1, through a loader and an entry module', () => {
    expect(typeof AREA_LOADERS.canyon).toBe('function');
    expect(AREA_ENTRY_MODULES.canyon).toEqual(['src/world/canyon.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?canyon=1')).toBe('canyon');
      expect(search('')).toBeNull();
      expect(search('?canyon=0')).toBeNull();
      expect(search('?hollow=1')).not.toBe('canyon');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
});
