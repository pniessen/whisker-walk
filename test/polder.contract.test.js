// The Tulip Polder contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-tulip-polder-design.md: the walk flood over the real ground (every free point reachable from the spawn), the dyke's ramps that
// never drop her, nothing standing on a path, no gap in the dyke's wall. The plan's own numbers are pinned in test/tulippolder.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/polderplan.js');
const { PLAN: LIVELY } = await import('../src/world/lively/plans/polder.js');
const { stackPerch, clusterColliders } = await import('../src/world/lively/plan.js');
const withLively = () => [...P.polderColliders(), ...LIVELY.stacks.map((st) => stackPerch(st).collider), ...clusterColliders(LIVELY)]; // (the lively layer's stacks and clusters join the place's own)
const { loadPolderStages } = await import('../src/world/polderstages.js');
await loadPolderStages(); // stage b (the dyke, fields, mill, barn and trees) is part of the place
const { build } = await import('../src/world/polder.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.POLDER_BOUNDS;
/** The plan's walkable ground: the polder floor east of the dyke's foot, the dyke's top path and its two ramps. */
function inRegion(/** @type {number} */ x, /** @type {number} */ z) {
  const D = P.DYKE;
  if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) return false;
  if (x >= D.maxX) return true;
  if (Math.abs(x - D.topX) <= D.topPathW / 2) return true;
  return D.ramps.some((r) => Math.abs(z - r.z) <= r.w / 2 && x >= Math.min(r.fromX, r.toX) && x <= Math.max(r.fromX, r.toX));
}
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.WALL_BASE + 0.5;

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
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
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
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

