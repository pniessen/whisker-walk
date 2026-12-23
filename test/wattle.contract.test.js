// The Wattle Creek contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-australia-design.md: the walk flood over the real build (every free point reachable from the spawn), nothing standing on a path,
// no gap in the bluff's wall and no way onto it, the ground flat (so nothing can drop her). The plan's own numbers are pinned in test/australia.contract.test.js.
import { describe, it, expect, beforeAll } from 'vitest';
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
const { PLAN: LIVELY } = await import('../src/world/lively/plans/wattle.js'); const { stackPerch, clusterColliders } = await import('../src/world/lively/plan.js');
/** The plan's solid things plus the lively layer's (its perches and clusters), which build adds. */
const ALL = () => [...P.wattleColliders(), ...LIVELY.stacks.map((s) => stackPerch(s).collider), ...clusterColliders(LIVELY)];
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
  it('is a dev-switch place (?wattle=1 only) with no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('wattle');
    expect(area.colliders).toEqual(ALL());
    expect(area.pois).toEqual(P.AUSTRALIA_POIS);
    expect(area.waters).toEqual([]);
    expect(area.waterFx).toEqual([]);
    expect(area.perches).toHaveLength(LIVELY.stacks.length); // the lively plan's stacks
    expect(area.collectibles.map((c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id)); // the lively plan's finds
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length); // the lively plan's animals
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

// ---- beauty pass: birds and insects (the nature kit; src/world/wattlebirds.js) ---------------------------------------------------------------------------------------------------------
describe('Wattle Creek: beauty pass, birds and insects', () => {
  const Bd = /** @type {Promise<any>} */ (import('../src/world/wattlebirds.js'));
  const solid = () => P.wattleColliders();
  const flockOf = async (/** @type {any} */ ctx) => { const sc = new THREE.Scene(), f = (await Bd).createWattleBirds({ scene: sc, ...ctx }); return { sc, f }; };
  const run = (/** @type {any} */ f, /** @type {number} */ n) => { for (let i = 0; i < n; i++) f.update(i * 0.1, { x: -38, z: 4 }); };
  it('places the same birds every time, inside the place, off every path, collider and pool', async () => {
    const m = await Bd;
    const a = m.birdPlaces(), b = m.birdPlaces();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBe(4); // a magpie and three galahs
    for (const p of a) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(1);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(solid().every((/** @type {any} */ c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.5)).toBe(true);
      expect(P.zoneAt(p.x, p.z)).not.toBe('rock');
    }
  });
  it('keeps the insects at the shrubs, above the ground, and counts capped', async () => {
    const { insects, sites } = (await Bd).insectPlaces();
    expect(insects.length).toBeLessThanOrEqual(3);
    const shrubs = P.shrubs();
    for (const s of sites) { expect(shrubs.some((h) => Math.hypot(h.x - s[0], h.z - s[2]) < 0.1)).toBe(true); expect(s[1]).toBeGreaterThan(0.4); }
  });
  it('draws at most three meshes and 3,100 triangles on HIGH, about half on LOW, nothing on LITE', async () => {
    const hi = await flockOf({ tier: { rung: 0 } }), lo = await flockOf({ tier: { rung: 3 } }), lite = await flockOf({ tier: { bare: true } });
    const i = hi.f.info(), l = lo.f.info();
    expect(i.drawCalls).toBeLessThanOrEqual(3);
    expect(i.triangles).toBeLessThanOrEqual(3100);
    expect(i.triangles).toBeGreaterThan(1500);
    expect(l.triangles).toBeLessThanOrEqual(i.triangles / 2 + 10);
    expect(lite.f.info()).toMatchObject({ triangles: 0, drawCalls: 0, birds: 0, insects: 0 });
    for (const k of [hi, lo, lite]) k.f.dispose();
  });
  it('is the same every run, holds still under reduced motion, and the birds never leave the clear ground', async () => {
    const snap = async (/** @type {boolean} */ reducedMotion) => { const { f } = await flockOf({ reducedMotion }); const first = JSON.stringify(f.positions()); run(f, 400); const out = { first, last: JSON.stringify(f.positions()), f }; return out; };
    const a = await snap(false), b = await snap(false), still = await snap(true);
    expect(a.last).toBe(b.last);
    expect(still.last).toBe(still.first);
    for (const p of /** @type {{ x: number, z: number }[]} */ (a.f.positions())) { expect(inside(p.x, p.z)).toBe(true); expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.2); expect(P.inWater(p.x, p.z)).toBe(false); }
    for (const k of [a, b, still]) k.f.dispose();
  });
  it('adds no light and no collider, and disposes cleanly, twice', async () => {
    const { sc, f } = await flockOf({});
    let lights = 0;
    sc.traverse((/** @type {any} */ o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(area.colliders.length).toBe(ALL().length); // the flock added none
    expect(() => { f.dispose(); f.dispose(); f.update(0, undefined); }).not.toThrow();
    expect(sc.children.length).toBe(0);
  });
  it('is part of the life, not of start-up, and uses no random number or clock', () => {
    const src = readSource('src/world/wattlebirds.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/wattlelife.js')).toMatch(/createWattleBirds/);
    expect(readSource('src/world/wattle.js')).not.toMatch(/wattlebirds/);
  });
});

// ---- slice 3: the story (The Creek Runs, src/placestory/wattle/) -----------------------------------------------------------------------------------------------------------------------
describe('Wattle Creek: the story (The Creek Runs, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod, LifeMod;
  beforeAll(async () => {
    SR = await import('../src/placestory/wattle/beats.js');
    ({ WATTLE_LINES: lines } = await import('../src/placestory/wattle/words.js'));
    ({ start: startStory } = await import('../src/placestory/wattle/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    LifeMod = await import('../src/world/wattlelife.js');
  });
  const flat = { y: () => 0 };
  const free = (/** @type {{ x: number, z: number }} */ q, m = 0.3) => area.colliders.every((/** @type {any} */ c) => Math.hypot(q.x - c.x, q.z - c.z) - c.r > m);

  /** A stand-in for the story host (nothing it could write to the save is allowed to happen) with the real life behind it. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const life = LifeMod.createWattleLife({ scene: sc, reducedMotion });
    const session = { fx: { burst() {} }, areaLife: life };
    const host = {
      place: 'wattle', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session,
      walk: { audio: { trill() { heard.push('trill'); }, chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: flat,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {}, addItem: () => true, removeItem: () => {}, holding: () => null,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, cat.position); t += dt; };
    return {
      sc, cat, writes, said, heard, story, life, frame,
      frames(/** @type {number} */ secs, dt = 0.1) { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at(/** @type {{ x: number, z: number }} */ p) { cat.position.set(p.x, 0, p.z); frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
      /** the whole story, by the player's own steps */
      play() {
        this.at({ x: story.dusty.x + 1, z: story.dusty.z + 1 }); this.press();
        for (let i = 0; i < 400 && story.beat === SR.BEAT.FOLLOW; i++) this.at({ x: story.dusty.x + 1.5, z: story.dusty.z + 1.5 });
        this.at({ x: SR.POOL_AT.x, z: SR.POOL_AT.z + 3 }); this.press();
        for (let s = 0; s <= SR.THREAD_LENGTH + 4 && story.beat === SR.BEAT.RUN; s += 0.5) { const a = SR.along(SR.THREAD_ROUTE, s); this.at({ x: a.x, z: a.z }); }
        this.frames(8); // (Dusty and the mob walk down to the water behind the front)
        this.at({ x: story.dusty.x - 1.5, z: story.dusty.z - 1.5 }); this.press(); this.frames(2);
      },
    };
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('wattle')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('wattle');
    expect(Object.keys(saveMod.cleanPlaceStories({ wattle: { step: 2, flags: 1 } }))).toEqual(['wattle']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/wattle/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/wattle/beats.js')).not.toMatch(/from 'three'/);
  });
  it('keeps every spot on ground she can reach and clear of every collider: Dusty\'s way, the pool, the thread\'s way down the creek, the mob\'s places and the drinking spots', () => {
    const spots = [...SR.DUSTY_ROUTE, SR.POOL_AT, SR.DUSTY_DRINK, ...SR.DRINK_SPOTS];
    for (let s = 0; s <= SR.THREAD_LENGTH; s += 1) spots.push(SR.along(SR.THREAD_ROUTE, s));
    for (let s = 0; s <= 40; s += 1) spots.push(SR.along(SR.DUSTY_ROUTE, s));
    for (const q of spots) {
      expect(F.reachesWithin(q.x, q.z, 0.75), `${q.x}, ${q.z} is reached`).toBe(true);
      if (!P.inWater(q.x, q.z) || q === SR.POOL_AT) expect(free(q), `${q.x}, ${q.z} is clear`).toBe(true);
    }
    for (let s = 0; s <= 40; s += 1) for (const o of SR.MOB_OFFSETS) { const a = SR.along(SR.DUSTY_ROUTE, s); expect(free({ x: a.x + o.x, z: a.z + o.z }, 0), `mob at ${s}`).toBe(true); }
    expect(P.inWater(SR.DUSTY_DRINK.x, SR.DUSTY_DRINK.z)).toBe(true);
    for (const q of SR.DRINK_SPOTS) expect(P.inWater(q.x, q.z), `${q.x}, ${q.z} in the billabong`).toBe(true);
  });
  it('runs the water\'s front as a pure function: about 3 m ahead of her, never back, never past the end, left alone when she is off the creek', () => {
    expect(SR.frontAt(0, { x: SR.THREAD_ROUTE[0].x, z: SR.THREAD_ROUTE[0].z })).toBeCloseTo(SR.AHEAD, 1);
    const a = SR.along(SR.THREAD_ROUTE, 20);
    expect(SR.frontAt(0, a)).toBeCloseTo(23, 0);
    expect(SR.frontAt(30, a)).toBe(30); // (she went back: the water waits where it is)
    expect(SR.frontAt(5, { x: 40, z: 30 })).toBe(5); // (far off the creek)
    const end = SR.THREAD_ROUTE[SR.THREAD_ROUTE.length - 1];
    expect(SR.frontAt(0, end)).toBe(SR.THREAD_LENGTH);
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each press', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(lines['wattle.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.EAR);
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ heard: true, arrived: true, seeped: true, drank: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'heard', 'seep', 'drink', 'told'].map((k) => lines[`wattle.story.${k}`])));
    expect(rig.heard).toContain('trill');
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    expect(rig.sc.getObjectByName('wattle-story:thread')).toBeTruthy();
    rig.story.dispose();
    expect(rig.story.dusty).toBeTruthy();
  });
  it('says what to press, only beside the thing, and not again once pressed', () => {
    const rig = storyRig();
    rig.at({ x: 20, z: 20 });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: rig.story.dusty.x + 1, z: rig.story.dusty.z + 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['wattle.prompt.listen']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.beat).toBe(SR.BEAT.FOLLOW);
    for (let i = 0; i < 400 && rig.story.beat === SR.BEAT.FOLLOW; i++) rig.at({ x: rig.story.dusty.x + 1.5, z: rig.story.dusty.z + 1.5 });
    expect(rig.story.beat).toBe(SR.BEAT.SEEP);
    rig.at({ x: 20, z: 20 });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SR.POOL_AT.x, z: SR.POOL_AT.z + 3 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['wattle.prompt.seep']);
  });
  it('waits for her: Dusty stands still when she is far behind, and the water\'s front stays put when she stops', () => {
    const rig = storyRig();
    rig.at({ x: rig.story.dusty.x + 1, z: rig.story.dusty.z + 1 }); rig.press();
    rig.at({ x: 10, z: 30 });
    const where = { ...rig.story.dusty };
    rig.frames(20);
    expect(rig.story.dusty.x).toBe(where.x);
    expect(rig.story.dusty.z).toBe(where.z);
    expect(rig.said).toContain(lines['wattle.story.wait']);
    const rig2 = storyRig();
    rig2.at({ x: rig2.story.dusty.x + 1, z: rig2.story.dusty.z + 1 }); rig2.press();
    for (let i = 0; i < 400 && rig2.story.beat === SR.BEAT.FOLLOW; i++) rig2.at({ x: rig2.story.dusty.x + 1.5, z: rig2.story.dusty.z + 1.5 });
    rig2.at({ x: SR.POOL_AT.x, z: SR.POOL_AT.z + 3 }); rig2.press();
    const a = SR.along(SR.THREAD_ROUTE, 10);
    rig2.at({ x: a.x, z: a.z });
    const f = rig2.story.front;
    rig2.frames(10);
    expect(rig2.story.front).toBe(f);
    expect(f).toBeCloseTo(13, 0);
  });
  it('takes the cast by the hand and gives it back: the mob stands beside Dusty, then in the billabong; nothing flees or is hurt', () => {
    const rig = storyRig();
    const before = rig.life.state().mob.map((/** @type {any} */ m) => ({ ...m }));
    rig.play();
    const s = rig.life.state();
    expect(Math.hypot(s.dusty.x - SR.DUSTY_DRINK.x, s.dusty.z - SR.DUSTY_DRINK.z)).toBeLessThan(0.5);
    s.mob.forEach((/** @type {any} */ m, /** @type {number} */ i) => expect(Math.hypot(m.x - SR.DRINK_SPOTS[i].x, m.z - SR.DRINK_SPOTS[i].z), `roo ${i}`).toBeLessThan(0.5));
    expect(before).toHaveLength(6);
    rig.story.dispose();
    rig.frame();
    expect(rig.life.state().mob.map((/** @type {any} */ m) => m.x)).not.toEqual(s.mob.map((/** @type {any} */ m) => m.x));
  });
  it('lets the water arrive in the world: the rock pool and the billabong are filled at the end, the thread drawn the whole way', () => {
    const rig = storyRig();
    rig.play();
    for (const name of ['pool', 'billabong']) { const m = /** @type {any} */ (rig.sc.getObjectByName(`wattle-story:${name}`)); expect(m.visible, name).toBe(true); expect(m.scale.x, name).toBeGreaterThan(P[name === 'pool' ? 'ROCK_POOL' : 'BILLABONG'].rx * 0.95); }
    const th = /** @type {any} */ (rig.sc.getObjectByName('wattle-story:thread'));
    expect(th.geometry.drawRange.count).toBeGreaterThan(0);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the creek running', () => {
    const rig = storyRig();
    rig.at({ x: SR.DUSTY_BANK.x - 1, z: SR.DUSTY_BANK.z });
    rig.frames(SR.NUDGE_S * 8, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('gives the cue marks a goal at every beat, Dusty as the caller, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual({ x: rig.story.dusty.x, z: rig.story.dusty.z });
    rig.at({ x: rig.story.dusty.x + 1, z: rig.story.dusty.z + 1 }); rig.press();
    expect(rig.story.cue().key).toBe('2.follow');
    for (let i = 0; i < 400 && rig.story.beat === SR.BEAT.FOLLOW; i++) rig.at({ x: rig.story.dusty.x + 1.5, z: rig.story.dusty.z + 1.5 });
    expect(rig.story.cue().goal).toEqual({ x: SR.POOL_AT.x, z: SR.POOL_AT.z });
    rig.at({ x: SR.POOL_AT.x, z: SR.POOL_AT.z + 3 }); rig.press(); rig.frame();
    expect(rig.story.cue().key).toBe('4.run');
    rig.play();
    expect(rig.story.cue()).toBeNull();
  });
  it('leads the thread step by the creek\'s still bends to the billabong, and the card says the thread waits (play-test 16)', () => {
    const rig = storyRig();
    rig.at({ x: rig.story.dusty.x + 1, z: rig.story.dusty.z + 1 }); rig.press();
    for (let i = 0; i < 400 && rig.story.beat === SR.BEAT.FOLLOW; i++) rig.at({ x: rig.story.dusty.x + 1.5, z: rig.story.dusty.z + 1.5 });
    rig.at({ x: SR.POOL_AT.x, z: SR.POOL_AT.z + 3 }); rig.press(); rig.frame();
    const c = rig.story.cue(), end = SR.THREAD_ROUTE[SR.THREAD_ROUTE.length - 1];
    expect(c.key).toBe('4.run');
    expect(c.goal).toEqual({ x: end.x, z: end.z });
    expect(c.via).toEqual(SR.THREAD_ROUTE.slice(1, -1).map((p) => ({ x: p.x, z: p.z })));
    expect(c.cueText).toMatch(/waits/);
    rig.at({ x: SR.THREAD_ROUTE[1].x, z: SR.THREAD_ROUTE[1].z }); rig.frame();
    expect(rig.story.cue().goal).toEqual({ x: end.x, z: end.z }); // (she walked: the pin's goal did not move with the water)
  });
  it('plays the same under full motion (the pools fill over seconds, not at once)', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    const m = /** @type {any} */ (rig.sc.getObjectByName('wattle-story:billabong'));
    expect(m.scale.x).toBeGreaterThan(P.BILLABONG.rx * 0.15);
    expect(m.scale.x).toBeLessThanOrEqual(P.BILLABONG.rx);
    rig.frames(SR.FILL_S + 1);
    expect(m.scale.x).toBeCloseTo(P.BILLABONG.rx, 5);
  });
  it('keeps every line in plain words: no foreign word, no real name, no danger, a prompt that says what to press', () => {
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/); // (plain letters; the one dash of a prompt)
      expect(line, id).not.toMatch(/\b(dreaming|dreamtime|ceremony|sacred|snake|spider|crocodile|dingo|fire|danger|chase|lost|hurt|australia|uluru|aboriginal)\b/i);
    }
    for (const id of Object.keys(lines).filter((k) => k.includes('.prompt.'))) expect(lines[id]).toMatch(/^E — /);
  });
});

