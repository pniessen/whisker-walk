// The Wattle Creek contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-australia-design.md: the walk flood over the real build (every free point reachable from the spawn), nothing standing on a path,
// no gap in the bluff's wall and no way onto it, the ground flat (so nothing can drop her). The plan's own numbers are pinned in test/australia.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/wattleplan.js');
const { loadWattleStages } = await import('../src/world/wattlestages.js');
await loadWattleStages(); // stage b (the bluff, trees, Station corner and fences) is part of the place
const { build } = await import('../src/world/wattle.js');
const { isWalkableAt } = await import('../src/player.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const B = P.WATTLE_BOUNDS;
const STEP = 0.5;
const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => inside(x, z) && isWalkableAt(area, x, z);
const L = P.LEANING_ROCK;
const inBluff = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x - L.x) < L.w / 2 && Math.abs(z - L.z) < L.d / 2;

/** The four-neighbour flood on a 0.5 m grid from the spawn, with the walk's own collision (cat width included). */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !standable(...at(p, q))) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();

describe('Wattle Creek: the plan', () => {
  it('names the place (never the real country) and keeps the spawn inside the bounds', () => {
    expect(P.WATTLE_NAME).toBe('Wattle Creek');
    expect(P.WATTLE_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.WATTLE_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.WATTLE_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.WATTLE_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Wattle Creek: the layout (slice 1)', () => {
  it('is a dev-switch place (?wattle=1 only) with no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('wattle');
    expect(area.colliders).toEqual(P.wattleColliders());
    expect(area.pois).toEqual(P.AUSTRALIA_POIS);
    expect(area.waters).toEqual([]);
    expect(area.waterFx).toEqual([]);
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(typeof area.life).toBe('function'); // the ambient animals are slice 2 (the describe below); the story and the jobs are later
  });
  it('keeps the ground flat (no ground record, so there is no step or drop anywhere), the rolled swell being paint only', () => {
    expect(area.ground).toBeUndefined();
    expect(P.GROUND.maxSwell).toBeLessThanOrEqual(2.5);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real build, colliders and cat width included) but never the inside of the bluff', () => {
    const free = F.cells.filter((c) => c.free && !inBluff(c.x, c.z));
    expect(free.length).toBeGreaterThan(20000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
    expect(F.cells.filter((c) => c.reached && inBluff(c.x, c.z)).map((c) => [c.x, c.z])).toEqual([]); // no cell in the bluff is reachable: it is a continuous wall, never climbed
  });
  it('reaches every point of interest, the four spots, both pools\' banks and the whole dry creek bed', () => {
    for (const p of P.WATTLE_POIS) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const z of [P.ZONES.find((k) => k.id === 'crossing'), P.ZONES.find((k) => k.id === 'grove'), P.ZONES.find((k) => k.id === 'station'), P.ZONES.find((k) => k.id === 'billabong')]) expect(F.reachesWithin(z.x, z.z, 2), z.id).toBe(true);
    for (const w of [P.BILLABONG, P.ROCK_POOL]) for (const [dx, dz] of [[0, 0], [w.rx + 1, 0], [-w.rx - 1, 0], [0, w.rz + 1], [0, -w.rz - 1]]) expect(F.reachesWithin(w.x + dx, w.z + dz, 1), `pool ${w.x}, ${w.z} + ${dx}, ${dz}`).toBe(true);
    for (let i = 0; i < P.CREEK.points.length; i++) expect(F.reachesWithin(P.CREEK.points[i][0], P.CREEK.points[i][1], 0.75), `creek point ${i}`).toBe(true);
  });
  it('lets her wade the pools (shallow water is never a barrier): every cell in them is reachable', () => {
    const wet = F.cells.filter((c) => c.free && P.inWater(c.x, c.z));
    expect(wet.length).toBeGreaterThan(100);
    expect(wet.filter((c) => !c.reached)).toEqual([]);
  });
  it('closes the bluff\'s wall: no two neighbouring circles of it are further apart than they are wide, and it spans the footprint', () => {
    const wall = area.colliders.filter((c) => c.r === 0.7 && Math.abs(c.x - L.x) <= L.w / 2 + 0.5 && Math.abs(c.z - L.z) <= L.d / 2 + 0.5);
    expect(wall.length).toBeGreaterThan(40);
    for (const c of wall) expect(Math.min(...wall.filter((o) => o !== c).map((o) => Math.hypot(o.x - c.x, o.z - c.z))), `${c.x}, ${c.z}`).toBeLessThanOrEqual(1.4 + 1e-6);
  });
  it('puts nothing solid on a path, and the paths never cross the bluff, the pools or the Station\'s buildings', () => {
    for (const c of area.colliders) expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(inside(x, z), `path ${x}, ${z}`).toBe(true);
      expect(inBluff(x, z), `path ${x}, ${z} in the bluff`).toBe(false);
      expect(standable(x, z), `path ${x}, ${z}`).toBe(true);
    }
  });
  it('holds the rock pool outside the bluff\'s footprint and the places of interest apart from every collider', () => {
    expect(inBluff(P.ROCK_POOL.x, P.ROCK_POOL.z - P.ROCK_POOL.rz)).toBe(false);
    expect(P.ROCK_POOL.z - P.ROCK_POOL.rz).toBeGreaterThan(L.z + L.d / 2 + 1);
    for (const p of P.WATTLE_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
  });
  it('plants the whole grove: twelve blue gums, and every scatter inside the bounds', () => {
    expect(P.groveGums()).toHaveLength(P.GROVE.gums);
    for (const list of [P.ghostGums(), P.groveGums(), P.tussocks(), P.mounds(), P.shrubs(), P.boulderRing(), P.leafLitter()]) for (const t of list) expect(inside(t.x, t.z)).toBe(true);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['wattle.js', 'wattleplan.js', 'wattleland.js', 'wattleparts.js', 'wattlestageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Wattle Creek: the life (slice 2)', () => {
  const names = (/** @type {any} */ life) => life.group.children.length;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  it('makes the cast the plan counts: Dusty, six roos, four koalas, one kookaburra, two cows', async () => {
    const L = await import('../src/world/australialifeplan.js');
    const life = build(new THREE.Scene()).life({});
    expect(names(life)).toBe(1 + L.LIFE_COUNTS.roos + L.LIFE_COUNTS.koalas + L.LIFE_COUNTS.kookaburras + L.LIFE_COUNTS.cows);
    life.dispose();
  });
  it('keeps every animal on free ground, off the colliders and the water, at every moment of the routes (the walkers; the koalas are in the trees)', async () => {
    const Q = await import('../src/world/wattlelifepose.js');
    const pose = { x: 0, z: 0, yaw: 0, go: false };
    const bad = [];
    for (let T = 0; T < 600; T += 0.5) {
      Q.routePose(Q.DUSTY_STOPS, Q.SPEED.dusty, false, T, 0, pose);
      if (!standable(pose.x, pose.z) || P.inWater(pose.x, pose.z)) bad.push(['dusty', T, pose.x, pose.z]);
      for (let i = 0; i < Q.MOB.length; i++) { Q.rooPose(i, T, pose); if (!standable(pose.x, pose.z) || P.inWater(pose.x, pose.z)) bad.push(['roo', i, T, pose.x, pose.z]); }
    }
    expect(bad.slice(0, 5)).toEqual([]);
    const L = await import('../src/world/australialifeplan.js');
    for (const s of [...L.COWS, ...L.KOOKABURRA, ...L.SOUND_SPOTS, L.LOG_SIT]) expect(inside(s.x, s.z), `${s.x}, ${s.z}`).toBe(true);
    for (const s of L.COWS) expect(standable(s.x, s.z), `cow ${s.x}, ${s.z}`).toBe(true);
    for (let i = 0; i < 4; i++) { const k = Q.koalaFork(i); expect(k.y).toBeGreaterThanOrEqual(1.8); expect(k.y).toBeLessThanOrEqual(2.4); expect(inside(k.x, k.z)).toBe(true); }
  });
  it('moves the mob along its seeded route as a pure function of one clock, and holds everything still under reduced motion', () => {
    const run = (/** @type {boolean} */ reducedMotion) => {
      const life = build(new THREE.Scene()).life({ reducedMotion });
      const first = JSON.stringify(life.state().mob);
      for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(-30, 4));
      const out = { first, last: JSON.stringify(life.state().mob) };
      life.dispose();
      return out;
    };
    const a = run(false), b = run(false), still = run(true);
    expect(a.last).not.toBe(a.first);
    expect(a.last).toBe(b.last); // seeded: the same every time
    expect(still.last).toBe(still.first);
  });
  it('lets the animals look at the cat when she is near and never run from her: they keep their own routes', () => {
    const life = build(new THREE.Scene()).life({});
    life.update(0.1, 0, at(40, 0));
    const far = life.state().noticed.dusty;
    const d = life.state().dusty;
    life.update(0.1, 0.1, at(d.x + 2, d.z));
    expect(far).toBe(0);
    expect(life.state().noticed.dusty).toBeGreaterThan(0.9);
    expect(Math.hypot(life.state().dusty.x - d.x, life.state().dusty.z - d.z)).toBeLessThan(0.5); // she did not flee
    life.dispose();
  });
  it('rings only the sounds the game already has (trill, creak), softly, and only when the cat is near a spot', async () => {
    const Q = await import('../src/world/wattlelifepose.js');
    const L = await import('../src/world/australialifeplan.js');
    const real = (await import('../src/audiosounds.js'));
    expect(real).toBeTruthy();
    for (const pick of Q.SOUND_OF) if (pick) { expect(['trill', 'creak']).toContain(pick[0]); expect(pick[1]).toBeLessThanOrEqual(0.5); }
    const played = /** @type {string[]} */ ([]);
    const audio = { trill: () => played.push('trill'), creak: () => played.push('creak') };
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(-40, 30)); // far from every ringing spot
    expect(played).toEqual([]);
    const s = L.SOUND_SPOTS[2];
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(s.x, s.z));
    expect(played).toContain('creak');
    life.dispose();
  });
  it('disposes cleanly, twice, and draws a handful of meshes', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    let meshes = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(260);
    expect(() => { life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.getObjectByName('wattle:life')).toBeUndefined();
  });
  it('has no people, no brand, no frightening animal and no new words: the life files name only English animals and read no clock or random number', () => {
    for (const f of ['wattlelife.js', 'wattlelifepose.js']) {
      const src = readSource(`src/world/${f}`);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
      expect(src.replace(/\/\/.*$/gm, ''), f).not.toMatch(/\b(snake|spider|crocodile|dingo|emu|fire|smoke|boomerang|didgeridoo|flee|chase|ride|saddle)\b/i);
    }
    expect(readSource('src/world/wattlelifepose.js')).not.toMatch(/from 'three'/);
  });
});