describe('Tulip Polder: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.POLDER_NAME).toBe('Tulip Polder');
    expect(P.POLDER_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.POLDER_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.POLDER_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.POLDER_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Tulip Polder: the layout (slice 1)', () => {
  it('is a place on for everyone (?polder=0 turns it off; ?polder=1 still starts a solo walk) with a lazy life (slice 2) and a walk-scoped story (slice 3) but no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('polder');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(withLively());
    expect(area.pois).toEqual(P.TULIPPOLDER_POIS);
    expect(area.waters).toBe(P.WATERS);
    expect(area.waterFx).toHaveLength(2); // the canal and the river; the sixteen ditch rings are painted
    expect(area.perches).toHaveLength(LIVELY.stacks.length); // (the lively layer's stacks, finds and animals: lively/plans/polder.js)
    expect(area.collectibles).toHaveLength(LIVELY.finds.length);
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length);
    expect(typeof area.life).toBe('function'); // the life (slice 2) is its own lazy stage; the jobs are a later slice
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.polderGroundSpec())).toEqual([]);
  });
  it('keeps the polder floor flat at 0 m, the dyke top at 3.5 m and the dyke slope a rim of 4 m', () => {
    for (const [x, z] of [[P.POLDER_SPAWN.x, P.POLDER_SPAWN.z], [30, -30], [-49.9, 0], [7, 0]]) expect(ground.y(x, z)).toBe(0);
    expect(ground.y(P.DYKE.topX, 0)).toBe(P.DYKE.topY);
    expect(ground.y(P.DYKE.topX, B.minZ)).toBe(P.DYKE.topY);
    expect(ground.y(-52, 0)).toBe(P.WALL_BASE);
    expect(ground.y(-58, 0)).toBe(P.WALL_BASE);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free && inRegion(c.x, c.z));
    expect(free.length).toBeGreaterThan(15000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
    expect(F.cells.filter((c) => c.reached && !inRegion(c.x, c.z))).toEqual([]); // and nowhere else: never down the dyke's slope
  });
  it('reaches every point of interest, both ramps and their feet, the dyke top, every bridge, the quay, the jetty and every field', () => {
    for (const p of [...P.POLDER_POIS, P.QUAY, P.NORTH_LANDING]) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const r of P.DYKE.ramps) for (const x of [r.fromX, (r.fromX + r.toX) / 2, P.DYKE.topX]) expect(F.reachesWithin(x, r.z, 0.75), `ramp ${r.z} at ${x}`).toBe(true);
    for (const z of [-48, -20, 0, 20, 48]) expect(F.reachesWithin(P.DYKE.topX, z, 0.75), `dyke top at ${z}`).toBe(true);
    expect(F.reachesWithin(P.LIFT_BRIDGE.x, P.LIFT_BRIDGE.z, 0.75)).toBe(true);
    for (const f of P.FIELDS) expect(F.reachesWithin((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2, 0.75), f.id).toBe(true);
    for (const w of P.WATERS) for (const d of w.decks) expect(F.reachesWithin((d.minX + d.maxX) / 2, (d.minZ + d.maxZ) / 2, 0.75), `${w.id} deck`).toBe(true);
  });
  it('crosses the canal only on the lifting bridge, the quay and the jetty, and every field only by its four plank bridges', () => {
    // the canal's east and west banks are joined by the bridge: from the bank at (10, -15) a free walk reaches (4, -15), and no other crossing at the same z.
    expect(F.reachesWithin(4, -15, 0.75) && F.reachesWithin(10, -15, 0.75)).toBe(true);
    const nearDeck = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => w.decks.some((d) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ)) <= 0.3));
    const wet = F.cells.filter((c) => c.reached && P.inWater(c.x, c.z) && !nearDeck(c.x, c.z));
    expect(wet).toEqual([]); // dry feet only: the flood never enters the water, except on a deck's own edge (a grid cell on the edge line)
    for (const f of P.FIELDS) expect(P.ditches().filter((d) => d.id.startsWith(f.id) && d.decks.length === 1)).toHaveLength(4);
  });
  it('never drops her on a ramp: every step within the ground rule, a grade of 1 in 5, rising all the way from the floor to the top path', () => {
    for (const r of P.DYKE.ramps) {
      let prev = ground.y(r.fromX, r.z);
      expect(prev).toBe(0);
      for (let x = r.fromX; x >= r.toX - 1e-9; x -= 0.05) {
        const y = ground.y(x, r.z);
        expect(y, `x ${x}`).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(x + 0.05, r.z, x, r.z)).toBe(true);
        expect(ground.canStep(x, r.z, x + 0.05, r.z)).toBe(true);
        prev = y;
      }
      expect(prev).toBeCloseTo(r.rise, 9);
      expect(r.rise / Math.abs(r.fromX - r.toX)).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
  });
  it('has no gap in the dyke: every step from the floor, a ramp or the top path into its slope is blocked, in both directions', () => {
    let edges = 0;
    for (let x = B.minX; x <= B.maxX; x += 0.25) for (let z = B.minZ; z <= B.maxZ; z += 0.25) {
      if (!inRegion(x, z)) continue;
      for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
        if (inRegion(x + dx, z + dz)) continue;
        if (x + dx < B.minX || x + dx > B.maxX || z + dz < B.minZ || z + dz > B.maxZ) continue; // the bounds are the walk's own edge
        edges += 1;
        expect(ground.canStep(x, z, x + dx, z + dz), `${x}, ${z} -> ${dx}, ${dz}`).toBe(false);
        expect(ground.canStep(x + dx, z + dz, x, z)).toBe(false);
      }
    }
    expect(edges).toBeGreaterThan(1000);
  });
  it('puts nothing solid on a path, and keeps every path and tree on walkable, dry ground', () => {
    for (const c of area.colliders) {
      if (c.r > 1.5) continue; // the barn's ring and the mill, checked below
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    expect(P.pathGap(P.MILL.x, P.MILL.z) - (P.MILL.r + 0.3)).toBeGreaterThanOrEqual(0);
    for (const c of area.colliders.filter((q) => q.r > 1.5 || Math.abs(q.x - P.BARN.x) < P.BARN.w / 2 + 1 && Math.abs(q.z - P.BARN.z) < P.BARN.d / 2 + 1)) expect(P.pathGap(c.x, c.z) - c.r, `solid ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(ground.y(x, z), `path ${x}, ${z}`).toBeGreaterThan(P.WALL_BASE + 0.5);
    }
    for (const t of [...P.poplars(), ...P.willows()]) { expect(ground.y(t.x, t.z)).toBe(0); expect(P.inWater(t.x, t.z)).toBe(false); }
  });
  it('holds the places of interest apart from every collider, and keeps the stork pole and the winch post on dry ground', () => {
    for (const p of P.POLDER_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
    for (const p of [P.STORK_POLE, P.WINCH_POST]) expect(P.inWater(p.x, p.z)).toBe(false);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['polder.js', 'polderplan.js', 'polderland.js', 'polderparts.js', 'polderstageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

// Slice 2 (the life): Wiek, the lambs and ewes, the storks, the duck pairs and the sound spots, from tulippolderlifeplan.js.
describe('Tulip Polder: the life (slice 2)', async () => {
  const LP = await import('../src/world/tulippolderlifeplan.js');
  const M = await import('../src/world/polderlifemove.js');
  const inB = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
  const everyRoute = () => /** @type {[string, any, number][]} */ ([['wiek', LP.WIEK.route, M.SPEED.wiek], ...LP.LAMBS.map((c, i) => [`lamb${i}`, c.route, M.SPEED.lamb]), ...LP.EWES.map((c, i) => [`ewe${i}`, c.route, M.SPEED.ewe]), ...LP.DUCK_PAIRS.map((c, i) => [`duck${i}`, M.trimRoute(c.route, P.polderColliders()), M.SPEED.duck])]);
  it('keeps every walker on its route: inside the bounds, off the colliders and out of the water, the same at the same T', () => {
    for (const [name, route, speed] of everyRoute()) for (let T = 0; T < 300; T += 3.7) {
      const a = M.routePose(route, speed, T, { x: 0, z: 0, yaw: 0 }), b = M.routePose(route, speed, T, { x: 9, z: 9, yaw: 9 });
      expect(a, name).toEqual(b);
      expect(inB(a.x, a.z), `${name} at ${T}`).toBe(true);
      expect(P.inWater(a.x, a.z), `${name} water at ${T}`).toBe(false);
      for (const c of area.colliders) expect(Math.hypot(a.x - c.x, a.z - c.z) - c.r, `${name} collider at ${T}`).toBeGreaterThan(0);
    }
  });
  it('flies the storks one long loop that circles the mill, lands on the nest at 7 m, and comes back to where it began', () => {
    const o = { x: 0, y: 0, z: 0, yaw: 0, perched: false, flap: 0 };
    let perched = 0, circled = false, nearNest = 99;
    for (let T = 0; T < 200; T += 0.25) for (const w of [0, 1]) {
      M.storkPose(w, T, o);
      expect(Number.isFinite(o.x + o.y + o.z + o.yaw), `stork ${w} at ${T}`).toBe(true);
      expect(o.y).toBeGreaterThanOrEqual(M.FLIGHT.nestY - 0.01);
      if (o.perched) { perched++; expect(o.y).toBe(M.FLIGHT.nestY); nearNest = Math.min(nearNest, Math.hypot(o.x - LP.STORK_NEST.x, o.z - LP.STORK_NEST.z)); }
      if (Math.abs(Math.hypot(o.x - P.MILL.x, o.z - P.MILL.z) - M.FLIGHT.ring) < 0.5) circled = true;
    }
    expect(perched).toBeGreaterThan(20);
    expect(nearNest).toBeLessThan(0.01);
    expect(circled).toBe(true);
    const F = M.FLIGHT, total = F.route + F.glide + F.circle + F.descend + F.perch + F.lift, a = { ...M.storkPose(0, 5, o), flap: 0 }, b = { ...M.storkPose(0, 5 + total, o), flap: 0 };
    expect(b).toEqual(a);
  });
  it('notices the cat gently: a smooth weight that is 0 out of reach and 1 close, never a position change', () => {
    expect(M.notice(0, 0, undefined, 6)).toBe(0);
    expect(M.notice(0, 0, { x: 20, z: 0 }, 6)).toBe(0);
    expect(M.notice(0, 0, { x: 1, z: 0 }, 6)).toBe(1);
    const mid = M.notice(0, 0, { x: 4.5, z: 0 }, 6);
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
  });
  it('builds a handful of draws that dispose cleanly twice, keep the stage\'s budget, and hold still under reduced motion', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = a.life({});
    expect(s.children.length).toBe(before + 2); // the life's group and the water pass's own object (polderwater.js: outside the group, whose ceilings are the creatures')
    let draws = 0, tris = 0;
    life.group.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isMesh && m.isInstancedMesh) { draws++; const g = m.geometry; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); } });
    expect(draws).toBeLessThanOrEqual(LP.LIFE_COUNTS.lifeMeshes);
    expect(tris).toBeLessThan(LP.LIFE_COUNTS.lifeTris);
    const cat = { x: -36, z: -12 }, snap = (/** @type {any} */ l) => l.group.children.map((/** @type {any} */ c) => (c.isInstancedMesh ? Array.from(c.instanceMatrix.array).join() : c.position.toArray().join())).join('|');
    const live = a.life({ reducedMotion: false }), held = a.life({ reducedMotion: true });
    const f0 = snap(live), h0 = snap(held);
    for (let i = 0; i < 60; i++) { live.update(0.1, i * 0.1, cat); held.update(0.1, i * 0.1, cat); }
    expect(snap(live)).not.toBe(f0);
    expect(snap(held)).toBe(h0);
    for (const l of [life, live, held]) expect(() => { l.update(0.016, 0, { x: 0, z: 20 }); l.dispose(); l.dispose(); l.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('plays only existing sounds at its sound spots, while she stands near one, and nothing when she is away', () => {
    const calls = /** @type {string[]} */ ([]);
    const audio = { bleat: () => calls.push('bleat'), peep: () => calls.push('peep'), creak: () => calls.push('creak') };
    const s = new THREE.Scene(), life = build(s).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: 40, z: 50 });
    expect(calls).toEqual([]);
    const spot = /** @type {{ x: number, z: number }} */ (LP.SOUND_SPOTS.find((q) => q.kind === 'lambs'));
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: spot.x, z: spot.z });
    expect(calls).toContain('bleat');
    expect(M.soundsNear({ x: spot.x, z: spot.z }).map((q) => q.kind)).toContain('lambs');
    expect(M.soundsNear({ x: 40, z: 50 })).toEqual([]);
    life.dispose();
  });
  it('is plain and pure: no clock, no random number, no THREE in the movement file; the life is lazy, in the stage', () => {
    for (const f of ['polderlifemove.js', 'polderlife.js']) expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/polderlifemove.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/polderstageb.js')).toMatch(/polderlife\.js/);
    expect(readSource('src/world/polder.js')).not.toMatch(/polderlife\.js/);
  });
});

// ---- slice 3: the story (The Storks Come Home, src/placestory/polder/) ----------------------------------------------------------------------------------------------------------------
const { storyRow } = await import('../src/placestory/hook.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { start: startStory } = await import('../src/placestory/polder/index.js');
const SR = await import('../src/placestory/polder/beats.js');
const { POLDER_LINES } = await import('../src/placestory/polder/words.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true } = {}) {
  const sc = new THREE.Scene();
  const a = build(sc);
  const life = a.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = /** @type {unknown[][]} */ ([]), said = /** @type {string[]} */ ([]), items = new Map(), held = { id: /** @type {string | null} */ (null) };
  const never = (/** @type {string} */ name) => (/** @type {unknown[]} */ ...args) => { writes.push([name, ...args]); return false; };
  const host = /** @type {any} */ ({
    place: 'polder', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
    walk: { audio: { chime() {}, findChime() {}, creak() {} } },
    ground: a.ground,
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (/** @type {THREE.Object3D} */ o) => { sc.add(o); return o; },
    say: (/** @type {string} */ t) => { said.push(t); },
    addCollider: () => {},
    addItem: (/** @type {{ id: string, x: number, z: number, reach?: number }} */ it) => { items.set(it.id, { x: it.x, z: it.z, reach: it.reach }); return true; },
    removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
    holding: () => held.id,
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  });
  let t = 0;
  const story = startStory(host);
  const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
  const rig = {
    sc, life, cat, writes, said, items, held, story, frame,
    frames: (/** @type {number} */ secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, 0, p.z); frame(); },
    pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    /** the whole story, by the player's own steps */
    play() {
      this.at(SR.ROPE); this.press();
      this.at(SR.WHEEL); this.press(); this.frames(SR.TURN_S + 0.5);
      this.pick('twigs'); this.at(SR.NEST_FOOT); this.press();
      this.at(SR.BENCH); this.press(); this.frames(SR.LANDED_S + 1);
    },
  };
  return rig;
}

describe('Tulip Polder: the story (The Storks Come Home, slice 3)', () => {
  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(storyRow('polder')).toBeTruthy();
    expect(STORY_PLACE_IDS).toContain('polder');
    expect(Object.keys(cleanPlaceStories({ polder: { step: 2, flags: 1 } }))).toEqual(['polder']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/polder/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/polder/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach, clear of every collider and out of the water', () => {
    const spots = { rope: SR.ROPE, wheel: SR.WHEEL, vane: SR.VANE, twigs: SR.TWIGS, nest: SR.NEST_FOOT, bench: SR.BENCH, seat: SR.WIEK_SEAT };
    for (const [name, p] of Object.entries(spots)) {
      expect(F.reachesWithin(p.x, p.z, 0.75), `${name} is reached`).toBe(true);
      expect(P.inWater(p.x, p.z), `${name} is dry`).toBe(false);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${name} clear of a collider`).toBeGreaterThan(0.3);
    }
    expect(Math.hypot(SR.ROPE.x - SR.WHEEL.x, SR.ROPE.z - SR.WHEEL.z)).toBeGreaterThan(SR.ROPE_REACH + SR.WHEEL_REACH); // (one press, one thing)
  });
  it('plays whole, in the story\'s order, with no save write', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(POLDER_LINES['polder.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.ROPE);
    rig.at(SR.BENCH);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the rope comes first)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ roped: true, winded: true, nested: true, sat: true, landed: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['twigs', 'fly', 'home'].map((k) => POLDER_LINES[`polder.story.${k}`])));
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
  });
  it('keeps the storks hidden until she sits, lets them fly, and leaves them on the nest', () => {
    const rig = storyRig({ reducedMotion: false });
    const storks = /** @type {THREE.InstancedMesh} */ (rig.life.group.children.find((c) => c.name === 'polder:storks'));
    const m = new THREE.Matrix4(), size = () => { storks.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixColumn(m, 0).length(); };
    rig.frames(1);
    expect(size()).toBe(0); // away
    rig.at(SR.ROPE); rig.press(); rig.at(SR.WHEEL); rig.press(); rig.frames(SR.TURN_S + 0.5); rig.pick('twigs'); rig.at(SR.NEST_FOOT); rig.press();
    expect(size()).toBe(0);
    rig.at(SR.BENCH); rig.press(); rig.frames(5);
    expect(size()).toBeGreaterThan(0.9); // flying
    rig.frames(SR.LANDED_S + 1);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    rig.story.dispose();
    rig.frames(1);
    expect(size()).toBeGreaterThan(0.9);
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SR.WHEEL);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the rope comes first)
    rig.at(SR.ROPE);
    expect(rig.story.prompt(rig.cat.position)).toBe(POLDER_LINES['polder.prompt.rope']);
    for (const [id, line] of Object.entries(POLDER_LINES)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the storks home', () => {
    const rig = storyRig();
    rig.at(SR.ROPE);
    rig.frames(SR.NUDGE_S * 8 + SR.LANDED_S, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('picking up the twigs starts the nudge clock again, so the long carry is hers to walk (play-test 16)', () => {
    const rig = storyRig();
    rig.at(SR.ROPE); rig.press(); rig.at(SR.WHEEL); rig.press(); rig.frames(SR.TURN_S + 0.5);
    rig.frames(SR.NUDGE_S - 10, 0.25); // a long hunt for the twigs
    rig.pick('twigs'); rig.frames(SR.NUDGE_S - 10, 0.25); // then the long carry
    expect(rig.story.beat).toBe(SR.BEAT.NEST);
    expect(rig.held.id).toBe('twigs');
  });
  it('gives the cue marks a goal at every beat, Wiek as the caller, and none once the storks are home', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SR.ROPE);
    rig.at(SR.ROPE); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.WHEEL);
    rig.at(SR.WHEEL); rig.press(); rig.frames(SR.TURN_S + 0.5);
    expect(rig.story.cue().goal).toEqual(SR.TWIGS);
    rig.pick('twigs');
    expect(rig.story.cue().goal).toEqual(SR.NEST_FOOT);
    rig.at(SR.NEST_FOOT); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.BENCH);
    expect(rig.story.cue().caller).toEqual({ x: SR.WIEK_SEAT.x, z: SR.WIEK_SEAT.z });
    rig.at(SR.BENCH); rig.press(); rig.frames(SR.LANDED_S + 1);
    expect(rig.story.cue()).toBeNull();
  });
  it('keeps each next thing near the last (play-test 16): the twigs under the windvane, the bench by the stork pole, and the long carry led by way-points', async () => {
    const { CARRY_REACH } = await import('../src/game/interactcarry.js');
    const d = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
    expect(d(SR.TWIGS, SR.VANE)).toBeLessThan(4); // (the pinwheel spins over it as the wheel's step ends)
    expect(d(SR.BENCH, SR.NEST_FOOT)).toBeLessThan(10);
    expect(d(SR.WIEK_SEAT, SR.BENCH)).toBeLessThan(3);
    const rig = storyRig();
    rig.at(SR.ROPE); rig.press(); rig.at(SR.WHEEL); rig.press(); rig.frames(SR.TURN_S + 0.5);
    expect(rig.items.get('twigs').reach).toBeGreaterThanOrEqual(2 * CARRY_REACH);
    expect(rig.story.cue().cueText).toMatch(/press E/);
    rig.pick('twigs');
    const way = rig.story.cue().via;
    expect(way[0]).toEqual({ x: P.LIFT_BRIDGE.x, z: P.LIFT_BRIDGE.z }); // (the one way over the canal)
    for (const p of way) { expect(F.reachesWithin(p.x, p.z, 0.75)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
    expect(rig.story.cue().cueText).toMatch(/press E/);
    rig.at(SR.NEST_FOOT); rig.press(); rig.frame();
    expect(rig.story.cue().cueText).toMatch(/press E/);
  });
  it('has every line in the phrase table (no series words) and disposes twice', async () => {
    const { phrase } = await import('../src/clanphrases.js');
    for (const id of Object.keys(POLDER_LINES)) expect(phrase(id), id).toBe(POLDER_LINES[id]);
    expect(Object.values(POLDER_LINES).join(' ')).not.toMatch(/\b(clan|warrior|StarClan)\b/i);
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

describe('Tulip Polder: beauty pass, the ground (ruts, tussocks, flint, mole hills, dyke trods)', async () => {
  const G = await import('../src/world/polderground.js');
  const { LADDER } = await import('../src/render/quality.js');
  const [HIGH_T, , , LOW_T, , LITE_T] = LADDER;
  const grounds = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh[]} */ (s.children.filter((c) => c.name === 'polder:ground'));
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const high = G.planPolderGround('high'), low = G.planPolderGround('low');
  it('is the same every time (seeded: same plan, same bytes)', () => {
    const again = G.planPolderGround('high');
    expect(again.tris).toBe(high.tris);
    expect(again.buf.pos).toEqual(high.buf.pos);
    expect(again.buf.col).toEqual(high.buf.col);
  });
  it('stays inside the bounds and keeps its loose pieces off the tracks, the water, the fields and every solid thing', () => {
    const pieces = [...high.tufts, ...high.stones, ...high.hills];
    expect(pieces.length).toBeGreaterThan(100);
    for (const p of pieces) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.inWater(p.x, p.z), `(${p.x}, ${p.z}) in water`).toBe(false);
      expect(P.FIELDS.some((f) => p.x > f.minX && p.x < f.maxX && p.z > f.minZ && p.z < f.maxZ), `(${p.x}, ${p.z}) in a field`).toBe(false);
      if (p.x > P.FLOOR_X0) {
        expect(P.pathGap(p.x, p.z), `(${p.x}, ${p.z}) on a track`).toBeGreaterThan(0.05);
        for (const c of P.polderColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z), `(${p.x}, ${p.z}) in a collider`).toBeGreaterThan(c.r);
        for (const q of P.POLDER_POIS) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.5);
      }
    }
  });
  it('counts are capped: at most 2,500 triangles on high, about half on LOW, none on LITE, one draw, no shadow', () => {
    expect(high.tris).toBeLessThanOrEqual(2500);
    expect(low.tris).toBeLessThanOrEqual(high.tris * 0.55);
    expect(G.groundRung(HIGH_T)).toBe('high'); expect(G.groundRung(LOW_T)).toBe('low'); expect(G.groundRung(LITE_T)).toBe('none');
    expect(G.drawPolderGround(LITE_T)).toBeNull();
    const s = new THREE.Scene(), sl = new THREE.Scene(), sn = new THREE.Scene();
    build(s, { water: { quality: HIGH_T } }); build(sl, { water: { quality: LOW_T } }); build(sn, { water: { quality: LITE_T } });
    expect(grounds(s).length).toBe(1); expect(grounds(sl).length).toBe(1); expect(grounds(sn).length).toBe(0);
    expect(tris(grounds(s)[0].geometry)).toBe(high.tris);
    expect(tris(grounds(sl)[0].geometry)).toBe(low.tris);
    expect(grounds(s)[0].castShadow).toBe(false);
    expect(s.children.length - sn.children.length).toBe(2); // (the ground mesh and the light and colour pass's decal mesh; round two's lawn dressing keeps its empty group on LITE)
  });
  it('holds one still frame: nothing in it moves or reads the clock, reduced motion or not', () => {
    const a = new THREE.Scene(), b2 = new THREE.Scene();
    build(a, { water: { reducedMotion: true } }); build(b2, { water: { reducedMotion: false } });
    expect(Array.from(grounds(a)[0].geometry.attributes.position.array)).toEqual(Array.from(grounds(b2)[0].geometry.attributes.position.array));
    expect(readSource('src/world/polderground.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
  });
  it('lies on the ground it is for: no lower than a half-sunk stone, no higher than the dyke top', () => {
    const ys = high.buf.pos.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeGreaterThan(-0.06);
    expect(Math.max(...ys)).toBeLessThan(P.DYKE.topY + 0.1);
  });
});

// Round 2 of the ground: the kit's painted turf on the lawn (src/world/polderlawn.js) and the wheel ruts that fade in and out.
describe('Tulip Polder: the ground, round two (painted lawn, ruts that fade in)', async () => {
  const LW = await import('../src/world/polderlawn.js');
  const G = await import('../src/world/polderground.js');
  const { LADDER } = await import('../src/render/quality.js');
  const [HIGH_T, , , LOW_T, , LITE_T] = LADDER;
  const lawnOf = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.children.find((c) => c.userData?.ground));
  it('swaps the lawn\'s material for the kit\'s painted turf: no new draw, the lawn mesh itself', () => {
    const s = new THREE.Scene(), plain = new THREE.Scene();
    build(s, { water: { quality: HIGH_T } });
    expect(lawnOf(s).material.name).toBe('natureground:turf');
    const meshes = (/** @type {THREE.Scene} */ sc) => { let n = 0; sc.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) n++; }); return n; };
    build(plain, { water: { quality: HIGH_T } });
    expect(meshes(s)).toBe(meshes(plain));
  });
  it('strews at most 14 flints and 16 pebbles, off tracks, water, fields and colliders, the same every time, half on LOW, none on LITE', () => {
    const a = LW.lawnDressingPlacements();
    expect(a).toEqual(LW.lawnDressingPlacements());
    expect(a.filter((p) => p.kind === 'stone').length).toBeLessThanOrEqual(14);
    expect(a.length).toBeLessThanOrEqual(30);
    expect(a.length).toBeGreaterThan(10);
    for (const p of a) {
      expect(P.pathGap(p.x, p.z), `(${p.x}, ${p.z}) on a track`).toBeGreaterThan(0);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(P.FIELDS.some((f) => p.x > f.minX && p.x < f.maxX && p.z > f.minZ && p.z < f.maxZ)).toBe(false);
      for (const c of P.polderColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
    const meshesIn = (/** @type {unknown} */ tier) => { const sc = new THREE.Scene(); build(sc, { water: { quality: tier } }); let n = 0; if (/** @type {THREE.Mesh | undefined} */ (sc.getObjectByName('polder:lawn-dressing'))?.isMesh) n++; return n; };
    expect(meshesIn(HIGH_T)).toBe(1); expect(meshesIn(LOW_T)).toBe(1); expect(meshesIn(LITE_T)).toBe(0);
  });
  it('fades the ruts in over metres: the first and last cross-section of every rut has the colour of the track under it', () => {
    const top = G.planPolderGround('high'), cols = top.buf.col, pos = top.buf.pos;
    const path = new THREE.Color(P.LOOK.path);
    // the entry track's ruts (x about 50, y 0.036): the vertices at the run's far end (the greatest z) are the track's own colour, and mid-run ones are darker
    let zmax = -Infinity, mid = 0;
    const diff = (/** @type {number} */ i) => Math.abs(cols[i] - path.r) + Math.abs(cols[i + 1] - path.g) + Math.abs(cols[i + 2] - path.b);
    const rut = [];
    for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i + 1] - 0.036) < 1e-6 && Math.abs(pos[i] - 50) < 1 && pos[i + 2] > -10) { rut.push(i); zmax = Math.max(zmax, pos[i + 2]); }
    expect(rut.length).toBeGreaterThan(20);
    for (const i of rut) { if (pos[i + 2] > zmax - 0.01) expect(diff(i)).toBeLessThan(0.01); if (diff(i) > 0.08) mid++; }
    expect(mid).toBeGreaterThan(0);
  });
  it('keeps the whole pass inside 2,500 triangles (the ground mesh and the strewn stones, both rounds)', () => {
    const h = G.planPolderGround('high');
    expect(h.tris + 14 * 21 + 16 * 6).toBeLessThanOrEqual(2500);
    expect(readSource('src/world/polderlawn.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
  });
});