describe('Wattle Creek: the big plants (beauty pass)', () => {
  const tris = (/** @type {any} */ m) => (m ? m.geometry.index.count / 3 : 0);
  const gumsOf = (/** @type {import('three').Scene} */ sc) => /** @type {any} */ (sc.children.find((o) => o.name === 'wattle-gums'));
  it('draws the sixteen gums as ONE merged mesh (and no simple gum beside it), the same every build', async () => {
    const W = await import('../src/world/wattlegums.js');
    const m = gumsOf(scene);
    expect(m, 'the gums mesh').toBeTruthy();
    expect(scene.children.filter((o) => o.name === 'wattle-gums')).toHaveLength(1);
    expect(tris(m)).toBeGreaterThan(5000); // (round two thinned the far trees to fit the world's 40,000 triangles)
    const again = W.makeGums(1);
    expect(again.geometry.attributes.position.array).toEqual(m.geometry.attributes.position.array);
    expect(again.geometry.attributes.color.array).toEqual(m.geometry.attributes.color.array);
  });
  it('adds at most 5,000 triangles net over the simple gums it replaces, and LOW adds at most half of that', async () => {
    const W = await import('../src/world/wattlegums.js');
    const { createKit, hollowMaterials } = await import('../src/world/hollowkit.js');
    const { drawOldGums } = await import('../src/world/wattleparts.js');
    const base = createKit('t');
    drawOldGums({ put: (/** @type {string} */ _p, /** @type {any} */ mat, /** @type {any} */ geo) => base.put('solid', mat, geo), meshes: () => base.meshes() }, hollowMaterials());
    const old = base.meshes().reduce((n, mesh) => n + mesh.geometry.attributes.position.count / 3, 0);
    const high = tris(W.makeGums(1)), low = tris(W.makeGums(0.5));
    expect(high - old).toBeLessThanOrEqual(5000);
    expect(low - old).toBeLessThanOrEqual((high - old) / 2);
    expect(W.makeGums(0)).toBeNull();
  });
  it('keeps every vertex of every gum inside the place and off the paths (a crown may overhang one, a trunk never stands on one)', async () => {
    const m = gumsOf(scene);
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(inside(p.getX(i) - Math.sign(p.getX(i)) * 3, p.getZ(i) - Math.sign(p.getZ(i)) * 3) || (Math.abs(p.getX(i)) < B.maxX + 3 && Math.abs(p.getZ(i)) < B.maxZ + 3), 'inside the bounds (a crown may overhang the rim by 3 m)').toBe(true);
      expect(p.getY(i)).toBeGreaterThan(-0.7); // (a foot sunk into the ground, never hanging)
    }
    for (const t of [...P.ghostGums(), ...P.groveGums()]) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0);
  });
  it('every ghost gum trunk rises ring by ring (no fold back into a stump)', async () => {
    const W = await import('../src/world/wattlegums.js');
    for (const t of P.ghostGums()) {
      const ys = W.ghostRingHeights(t.s);
      for (let i = 1; i < ys.length; i++) expect(ys[i], `tree ${t.x}, ${t.z} ring ${i}`).toBeGreaterThan(ys[i - 1] + 0.05);
    }
  });
  it('starts each koala limb on the trunk\'s own centre line (inside the bark, no blunt butt beside it), and thins far trees only', async () => {
    const W = await import('../src/world/wattlegums.js');
    /** @type {[number, number, number][]} */ const tp = [[0, 0, 0], [1, 2, 0], [1, 4, 2]];
    expect(W.trunkCentreAt(tp, 1)).toEqual([0.5, 1, 0]);
    expect(W.trunkCentreAt(tp, 3)).toEqual([1, 3, 1]);
    const near = P.groveGums().filter((t) => P.pathGap(t.x, t.z) <= 5).length;
    expect(near, 'some grove gums stand close to a path and keep full detail').toBeGreaterThan(0);
  });
  it('keeps each trunk inside its collider and puts a limb through every koala fork', async () => {
    const m = gumsOf(scene);
    const p = m.geometry.attributes.position;
    const all = [...P.ghostGums(), ...P.groveGums()];
    for (const t of all) {
      let widest = 0;
      for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z); if (p.getY(i) < 1 && d < 1.2 * t.s && all.every((o) => o === t || Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.z) > d)) widest = Math.max(widest, d); } // (the trunk's own foot: a neighbour's is further than that)
      const collider = P.ghostGums().includes(t) ? 0.6 * t.s : 0.8 * t.s;
      expect(widest, `tree ${t.x}, ${t.z}`).toBeLessThanOrEqual(collider + 0.3);
    }
    const { koalaFork } = await import('../src/world/wattlelifepose.js');
    for (let i = 0; i < 4; i++) {
      const f = koalaFork(i);
      let near = Infinity;
      for (let k = 0; k < p.count; k++) near = Math.min(near, Math.hypot(p.getX(k) - f.x, p.getY(k) - (f.y - 0.14), p.getZ(k) - f.z));
      expect(near, `koala ${i} sits on wood`).toBeLessThan(0.3);
    }
  });
  it('thins with the tier: LOW redraws it smaller, LITE puts the simple gums back; reduced motion changes nothing (it is still)', async () => {
    const W = await import('../src/world/wattlegums.js');
    const sc = new THREE.Scene();
    W.draw(sc);
    const high = tris(gumsOf(sc));
    W.thin(sc, { name: 'low' });
    expect(tris(gumsOf(sc))).toBeLessThan(high);
    expect(sc.children.filter((o) => o.name === 'wattle-gums')).toHaveLength(1);
    W.thin(sc, { name: 'lite', bare: true });
    expect(gumsOf(sc)).toBeUndefined();
    expect(sc.children.some((o) => o.name === 'wattle-oldgums:solid')).toBe(true);
    const sc2 = new THREE.Scene();
    W.draw(sc2);
    W.thin(sc2, { name: 'high' });
    expect(tris(gumsOf(sc2))).toBe(high);
  });
});

