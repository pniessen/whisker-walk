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
import { PLAN as LIVELY } from '../src/world/lively/plans/canyon.js';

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
    expect(area.colliders.slice(0, colliders.length)).toEqual(colliders); // (the lively plan's small things follow the plan's)
    expect(area.pois).toHaveLength(P.CANYON_POIS.length);
    expect(area.ground.flat).toBe(false);
    expect(area.ground.y(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z)).toBe(P.relief(P.CANYON_SPAWN.x, P.CANYON_SPAWN.z));
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap);
    for (const k of ['waters']) expect(area[k], k).toHaveLength(0);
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
  it('spring rings: deterministic, inside the spring clear of the rim stones and colliders, capped, LOW half, LITE none, still frame fixed, no light, no collider, one draw', async () => {
    const S = await import('../src/world/canyonspring.js');
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 });
    expect(full.life.rings.mesh.count).toBeLessThanOrEqual(3);
    expect(low.life.rings.mesh.count).toBe(1);
    expect(lite.life.rings).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:spring-rings')).toBeUndefined();
    for (const T of [0, 0.4, 1.3, 2.69, 9.9, 123.4]) {
      full.life.rings.update(T);
      const a = full.life.rings.state(); full.life.rings.update(T);
      expect(full.life.rings.state()).toEqual(a);
      for (const r of a) {
        expect(Math.hypot(r.x - P.SPRING.x, r.z - P.SPRING.z) + r.r, `ring ${r.k} at ${T}`).toBeLessThan(P.SPRING.r);
        expect(inCollider(r.x, r.z)).toBe(false);
      }
    }
    expect(S.ringOrigin(5, 1)).toEqual(S.ringOrigin(5, 1));
    const frame = (T) => { const m = mk(null, true); m.life.update(0.1, T, undefined); m.life.update(0.1, T + 5, undefined); return [...m.life.rings.mesh.instanceMatrix.array, ...m.life.rings.mesh.instanceColor.array]; };
    expect(frame(1)).toEqual(frame(40));
    const lights = []; let rings = 0, tris = 0;
    full.s.traverse((o) => { if (o.isLight) lights.push(o); if (o.name === 'canyon:spring-rings') { rings++; tris += o.geometry.index.count / 3 * o.count; expect(o.castShadow).toBe(false); expect(o.material.depthWrite).toBe(false); } });
    expect(lights).toHaveLength(0);
    expect(rings).toBe(1);
    expect(tris).toBeLessThan(100);
    expect(readSource('src/world/canyonspring.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    full.life.dispose(); low.life.dispose();
  });
  it('ground texture: the floor wears its grain map, the soil colours are fixed, the stones are seeded, inside the floor, off paths, water and colliders, capped, LOW half, LITE none, steady, one draw', async () => {
    const S = await import('../src/world/canyonsoil.js');
    const T = await import('../src/world/canyonstones.js');
    const floor = new THREE.Scene(); build(floor);
    const fm = floor.getObjectByName('canyon:floor');
    expect(fm.material.map).toBeTruthy(); expect(fm.material.bumpMap).toBeTruthy();
    expect(fm.geometry.attributes.uv.getX(7)).toBeCloseTo(fm.geometry.attributes.position.getX(7) / S.SOIL.tile, 5);
    const a = S.createSoilTextures(), b = S.createSoilTextures();
    expect(Buffer.from(a.map.image.data).equals(Buffer.from(b.map.image.data))).toBe(true);
    for (const [x, z] of [[-40, 0], [-20, -3], [3, 1], [-51, 4], [10, 5]]) expect(S.soilColour(x, z, 0)).toBe(S.soilColour(x, z, 0));
    expect(S.soilColour(-51, 4, 0)).not.toBe(S.soilColour(-30, -1, 0)); // damp ground by the spring, the packed walk in the middle: not one flat colour
    const plan = T.stonePlan();
    expect(T.stonePlan()).toEqual(plan);
    expect(plan.length).toBeGreaterThan(40);
    for (const s of plan) {
      expect(P.onFloor(s.x, s.z), `${s.kind} at ${s.x},${s.z}`).toBe(true);
      expect(P.pathGap(s.x, s.z), `${s.kind} on a path at ${s.x},${s.z}`).toBeGreaterThan(0.2);
      expect(inCollider(s.x, s.z)).toBe(false);
      expect(S.channelGap(s.x, s.z)).toBeGreaterThan(0.4);
      expect(s.r * s.sy * 1.75, 'low enough to walk over').toBeLessThanOrEqual(0.3);
    }
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const tris = (m) => m.geometry.attributes.position.count / 3;
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(tris(full.life.stones.mesh)).toBeLessThanOrEqual(2500); // the pass's triangle budget
    expect(tris(low.life.stones.mesh)).toBeLessThanOrEqual(tris(full.life.stones.mesh) * 0.6);
    expect(tris(low.life.stones.mesh)).toBeGreaterThan(0);
    expect(lite.life.stones).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:ground-stones')).toBeUndefined();
    still.life.update(0.1, 3, undefined); still.life.update(0.1, 90, undefined);
    expect([...still.life.stones.mesh.geometry.attributes.position.array]).toEqual([...full.life.stones.mesh.geometry.attributes.position.array]);
    const lights = []; let meshes = 0;
    full.s.traverse((o) => { if (o.isLight) lights.push(o); if (o.name === 'canyon:ground-stones') { meshes++; expect(o.castShadow).toBe(false); } });
    expect(lights).toHaveLength(0); expect(meshes).toBe(1);
    for (const f of ['src/world/canyonsoil.js', 'src/world/canyonstones.js']) expect(readSource(f), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('big plants: two trees and the four oleanders from the nature kit, seeded, trees rooted at the wall foot, a bush on every oleander collider on every tier, off paths and water, capped, LOW about half, LITE plain bushes, steady, two draws', async () => {
    const C = await import('../src/world/canyonplants.js');
    const { channelGap } = await import('../src/world/canyonsoil.js');
    expect(C.plantPlacements()).toEqual(C.plantPlacements());
    const { trees, shrubs } = C.plantPlacements();
    expect(trees.length).toBe(2); expect(shrubs.length).toBe(4);
    for (const t of trees) {
      expect(P.onFloor(t.x, t.z), `tree at ${t.x},${t.z} is past the floor's edge`).toBe(false); // no walkable ground under a trunk
      expect(P.onFloor(t.x, t.z + (t.z > 0 ? -0.6 : 0.6)) || P.onFloor(t.x + (t.x > 0 ? -0.6 : 0.6), t.z), 'half a metre from the floor').toBe(true);
      expect(P.pathGap(t.x, t.z)).toBeGreaterThan(1.5);
      expect(channelGap(t.x, t.z)).toBeGreaterThan(0.5);
      expect(inCollider(t.x, t.z)).toBe(false);
      for (const f of P.FACADES) expect(Math.hypot(t.x - f.x, t.z - f.z), `tree near facade ${f.x},${f.z}`).toBeGreaterThan(6);
    }
    const ole = P.oleanders();
    shrubs.forEach((s, i) => {
      expect([s.x, s.z]).toEqual([ole[i].x, ole[i].z]); // one bush on each of the plan's own spots, so each collider has a plant on it
      expect(P.onFloor(s.x, s.z)).toBe(true);
      expect(s.scale).toBeLessThan(ole[i].s); // separate and small: a thicket is what hid the fox and the tomb front
      for (const o of shrubs) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z), 'bushes stand apart').toBeGreaterThan(1.5);
      expect(Math.hypot(s.x - P.SPRING.x, s.z - P.SPRING.z)).toBeGreaterThan(P.SPRING.r + 1);
    });
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(full.life.plants.triangles()).toBeLessThanOrEqual(C.PLANTS.maxTris);
    expect(full.life.plants.triangles()).toBeGreaterThan(1500);
    expect(low.life.plants.triangles()).toBeLessThanOrEqual(full.life.plants.triangles() * 0.75);
    const count = (m) => m.parts[1].stats.count;
    expect(count(low.life.plants)).toBe(4); // LOW keeps every oleander (their colliders stay), so no collider is left without a bush
    expect(lite.life.plants.parts.length).toBe(0); // the kit draws nothing on LITE: only the plain bushes stand on the colliders
    expect(lite.life.group.getObjectByName('canyon:trees')).toBeUndefined();
    expect(lite.life.group.getObjectByName('canyon:oleanders')).toBeUndefined();
    expect(lite.life.group.getObjectByName('canyon:plain-bushes')).toBeTruthy();
    const names = []; full.s.traverse((o) => { if (o.name === 'canyon:trees' || o.name === 'canyon:oleanders') { names.push(o.name); expect(o.children.length).toBe(1); expect(o.children[0].castShadow).toBe(false); } if (o.isLight) throw new Error('a light'); });
    expect(names.sort()).toEqual(['canyon:oleanders', 'canyon:trees']);
    const pos = (l) => [...l.life.plants.parts[0].object.children[0].geometry.attributes.position.array];
    still.life.update(0.1, 3, { x: -40, z: 6 }); still.life.update(0.1, 90, { x: -41, z: 5 });
    expect(pos(still)).toEqual(pos(full)); // the geometry never changes; the wind lives in the shader, and reduced motion holds the kit's one still frame
    expect(still.life.plants.parts[0].object.children[0].material.userData.plantUniforms).toBeTruthy();
    expect(readSource('src/world/canyonplants.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('undergrowth: dry-grass and wildflower drifts on three banks and ferns at the water, from the kit, seeded, off paths, water, colliders, story spots and animals, capped, LOW about half, LITE none, steady, two draws', async () => {
    const U = await import('../src/world/canyonundergrowth.js');
    const { channelGap } = await import('../src/world/canyonsoil.js');
    const SS = await import('../src/placestory/canyon/spots.js');
    const { CAMEL_CALF } = await import('../src/world/rockcanyonlifeplan.js');
    expect(U.tuftSpots()).toEqual(U.tuftSpots());
    expect(U.fernSpots()).toEqual(U.fernSpots());
    const tufts = U.tuftSpots(), ferns = U.fernSpots();
    expect(tufts.length).toBeGreaterThan(40); // a bank that is plainly planted
    expect(ferns.length).toBe(U.UNDERGROWTH.ferns.length); // every planned fern found room
    const drifts = U.UNDERGROWTH.drifts;
    for (const t of tufts) {
      expect(drifts.some((d) => t.x >= d.minX && t.x <= d.maxX && t.z >= d.minZ && t.z <= d.maxZ), `tuft ${t.x},${t.z} outside the drifts`).toBe(true);
      expect(P.onFloor(t.x, t.z)).toBe(true);
      expect(P.pathGap(t.x, t.z), 'nothing on the path').toBeGreaterThan(0.5);
      expect(channelGap(t.x, t.z)).toBeGreaterThan(0.4);
      expect(inCollider(t.x, t.z)).toBe(false);
      expect(t.scale).toBeLessThanOrEqual(1.6);
      expect(Math.hypot(t.x - CAMEL_CALF.spot.x, t.z - CAMEL_CALF.spot.z), 'clear of the calf').toBeGreaterThan(2.5);
      for (const s of [...SS.GLINT_SPOTS, SS.RIM, SS.DOOR, SS.SHELF, SS.JAR_SPOT, SS.JAR_DOWN, SS.LAMP]) expect(Math.hypot(t.x - s.x, t.z - s.z)).toBeGreaterThan(1.2);
    }
    for (const f of ferns) {
      expect(P.onFloor(f.x, f.z)).toBe(true);
      expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.5);
      expect(channelGap(f.x, f.z), 'a fern never stands in the channel').toBeGreaterThan(0.4);
      expect(Math.hypot(f.x - P.SPRING.x, f.z - P.SPRING.z)).toBeGreaterThan(P.SPRING.r + 0.5);
      expect(inCollider(f.x, f.z)).toBe(false);
      expect(f.scale, 'kit size or smaller').toBeLessThanOrEqual(1);
    }
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(full.life.under.triangles()).toBeLessThanOrEqual(U.UNDERGROWTH.maxTris);
    expect(full.life.under.triangles()).toBeGreaterThan(1500);
    expect(low.life.under.triangles()).toBeLessThanOrEqual(full.life.under.triangles() * 0.6);
    expect(lite.life.under).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:meadow')).toBeUndefined();
    const names = []; full.s.traverse((o) => { if (o.name === 'canyon:meadow' || o.name === 'canyon:ferns') { names.push(o.name); expect(o.children.length).toBe(1); expect(o.children[0].castShadow).toBe(false); } if (o.isLight) throw new Error('a light'); });
    expect(names.sort()).toEqual(['canyon:ferns', 'canyon:meadow']);
    const pos = (l) => [...l.life.under.parts[0].object.children[0].geometry.attributes.position.array];
    still.life.update(0.1, 3, { x: -45, z: 4 }); still.life.update(0.1, 90, { x: -40, z: 5 });
    expect(pos(still)).toEqual(pos(full)); // the wind lives in the shader; reduced motion holds the kit's one still frame
    expect(readSource('src/world/canyonundergrowth.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('rock and bark: the walls\' layered rock skin (courses of blocks end to end, no loose shelves or cracks), the fallen stone and the facades\' and hall\'s weathering are the same every time, inside the canyon, off paths and colliders, capped, LOW about half, LITE none, still under reduced motion, one draw, no light', async () => {
    const R = await import('../src/world/canyonrock.js'), W = await import('../src/world/canyonrockwork.js');
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), again = mk(null, true), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 });
    const arr = (m) => [...m.life.rock.mesh.geometry.attributes.position.array, ...m.life.rock.mesh.geometry.attributes.color.array];
    expect(arr(again)).toEqual(arr(full)); // same seed, same stone; reduced motion shows the very same frame (nothing here moves)
    again.life.update(0.1, 50, undefined);
    expect(arr(again)).toEqual(arr(full));
    const tris = (m) => m.life.rock.mesh.geometry.attributes.position.count / 3;
    expect(tris(full)).toBeGreaterThan(1500); // a rich pass, not one dot
    expect(tris(full)).toBeLessThanOrEqual(R.ROCK.cap);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) * 0.55);
    expect(tris(low)).toBeGreaterThan(tris(full) * 0.4);
    expect(lite.life.rock).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:rock-detail')).toBeUndefined();
    const B = P.CANYON_BOUNDS, m = P.WALL_LEAN + 1, pos = full.life.rock.mesh.geometry.attributes.position.array; // the walls themselves lean back out of the bounds as they rise: the detail may follow them, no further
    for (let i = 0; i < pos.length; i += 3) {
      if (!Number.isFinite(pos[i] + pos[i + 1] + pos[i + 2])) throw new Error('rock detail has a NaN');
      if (pos[i] < B.minX - m || pos[i] > B.maxX + m || pos[i + 2] < B.minZ - m || pos[i + 2] > B.maxZ + m) throw new Error(`rock detail leaves the canyon at ${pos[i]},${pos[i + 2]}`);
    }
    expect(R.boulderSpots(colliders).length + W.facadeChips(colliders).length).toBeGreaterThan(8);
    for (const b of R.boulderSpots(colliders)) { expect(W.stoneClear(b.x, b.z, colliders), `boulder at ${b.x},${b.z}`).toBe(true); expect(P.pathGap(b.x, b.z) - b.r, `boulder at ${b.x},${b.z} reaches a path`).toBeGreaterThan(-0.3); }
    for (const c of W.facadeChips(colliders)) expect(W.stoneClear(c.x, c.z, colliders), `chip at ${c.x},${c.z}`).toBe(true);
    let rocks = 0, lights = 0;
    full.s.traverse((o) => { if (o.isLight) lights++; if (o.name === 'canyon:rock-detail') { rocks++; expect(o.castShadow).toBe(false); } });
    expect(rocks).toBe(1);
    expect(lights).toBe(0);
    const src = ['canyonrock', 'canyonrockwork', 'canyonwall', 'canyonsoup'].map((f) => readSource(`src/world/${f}.js`)).join('\n');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, again, low, lite]) m.life.dispose();
  });
  it('light and color: round pools of shade under the rocks, the oleanders and the cistern and a soft fade at the wall foot, one see-through mesh, seeded, inside the canyon, capped, LOW half, LITE none, still under reduced motion, no light; the walls glow toward the sun and cool away from it', async () => {
    const Lt = await import('../src/world/canyonlight.js');
    expect(Lt.lightPlan()).toEqual(Lt.lightPlan());
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), again = mk(null, true), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 });
    const arr = (m) => [...m.life.light.mesh.geometry.attributes.position.array, ...m.life.light.mesh.geometry.attributes.color.array];
    expect(arr(again)).toEqual(arr(full));
    again.life.update(0.1, 50, undefined);
    expect(arr(again)).toEqual(arr(full));
    const tris = (m) => m.life.light.mesh.geometry.attributes.position.count / 3;
    expect(tris(full)).toBeGreaterThan(200); // a rich pass, not one dot
    expect(tris(full)).toBeLessThanOrEqual(Lt.LIGHT.maxTris);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) * 0.6);
    expect(tris(low)).toBeGreaterThan(0);
    expect(lite.life.light).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:light')).toBeUndefined();
    expect(Lt.LIGHT.sides).toBeGreaterThanOrEqual(12); // round, not a diamond
    const { pools } = Lt.lightPlan();
    for (const p of pools) expect(colliders.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 0.01), `pool at ${p.x},${p.z} is under a rock, a bush or the cistern`).toBe(true);
    const B = P.CANYON_BOUNDS, pos = full.life.light.mesh.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      if (!Number.isFinite(pos[i] + pos[i + 1] + pos[i + 2])) throw new Error('light has a NaN');
      if (pos[i] < B.minX - 1 || pos[i] > B.maxX + 1 || pos[i + 2] < B.minZ - 1 || pos[i + 2] > B.maxZ + 1) throw new Error(`light leaves the canyon at ${pos[i]},${pos[i + 2]}`);
    }
    const lum = (h) => ((h >> 16) & 255) * 0.3 + ((h >> 8) & 255) * 0.59 + (h & 255) * 0.11, blue = (h) => (h & 255) - ((h >> 16) & 255);
    const lit = Lt.wallLight(0xc98a4a, [-0.83, 0, -0.55], 0.5), dim = Lt.wallLight(0xc98a4a, [0.83, 0, 0.55], 0.5);
    expect(lum(lit)).toBeGreaterThan(lum(dim));
    expect(blue(dim)).toBeGreaterThan(blue(lit)); // the shaded side is the cooler one
    expect(lum(Lt.wallLight(0xc98a4a, [0, 0, 1], 0.9))).toBeGreaterThan(lum(Lt.wallLight(0xc98a4a, [0, 0, 1], 0.05))); // deeper low down, brighter at the crest
    let lights = 0, meshes = 0;
    full.s.traverse((o) => { if (o.isLight) lights++; if (o.name === 'canyon:light') { meshes++; expect(o.castShadow).toBe(false); expect(o.material.transparent).toBe(true); } });
    expect(lights).toBe(0); expect(meshes).toBe(1);
    expect(readSource('src/world/canyonlight.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, again, low, lite]) m.life.dispose();
  });
  it('landmark and walls: the facades\' capitals, doorways and pediments, and the hall\'s front are the same every time, inside the canyon, off paths and colliders, capped, LOW about half, LITE none, still under reduced motion, one draw, no light', async () => {
    const L = await import('../src/world/canyonlandmark.js');
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), again = mk(null, true), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 });
    const arr = (m) => [...m.life.landmark.mesh.geometry.attributes.position.array, ...m.life.landmark.mesh.geometry.attributes.color.array];
    expect(arr(again)).toEqual(arr(full));
    again.life.update(0.1, 50, undefined);
    expect(arr(again)).toEqual(arr(full));
    const tris = (m) => m.life.landmark.mesh.geometry.attributes.position.count / 3;
    expect(tris(full)).toBeGreaterThan(900); // a rich pass, not one dot
    expect(tris(full)).toBeLessThanOrEqual(L.LANDMARK.cap);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) * 0.55);
    expect(tris(low)).toBeGreaterThan(tris(full) * 0.4);
    expect(lite.life.landmark).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:landmark-detail')).toBeUndefined();
    const B = P.CANYON_BOUNDS, m = P.WALL_LEAN + 1, pos = full.life.landmark.mesh.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      if (!Number.isFinite(pos[i] + pos[i + 1] + pos[i + 2])) throw new Error('landmark detail has a NaN');
      if (pos[i] < B.minX - m || pos[i] > B.maxX + m || pos[i + 2] < B.minZ - m || pos[i + 2] > B.maxZ + m) throw new Error(`landmark detail leaves the canyon at ${pos[i]},${pos[i + 2]}`);
    }
    let n = 0, lights = 0;
    full.s.traverse((o) => { if (o.isLight) lights++; if (o.name === 'canyon:landmark-detail') { n++; expect(o.castShadow).toBe(false); } });
    expect(n).toBe(1);
    expect(lights).toBe(0);
    expect(readSource('src/world/canyonlandmark.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, again, low, lite]) m.life.dispose();
  });
  it('birds and insects: a starling and a chat on the floor, a bee and two butterflies at the oleanders, seeded, off paths and colliders, capped, LOW half, LITE none, still under reduced motion, two draws, no light', async () => {
    const B = await import('../src/world/canyonbirds.js');
    expect(B.birdPlan()).toEqual(B.birdPlan());
    expect(B.insectPlan()).toEqual(B.insectPlan());
    for (const b of B.birdPlan()) {
      expect(P.onFloor(b.x, b.z)).toBe(true);
      expect(P.pathGap(b.x, b.z), `bird on a path at ${b.x},${b.z}`).toBeGreaterThan(0.5);
      expect(inCollider(b.x, b.z)).toBe(false);
    }
    const sites = B.blossomSites();
    expect(sites.length).toBeGreaterThan(0);
    for (const i of B.insectPlan()) expect(sites.some((s) => Math.hypot(s[0] - i.x, s[2] - i.z) < 0.01), `${i.kind} starts at a flower`).toBe(true);
    for (const s of sites) expect(P.pathGap(s[0], s[2])).toBeGreaterThan(0);
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(full.life.birds.triangles).toBeLessThanOrEqual(B.CANYON_BIRDS.maxTris);
    expect(full.life.birds.triangles).toBeGreaterThan(1500);
    expect(full.life.birds.drawCalls).toBe(2);
    expect(low.life.birds.triangles).toBeLessThanOrEqual(full.life.birds.triangles * 0.6);
    expect(low.life.birds.triangles).toBeGreaterThan(0);
    expect(lite.life.birds).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:birds')).toBeUndefined();
    const arr = (m) => [...m.life.birds.flock.object.children[0].geometry.attributes.position.array, ...m.life.birds.flies.object.children[0].geometry.attributes.position.array];
    const a = arr(still);
    still.life.update(0.1, 3, { x: -40, z: -2 }); still.life.update(0.1, 90, { x: -40, z: -2 });
    expect(arr(still)).toEqual(a);
    for (let t = 0; t < 60; t += 0.5) full.life.update(0.1, t, { x: -45, z: 0 });
    for (const v of arr(full)) expect(Number.isFinite(v)).toBe(true);
    let lights = 0, meshes = 0;
    full.s.traverse((o) => { if (o.isLight) lights++; if (o.isMesh && /^canyon:(birds|insects)/.test(o.name)) { meshes++; expect(o.castShadow).toBe(false); } });
    expect(lights).toBe(0); expect(meshes).toBe(2);
    expect(readSource('src/world/canyonbirds.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('wind and motion: the crowns lean further in a gust, nothing added, LITE none, held under reduced motion; the reed and wormwood sway by their height, off the ground not at all', async () => {
    const W = await import('../src/world/canyonwind.js');
    const mk = (tier, reducedMotion = false) => { const sc = new THREE.Scene(), life = build(sc).life({ reducedMotion, tier }); return { sc, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(full.life.wind.triangles).toBe(0); expect(full.life.wind.drawCalls).toBe(0);
    expect(lite.life.wind).toBeNull();
    for (const n of ['canyon:dry-grass', 'canyon:drift-leaves', 'natureplant:dry-grass']) expect(full.life.group.getObjectByName(n), n).toBeUndefined();
    const amps = (m) => { const out = []; m.life.plants.parts.forEach((p) => p.object.traverse((o) => { const u = o.material?.userData?.plantUniforms; if (u) out.push(u.uAmp.value); })); return out; };
    const a = amps(full), b = amps(still), c = amps(low);
    expect(a.length).toBeGreaterThan(0);
    a.forEach((v, i) => { expect(v).toBeGreaterThan(b[i] * 1.3); expect(c[i]).toBeLessThan(v); expect(c[i]).toBeGreaterThan(b[i]); }); // LOW leans less than HIGH; both more than the still frame
    expect(W.CANYON_WIND.crownBoost).toBeLessThan(2.5);
    const g = full.life.green.mesh.geometry, sw = g.attributes.aSway, pos = g.attributes.position, rt = g.attributes.aRoot;
    let tip = 0;
    for (let i = 0; i < sw.count; i++) {
      expect(sw.getX(i)).toBeGreaterThanOrEqual(0); tip = Math.max(tip, sw.getX(i));
      if (pos.getY(i) - P.relief(rt.getX(i), rt.getY(i)) < 1e-6) expect(sw.getX(i), 'a root never moves').toBe(0);
    }
    expect(tip).toBeGreaterThan(0.25); expect(tip).toBeLessThan(0.7); // seen from the path, never a storm
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('first view: reed at the spring and wormwood on the verges are seeded, on the floor, off paths, water and colliders, capped, LOW about half, LITE none, steady, one draw, no light', async () => {
    const G = await import('../src/world/canyongreen.js');
    expect(G.greenPlan()).toEqual(G.greenPlan());
    const kinds = new Set(G.greenPlan().map((p) => p.kind));
    expect([...kinds].sort()).toEqual(['brush', 'reed']);
    for (const p of G.greenPlan()) {
      expect(P.onFloor(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.kind} on a path at ${p.x},${p.z}`).toBeGreaterThan(0.5);
      expect(inCollider(p.x, p.z)).toBe(false);
    }
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(full.life.green.triangles).toBeGreaterThan(1000); // a rich pass, not one dot
    expect(full.life.green.triangles).toBeLessThanOrEqual(G.GREEN.maxTris);
    expect(low.life.green.triangles).toBeLessThanOrEqual(full.life.green.triangles * 0.6);
    expect(low.life.green.triangles).toBeGreaterThan(0);
    expect(lite.life.green).toBeNull();
    expect(lite.life.group.getObjectByName('canyon:green')).toBeUndefined();
    const arr = (m) => [...m.life.green.mesh.geometry.attributes.position.array];
    expect(arr(still)).toEqual(arr(full));
    still.life.update(0.1, 5, { x: -40, z: -2 }); still.life.update(0.1, 90, { x: -40, z: -2 });
    expect(arr(still)).toEqual(arr(full));
    let top = 0, lights = 0, meshes = 0;
    full.s.traverse((o) => { if (o.isLight) lights++; if (o.name === 'canyon:green') { meshes++; expect(o.castShadow).toBe(false); } });
    const pos = full.life.green.mesh.geometry.attributes.position; // nothing taller than the cap above its ground
    for (let i = 0; i < pos.count; i++) { expect(Number.isFinite(pos.getY(i))).toBe(true); top = Math.max(top, pos.getY(i) - P.relief(pos.getX(i), pos.getZ(i))); }
    expect(top).toBeLessThan(G.GREEN.maxHeight);
    expect(lights).toBe(0); expect(meshes).toBe(1);
    expect(readSource('src/world/canyongreen.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
  it('is pure: no clock, no random number, no THREE in the pose file, nothing frightening in the sources', () => {
    for (const f of ['src/world/canyonlifepose.js', 'src/world/canyonlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/canyonlifepose.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/canyonlife.js').replace(/\/\/.*$/gm, '')).not.toMatch(/\b(whip|rider|saddle|caravan|tent)\b/i);
  });
});

describe('Rock Canyon: the switch', () => {
  it('is reached by ?canyon=1 (on for everyone, ?canyon=0 turns the world off), through a loader and an entry module', () => {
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

// ---- slice 3: the story (The Canyon Lamp, src/placestory/canyon/) -----------------------------------------------------------------------------------------------------------------------
const { storyRow } = await import('../src/placestory/hook.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { start: startStory } = await import('../src/placestory/canyon/index.js');
const SR = await import('../src/placestory/canyon/rules.js');
const SS = await import('../src/placestory/canyon/spots.js');
const { CANYON_LINES } = await import('../src/placestory/canyon/words.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true, rng = () => 0.5 } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = [], said = [], colliders = [], items = new Map(), trills = [];
  const held = { id: null };
  const session = { fx: { burst() {} }, areaLife: life };
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'canyon', resumed: false, marks: false, reducedMotion, scene, cat, rng, session,
    walk: { audio: { chime() {}, trill: (v) => trills.push(v), findChime() {} } },
    ground: area.ground,
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (o) => { scene.add(o); return o; },
    say: (t) => { said.push(t); },
    addCollider: (c) => { colliders.push(c); },
    addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
    removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
    holding: () => held.id,
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  };
  let t = 0;
  const story = startStory(host);
  const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
  return {
    host, scene, life, cat, writes, said, colliders, items, held, story, frame, trills, area,
    frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (p) => { cat.position.set(p.x, 0, p.z); frame(); },
    pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    /** the whole story, by the player's own steps; `wrong` touches a wrong stone once first */
    play({ wrong = false } = {}) {
      SS.GLINT_SPOTS.forEach((p) => this.at(p));
      this.at(SS.RIM); this.press(); this.frames(SR.BRIM_S + 0.5);
      this.at(SS.STONE_SPOTS[1]); this.frames(SR.showLength(story.order) + 1);
      if (wrong) { this.at(SS.STONE_SPOTS[story.order[0] === 0 ? 1 : 0]); this.press(); this.frames(SR.SHOW_AGAIN_S + 4); }
      for (const i of story.order) { this.at(SS.STONE_SPOTS[i]); this.press(); }
      this.frames(0.3); this.pick('jar'); this.at(SS.JAR_DOWN); this.press();
      this.at(SS.LAMP); this.press(); this.frames(SR.LIGHT_S + 0.5);
    },
  };
}

describe('Rock Canyon: the story (The Canyon Lamp)', () => {
  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(storyRow('canyon')).toBeTruthy();
    expect(STORY_PLACE_IDS).toContain('canyon');
    expect(Object.keys(cleanPlaceStories({ canyon: { step: 2, flags: 1 } }))).toEqual(['canyon']);
    const src = ['index', 'rules', 'props', 'cue', 'spots', 'words'].map((f) => readSource(`src/placestory/canyon/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/canyon/rules.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/placestory/canyon/words.js') + readSource('src/placestory/canyon/index.js').replace(/\/\/.*$/gm, '')).not.toMatch(/\b(Petra|tomb|grave|burial|Nabata)/i);
  });
  it('has every spot on ground she can reach, clear of every collider, and the stones apart so one press touches one stone', () => {
    const rig = storyRig();
    const spots = { ...Object.fromEntries(SS.GLINT_SPOTS.map((p, i) => [`glint${i}`, p])), rim: SS.RIM, jar: SS.JAR_SPOT, down: SS.JAR_DOWN, lamp: SS.LAMP, door: SS.DOOR, ...Object.fromEntries(SS.STONE_SPOTS.map((p, i) => [`stone${i}`, p])) };
    const solid = [...colliders, ...rig.colliders];
    for (const [name, p] of Object.entries(spots)) {
      expect(P.canWalk(p.x, p.z), name).toBe(true);
      expect(solid.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r), `${name} stands in a collider`).toBe(false);
    }
    SS.STONE_SPOTS.forEach((a, i) => SS.STONE_SPOTS.forEach((b, j) => { if (i !== j) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(SS.STONE_REACH); }));
  });
  it('plays whole, in the story\'s order, with no save write', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(CANYON_LINES['canyon.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.WATER);
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ rimmed: true, door: true, jarred: true, lit: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining([CANYON_LINES['canyon.story.brim'], CANYON_LINES['canyon.story.door'], CANYON_LINES['canyon.story.lamp'], CANYON_LINES['canyon.story.postcard']]));
    rig.frames(5);
    expect(rig.said.at(-1)).toBe(CANYON_LINES['canyon.story.lookfor']);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
  });
  it('dims and shows the tune again on a wrong stone; a right one is the next in the order', () => {
    const rig = storyRig({ rng: () => 0.2 });
    rig.play({ wrong: true });
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.trills.length).toBe(SR.STONES * 3); // (the tune shown, shown again after the wrong touch, then her three right ones)
    expect(SR.orderFrom(() => 0.2).slice().sort()).toEqual([0, 1, 2]);
    expect(SR.touch([2, 0, 1], 0, 2)).toEqual({ kind: 'right', got: 1, done: false });
    expect(SR.touch([2, 0, 1], 1, 1)).toEqual({ kind: 'wrong', got: 0, done: false });
    expect(SR.touch([2, 0, 1], 2, 1)).toEqual({ kind: 'right', got: 3, done: true });
  });
  it('keeps the stones already right through a wrong touch and a slow pace, and a wrong touch is no step forward (play-fix 17)', () => {
    const rig = storyRig({ rng: () => 0.2 });
    SS.GLINT_SPOTS.forEach((p) => rig.at(p));
    rig.at(SS.RIM); rig.press(); rig.frames(SR.BRIM_S + 0.5);
    rig.at(SS.STONE_SPOTS[1]); rig.frames(SR.showLength(rig.story.order) + 1);
    const [a, b, c] = rig.story.order;
    rig.at(SS.STONE_SPOTS[a]); rig.press(); rig.frames(SR.SHOW_AGAIN_S - 1); // (slow: nearly the whole wait before the next)
    rig.at(SS.STONE_SPOTS[b]); rig.press(); rig.frames(SR.SHOW_AGAIN_S - 1);
    expect(rig.story.state.got).toBe(2);
    const idle = rig.story.state.idle;
    rig.at(SS.STONE_SPOTS[a]); rig.press(); rig.frame(); // (a wrong one: the third is c)
    expect(rig.story.state).toMatchObject({ got: 2 });
    expect(rig.story.state.idle).toBeGreaterThan(idle);
    rig.frames(SR.SHOW_AGAIN_S + 4); // (the tune shows again; the two stay right)
    expect(rig.story.state.got).toBe(2);
    rig.at(SS.STONE_SPOTS[c]); rig.press();
    expect(rig.story.state.door).toBe(true);
    for (const [key, r] of Object.entries({ glint: SS.GLINT_R, rim: SS.RIM_REACH, show: SR.SHOW_R })) expect(r, key).toBeGreaterThanOrEqual({ glint: 3.5, rim: 3.2, show: 11 }[key]);
  });
  it('stands a tall light over the nearest place wanted, seen from afar, gone when she is there and once the lamp is lit (play-fix 17)', () => {
    const rig = storyRig();
    const col = rig.scene.getObjectByName('canyon-story:light-column');
    const from = rig.area.spawn ?? { x: -52, z: 0 };
    rig.at(from);
    const near = SS.GLINT_SPOTS.reduce((a, g) => (Math.hypot(from.x - g.x, from.z - g.z) < Math.hypot(from.x - a.x, from.z - a.z) ? g : a));
    expect(col.visible).toBe(true);
    expect(Math.hypot(col.position.x - near.x, col.position.z - near.z)).toBeLessThan(0.5);
    rig.at(near); // (woken: the light moves on to the next glint)
    expect(Math.hypot(col.position.x - near.x, col.position.z - near.z)).toBeGreaterThan(1);
    rig.at({ x: SS.STONE_SPOTS[1].x, z: SS.STONE_SPOTS[1].z + 0.5 });
    if (rig.story.beat === SR.BEAT.WATER) expect(col.visible).toBe(Math.hypot(col.position.x - rig.cat.position.x, col.position.z - rig.cat.position.z) > 5);
    SS.GLINT_SPOTS.forEach((p) => rig.at(p)); rig.at(SS.LAMP);
    expect(Math.hypot(col.position.x - SS.RIM.x, col.position.z - SS.RIM.z)).toBeLessThan(0.5); // (the rim next, lit from the lamp's terrace)
    rig.play();
    expect(col.visible).toBe(false);
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SS.RIM);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the glints come first)
    SS.GLINT_SPOTS.forEach((p) => rig.at(p));
    rig.at(SS.RIM);
    expect(rig.story.prompt(rig.cat.position)).toBe(CANYON_LINES['canyon.prompt.rim']);
    for (const [id, line] of Object.entries(CANYON_LINES)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the postcard', () => {
    const rig = storyRig();
    rig.at(SS.SHELF);
    rig.frames(SR.NUDGE_S * 12, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('hums each stone in one of the existing pitches, once per stone in the shown tune', () => {
    const rig = storyRig({ reducedMotion: false });
    SS.GLINT_SPOTS.forEach((p) => rig.at(p));
    rig.at(SS.RIM); rig.press(); rig.frames(SR.BRIM_S + 0.5);
    rig.at(SS.STONE_SPOTS[1]); rig.frames(4);
    expect(rig.trills.length).toBe(SR.STONES);
    for (const v of rig.trills) expect(SR.PITCH).toContain(v);
  });
  it('gives the cue marks a goal at every beat and none once the lamp is lit', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SS.GLINT_SPOTS[0]);
    rig.play();
    expect(rig.story.cue()).toBeNull();
  });
  it('has every line in the phrase table (no series words) and disposes twice', async () => {
    const { phrase } = await import('../src/clanphrases.js');
    for (const id of Object.keys(CANYON_LINES)) expect(phrase(id), id).toBe(CANYON_LINES[id]);
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
  it('cues: the rim and the jar carried up lead by the foot of the carved stair (play-test batch 5)', async () => {
    const { canyonCue } = await import('../src/placestory/canyon/cue.js');
    const { BEAT } = await import('../src/placestory/canyon/rules.js');
    const foot = { x: R.STAIR.x, z: R.STAIR.fromZ };
    const base = { kit: { x: 0, z: 0 }, holding: null, woken: [true, true, true, true, true, true, true, true], got: 0, next: 0, jarOut: false };
    expect(canyonCue({ ...base, beat: BEAT.WATER })?.via).toEqual(foot);
    expect(canyonCue({ ...base, beat: BEAT.JAR, holding: 'jar' })?.via).toEqual(foot);
    expect(canyonCue({ ...base, beat: BEAT.LAMP })?.cueText).toMatch(/lamp/);
  });
  it('cues: the tune stones card says go, wait, watch the order, then the next stone, under one key (play-test 15)', async () => {
    const { canyonCue } = await import('../src/placestory/canyon/cue.js');
    const { BEAT } = await import('../src/placestory/canyon/rules.js');
    const base = { kit: { x: 0, z: 0 }, holding: null, woken: [true, true, true, true, true, true, true, true], got: 0, next: 0, jarOut: false, beat: BEAT.ECHO };
    const far = canyonCue(base), near = canyonCue({ ...base, near: true }), show = canyonCue({ ...base, near: true, showing: true }), one = canyonCue({ ...base, got: 1, next: 2 });
    expect(far?.cueText).toMatch(/^Go to the three humming stones.*watch/);
    expect(near?.cueText).toMatch(/^Wait\b.*again/);
    expect(show?.cueText).toMatch(/^Watch which stone glows first.*same order/);
    expect(one?.cueText).toMatch(/stone 2 of 3/);
    expect([far?.key, near?.key, show?.key]).toEqual(['2.stones.0', '2.stones.0', '2.stones.0']);
  });
  it('cues: while the tune shows the card names the lit stone, and then the next one, as she sees them; each stone glows long enough to see (story-findable 3)', async () => {
    const { canyonCue } = await import('../src/placestory/canyon/cue.js');
    const { BEAT, SHOW_STEP_S, SHOW_AGAIN_S } = await import('../src/placestory/canyon/rules.js');
    const base = { kit: { x: 0, z: 0 }, holding: null, woken: [true, true, true, true, true, true, true, true], got: 0, next: 0, jarOut: false, beat: BEAT.ECHO };
    expect(canyonCue({ ...base, showing: true, glow: 1 })?.cueText).toMatch(/middle stone glows/);
    expect(canyonCue({ ...base, showing: true, glow: 2 })?.cueText).toMatch(/nearest the stair glows/);
    expect(canyonCue({ ...base, got: 1, next: 0 })?.cueText).toMatch(/far stone: stone 2 of 3/);
    expect(SHOW_STEP_S * 0.7).toBeGreaterThanOrEqual(1);
    expect(SHOW_AGAIN_S).toBeLessThanOrEqual(6);
  });
  it('plays the tune only up on the terrace, where she sees the stones; coming back up to the stones and picking up the jar count as steps for the nudge (story-findable 3)', () => {
    const rig = storyRig();
    SS.GLINT_SPOTS.forEach((p) => rig.at(p));
    rig.at(SS.RIM); rig.press(); rig.frames(SR.BRIM_S + 0.5);
    rig.at({ x: R.STAIR.x, z: R.STAIR.fromZ }); rig.frames(SR.SHOW_AGAIN_S + 2);
    expect(rig.story.state.showing).toBe(false);
    expect(rig.story.cue()?.cueText).toMatch(/^Go to the three humming stones/);
    expect(rig.story.cue()?.via).toEqual({ x: R.STAIR.x, z: R.STAIR.fromZ });
    expect(rig.story.state.idle).toBeGreaterThan(SR.SHOW_AGAIN_S);
    rig.at(SS.STONE_SPOTS[1]); rig.frames(0.5);
    expect(rig.story.state.idle).toBeLessThan(1); // (coming back up to the stones is a step for the nudge)
    for (let i = 0; i < 200 && !rig.story.state.showing; i++) rig.frames(0.1);
    for (let i = 0; i < 200 && rig.story.state.showing; i++) rig.frames(0.1);
    for (const i of rig.story.order) { rig.at(SS.STONE_SPOTS[i]); rig.press(); }
    rig.frames(20);
    expect(rig.story.state.idle).toBeGreaterThan(10);
    rig.pick('jar');
    expect(rig.story.state.idle).toBeLessThan(1);
  });
  it('puts the jar at the carved stair\'s foot, on the path she comes down, and its shelf beside, and the jar card names it; a lit stone stands taller than the cat (story-findable 3)', async () => {
    const foot = { x: R.STAIR.x, z: R.STAIR.fromZ };
    expect(Math.hypot(SS.SHELF.x - foot.x, SS.SHELF.z - foot.z)).toBeLessThan(6);
    expect(Math.hypot(SS.JAR_SPOT.x - foot.x, SS.JAR_SPOT.z - foot.z)).toBeLessThan(2.5); // (the jar lies on the path where the stair comes down)
    expect(P.pathGap(SS.JAR_SPOT.x, SS.JAR_SPOT.z)).toBeLessThan(0.5);
    const { canyonCue } = await import('../src/placestory/canyon/cue.js');
    const { BEAT } = await import('../src/placestory/canyon/rules.js');
    expect(canyonCue({ beat: BEAT.JAR, kit: SS.SHELF, holding: null, woken: [], got: 0, next: 0, jarOut: true, showing: false, glow: -1, near: false })?.cueText).toMatch(/foot of the carved stair/);
    const { stoneGlow } = await import('../src/placestory/canyon/props.js');
    const s = stoneGlow(); s.show(1); s.group.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(s.group).max.y).toBeGreaterThan(2);
  });
});