// Beauty pass "rock and bark" (src/world/polderrock.js): brick, stone and bark on the barn, the mill and the trunks, one merged geometry in the stage's flat bucket (no new draw call, collider or light).
describe('Tulip Polder: rock and bark (beauty pass)', async () => {
  const R = await import('../src/world/polderrock.js');
  const tris = (/** @type {THREE.BufferGeometry | null} */ g) => (g ? g.attributes.position.count / 3 : 0);
  const full = /** @type {THREE.BufferGeometry} */ (R.rockAndBarkGeometry(1));
  const low = /** @type {THREE.BufferGeometry} */ (R.rockAndBarkGeometry(2));
  const verts = (/** @type {THREE.BufferGeometry} */ g) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), z: p.getZ(i) })); };
  const trunks = [...P.poplars(), ...P.willows()];
  /** Whether a point dresses something of the plan's: the barn, the mill, a trunk (a hand's width and the roof's overhang proud). */
  const dresses = (/** @type {{ x: number, y: number, z: number }} */ v) => {
    const B2 = P.BARN, M = P.MILL;
    if (Math.abs(v.x - B2.x) <= B2.w / 2 + 1.0 && Math.abs(v.z - B2.z) <= B2.d / 2 + 1.0 && v.y <= 7.8) return true;
    if (Math.hypot(v.x - M.x, v.z - M.z) <= M.galleryR + 0.2 && v.y <= 15.1) return true;
    return trunks.some((t) => Math.hypot(v.x - t.x, v.z - t.z) <= 0.5 * t.s + 0.1 && v.y <= 2.8 * t.s);
  };
  it('is the same every time (a seeded pass: no clock, no random number) and holds still under reduced motion', () => {
    expect(Array.from(R.rockAndBarkGeometry(1)?.attributes.position.array ?? [])).toEqual(Array.from(full.attributes.position.array));
    expect(readSource('src/world/polderrock.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame|\.update\s*\(/);
    const a = new THREE.Scene(), b2 = new THREE.Scene();
    build(a, { water: { quality: 'high', reducedMotion: true } });
    build(b2, { water: { quality: 'high', reducedMotion: false } });
    const rock = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.getObjectByName('polder:flat')).geometry.attributes.position.count;
    expect(rock(a)).toBe(rock(b2));
  });
  it('stays inside its zone: every face dresses the barn, the mill or a trunk, and none is under the ground', () => {
    for (const g of [full, low]) for (const v of verts(g)) { expect(v.y).toBeGreaterThanOrEqual(-1e-6); expect(dresses(v), `${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)}`).toBe(true); }
  });
  it('stays off the paths and the colliders: nothing at ground level lies on a path (but the mill\'s own door step), and no collider is added', () => {
    for (const v of verts(full)) {
      if (v.y > 0.3) continue;
      const nearMillDoor = Math.hypot(v.x - P.MILL.x, v.z - (P.MILL.z + P.MILL.r)) < 2.5;
      if (!nearMillDoor) expect(P.pathGap(v.x, v.z), `${v.x.toFixed(2)}, ${v.z.toFixed(2)}`).toBeGreaterThan(-1e-9);
    }
    expect(withLively().length).toBe(area.colliders.length);
  });
  it('is capped at 2,500 triangles, about half of that on the low rungs, none on lite and bare, and adds no draw call', () => {
    expect(tris(full)).toBeLessThanOrEqual(2500);
    expect(tris(full)).toBeGreaterThan(1500); // (a real pass, not a dot of detail)
    expect(tris(low)).toBeLessThanOrEqual(tris(full) / 2);
    expect(R.rockDetail('high')).toBe(1);
    expect(R.rockDetail('low')).toBe(2);
    expect(R.rockDetail({ name: 'low', rung: 3 })).toBe(2);
    expect(R.rockDetail({ name: 'low', rung: 5 })).toBe(0);
    expect(R.rockDetail({ name: 'low', rung: 7 })).toBe(0);
    expect(R.rockAndBarkGeometry(0)).toBeNull();
    const meshes = (/** @type {any} */ q) => { const s = new THREE.Scene(); build(s, { water: { quality: q } }); let n = 0; s.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name !== 'polder:ground' && o.name !== 'polder:lawn-dressing') n++; }); return n; }; // (the ground pass's own meshes are counted in their own rows)
    expect(meshes('high') - 1).toBe(meshes({ name: 'low', rung: 5 })); // (the one more draw on high is the light and colour pass's decal mesh, below; rock and bark adds none)
  });
});