describe('Wattle Creek: rock and bark (beauty pass: the texture of what stands there)', () => {
  const K = import('../src/world/wattlebark.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const sig = (/** @type {THREE.BufferGeometry} */ g) => { let a = 0; const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i++) a += p[i] * (1 + (i % 7)) + c[i] * (1 + (i % 5)); return Math.round(a * 1e4); };
  const reach = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ cx, /** @type {number} */ cz) => { let r = 0; const p = g.attributes.position; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i) - cx, p.getZ(i) - cz)); return r; };

  it('draws the same stone and bark from the same seed, and keeps the bluff inside the wall its colliders make', async () => {
    const { bluffGeo, boulderGeo, trunkGeo, moundGeo } = await K;
    expect(sig(bluffGeo(L))).toBe(sig(bluffGeo(L)));
    expect(sig(boulderGeo(1, 2, 1.1, 41))).toBe(sig(boulderGeo(1, 2, 1.1, 41)));
    expect(sig(trunkGeo({ x: 3, z: 4, s: 2.2, colour: 0 }, true))).toBe(sig(trunkGeo({ x: 3, z: 4, s: 2.2, colour: 0 }, true)));
    const p = bluffGeo(L).attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getX(i) - L.x), 'bluff x').toBeLessThanOrEqual(L.w / 2 + 0.4);
      expect(Math.abs(p.getZ(i) - L.z), 'bluff z').toBeLessThanOrEqual(L.d / 2 + 0.4);
      expect(p.getY(i)).toBeLessThanOrEqual(L.h + 1.2);
    }
    for (const b of P.boulderRing()) expect(reach(boulderGeo(b.x, b.z, b.s, 41), b.x, b.z)).toBeLessThanOrEqual(1.45 * 0.95 * b.s);
    for (const m of P.mounds()) expect(reach(moundGeo(m), m.x, m.z)).toBeLessThanOrEqual(0.55 * m.s * 1.3);
  });
  it('keeps every trunk inside its collider circle, with the triangle counts capped (the bluff, a trunk, a ribbon set)', async () => {
    const { trunkGeo, bluffGeo, barkPlan, barkGeometry } = await K;
    for (const g of [...P.groveGums(), ...P.ghostGums()]) {
      const geo = trunkGeo(g, g.s > 1.95 && P.groveGums().some((q) => q.x === g.x && q.z === g.z));
      expect(tris(geo)).toBeLessThanOrEqual(100);
      const p = geo.attributes.position, flare = Math.max(...Array.from({ length: p.count }, (_, i) => Math.hypot(p.getX(i) - g.x, p.getZ(i) - g.z)));
      expect(flare, 'the trunk stays inside its collider').toBeLessThan((P.wattleColliders().find((c) => c.x === g.x && c.z === g.z)?.r ?? 99));
    }
    expect(tris(bluffGeo(L))).toBeLessThanOrEqual(1300);
    expect(tris(barkGeometry(barkPlan(P.ghostGums(), P.groveGums())))).toBeLessThanOrEqual(260);
  });
  it('plans the bark ribbons from the trees alone (the same twice), on the trunks, LOW at most half, LITE none', async () => {
    const { barkPlan, barkLevel } = await K;
    const hi = barkPlan(P.ghostGums(), P.groveGums(), 'high'), lo = barkPlan(P.ghostGums(), P.groveGums(), 'low'), none = barkPlan(P.ghostGums(), P.groveGums(), 'lite');
    expect(JSON.stringify(hi)).toBe(JSON.stringify(barkPlan(P.ghostGums(), P.groveGums(), 'high')));
    expect(hi.length).toBeGreaterThan(20);
    expect(hi.length).toBeLessThanOrEqual(80);
    expect(lo.length).toBeLessThanOrEqual(Math.ceil(hi.length / 2));
    expect(lo.length).toBeGreaterThan(0);
    expect(none).toEqual([]);
    expect(barkLevel({ bare: true })).toBe('lite');
    expect(barkLevel({ rung: 7 })).toBe('lite');
    expect(barkLevel({ name: 'low' })).toBe('low');
    expect(barkLevel(null)).toBe('high');
    for (const b of hi) { expect(b.y).toBeGreaterThan(0.5); expect(b.y).toBeLessThan((b.tall ? 4.4 : 2.9) * b.t.s); }
  });
  it('adds one still, non-casting mesh for the ribbons (nothing moves, so reduced motion shows the same frame), none on LITE, and takes it away on dispose', async () => {
    const { addBark } = await K;
    const sc = new THREE.Scene();
    let gone = 0;
    const life = addBark({ dispose() { gone++; } }, { scene: sc, tier: null }, [...P.ghostGums()], [...P.groveGums()]);
    const meshes = sc.children.filter((o) => o.name === 'wattle:bark');
    expect(meshes).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (meshes[0]).castShadow).toBe(false);
    const before = JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry);
    expect(/** @type {{ update?: (dt: number) => void }} */ (life).update?.(1)).toBeUndefined();
    expect(JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry)).toBe(before);
    life.dispose(); life.dispose();
    expect(gone).toBe(2);
    expect(sc.children.filter((o) => o.name === 'wattle:bark')).toHaveLength(0);
    const bare = new THREE.Scene();
    addBark({ dispose() {} }, { scene: bare, tier: { bare: true } }, [...P.ghostGums()], [...P.groveGums()]);
    expect(bare.children).toHaveLength(0);
  });
  it('builds the weatherboards, the corrugated tin and the ribbed tank from numbers only (the same twice) and no collider, light or extra bucket', async () => {
    const { boardWall, tinRoof, ribbedTank } = await K;
    expect(sig(boardWall(1, 2, 3.8, 2.4, 3.2))).toBe(sig(boardWall(1, 2, 3.8, 2.4, 3.2)));
    expect(sig(tinRoof([0, 2, 0], [4, 2, 0], [0, 3, 2], [4, 3, 2], 10, 3))).toBe(sig(tinRoof([0, 2, 0], [4, 2, 0], [0, 3, 2], [4, 3, 2], 10, 3)));
    expect(tris(ribbedTank(0, 0, 1.4, 2.5))).toBeLessThanOrEqual(130);
    expect(area.colliders).toEqual(ALL());
    expect(scene.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    const src = readSource('src/world/wattlebark.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: wind and motion (beauty pass: crowns, grass and the wheel lean in slow gusts, a few gum leaves drift)', () => {
  const W = import('../src/world/wattlesway.js');
  it('plans the same leaves twice, 12 to 15 cm long, let go from the crowns, inside the place all through their fall; LOW at most half, LITE and reduced motion none', async () => {
    const { leafPlan, leafAt, leafCount } = await W;
    expect(JSON.stringify(leafPlan(12))).toBe(JSON.stringify(leafPlan(12)));
    const hi = leafCount(null, false), lo = leafCount({ name: 'low' }, false);
    expect(hi).toBeGreaterThan(5);
    expect(hi).toBeLessThanOrEqual(16);
    expect(lo).toBeGreaterThan(0);
    expect(lo).toBeLessThanOrEqual(Math.ceil(hi / 2));
    expect(leafCount({ bare: true }, false)).toBe(0);
    expect(leafCount({ rung: 7 }, false)).toBe(0);
    expect(leafCount(null, true)).toBe(0);
    const out = [0, 0, 0, 0, 0, 0], again = [0, 0, 0, 0, 0, 0];
    for (const l of leafPlan(hi)) {
      expect(l.len).toBeGreaterThanOrEqual(0.12);
      expect(l.len).toBeLessThanOrEqual(0.15);
      for (let t = 0; t < 60; t += 0.7) {
        leafAt(l, t, out);
        expect(out[0]).toBeGreaterThan(B.minX); expect(out[0]).toBeLessThan(B.maxX);
        expect(out[2]).toBeGreaterThan(B.minZ); expect(out[2]).toBeLessThan(B.maxZ);
        expect(out[1]).toBeGreaterThanOrEqual(0.03);
        expect(out[1]).toBeLessThan(14);
        expect(leafAt(l, t, again)).toEqual(out);
      }
    }
  });
  it('gives the crowns, tussocks and grass a weight and holds the ground, rock and buildings fixed; the wind is gentle and the wheel never runs back', async () => {
    const { swayWeight, windAt, wheelAngle } = await W;
    const t = P.groveGums()[0], top = 4.4 * t.s;
    expect(swayWeight(t.x + 1.5 * t.s, top + 0.6 * t.s, t.z)).toBeGreaterThan(0.4);
    expect(swayWeight(t.x, 0.02, t.z)).toBe(0);
    expect(swayWeight(P.STATION.x + 4, 3.0, P.STATION.z - 4)).toBe(0); // the homestead's roof
    expect(swayWeight(P.LEANING_ROCK.x, 3, P.LEANING_ROCK.z)).toBe(0);
    expect(swayWeight(P.STATION.x + 4, 1.0, P.STATION.z - 4, false)).toBe(0); // a post or a wall of the solid bucket
    expect(swayWeight(t.x + 0.1, 1.5, t.z, false)).toBe(0); // a trunk
    expect(swayWeight(P.tussocks()[0].x, 0.8, P.tussocks()[0].z)).toBeGreaterThan(0.2); // a tussock's blades
    for (let s = 0; s < 120; s += 0.37) { expect(windAt(s)).toBeGreaterThan(0.05); expect(windAt(s)).toBeLessThanOrEqual(1); expect(wheelAngle(s + 0.1)).toBeGreaterThan(wheelAngle(s)); }
  });
  it('draws the wheel and the leaves as two meshes that cast no shadow and add no light, drives the sway from the clock, holds still in reduced motion, and cleans up', async () => {
    const { addWind, WHEEL_REST } = await W;
    const mk = (/** @type {{ tier?: object | null, reducedMotion?: boolean }} */ ctx) => {
      const sc = new THREE.Scene();
      const soft = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial());
      soft.name = 'wattle:soft';
      sc.add(soft);
      let gone = 0;
      const life = /** @type {any} */ (addWind({ update() {}, dispose() { gone++; } }, { scene: sc, ...ctx }));
      return { sc, soft, life, gone: () => gone };
    };
    const full = mk({ tier: null });
    const wheel = /** @type {THREE.Mesh} */ (full.sc.getObjectByName('wattle:wheel'));
    expect(wheel.castShadow).toBe(false);
    expect(wheel.geometry.attributes.position.count / 3).toBeLessThanOrEqual(200);
    expect(full.sc.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    const leaves = /** @type {THREE.InstancedMesh} */ (full.sc.getObjectByName('wattle:leaves'));
    expect(leaves.castShadow).toBe(false);
    expect(full.sc.children.length).toBe(3); // the soft bucket, the wheel, the leaves: two new draws
    const wind = full.soft.userData.wind;
    full.life.update(0.016, 10, undefined);
    expect(wind.uWindAmp.value).toBeGreaterThan(0);
    expect(wind.uWindT.value).toBe(10);
    expect(wheel.rotation.z).not.toBe(WHEEL_REST);
    const still = mk({ tier: null, reducedMotion: true });
    still.life.update(0.016, 10, undefined);
    expect(still.soft.userData.wind.uWindAmp.value).toBe(0);
    expect(/** @type {THREE.Mesh} */ (still.sc.getObjectByName('wattle:wheel')).rotation.z).toBe(WHEEL_REST);
    expect(still.sc.getObjectByName('wattle:leaves')).toBeUndefined();
    expect(mk({ tier: { bare: true } }).sc.getObjectByName('wattle:leaves')).toBeUndefined();
    full.life.dispose(); full.life.dispose();
    expect(full.gone()).toBe(2);
    expect(full.sc.getObjectByName('wattle:wheel')).toBeUndefined();
    expect(full.sc.getObjectByName('wattle:leaves')).toBeUndefined();
  });
  it('reads no random number and no wall clock', () => {
    expect(readSource('src/world/wattlesway.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: the first view (beauty pass: arrival to the first bend)', () => {
  const mesh = (/** @type {import('three').Scene} */ sc) => /** @type {any} */ (sc.children.find((o) => o.name === 'wattlefirst:soft'));
  const tr = (/** @type {any} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const first = import('../src/world/wattlefirst.js');
  it('draws ONE still, non-casting mesh in the place (the one that held the tussocks and shrubs, so the draw calls are the same), the same every build', async () => {
    const F = await first;
    const m = mesh(scene);
    expect(m, 'the first-view mesh').toBeTruthy();
    expect(scene.children.filter((o) => o.name === 'wattlefirst:soft')).toHaveLength(1);
    expect(m.castShadow).toBe(false);
    expect(scene.children.filter((o) => o.name === 'wattle:soft')).toHaveLength(1); // the base's north grass only: the stage's own soft bucket is gone, its two parts moved here
    const again = F.makeFirst(1);
    expect(again.geometry.attributes.position.array).toEqual(m.geometry.attributes.position.array);
    expect(again.geometry.attributes.color.array).toEqual(m.geometry.attributes.color.array);
  });
  it('places the pebbles, and clumps inside the place, off every path, pool, the creek bed and every collider, the same twice', async () => {
    const F = await first;
    const a = F.firstPlaces();
    expect(JSON.stringify(F.firstPlaces())).toBe(JSON.stringify(a));
    expect(a.pebbles.length).toBeGreaterThan(4);
    expect(a.minis.length).toBeGreaterThan(15);
    const solid = P.wattleColliders();
    for (const p of [...a.pebbles, ...a.minis]) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.x}, ${p.z} off the paths`).toBeGreaterThan(0.4);
      expect(P.inWater(p.x, p.z)).toBe(false);
      for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z} off a collider`).toBeGreaterThan(c.r);
    }
  });
  it('adds at most 1,500 triangles net over the plain tussocks and shrubs it replaces, LOW at most half of that, LITE none (the plain old ones, never a hole)', async () => {
    const F = await first;
    const high = tr(F.makeFirst(1)), low = tr(F.makeFirst(0.5)), lite = tr(F.makeFirst(0));
    expect(lite).toBeGreaterThan(400);
    expect(high - lite).toBeLessThanOrEqual(1500);
    expect(high - lite).toBeGreaterThan(900);
    expect(low - lite).toBeLessThanOrEqual((high - lite) / 2 + 5);
    const sc = new THREE.Scene();
    F.draw(sc);
    F.thin(sc, { name: 'low' });
    expect(tr(mesh(sc))).toBe(low);
    F.thin(sc, { bare: true });
    expect(tr(mesh(sc))).toBe(lite);
    expect(sc.children.filter((o) => o.name === 'wattlefirst:soft')).toHaveLength(1);
  });
  it('holds one frame under reduced motion (nothing in it moves), adds no light or collider, and reads no clock or random number', async () => {
    const F = await first;
    const sc = new THREE.Scene();
    F.draw(sc);
    const before = JSON.stringify(mesh(sc).matrix.elements);
    F.thin(sc, { name: 'high' });
    expect(JSON.stringify(mesh(sc).matrix.elements)).toBe(before);
    expect(area.colliders).toEqual(ALL());
    expect(scene.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(readSource('src/world/wattlefirst.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('keeps every piece inside the place and on the ground (no stone hanging)', async () => {
    const p = mesh(scene).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getX(i)) < B.maxX + 2 && Math.abs(p.getZ(i)) < B.maxZ + 2).toBe(true);
      expect(p.getY(i)).toBeGreaterThan(-0.3); // (a foot sunk in the earth, never a hole below it)
    }
  });
});

describe('Wattle Creek: landmark and walls (beauty pass: the stone of Leaning Rock and the homestead\'s build)', () => {
  const K = import('../src/world/wattlewalls.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const sig = (/** @type {THREE.BufferGeometry} */ g) => { let a = 0; const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i++) a += p[i] * (1 + (i % 7)) + c[i] * (1 + (i % 5)); return Math.round(a * 1e4); };

  it('draws the same stone and walls from the same seed, with at most 1,500 net triangles, LOW about half and LITE none', async () => {
    const { wallsPlan, wallsGeometry, wallsLevel } = await K;
    const hi = wallsGeometry(wallsPlan('high')), lo = wallsGeometry(wallsPlan('low'));
    expect(sig(hi)).toBe(sig(wallsGeometry(wallsPlan('high'))));
    expect(tris(hi)).toBeGreaterThan(900);
    expect(tris(hi)).toBeLessThanOrEqual(1500);
    expect(tris(lo)).toBeLessThanOrEqual(0.62 * tris(hi));
    expect(tris(lo)).toBeGreaterThan(0);
    expect(wallsPlan('lite')).toEqual([]);
    expect(wallsLevel({ bare: true })).toBe('lite');
    expect(wallsLevel({ rung: 7 })).toBe('lite');
    expect(wallsLevel({ name: 'low' })).toBe('low');
    expect(wallsLevel(null)).toBe('high');
  });
  it('round two: nothing is stuck on the rock\'s face, only the fallen blocks at its foot (low and half sunk), and the homestead keeps its windows, chimney and gutter', async () => {
    const { wallsPlan } = await K;
    const kinds = new Set(wallsPlan('high').map((p) => p.kind));
    expect(kinds.has('knob')).toBe(false);
    expect(kinds.has('stack')).toBe(false);
    for (const k of ['block', 'window', 'chimney', 'eave']) expect(kinds.has(k), k).toBe(true);
    for (const p of wallsPlan('high').filter((q) => q.kind === 'block')) {
      const b = new THREE.Box3().setFromBufferAttribute(/** @type {THREE.BufferAttribute} */ (p.geo().attributes.position));
      expect(b.max.y, 'a fallen block stays low').toBeLessThan(1.3);
    }
  });
  it('keeps every piece inside its zone (the stone inside the bluff\'s wall of colliders, the rest at the Station) and off every path', async () => {
    const { wallsPlan, wallsGeometry } = await K;
    const p = wallsGeometry(wallsPlan('high')).attributes.position, S = P.STATION;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 1.2) expect(P.pathGap(x, z), `piece at ${x.toFixed(1)}, ${z.toFixed(1)} on a path`).toBeGreaterThan(0); // (the veranda's bearer and braces are overhead)
      const nearBluff = Math.abs(x - L.x) < L.w / 2 + 2 && Math.abs(z - L.z) < L.d / 2 + 2;
      const nearStation = Math.abs(x - S.x) < 14 && Math.abs(z - S.z) < 12;
      expect(nearBluff || nearStation, `piece at ${x.toFixed(1)}, ${z.toFixed(1)} is in neither zone`).toBe(true);
      expect(y).toBeGreaterThan(-0.6);
      if (nearBluff) { expect(Math.abs(x - L.x), 'x').toBeLessThanOrEqual(L.w / 2 + 1.1); expect(Math.abs(z - L.z), 'z').toBeLessThanOrEqual(L.d / 2 + 1.1); expect(y).toBeLessThanOrEqual(L.h + 1.2); }
    }
  });
  it('adds one still, non-casting mesh (nothing moves, so reduced motion shows the same frame), none on LITE, no collider or light, and takes it away on dispose', async () => {
    const { addWalls } = await K;
    const sc = new THREE.Scene();
    let gone = 0;
    const life = addWalls({ dispose() { gone++; } }, { scene: sc, tier: null });
    const meshes = sc.children.filter((o) => o.name === 'wattle:walls');
    expect(meshes).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (meshes[0]).castShadow).toBe(false);
    const before = JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry);
    expect(/** @type {{ update?: (dt: number) => void }} */ (life).update?.(1)).toBeUndefined();
    expect(JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry)).toBe(before);
    life.dispose(); life.dispose();
    expect(gone).toBe(2);
    expect(sc.children.filter((o) => o.name === 'wattle:walls')).toHaveLength(0);
    const bare = new THREE.Scene();
    addWalls({ dispose() {} }, { scene: bare, tier: { bare: true } });
    expect(bare.children).toHaveLength(0);
    expect(area.colliders).toEqual(ALL());
    expect(sc.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(readSource('src/world/wattlewalls.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: ground texture (beauty pass, round 2: the nature kit\'s painted red earth and ironstone stones)', () => {
  const G = /** @type {Promise<any>} */ (import('../src/world/wattleground.js'));
  const dress = async (/** @type {any} */ tier, /** @type {boolean} */ still = false) => { const m = await G, sc = new THREE.Scene(), life = m.withWattleGround({ dispose() {} }, { scene: sc, tier, reducedMotion: still }, null); return { sc, life, mesh: /** @type {THREE.Mesh | undefined} */ (sc.children.find((o) => o.name === 'natureground:dressing')) }; };
  const trisOf = (/** @type {THREE.Mesh | undefined} */ m) => (m?.geometry ? m.geometry.attributes.position.count / 3 : 0);
  it('swaps the world\'s own ground for the painted red earth (no new draw, no new triangle) and puts the old material back on dispose', async () => {
    const m = await G, sc = new THREE.Scene();
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 4, 4), new THREE.MeshStandardMaterial());
    lawn.userData.ground = true;
    sc.add(lawn);
    const old = lawn.material, p = m.paintWattleGround(sc);
    expect(/** @type {any} */ (lawn.material).isPaintedGround).toBe(true);
    expect(p.stats).toMatchObject({ draws: 0, triangles: 0 });
    p.dispose(); p.dispose();
    expect(lawn.material).toBe(old);
    expect(m.paintWattleGround(new THREE.Scene())).toBeNull();
    const built = scene.children.find((o) => o.userData.ground && !o.userData.trail);
    expect(/** @type {any} */ (/** @type {THREE.Mesh} */ (built).material).isPaintedGround, 'the built place\'s ground is the painted one').toBe(true);
  });
  it('places the same stones every time, inside the place, off every path, collider, pool, the bluff, the yard and every place of interest', async () => {
    const m = await G;
    const a = m.wattleDressingPlacements(), b = m.wattleDressingPlacements();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThan(60);
    for (const p of a) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.1);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(P.wattleColliders().every((/** @type {any} */ c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.2)).toBe(true);
      expect(Math.hypot(p.x - L.x, (p.z - L.z) * 1.4) > 6 || !inBluff(p.x, p.z)).toBe(true);
      expect(Math.abs(p.x - P.STATION.x) < P.STATION.yardW / 2 && Math.abs(p.z - P.STATION.z) < P.STATION.yardD / 2).toBe(false);
      for (const q of P.WATTLE_POIS) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.5);
    }
    for (const k of ['stone', 'pebble', 'tuft']) expect(a.filter((/** @type {any} */ p) => p.kind === k).length).toBeLessThanOrEqual(m.WATTLE_DRESS[k + 's'] ?? 80);
  });
  it('draws the stones as ONE merged mesh within 2,500 triangles on HIGH, about half on LOW, nothing on LITE', async () => {
    const hi = await dress(null), lo = await dress({ name: 'low' }), lite = await dress({ bare: true });
    expect(hi.sc.children.filter((o) => o.name === 'natureground:dressing')).toHaveLength(1);
    expect(trisOf(hi.mesh)).toBeGreaterThan(1200);
    expect(trisOf(hi.mesh)).toBeLessThanOrEqual(2500);
    expect(trisOf(lo.mesh)).toBeLessThanOrEqual(trisOf(hi.mesh) / 2 + 60);
    expect(trisOf(lo.mesh)).toBeGreaterThan(0);
    expect(trisOf(lite.mesh)).toBe(0);
  });
  it('holds still (reduced motion is the same picture), adds no light and no collider, and disposes cleanly twice', async () => {
    const a = await dress(null, false), b = await dress(null, true);
    expect(/** @type {THREE.Mesh} */ (a.mesh).geometry.attributes.position.array).toEqual(/** @type {THREE.Mesh} */ (b.mesh).geometry.attributes.position.array);
    expect(a.sc.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(area.colliders).toEqual(ALL());
    a.life.dispose(); a.life.dispose();
    expect(a.sc.children.filter((o) => o.name === 'natureground:dressing')).toHaveLength(0);
  });
  it('is part of the lazy stage (not start-up) and reads no clock or random number', () => {
    expect(readSource('src/world/wattle.js')).not.toMatch(/wattleground/);
    expect(readSource('src/world/wattlestageb.js')).toMatch(/wattleground/);
    expect(readSource('src/world/wattleground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: light and colour (beauty pass: shade where things meet the ground, no sun patches)', () => {
  const K = import('../src/world/wattlelight.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const sig = (/** @type {THREE.BufferGeometry} */ g) => { let a = 0; const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i++) a += p[i] * (1 + (i % 7)); for (let i = 0; i < c.length; i++) a += c[i] * (1 + (i % 5)); return Math.round(a * 1000); };

  it('plans the same pools from the same seed, at most 500 triangles, LOW at most about half, LITE none', async () => {
    const { lightPlan, lightGeometry, lightLevel } = await K;
    const hi = lightGeometry(lightPlan('high')), lo = lightGeometry(lightPlan('low'));
    expect(sig(hi)).toBe(sig(lightGeometry(lightPlan('high'))));
    expect(tris(hi)).toBeGreaterThan(300);
    expect(tris(hi)).toBeLessThanOrEqual(500);
    expect(tris(lo)).toBeLessThanOrEqual(0.55 * tris(hi));
    expect(lightPlan('lite')).toEqual([]);
    expect(lightLevel({ bare: true })).toBe('lite');
    expect(lightLevel({ rung: 7 })).toBe('lite');
    expect(lightLevel({ name: 'low' })).toBe('low');
  });
  it('keeps every pool soft (a strong centre, a rim that fades to nothing), round (12 sides) and no stronger than 0.8', async () => {
    const { lightPlan, lightGeometry } = await K;
    const plan = lightPlan('high'), c = lightGeometry(plan).attributes.color;
    for (const p of plan) expect(p.alpha).toBeLessThanOrEqual(0.8);
    for (let i = 0; i < c.count; i += 3) { expect(c.getW(i)).toBeGreaterThan(0); expect(c.getW(i + 1)).toBe(0); expect(c.getW(i + 2)).toBe(0); }
    expect(c.count / 3 / plan.length).toBe(12);
  });
  it('keeps every pool in the place and out of the water, and has no sun patches (they read as stains)', async () => {
    const { lightPlan } = await K;
    const B = P.WATTLE_BOUNDS;
    for (const p of lightPlan('high')) {
      expect(p.x, p.kind).toBeGreaterThan(B.minX); expect(p.x, p.kind).toBeLessThan(B.maxX);
      expect(p.z, p.kind).toBeGreaterThan(B.minZ); expect(p.z, p.kind).toBeLessThan(B.maxZ);
      expect(p.kind).not.toBe('sun');
      expect(P.inWater(p.x, p.z)).toBe(false);
    }
  });
  it('adds one still, non-casting mesh (nothing moves, so reduced motion shows the same frame), none on LITE, no collider or light, and takes it away on dispose', async () => {
    const { addLight } = await K;
    const sc = new THREE.Scene();
    let gone = 0;
    const life = addLight({ dispose() { gone++; } }, { scene: sc, tier: null });
    const meshes = sc.children.filter((o) => o.name === 'wattle:light');
    expect(meshes).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (meshes[0]).castShadow).toBe(false);
    const before = JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry);
    expect(/** @type {{ update?: (dt: number) => void }} */ (life).update?.(1)).toBeUndefined();
    expect(JSON.stringify(meshes[0].matrix.elements) + sig(/** @type {THREE.Mesh} */ (meshes[0]).geometry)).toBe(before);
    life.dispose(); life.dispose();
    expect(gone).toBe(2);
    expect(sc.children.filter((o) => o.name === 'wattle:light')).toHaveLength(0);
    const bare = new THREE.Scene();
    addLight({ dispose() {} }, { scene: bare, tier: { bare: true } });
    expect(bare.children).toHaveLength(0);
    expect(sc.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(readSource('src/world/wattlelight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: the undergrowth (beauty pass: a meadow of tussock grass and everlastings on the two banks beside the track, paper daisies in drifts)', () => {
  const K = import('../src/world/wattleundergrowth.js');
  const MINE = (/** @type {THREE.Object3D} */ o) => o.name === 'wattle:meadow' || o.name === 'wattle:daisies';
  const tris = (/** @type {THREE.Scene} */ sc) => { let n = 0; for (const o of sc.children.filter(MINE)) o.traverse((m) => { const g = /** @type {THREE.InstancedMesh} */ (m).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (/** @type {THREE.InstancedMesh} */ (m).count ?? 1); }); return n; };
  const draws = (/** @type {THREE.Scene} */ sc) => { let n = 0; for (const o of sc.children.filter(MINE)) o.traverse((m) => { if (/** @type {THREE.Mesh} */ (m).isMesh) n++; }); return n; };

  it('plans the same tufts and daisies twice, clear of every path, the water, the channel, every collider and the birds\' feeding ground', async () => {
    const { meadowSpots, daisySpots, undergrowthOk } = await K;
    const m = meadowSpots(), d = daisySpots();
    expect(m.length).toBeGreaterThan(25);
    expect(m.length).toBeLessThanOrEqual(48);
    expect(d.length).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(meadowSpots())).toBe(JSON.stringify(m));
    expect(JSON.stringify(daisySpots())).toBe(JSON.stringify(d));
    for (const p of [...m, ...d]) {
      expect(undergrowthOk(p.x, p.z), `plant at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(1);
      expect(P.inWater(p.x, p.z)).toBe(false);
      for (const c of P.wattleColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
      expect(Math.hypot(p.x - P.WATTLE_SPAWN.x, p.z - P.WATTLE_SPAWN.z)).toBeGreaterThan(4);
      expect(p.x < -14 && p.z > 5 && p.z < 9.4, 'the birds\' ground stays bare').toBe(false);
    }
  });
  it('draws two meshes and at most 2,500 triangles on HIGH, about half on LOW, a few tufts on LITE; no collider or light', async () => {
    const { addUndergrowth } = await K;
    const run = (/** @type {{ bare?: boolean, rung?: number, name?: string } | null} */ tier) => { const sc = new THREE.Scene(); addUndergrowth({ dispose() {} }, { scene: sc, tier }); return sc; };
    const hi = run(null), lo = run({ name: 'low', rung: 3 }), lite = run({ bare: true });
    expect(draws(hi)).toBe(2);
    expect(tris(hi)).toBeGreaterThan(1500);
    expect(tris(hi)).toBeLessThanOrEqual(2500);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2 + 60);
    expect(tris(lite)).toBeLessThan(tris(hi) / 5);
    expect(hi.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(area.colliders).toEqual(ALL());
  });
  it('keeps every other member of the life, holds still under reduced motion, runs from the clock it is given, and cleans up', async () => {
    const { addUndergrowth } = await K;
    let ups = 0, gone = 0;
    const sc = new THREE.Scene();
    const life = /** @type {{ update: (dt: number, t: number, cat?: unknown) => void, dispose: () => void }} */ (addUndergrowth({ update() { ups++; }, dispose() { gone++; } }, { scene: sc, tier: null }));
    life.update(0.1, 3, { x: -30, z: 10 });
    life.update(0.1, 4, { x: -30, z: 10 });
    expect(ups).toBe(2);
    const still = new THREE.Scene();
    const calm = /** @type {{ update: (dt: number, t: number) => void, dispose: () => void }} */ (addUndergrowth({ dispose() {} }, { scene: still, reducedMotion: true }));
    expect(() => calm.update(0.1, 5)).not.toThrow();
    life.dispose(); life.dispose(); calm.dispose();
    expect(gone).toBe(2);
    expect(sc.children.filter(MINE)).toHaveLength(0);
    expect(readSource('src/world/wattleundergrowth.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: water and weather (beauty pass: the billabong\'s edge, the creek bed\'s braids, cobbles, wind on the water)', () => {
  const K = import('../src/world/wattlewater.js');
  const sig = (/** @type {THREE.BufferGeometry} */ g) => { let a = 0; const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i++) a += p[i] * (1 + (i % 7)) + (c[i] || 0) * (1 + (i % 5)); return Math.round(a * 1e4); };
  const meshOf = (/** @type {THREE.Scene} */ sc, /** @type {string} */ n) => /** @type {THREE.Mesh | undefined} */ (sc.children.flatMap((o) => [o, ...o.children]).find((o) => o.name === n));
  const stoneMesh = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.InstancedMesh | undefined} */ (sc.children.find((o) => /** @type {THREE.InstancedMesh} */ (o).isInstancedMesh));
  const fresh = async (/** @type {Record<string, unknown>} */ ctx) => { const { addWater } = await K; const sc = new THREE.Scene(); const life = addWater({ dispose() {} }, { scene: sc, ...ctx }); return { sc, life }; };
  it('places the same cobbles every time, inside the place, off every path and collider, clear of the spawn and the points of interest, counts capped', async () => {
    const { wattleStones, creekCobbles, wattleWaters } = await K;
    expect(JSON.stringify(wattleStones())).toBe(JSON.stringify(wattleStones()));
    const all = wattleStones();
    expect(all.length).toBeGreaterThan(8);
    expect(all.length).toBeLessThanOrEqual(18);
    for (const c of creekCobbles(10)) {
      expect(inside(c.x, c.z)).toBe(true);
      expect(P.pathGap(c.x, c.z), 'on a path').toBeGreaterThan(0);
      expect(P.inWater(c.x, c.z)).toBe(false);
      for (const k of P.wattleColliders()) expect(Math.hypot(c.x - k.x, c.z - k.z), 'on a collider').toBeGreaterThan(k.r);
      expect(Math.hypot(c.x - P.WATTLE_SPAWN.x, c.z - P.WATTLE_SPAWN.z)).toBeGreaterThan(3);
    }
    for (const w of wattleWaters()) expect(Math.hypot(w.x - P.BILLABONG.x, w.z - P.BILLABONG.z) < 10 || Math.hypot(w.x - P.ROCK_POOL.x, w.z - P.ROCK_POOL.z) < 4).toBe(true);
  });
  it('draws the edge as ONE still-built mesh and the cobbles as ONE instanced mesh (two draws), about 2,500 triangles at most, the same every build', async () => {
    const a = await fresh({ tier: null }), b = await fresh({ tier: null });
    const edge = meshOf(a.sc, 'wattle:waterEdge'), stones = stoneMesh(a.sc);
    expect(edge && stones).toBeTruthy();
    expect(a.sc.children.length).toBe(2);
    const tris = /** @type {THREE.BufferGeometry} */ (edge?.geometry).index.count / 3 + /** @type {number} */ (stones?.count) * 80;
    expect(tris).toBeLessThanOrEqual(2500);
    expect(tris).toBeGreaterThan(1500);
    expect(sig(/** @type {THREE.Mesh} */ (edge).geometry)).toBe(sig(/** @type {THREE.Mesh} */ (meshOf(b.sc, 'wattle:waterEdge')).geometry));
    expect(/** @type {THREE.Mesh} */ (edge).castShadow).toBe(false);
  });
  it('keeps the edge inside its zone: damp bank and foam within 3 m of the pools, braids within 3 m of the creek bed, wavelets inside the billabong', async () => {
    const { sc } = await fresh({ tier: null });
    const p = /** @type {THREE.Mesh} */ (meshOf(sc, 'wattle:waterEdge')).geometry.attributes.position;
    const { creekDist } = await import('../src/world/wattleland.js');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const nearPool = [P.BILLABONG, P.ROCK_POOL].some((w) => ((x - w.x) / (w.rx + 3)) ** 2 + ((z - w.z) / (w.rz + 3)) ** 2 <= 1);
      expect(nearPool || creekDist(x, z) < 3.2, `vertex at ${x.toFixed(1)}, ${z.toFixed(1)} is away from every water`).toBe(true);
      expect(p.getY(i)).toBeLessThan(0.06);
    }
  });
  it('draws about half on LOW, nothing on LITE or the bare rung, and holds one still frame under reduced motion', async () => {
    const hi = await fresh({ tier: null }), lo = await fresh({ tier: { name: 'low', rung: 1 } }), lite = await fresh({ tier: { name: 'lite', bare: true } });
    const n = (/** @type {{ sc: THREE.Scene }} */ f) => (meshOf(f.sc, 'wattle:waterEdge')?.geometry.index?.count ?? 0) / 3 + (stoneMesh(f.sc)?.count ?? 0) * 80;
    expect(n(lo)).toBeLessThanOrEqual(n(hi) * 0.55);
    expect(n(lo)).toBeGreaterThan(0);
    expect(n(lite)).toBe(0);
    expect(lite.sc.children).toHaveLength(0);
    const still = await fresh({ tier: null, reducedMotion: true }), g = /** @type {THREE.Mesh} */ (meshOf(still.sc, 'wattle:waterEdge')).geometry, before = sig(g);
    still.life.update?.(1 / 30, 77, undefined);
    expect(sig(g)).toBe(before);
    const live = await fresh({ tier: null }), g2 = /** @type {THREE.Mesh} */ (meshOf(live.sc, 'wattle:waterEdge')).geometry, b2 = sig(g2);
    live.life.update?.(1 / 30, 9, undefined);
    expect(sig(g2)).not.toBe(b2);
  });
  it('adds no light and no collider, reads no clock or random number, and disposes cleanly, twice', async () => {
    const { sc, life } = await fresh({ tier: null });
    expect(sc.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(area.colliders).toEqual(ALL());
    life.dispose(); life.dispose();
    expect(sc.children).toHaveLength(0);
    expect(readSource('src/world/wattlewater.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Wattle Creek: nature corners (beauty pass: a fallen limb, ironstone and seed grass, driftwood in the creek, a limb under the gums)', () => {
  const mesh = (/** @type {import('three').Scene} */ sc) => /** @type {any} */ (sc.children.find((o) => o.name === 'wattlecorners:flat'));
  const tr = (/** @type {any} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const corners = import('../src/world/wattlecorners.js');
  it('draws ONE still, non-casting mesh (one draw call), the same every build, at most 2,500 triangles', async () => {
    const C = await corners;
    const m = mesh(scene);
    expect(m, 'the corners mesh').toBeTruthy();
    expect(scene.children.filter((o) => o.name === 'wattlecorners:flat')).toHaveLength(1);
    expect(m.castShadow).toBe(false);
    expect(tr(m)).toBeLessThanOrEqual(2500);
    expect(tr(m)).toBeGreaterThan(1200);
    const again = C.makeCorners(1);
    expect(again.geometry.attributes.position.array).toEqual(m.geometry.attributes.position.array);
    expect(again.geometry.attributes.color.array).toEqual(m.geometry.attributes.color.array);
    expect(JSON.stringify(C.cornerPlan())).toBe(JSON.stringify(C.cornerPlan()));
  });
  it('keeps every corner inside the place, off every path, pool, collider and place of interest', async () => {
    const C = await corners;
    const plan = C.cornerPlan();
    const pts = [...plan.stones, ...plan.tufts, ...plan.nuts, ...plan.pebbles];
    for (const l of plan.limbs) for (let t = 0; t <= 1.001; t += 0.1) pts.push({ x: l.x + Math.cos(l.yaw) * l.len * t, z: l.z + Math.sin(l.yaw) * l.len * t });
    expect(plan.limbs.length + plan.stones.length).toBeGreaterThanOrEqual(6);
    for (const p of pts) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(C.cornerFree(p.x, p.z), `${p.x}, ${p.z} is free`).toBe(true);
    }
  });
  it('keeps every piece low (the cat steps over it: no collider) and half sunk', async () => {
    const C = await corners;
    const p = C.makeCorners(1).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getX(i)) < B.maxX + 2 && Math.abs(p.getZ(i)) < B.maxZ + 2).toBe(true);
      expect(p.getY(i)).toBeGreaterThan(-0.2);
      expect(p.getY(i)).toBeLessThan(0.55); // (the dry grass is the tallest thing; every limb and stone is under 0.29)
    }
  });
  it('draws LOW at about half of what it adds, LITE nothing (it replaces nothing, so no hole), and thins the scene mesh to match', async () => {
    const C = await corners;
    const high = tr(C.makeCorners(1)), low = tr(C.makeCorners(0.5));
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(high / 2 + 5);
    expect(C.makeCorners(0)).toBeNull();
    const sc = new THREE.Scene();
    C.draw(sc);
    C.thin(sc, { name: 'low' });
    expect(tr(mesh(sc))).toBe(low);
    C.thin(sc, { bare: true });
    expect(mesh(sc)).toBeUndefined();
  });
  it('holds one frame under reduced motion, adds no light or collider, and reads no clock or random number', async () => {
    const C = await corners;
    const sc = new THREE.Scene();
    C.draw(sc);
    const before = JSON.stringify(mesh(sc).matrix.elements);
    C.thin(sc, { name: 'high' });
    expect(JSON.stringify(mesh(sc).matrix.elements)).toBe(before);
    expect(area.colliders).toEqual(ALL());
    expect(scene.children.filter((o) => /** @type {THREE.Light} */ (o).isLight)).toHaveLength(0);
    expect(readSource('src/world/wattlecorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/wattle.js')).not.toMatch(/wattlecorners/);
  });
});