// Beauty pass "landmark and walls" (src/world/polderlandmark.js): the barn's door, vents, windows and hoists, the mill's door and gallery trim, the lifting bridge's rails and ropes, and the plank decks as boards; one merged geometry in the flat bucket.
describe('Tulip Polder: landmark and walls (beauty pass)', async () => {
  const L = await import('../src/world/polderlandmark.js');
  const R = await import('../src/world/polderrock.js');
  const tris = (/** @type {THREE.BufferGeometry | null} */ g) => (g ? g.attributes.position.count / 3 : 0);
  const full = /** @type {THREE.BufferGeometry} */ (L.landmarkGeometry(1));
  const low = /** @type {THREE.BufferGeometry} */ (L.landmarkGeometry(2));
  const verts = (/** @type {THREE.BufferGeometry} */ g) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), z: p.getZ(i) })); };
  const decks = P.WATERS.flatMap((w) => w.decks);
  /** Whether a point dresses what the pass names: the barn (with its hoists), the mill's gallery and door, the lifting bridge and its towers, a plank deck. */
  const dresses = (/** @type {{ x: number, y: number, z: number }} */ v) => {
    const B2 = P.BARN, M = P.MILL, lb = P.LIFT_BRIDGE.deck;
    if (Math.abs(v.x - B2.x) <= B2.w / 2 + 2.0 && Math.abs(v.z - B2.z) <= B2.d / 2 + 1.0 && v.y <= 7.4) return true;
    if (Math.hypot(v.x - M.x, v.z - M.z) <= M.galleryR + 0.2 && v.y <= 5.0) return true;
    if (Math.hypot(v.x - M.x, v.z - M.z) <= M.r + 0.6 && v.y <= 3.3) return true;
    if (v.x >= lb.minX - 1.1 && v.x <= lb.maxX + 1.1 && v.z >= lb.minZ - 0.8 && v.z <= lb.maxZ + 0.8 && v.y <= 4.2) return true;
    return decks.some((d) => v.x >= d.minX - 1e-4 && v.x <= d.maxX + 1e-4 && v.z >= d.minZ - 1e-4 && v.z <= d.maxZ + 1e-4 && v.y <= P.DECK_TOP + 0.05);
  };
  it('is the same every time (a seeded pass: no clock, no random number) and holds still under reduced motion', () => {
    expect(Array.from(L.landmarkGeometry(1)?.attributes.position.array ?? [])).toEqual(Array.from(full.attributes.position.array));
    expect(readSource('src/world/polderlandmark.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame|\.update\s*\(/);
    const a = new THREE.Scene(), b2 = new THREE.Scene();
    build(a, { water: { quality: 'high', reducedMotion: true } });
    build(b2, { water: { quality: 'high', reducedMotion: false } });
    const flat = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh} */ (s.getObjectByName('polder:flat')).geometry.attributes.position.count;
    expect(flat(a)).toBe(flat(b2));
  });
  it('stays inside its zone (the barn, the mill\'s gallery and door, the lifting bridge, the decks) and nothing is under the ground', () => {
    for (const g of [full, low]) for (const v of verts(g)) { expect(v.y).toBeGreaterThanOrEqual(-1e-6); expect(dresses(v), `${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)}`).toBe(true); }
  });
  it('stays off the paths and the colliders: nothing at ground level lies on a path, the boards end a hand under the old top, and no collider is added', () => {
    for (const v of verts(full)) {
      if (v.y > 0.3) continue;
      const atBarnDoor = Math.abs(v.x - (P.BARN.x - P.BARN.w / 2)) < 0.5 && Math.abs(v.z - P.BARN.z) < 2.1; // the big door's frame stands where the quay's path ends at it
      const onDeck = decks.some((d) => v.x >= d.minX - 1e-4 && v.x <= d.maxX + 1e-4 && v.z >= d.minZ - 1e-4 && v.z <= d.maxZ + 1e-4);
      if (!atBarnDoor && !onDeck) expect(P.pathGap(v.x, v.z), `${v.x.toFixed(2)}, ${v.z.toFixed(2)}`).toBeGreaterThan(-1e-9);
    }
    for (const v of verts(full)) if (decks.filter((d) => d.minX !== P.LIFT_BRIDGE.deck.minX || d.minZ !== P.LIFT_BRIDGE.deck.minZ).some((d) => v.x >= d.minX && v.x <= d.maxX && v.z >= d.minZ && v.z <= d.maxZ) && v.y < 1) expect(v.y).toBeLessThanOrEqual(P.DECK_TOP + 0.02);
    expect(withLively().length).toBe(area.colliders.length);
  });
  it('is capped at 1,500 triangles, about half of that on the low rungs, none on lite and bare, and adds no draw call', () => {
    expect(tris(full)).toBeLessThanOrEqual(1500);
    expect(tris(full)).toBeGreaterThan(1000); // (a real pass, not a dot of detail)
    expect(tris(low)).toBeLessThanOrEqual(tris(full) / 2);
    expect(L.landmarkGeometry(R.rockDetail({ name: 'low', rung: 5 }))).toBeNull();
    expect(L.landmarkGeometry(0)).toBeNull();
    const meshes = (/** @type {any} */ q) => { const s = new THREE.Scene(); build(s, { water: { quality: q } }); let n = 0; s.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) n++; }); return n; };
    expect(meshes('high')).toBe(meshes({ name: 'low' }));
  });
});

// Beauty pass, the far view and the air (src/world/polderfar.js): a layered horizon and cumulus beyond the walk, and the soft shadows of those clouds on the grass.
describe('Tulip Polder: the far view and the air (beauty pass)', async () => {
  const F = await import('../src/world/polderfar.js');
  const lowT = { name: 'low' }, liteT = { bare: true };
  const trisOf = (/** @type {any} */ t) => { const s = F.farSoups(t); return s.land.tris() + s.sky.tris(); };
  const radiusOf = (/** @type {number[]} */ pos, /** @type {number} */ i) => Math.hypot(pos[i], pos[i + 2]);
  it('is the same every time and reads no clock and draws no random number', () => {
    const a = F.farSoups(null), b = F.farSoups(null);
    expect(a.land.pos).toEqual(b.land.pos);
    expect(a.sky.col).toEqual(b.sky.col);
    expect(readSource('src/world/polderfar.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('keeps the land past the walk (98 to 135 m out) and the cloud shadows flat on the grass inside the polder, so nothing can be walked into or stood on', () => {
    const { land, sky } = F.farSoups(null);
    for (let i = 0; i < land.pos.length; i += 3) { const r = radiusOf(land.pos, i); expect(r, 'land radius').toBeGreaterThan(F.FAR.ring.min - 6); expect(r, 'land radius').toBeLessThan(F.FAR.ring.max + 3); }
    for (let i = 0; i < sky.pos.length; i += 3) {
      if (sky.pos[i + 1] < 1) { expect(sky.pos[i + 1]).toBeCloseTo(0.07, 5); expect(radiusOf(sky.pos, i)).toBeLessThan(F.FAR.shadowRadius + 12); } // (a shadow: flat, low, inside the bounds' reach)
      else expect(radiusOf(sky.pos, i)).toBeGreaterThan(F.FAR.cloudRing.min - 40); // (a cloud: out in the sky)
    }
    for (const c of area.colliders) expect(Math.hypot(c.x, c.z) + c.r, 'no collider reaches the far ring').toBeLessThan(F.FAR.ring.min);
  });
  it('caps the triangles, draws at most two meshes, halves on the low rung and draws nothing on the bare one', () => {
    expect(trisOf(null)).toBeLessThanOrEqual(F.FAR.tris);
    expect(trisOf(lowT)).toBeLessThanOrEqual(trisOf(null) / 2);
    expect(trisOf(liteT)).toBe(0);
    for (const [tier, meshes, tris] of /** @type {[any, number, number][]} */ ([[null, 2, trisOf(null)], [lowT, 2, trisOf(lowT)], [liteT, 0, 0]])) {
      const s = new THREE.Scene(), a = build(s);
      a.life({ tier });
      const far = /** @type {THREE.Object3D} */ (s.getObjectByName('polder:far'));
      let n = 0, t = 0;
      far.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && far.visible) { n++; t += m.geometry.attributes.position.count / 3; } });
      expect(n).toBe(meshes);
      expect(t).toBe(tris);
    }
  });
  it('turns the sky slowly with the clock and holds one still frame under reduced motion', () => {
    const turnOf = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Object3D} */ (s.getObjectByName('polder:far-sky')).rotation.y;
    const sl = new THREE.Scene(), sh = new THREE.Scene(), live = build(sl).life({}), held = build(sh).life({ reducedMotion: true });
    const t0 = turnOf(sl), h0 = turnOf(sh);
    for (let i = 0; i < 100; i++) { live.update(0.1, i * 0.1, undefined); held.update(0.1, i * 0.1, undefined); }
    expect(turnOf(sl)).toBeGreaterThan(t0);
    expect(turnOf(sl) - t0).toBeLessThan(0.2);
    expect(turnOf(sh)).toBe(h0);
    expect(h0).toBe(F.FAR.stillAngle);
    for (const l of [live, held]) expect(() => { l.dispose(); l.dispose(); }).not.toThrow();
  });
});

const K = await import('../src/world/polderland.js');
describe('Tulip Polder: the tulips are the nature kit\'s (src/world/natureplant*.js)', () => {
  const places = K.tulipPlacements();
  const tulipMesh = (/** @type {any} */ l) => { /** @type {THREE.InstancedMesh | undefined} */ let m; l.group.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && o.name === 'natureplant:flowers-tulip') m = o; }); return m; };
  it('stands one tulip in each row about every third of a metre, in the row\'s colour, inside its own field', () => {
    expect(places.length).toBeGreaterThan(8000);
    expect(places.length).toBeLessThan(20000);
    const colours = new Set(Object.values(P.LOOK.tulips));
    for (const p of places) expect(colours.has(p.colour)).toBe(true);
    for (const p of places) expect(P.FIELDS.some((f) => p.x > f.minX && p.x < f.maxX && p.z > f.minZ && p.z < f.maxZ)).toBe(true);
    expect(K.tulipPlacements()).toEqual(places); // seeded: the same every time
  });
  it('is one more draw in the life\'s group, only the tulips near her are drawn, and they hold still under reduced motion', () => {
    const live = area.life({ reducedMotion: false }), held = area.life({ reducedMotion: true });
    const a = tulipMesh(live), b = tulipMesh(held);
    expect(a).toBeTruthy();
    expect(a?.count).toBe(0); // nothing drawn until she is somewhere
    const cat = { x: 20, z: 3 };
    live.update(0.1, 1, cat); held.update(0.1, 1, cat);
    expect(a?.count).toBeGreaterThan(300);
    expect(a?.count).toBeLessThan(places.length / 3);
    const u = (/** @type {any} */ m) => m.material.userData.plantUniforms;
    const still = u(b).uTime.value;
    held.update(0.1, 9, { x: 21, z: 3 });
    expect(u(b).uTime.value).toBe(still);
    live.update(0.1, 9, { x: 21, z: 3 });
    expect(u(a).uTime.value).toBe(9);
    for (const l of [live, held]) expect(() => { l.dispose(); l.dispose(); }).not.toThrow();
  });
});

// Birds and insects (a beauty pass): three lapwings on the grass by the entry track, a butterfly on the east edge of the white-and-red tulip field, the storks redrawn (src/world/polderbirds.js, polderstork.js).
describe('Tulip Polder: the birds and insects (beauty pass)', async () => {
  const W = await import('../src/world/polderbirds.js');
  const LP = await import('../src/world/tulippolderlifeplan.js');
  const { storkBodyGeo, storkWingsGeo } = await import('../src/world/polderstork.js');
  const tier = (/** @type {number} */ rung) => ({ rung });
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const pos = (/** @type {ReturnType<typeof W.createPolderWings>} */ w) => Array.from(/** @type {THREE.Mesh} */ (w.birds.object.children[0]).geometry.attributes.position.array);
  it('draws the same flock for the same seed, with two draws and a lean triangle count', () => {
    const a = W.createPolderWings({}), b = W.createPolderWings({});
    expect(pos(a)).toEqual(pos(b));
    expect(a.info.drawCalls).toBe(2);
    expect(a.info.count).toBe(W.LAPWING_HOMES.length + W.INSECT_HOMES.length);
    expect(a.info.triangles).toBeLessThan(1700);
    a.dispose(); b.dispose();
  });
  it('keeps the lapwings\' homes and the grass they feed on inside the bounds, off the paths, the water and every collider; they stay there while they walk', () => {
    const circles = P.polderColliders();
    for (const h of W.LAPWING_HOMES) {
      expect(W.lapwingOk(h.x, h.z, circles), 'home ' + h.x + ',' + h.z).toBe(true);
      expect(P.pathGap(h.x, h.z), 'five metres or more from the entry track\'s edge').toBeGreaterThan(5);
    }
    const w = W.createPolderWings({}), cat = { x: 48, z: 24 };
    for (let t = 0; t < 120; t += 0.25) {
      w.update(t, t > 60 ? cat : null);
      for (const s of w.birds.birds) if (s.mode !== 3) expect(W.lapwingOk(s.x, s.z, circles) || Math.hypot(s.x - s.hx, s.z - s.hz) < 9, 'lapwing at ' + t).toBe(true);
    }
    w.dispose();
  });
  it('sets every insect site on a tulip of the east edge of the F4 field, at the height of its bloom, away from the paths and the water', () => {
    const sites = W.insectSites();
    expect(sites.length).toBeGreaterThan(8);
    for (const [x, y, z] of sites) {
      expect(P.pathGap(x, z)).toBeGreaterThan(3);
      expect(P.inWater(x, z)).toBe(false);
      expect(y).toBeGreaterThan(0.25); expect(y).toBeLessThan(0.55);
    }
    for (const { x, z } of W.INSECT_HOMES) { expect(P.pathGap(x, z)).toBeGreaterThan(3); expect(P.inWater(x, z)).toBe(false); }
  });
  it('draws about half on LOW and nothing on LITE, and holds one still frame under reduced motion', () => {
    const hi = W.createPolderWings({ tier: tier(0) }), lo = W.createPolderWings({ tier: tier(3) }), lite = W.createPolderWings({ tier: tier(6) }), bare = W.createPolderWings({ tier: { bare: true } });
    expect(lo.info.count).toBeLessThanOrEqual(Math.ceil(hi.info.count / 2) + 1);
    expect(lo.info.triangles).toBeLessThan(hi.info.triangles);
    expect(lite.info.count).toBe(0); expect(bare.info.count).toBe(0);
    const still = W.createPolderWings({ reducedMotion: true }), first = pos(still);
    for (let t = 0; t < 30; t += 0.5) still.update(t, { x: 45, z: 22 });
    expect(pos(still)).toEqual(first);
    for (const w of [hi, lo, lite, bare, still]) expect(() => { w.dispose(); w.dispose(); }).not.toThrow();
  });
  it('calls with the game\'s own peep only while she is near the lapwings, and not oftener than every nine seconds', () => {
    const calls = /** @type {number[]} */ ([]);
    const w = W.createPolderWings({ audio: { peep: () => { calls.push(1); } } });
    for (let t = 0; t < 60; t += 0.5) w.update(t, { x: -30, z: -30 });
    expect(calls).toEqual([]);
    for (let t = 60; t < 100; t += 0.5) w.update(t, { x: 47, z: 24 });
    expect(calls.length).toBeGreaterThan(0); expect(calls.length).toBeLessThanOrEqual(5);
    w.dispose();
  });
  it('redraws the storks in the same two pieces, lean, with wings that are one sheet of white coverts and black flight feathers', () => {
    const body = storkBodyGeo(), wings = storkWingsGeo();
    expect(tris(body)).toBeLessThan(180); expect(tris(wings)).toBeLessThan(60);
    const g = wings.getAttribute('color'), seen = new Set(Array.from({ length: g.count }, (_, i) => g.getX(i).toFixed(2)));
    expect(seen.size).toBeGreaterThan(1);
    const life = build(new THREE.Scene()).life({});
    expect(life.group.children.map((c) => c.name)).toEqual(expect.arrayContaining(['polder:storks', 'polder:stork-wings', 'polder:ducks', 'polder:wings']));
    expect(LP.LIFE_COUNTS.lifeTris).toBeLessThanOrEqual(7500); // (1.25 times the 4,000 of 2026-12-21, then the wild animals pass: the kit's hares and otter, 2,442 triangles, 5,000 to 7,500)
    life.dispose();
  });
});

// Beauty pass "big plants" (src/world/polderbigplants.js): the nature kit's poplars and willows, a far shape with a trunk on every tree on every setting, the full shape near the cat.
describe('Tulip Polder: the big plants are the nature kit\'s poplars and willows (beauty pass)', async () => {
  const BP = await import('../src/world/polderbigplants.js');
  const all = [...P.poplars(), ...P.willows()];
  const trees = (/** @type {THREE.Scene} */ s) => { /** @type {THREE.InstancedMesh[]} */ const out = []; s.traverse((/** @type {any} */ o) => { if (o.isInstancedMesh && /^natureplant:crown-[a-z]+$/.test(o.name)) out.push(o); }); return out; };
  const each = (/** @type {THREE.InstancedMesh} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const far = (/** @type {THREE.Scene} */ s) => trees(s).filter((m) => each(m) <= 200), full = (/** @type {THREE.Scene} */ s) => trees(s).filter((m) => each(m) > 200);
  const tris = (/** @type {THREE.InstancedMesh[]} */ ms) => ms.reduce((n, m) => n + each(m) * m.count, 0);
  const setup = (/** @type {any} */ quality, /** @type {boolean} */ reduced = false) => { const s = new THREE.Scene(), a = build(s, { water: { quality } }); return { s, life: a.life({ tier: quality, reducedMotion: reduced, scene: s }) }; };
  it('draws every tree on every setting (a cheap shape with a trunk to the ground), seeded, on the plan\'s own places, and adds none to the life\'s group', () => {
    for (const q of ['high', { name: 'low', rung: 3 }, { name: 'low', rung: 6 }]) {
      const { s, life } = setup(q), a = far(s);
      expect(a.length, 'one draw a kind').toBe(2);
      expect(a.reduce((n, m) => n + m.count, 0), 'every tree').toBe(all.length);
      for (const m of a) for (let i = 0; i < m.count; i++) {
        const x = m.instanceMatrix.array[i * 16 + 12], z = m.instanceMatrix.array[i * 16 + 14];
        expect(all.some((t) => Math.abs(t.x - x) < 0.01 && Math.abs(t.z - z) < 0.01)).toBe(true);
      }
      life.group.traverse((o) => expect(/^natureplant:crown-/.test(o.name)).toBe(false));
      life.dispose();
    }
    const one = tris(far(setup('high').s)), two = tris(far(setup('high').s));
    expect(one).toBe(two);
    expect(one).toBeLessThanOrEqual(8500);
  });
  it('keeps the trees off paths, water and the other solid things, on places the plan\'s colliders cover', () => {
    for (const t of all) { expect(P.onPath(t.x, t.z)).toBe(false); expect(P.inWater(t.x, t.z)).toBe(false); }
    const cols = P.polderColliders();
    for (const t of all) expect(cols.some((c) => Math.abs(c.x - t.x) < 0.01 && Math.abs(c.z - t.z) < 0.01)).toBe(true);
  });
  it('shows the full willow only near her (at most 3,000 triangles at once), about half on LOW and none on LITE; every tree casts shade on every setting', () => {
    const worst = (/** @type {any} */ q) => { const { s, life } = setup(q); let w = 0, n = 0; for (let x = -48; x <= 58; x += 6) for (let z = -48; z <= 48; z += 6) { life.update(0.1, 1, { x: x + 0.1, z: z + 0.1 }); const f = tris(full(s)); w = Math.max(w, f); n += f; } life.dispose(); return { w, n }; };
    const high = worst('high'), low = worst({ name: 'low', rung: 3 }), lite = worst({ name: 'low', rung: 6 });
    expect(high.w).toBeGreaterThan(200);
    expect(high.w).toBeLessThanOrEqual(3000);
    expect(low.n).toBeLessThanOrEqual(high.n * 0.6);
    expect(lite.n).toBe(0);
    const shades = (/** @type {any} */ q) => { const { s } = setup(q); let n = 0; s.traverse((o) => { if (/^natureplant:crown-[a-z]+:shadow$/.test(o.name)) n += /** @type {THREE.InstancedMesh} */ (o).count; }); return n; };
    for (const q of ['high', { name: 'low', rung: 3 }, { name: 'low', rung: 6 }]) expect(shades(q), 'a shade stand-in for every tree').toBe(all.length);
  });
  it('holds one still frame under reduced motion', () => {
    const { s, life } = setup('high', true), cat = { x: 53, z: -20 };
    life.update(0.1, 1, cat);
    const u = (/** @type {any} */ m) => m.material.userData.plantUniforms.uTime.value, still = trees(s).map(u);
    life.update(0.1, 9, cat);
    expect(trees(s).map(u)).toEqual(still);
    life.dispose();
    expect(BP.NEAR.willow).toBeGreaterThan(0);
  });
});

// The first view (a beauty pass): the verge of the entry track and the first of the farm track, tall grass in one instanced draw (src/world/polderverge.js, in the life's group).
describe('Tulip Polder: the verge of the first view (beauty pass)', async () => {
  const V = await import('../src/world/polderverge.js');
  const tier = (/** @type {number} */ rung) => ({ rung });
  const all = (/** @type {ReturnType<typeof V.vergePlacements>} */ s) => [...s.grass];
  const mesh = (/** @type {any} */ p) => /** @type {THREE.InstancedMesh} */ (p.object.children[0]);
  it('places the same plants for the same seed, inside its zone, off every path, the water and every collider', () => {
    const a = V.vergePlacements(), b = V.vergePlacements();
    expect(a).toEqual(b);
    expect(a.grass.length).toBeGreaterThan(40);
    expect(a.grass.length).toBeLessThan(400);
    const Z = V.VERGE_ZONE, colliders = P.polderColliders();
    for (const s of all(a)) {
      expect(s.x).toBeGreaterThanOrEqual(Z.minX); expect(s.x).toBeLessThanOrEqual(Z.maxX); expect(s.z).toBeGreaterThanOrEqual(Z.minZ); expect(s.z).toBeLessThanOrEqual(Z.maxZ);
      expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0);
      expect(P.inWater(s.x, s.z)).toBe(false);
      for (const c of colliders) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r);
      expect(Math.hypot(s.x - P.POLDER_SPAWN.x, s.z - P.POLDER_SPAWN.z)).toBeGreaterThan(2);
    }
  });
  it('draws at most 1,500 triangles at once in one draw, at every spot along the walk', () => {
    const v = V.createPolderVerge({});
    expect(v.info.drawCalls).toBe(1);
    let worst = 0;
    const walk = /** @type {number[][]} */ ([]);
    for (let z = 45; z >= -16; z -= 1) walk.push([50, z]);
    for (let x = 50; x >= 14; x -= 1) walk.push([x, -15]);
    for (let z = 44; z >= 17; z -= 1) walk.push([47, z]);
    for (const [x, z] of walk) { v.update(0, { x, z }); worst = Math.max(worst, v.drawnTriangles()); }
    expect(worst).toBeGreaterThan(500); expect(worst).toBeLessThanOrEqual(V.VERGE_TRIANGLE_CAP);
    v.dispose();
  });
  it('draws about half on LOW and nothing on LITE, and holds one still frame under reduced motion', () => {
    const spot = { x: 50, z: 30 };
    const draw = (/** @type {any} */ ctx) => { const v = V.createPolderVerge(ctx); v.update(0, spot); const n = v.drawnTriangles(); return { v, n }; };
    const hi = draw({}), lo = draw({ tier: tier(3) }), lite = draw({ tier: tier(6) }), bare = draw({ tier: { bare: true } });
    expect(lo.n).toBeLessThanOrEqual(Math.ceil(hi.n / 2) + 150); expect(lo.n).toBeLessThan(hi.n);
    expect(lite.n).toBe(0); expect(bare.n).toBe(0);
    const still = V.createPolderVerge({ reducedMotion: true });
    still.update(0, spot);
    const first = Array.from(mesh(still.parts.grass).instanceMatrix.array.slice(0, 16)), time = mesh(still.parts.grass).material.userData.plantUniforms.uTime.value;
    for (let t = 1; t < 30; t += 0.5) still.update(t, spot);
    expect(Array.from(mesh(still.parts.grass).instanceMatrix.array.slice(0, 16))).toEqual(first);
    expect(mesh(still.parts.grass).material.userData.plantUniforms.uTime.value).toBe(time);
    for (const v of [hi.v, lo.v, lite.v, bare.v, still]) expect(() => { v.dispose(); v.dispose(); }).not.toThrow();
  });
  it('is part of the life of the place (one group of one mesh), so it goes and comes with it', () => {
    const life = build(new THREE.Scene()).life({});
    const verge = life.group.children.find((c) => c.name === 'polder:verge');
    expect(verge?.children.map((c) => c.name)).toEqual(['natureplant:verge-grass']);
    life.dispose();
  });
});

// Light and colour (a beauty pass): one soft decal mesh of contact shade, track dapple and broad lawn light (src/world/polderlight.js).
describe('Tulip Polder: light and colour (beauty pass)', async () => {
  const L = await import('../src/world/polderlight.js');
  const plan = await import('../src/world/tulippolderplan.js');
  const tris = (/** @type {THREE.Mesh | null} */ m) => (m ? m.geometry.getAttribute('position').count / 3 : 0);
  it('is seeded: the same patches every time, and at most 500 triangles in one mesh', () => {
    expect(L.lightPatches('high')).toEqual(L.lightPatches('high'));
    const a = L.createPolderLight('high'), b = L.createPolderLight('high');
    expect(a && b && Array.from(a.geometry.getAttribute('position').array)).toEqual(b && Array.from(b.geometry.getAttribute('position').array));
    expect(tris(a)).toBeLessThanOrEqual(500);
    expect(tris(a)).toBeGreaterThan(0);
    expect(a?.name).toBe('polder-light');
    expect(L.LIGHT_COUNTS.shade).toBeLessThanOrEqual(40);
  });
  it('keeps every patch round, soft-edged (12 sides, alpha nothing at the rim) and faint', () => {
    const m = L.createPolderLight('high');
    const col = /** @type {THREE.BufferAttribute} */ (m?.geometry.getAttribute('color'));
    expect(col.itemSize).toBe(4);
    for (let i = 0; i < col.count; i += 3) { expect(col.getW(i + 1)).toBe(0); expect(col.getW(i + 2)).toBe(0); expect(col.getW(i)).toBeLessThanOrEqual(0.5); }
    expect(tris(m) % 12).toBe(0);
  });
  it('lays the tree shade on trees only (no track dapple, no lawn blots)', () => {
    const trees = [...plan.poplars(), ...plan.willows()];
    for (const p of L.shadePatches()) expect(trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 1.2)).toBe(true);
  });
  it('draws about half on LOW and nothing on LITE or bare; no collider and no light', () => {
    const hi = tris(L.createPolderLight('high')), lo = tris(L.createPolderLight('low'));
    expect(lo).toBeLessThanOrEqual(Math.ceil(hi / 2) + 12);
    expect(lo).toBeGreaterThan(0);
    expect(L.createPolderLight({ rung: 5 })).toBeNull();
    expect(L.createPolderLight({ rung: 6 })).toBeNull();
    const scene = new THREE.Scene();
    const area = build(scene);
    let lights = 0;
    scene.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
});

describe('Tulip Polder: wind and motion (beauty pass)', async () => {
  const WN = await import('../src/world/polderwind.js');
  const make = (/** @type {Record<string, unknown>} */ ctx = {}) => {
    const scene = new THREE.Scene(), area = build(scene), life = area.life({ ...ctx });
    const sway = /** @type {THREE.Mesh} */ (scene.getObjectByName('polder:sway'));
    return { scene, area, life, sway, clock: () => sway.material.userData.windUniforms.uTime.value };
  };
  it('sways the reeds: one more draw, the same pieces and the same seed every time; the mill\'s sails stay still', () => {
    const a = make(), b = make();
    expect(a.sway).toBeTruthy();
    expect(a.scene.getObjectByName('polder:sails')).toBeUndefined(); // the story says the mill has stood still all winter
    expect(Array.from(a.sway.geometry.attributes.position.array)).toEqual(Array.from(b.sway.geometry.attributes.position.array));
    expect(Array.from(a.sway.geometry.attributes.aBend.array)).toEqual(Array.from(b.sway.geometry.attributes.aBend.array));
    expect(a.sway.geometry.attributes.position.count / 3).toBeLessThan(6000); // the pieces that were already there, handed over: nothing is added
    a.life.dispose(); b.life.dispose();
  });
  it('leans only the reeds (the crowns are the big plants\' kit trees), tips most, roots and trunks none, never more than the stated lean', () => {
    const { sway } = make();
    const b = sway.geometry.attributes.aBend, p = sway.geometry.attributes.position;
    let max = 0, still = 0;
    for (let i = 0; i < b.count; i++) { max = Math.max(max, b.getX(i)); if (b.getX(i) === 0) still++; expect(b.getX(i)).toBeGreaterThanOrEqual(0); }
    expect(max).toBeLessThanOrEqual(WN.LEAN.reeds + 1e-6); expect(max).toBeGreaterThan(WN.LEAN.reeds * 0.8);
    expect(still).toBeGreaterThan(0); expect(still).toBeLessThanOrEqual((b.count * 5) / 6); // every reed (a four-sided cone, 24 points) moves at its tip, 4 points; its base holds
    expect(p.count).toBe(b.count);
  });
  it('moves with the clock, and holds one still frame under reduced motion and on the lite rung', () => {
    const live = make();
    live.life.update(0.1, 12, { x: 40, z: 10 });
    expect(live.clock()).toBe(12);
    for (const ctx of [{ reducedMotion: true }, { tier: { bare: true } }, { tier: { rung: 6 } }]) {
      const w = make(ctx), first = w.clock();
      for (let t = 0; t < 40; t += 0.7) w.life.update(0.7, t, { x: 45, z: 20 });
      expect(w.clock(), JSON.stringify(ctx)).toBe(first);
      expect(w.clock()).toBe(WN.STILL_T);
      w.life.dispose();
    }
    live.life.dispose();
  });
  it('adds no collider, light or perch: the walk\'s solids are the plan\'s', () => {
    const { area, scene } = make();
    expect(area.colliders).toEqual(withLively());
    expect(area.perches).toHaveLength(LIVELY.stacks.length);
    const lights = []; scene.traverse((o) => { if (/** @type {any} */ (o).isLight) lights.push(o); });
    expect(lights).toEqual([]);
    expect(WN.LEAN.crown).toBeLessThan(1); // a breeze, never a storm
  });
});

// Undergrowth (a beauty pass): two drifts of the kit's meadow, long grass with wildflowers, on the arrival bank and the farm track's ditch verges (src/world/polderundergrowth.js).
describe('Tulip Polder: the undergrowth (beauty pass)', async () => {
  const U = await import('../src/world/polderundergrowth.js');
  const { meadowPlacements } = await import('../src/world/natureplantmeadow.js');
  const circles = P.polderColliders();
  const pos = (/** @type {ReturnType<typeof U.createPolderUndergrowth>} */ u) => u.parts.map((p) => Array.from(/** @type {THREE.InstancedMesh} */ (p.object.children[0]).instanceMatrix.array).join()).join('|');
  const tier = (/** @type {number} */ rung) => ({ rung });
  it('is the same for the same seed, in two draws, under 2,500 triangles', () => {
    const a = U.createPolderUndergrowth({}), b = U.createPolderUndergrowth({});
    expect(pos(a)).toBe(pos(b));
    expect(a.info.drawCalls).toBe(2);
    expect(a.info.count).toBeGreaterThan(40);
    expect(a.info.count).toBeLessThanOrEqual(U.MAX_TUFTS);
    expect(a.info.triangles).toBeLessThanOrEqual(U.MAX_TRIANGLES);
    a.dispose(); b.dispose();
  });
  it('keeps every tuft inside its drift, off the paths, the water and every collider, and away from the spawn', () => {
    for (const d of U.DRIFTS) {
      const spots = meadowPlacements({ area: U.boxOf(d), ok: (x, z) => U.driftOk(d, x, z, circles), count: d.count, edge: 0.5, seed: d.seed });
      expect(spots.length, d.id).toBeGreaterThan(10);
      for (const s of spots) {
        expect(d.rects.some((r) => s.x >= r.minX && s.x <= r.maxX && s.z >= r.minZ && s.z <= r.maxZ), d.id).toBe(true);
        expect(P.pathGap(s.x, s.z)).toBeGreaterThanOrEqual(1);
        expect(P.inWater(s.x, s.z)).toBe(false);
        for (const c of circles) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r);
        expect(Math.hypot(s.x - P.POLDER_SPAWN.x, s.z - P.POLDER_SPAWN.z)).toBeGreaterThan(3);
      }
    }
  });
  it('draws about half on LOW and nothing on LITE or bare, and holds one still frame under reduced motion', () => {
    const hi = U.createPolderUndergrowth({ tier: tier(0) }), lo = U.createPolderUndergrowth({ tier: tier(3) }), lite = U.createPolderUndergrowth({ tier: tier(6) }), bare = U.createPolderUndergrowth({ tier: { bare: true } });
    expect(lo.info.count).toBeLessThanOrEqual(Math.ceil(hi.info.count / 2) + 2);
    expect(lo.info.triangles).toBeLessThanOrEqual(hi.info.triangles / 2 + 100);
    expect(lite.info.drawCalls).toBe(0); expect(bare.info.drawCalls).toBe(0);
    const still = U.createPolderUndergrowth({ reducedMotion: true }), first = pos(still), uTime = () => /** @type {any} */ (/** @type {THREE.Mesh} */ (still.parts[0].object.children[0]).material).userData.plantUniforms.uTime.value;
    const t0 = uTime();
    for (let t = 0; t < 30; t += 0.5) still.update(t, { x: 45, z: 40 });
    expect(pos(still)).toBe(first);
    expect(uTime()).toBe(t0);
    for (const w of [hi, lo, lite, bare, still]) expect(() => { w.dispose(); w.dispose(); }).not.toThrow();
  });
  it('is mounted in the scene\'s own slot (not the life\'s group, which keeps its budget), and goes with the life', () => {
    const slot = scene.children.find((c) => c.name === 'polder:undergrowth-slot');
    expect(slot).toBeTruthy();
    expect(slot?.children.length).toBe(0);
    const life = area.life({});
    expect(slot?.children.map((c) => c.name)).toEqual(['polder:undergrowth']);
    expect(life.group.children.some((c) => c.name === 'polder:undergrowth')).toBe(false);
    life.dispose();
    expect(slot?.children.length).toBe(0);
  });
});

// Water and weather (a beauty pass): the canal's damp banks, and pond-lily pads on the canal and the near ditches, all from the nature kit (src/world/polderwater.js).
describe('Tulip Polder: water and weather (beauty pass)', async () => {
  const { createPolderWater } = await import('../src/world/polderwater.js');
  const tris = (/** @type {THREE.Object3D} */ o) => { let n = 0, d = 0; o.traverse((/** @type {any} */ c) => { if (c.isMesh) { d++; n += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; } }); return { n, d }; };
  const pos = (/** @type {ReturnType<typeof createPolderWater>} */ w) => { /** @type {number[]} */ const out = []; w.object.traverse((/** @type {any} */ c) => { if (c.isMesh) out.push(...Array.from(c.geometry.attributes.position.array)); }); return out; };
  it('draws the same water for the same seed, in at most 2,500 triangles and two draws, and adds no light or collider', () => {
    const a = createPolderWater({ tier: { rung: 0 } }), b = createPolderWater({ tier: { rung: 0 } });
    expect(pos(a)).toEqual(pos(b));
    const t = tris(a.object);
    expect(t.d).toBe(2);
    expect(t.n).toBeGreaterThan(800); expect(t.n).toBeLessThanOrEqual(2500);
    let lights = 0; a.object.traverse((/** @type {any} */ c) => { if (c.isLight) lights++; });
    expect(lights).toBe(0);
    a.dispose(); b.dispose();
  });
  it('keeps every pad in the canal or a ditch, off the paths, decks and the bridge', () => {
    const w = createPolderWater({ tier: { rung: 0 } });
    expect(w.info.pads).toBeGreaterThan(4); expect(w.info.weed).toBe(0);
    const mesh = /** @type {THREE.Mesh} */ (w.object.children[1]);
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 7) {
      const x = p.getX(i), z = p.getZ(i);
      expect(P.WATERS.some((q) => q.id !== 'river' && x > q.minX - 0.8 && x < q.maxX + 0.8 && z > q.minZ - 0.8 && z < q.maxZ + 0.8), `vertex ${x.toFixed(1)},${z.toFixed(1)} is by water`).toBe(true);
      expect(Math.abs(z - P.LIFT_BRIDGE.z)).toBeGreaterThan(2.5);
    }
    w.dispose();
  });
  it('draws about half on LOW and nothing on LITE or the bare rung, and holds one still frame under reduced motion', () => {
    const hi = createPolderWater({ tier: { rung: 0 } }), lo = createPolderWater({ tier: { rung: 3 } }), lite = createPolderWater({ tier: { rung: 6 } }), bare = createPolderWater({ tier: { bare: true } });
    expect(tris(lo.object).n).toBeLessThanOrEqual(tris(hi.object).n * 0.55);
    expect(tris(lite.object).n).toBe(0); expect(tris(bare.object).n).toBe(0);
    const still = createPolderWater({ reducedMotion: true }), first = pos(still);
    for (let t = 0; t < 30; t += 0.5) still.update(t, { x: 12, z: 20 });
    expect(pos(still)).toEqual(first);
    const live = createPolderWater({}), before = pos(live);
    live.update(3.3, { x: 12, z: 20 });
    expect(pos(live)).not.toEqual(before);
    for (const w of [hi, lo, lite, bare, still, live]) expect(() => { w.dispose(); w.dispose(); }).not.toThrow();
  });
  it('is added to the scene with the life, and leaves it when the life is disposed', () => {
    const sc = new THREE.Scene(), life = build(sc).life({});
    expect(sc.children.map((c) => c.name)).toContain('polder:water');
    life.dispose();
    expect(sc.children.map((c) => c.name)).not.toContain('polder:water');
  });
});

// Wild animals (a beauty pass): two hares and an otter from the shared animals kit, by the entry track (src/world/polderwild.js, stage c).
describe('Tulip Polder: the wild animals (beauty pass)', async () => {
  const W = await import('../src/world/polderwild.js');
  const { loadPolderStages } = await import('../src/world/polderstages.js');
  await loadPolderStages();
  const tier = (/** @type {number} */ rung) => ({ rung });
  const posOf = (/** @type {ReturnType<typeof W.createPolderWild>} */ w) => Array.from(/** @type {THREE.Mesh} */ (w.object.children[0].children[0]).geometry.attributes.position.array);
  it('draws the same animals for the same seed, in one draw, under 2,600 triangles', () => {
    const a = W.createPolderWild({}), b = W.createPolderWild({});
    expect(posOf(a)).toEqual(posOf(b));
    expect(a.info.count).toBe(3);
    expect(a.info.drawCalls).toBe(1);
    expect(a.info.triangles).toBeLessThan(2600);
    a.dispose(); b.dispose();
  });
  it('stands each one 1 to 4 m from the entry track\'s edge, off the paths, the water and every collider, and keeps them there while they move', () => {
    const circles = P.polderColliders();
    for (const h of W.WILD_HOMES) {
      expect(W.wildOk(h.x, h.z, circles), `home ${h.x},${h.z}`).toBe(true);
      expect(P.pathGap(h.x, h.z)).toBeGreaterThanOrEqual(0.99); expect(P.pathGap(h.x, h.z)).toBeLessThan(4);
    }
    const w = W.createPolderWild({}), cat = { x: 50, z: 30 };
    for (let t = 0; t < 120; t += 0.25) {
      w.update(t, t > 40 && t < 80 ? cat : null);
      for (const a of w.animals) expect(W.wildOk(a.x, a.z, circles), `${a.x},${a.z} at ${t}`).toBe(true);
    }
    w.dispose();
  });
  it('draws about half on LOW and nothing on LITE or bare; reduced motion holds one frame; disposes twice', () => {
    const hi = W.createPolderWild({}), lo = W.createPolderWild({ tier: tier(3) }), lite = W.createPolderWild({ tier: tier(6) }), bare = W.createPolderWild({ tier: { bare: true } });
    expect(lo.info.count).toBeLessThan(hi.info.count); expect(lo.info.triangles).toBeLessThanOrEqual(Math.ceil(hi.info.triangles * 0.75));
    expect(lite.info.count).toBe(0); expect(bare.info.count).toBe(0);
    const still = W.createPolderWild({ reducedMotion: true }), first = posOf(still);
    for (let t = 1; t < 30; t += 0.5) still.update(t, { x: 50, z: 30 });
    expect(posOf(still)).toEqual(first);
    for (const w of [hi, lo, lite, bare, still]) expect(() => { w.dispose(); w.dispose(); }).not.toThrow();
  });
  it('is part of the life of the place, so it goes and comes with it', () => {
    const life = build(new THREE.Scene()).life({});
    expect(life.group.children.some((c) => c.name === 'polder:wild-group')).toBe(true);
    life.dispose();
  });
});
