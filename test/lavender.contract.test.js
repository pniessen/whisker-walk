// The Lavender Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-lavender-valley-design.md: the walk flood over the real ground (every free point reachable from the spawn, every terrace by at least two ramps),
// the ramps that never drop her, nothing standing on a path, no gap in a riser wall, no water. The plan's own numbers are pinned in test/lavendervalley.contract.test.js.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/lavenderplan.js');
const { loadLavenderStages } = await import('../src/world/lavenderstages.js');
await loadLavenderStages(); // stage b (the terraces, buildings, trees and rows) is part of the place
const { build } = await import('../src/world/lavender.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');
const T = await import('../src/world/lavendertrees.js');
const { clusterColliders } = await import('../src/world/lively/plan.js');
const { PLAN: LIVELY } = await import('../src/world/lively/plans/lavender.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.LAVENDER_BOUNDS;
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

describe('Lavender Valley: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.LAVENDER_NAME).toBe('Lavender Valley');
    expect(P.LAVENDER_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.LAVENDER_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.LAVENDER_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.LAVENDER_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Lavender Valley: the layout (slice 1)', () => {
  it('is a dev-switch place (?lavender=1 only) with ambient life only (slice 2), no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('lavender');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.slice(0, P.lavenderColliders().length)).toEqual(P.lavenderColliders()); // the lively plan's clusters and perches add their own after these
    expect(area.pois).toEqual(P.LAVENDERVALLEY_POIS);
    expect(area.waters).toEqual([]); // the stream is dry: no water plane, no mirror, nothing that can hurt her
    expect(area.waterFx).toEqual([]);
    expect(area.perches).toHaveLength(LIVELY.stacks.length); // the lively plan's perches
    expect(area.collectibles.length).toBeGreaterThan(0); // the lively plan's finds
    expect(area.critterSpawns.length).toBe(LIVELY.animals.length);
    expect(typeof area.life).toBe('function'); // the ambient life is slice 2 (the describe at the end); the story and the jobs are later
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.lavenderGroundSpec())).toEqual([]);
  });
  it('keeps the three terraces at 0, 1.3 and 2.6 m, the stream bed 0.8 m under each, and every riser a rim', () => {
    for (const t of P.TERRACES) {
      const z = (t.minZ + t.maxZ) / 2;
      expect(ground.y(30, z), t.id).toBe(t.y);
      expect(ground.y(-30, z), t.id).toBe(t.y);
      expect(ground.y(0, z)).toBeCloseTo(t.y - 0.8, 6);
    }
    expect(ground.y(P.LAVENDER_SPAWN.x, P.LAVENDER_SPAWN.z)).toBe(0);
    for (const w of P.RISERS) for (const x of [-45, -20, 20, 45]) { // a step across a wall away from every ramp is refused, going up and coming down
      expect(ground.canStep(x, w.z + 0.3, x, w.z - 0.3), `up at ${x},${w.z}`).toBe(false);
      expect(ground.canStep(x, w.z - 0.3, x, w.z + 0.3)).toBe(false);
    }
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(30000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the farmhouse and barn doorsteps, the bridge, the bench, the hive and every crossing, the foot and the top of each', () => {
    for (const p of P.LAVENDER_POIS) expect(F.reachesWithin(p.x, p.z, 2.5), `${p.x}, ${p.z}`).toBe(true);
    for (const c of P.CROSSINGS) for (const z of [c.z + P.RAMP_RUN - 0.5, c.z + 1, c.z - 0.5]) expect(F.reachesWithin(c.x, z, 0.75), `${c.id} at ${z}`).toBe(true);
    for (const r of P.BANK_RAMPS) expect(F.reachesWithin(r.side * (P.BED_HW + 1), r.z, 0.75), `bank ${r.t} ${r.side} ${r.z}`).toBe(true);
    for (const t of P.TERRACES) expect(F.reachesWithin(30, (t.minZ + t.maxZ) / 2, 0.75), t.id).toBe(true);
    expect(F.reachesWithin(-40, -35, 0.75)).toBe(true);
    expect(F.reachesWithin(-45, 40, 0.75)).toBe(true);
  });
  it('reaches every terrace by at least two ramps (no leap is ever needed): each wall has its crossings, every one walked, and the stream bed is a third way up', () => {
    for (const w of P.RISERS) {
      const here = P.CROSSINGS.filter((c) => c.z === w.z);
      expect(here.length).toBeGreaterThanOrEqual(4);
      for (const c of here) expect(ground.canStep(c.x, w.z + P.RAMP_RUN, c.x, w.z), c.id).toBe(true);
    }
    const bed = [[0, 42], [0, 20], [0, 8], [0, -8], [0, -20], [0, -40]];
    for (const [x, z] of bed) expect(F.reachesWithin(x, z, 0.75), `bed at ${z}`).toBe(true); // the dry bed is walkable end to end, over both walls
  });
  it('never drops her on a ramp: every step within the ground rule, rising all the way, at a grade of 1 in 3 or gentler', () => {
    for (const c of P.CROSSINGS) {
      let prev = ground.y(c.x, c.z + P.RAMP_RUN);
      expect(prev).toBe(c.y0);
      for (let z = c.z + P.RAMP_RUN; z >= c.z - 1e-9; z -= 0.05) {
        const y = ground.y(c.x, z);
        expect(y, `${c.id} z ${z}`).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(c.x, z + 0.05, c.x, z)).toBe(true);
        expect(ground.canStep(c.x, z, c.x, z + 0.05)).toBe(true);
        prev = y;
      }
      expect(prev).toBeCloseTo(c.y1, 9);
      expect((c.y1 - c.y0) / P.RAMP_RUN).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
    for (const r of P.BANK_RAMPS) {
      const t = /** @type {(typeof P.TERRACES)[number]} */ (P.TERRACES.find((q) => q.id === r.t));
      let prev = ground.y(r.side * P.BED_HW, r.z);
      expect(prev).toBeCloseTo(t.y - 0.8, 9);
      for (let d = 0; d <= P.BANK_RUN + 1e-9; d += 0.05) {
        const y = ground.y(r.side * (P.BED_HW + d), r.z);
        expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        prev = y;
      }
      expect(prev).toBeCloseTo(t.y, 9);
    }
  });
  it('has no water and no drop: she is never lower than the bed, and a step off the bridge into the bed is refused', () => {
    for (const c of F.cells) if (c.reached) expect(ground.y(c.x, c.z)).toBeGreaterThanOrEqual(-0.8 - 1e-9);
    expect(P.inWater(0, 0)).toBe(false);
    const D = P.BRIDGE_DECK;
    expect(ground.y(1, P.BRIDGE.z)).toBe(1.3);
    expect(ground.canStep(1, D.minZ + 0.2, 1, D.minZ - 0.5)).toBe(false);
    expect(ground.canStep(1, D.maxZ - 0.2, 1, D.maxZ + 0.5)).toBe(false);
  });
  it('puts nothing solid on a path, and keeps every path on walkable ground', () => {
    for (const c of area.colliders) {
      if (c.r > 2) continue; // the farmhouse's and the barn's shells, checked below
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    for (const s of [P.FARMHOUSE, P.BARN]) expect(P.pathGap(s.x, s.z), `${s.x}, ${s.z}`).toBeGreaterThan(P.pathGap(P.LAVENDER_SPAWN.x, P.LAVENDER_SPAWN.z) + 1);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(ground.y(x, z), `path ${x}, ${z}`).toBeGreaterThan(P.WALL_BASE + 0.5);
    }
  });
  it('walks every path end to end from the spawn (the track climbs only by ramps)', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      if (g.w === 2.5 && (az < -20 && bz < -20 || Math.hypot(ax - 28.6, az + 3.2) < 0.1 || Math.hypot(bx - 28.6, bz + 3.2) < 0.1)) continue; // the doorstep legs end at a shell's edge
      expect(F.reachesWithin((ax + bx) / 2, (az + bz) / 2, 1.2), `${ax},${az}`).toBe(true);
    }
  });
  it('holds the places of interest apart from every collider (the hive\'s is at its foot, not inside the olive)', () => {
    for (const p of P.LAVENDER_POIS) for (const c of area.colliders) if (c.r < 2) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r - 1e-9);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['lavender.js', 'lavenderplan.js', 'lavenderland.js', 'lavenderparts.js', 'lavenderstageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Lavender Valley: the life (slice 2)', async () => {
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
  const LP = await import('../src/world/lavendervalleylifeplan.js');
  const Q = await import('../src/world/lavenderlifemove.js');
  it('makes the cast the plan counts: the apprentice, 80 bees, 12 butterflies, one lizard, four swallows (a handful of draws)', () => {
    const life = build(new THREE.Scene()).life({});
    expect(life.state()).toMatchObject({ bees: LP.LIFE_COUNTS.bees, butterflies: LP.LIFE_COUNTS.butterflies, swallows: LP.LIFE_COUNTS.swallows });
    expect(Q.BEE_TOTAL).toBe(LP.LIFE_COUNTS.bees);
    let meshes = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(12);
    expect(life.group.getObjectByName('lavender:lizard')).toBeTruthy();
    life.dispose();
  });
  it('keeps the apprentice on free walkable ground the whole round, and the lizard and sound spots on ground', () => {
    const pose = { x: 0, z: 0, yaw: 0, go: false, leg: 0 };
    const bad = [];
    for (let T = 0; T < 400; T += 0.5) { Q.roundPose(T, pose); if (!standable(pose.x, pose.z)) bad.push([T, pose.x, pose.z]); }
    expect(bad.slice(0, 5)).toEqual([]);
    for (const s of [LP.LIZARD, LP.MARKED_ROW, LP.APPRENTICE_SPOT, LP.BUNCH_BASKET, ...Object.values(LP.SOUND_SPOTS)]) expect(standable(s.x, s.z), `${s.x}, ${s.z}`).toBe(true);
  });
  it('carries a bunch from the basket to the racks and puts it down there', () => {
    const pose = { x: 0, z: 0, yaw: 0, go: false, leg: 0 };
    const seen = new Set();
    for (let T = 0; T < 200; T += 0.5) { Q.roundPose(T, pose); seen.add(Q.carrying(pose)); }
    expect([...seen].sort()).toEqual([false, true]);
    Q.roundPose(Q.PAUSE + 1, pose);
    expect(Q.carrying(pose)).toBe(false);
  });
  it('moves as a pure function of one clock (the same every time) and holds everything still under reduced motion', () => {
    const run = (/** @type {boolean} */ reducedMotion) => {
      const life = build(new THREE.Scene()).life({ reducedMotion });
      const first = JSON.stringify(life.state().apprentice);
      const bees = () => Array.from(/** @type {THREE.InstancedMesh} */ (life.group.getObjectByName('lavender:bees')).instanceMatrix.array).join();
      const b0 = bees();
      for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(-60, 0));
      const out = { first, last: JSON.stringify(life.state().apprentice), b0, b1: bees() };
      life.dispose();
      return out;
    };
    const a = run(false), b = run(false), still = run(true);
    expect(a.last).not.toBe(a.first);
    expect(a.b1).not.toBe(a.b0);
    expect(a.last).toBe(b.last);
    expect(a.b1).toBe(b.b1);
    expect(still.last).toBe(still.first);
    expect(still.b1).toBe(still.b0);
  });
  it('keeps every bee, butterfly and swallow inside the world, bees low and swallows high, at every moment', () => {
    const p = { x: 0, y: 0, z: 0, yaw: 0 };
    for (let T = 0; T < 300; T += 3) {
      for (let i = 0; i < Q.BEE_TOTAL; i++) { Q.beePose(i, T, undefined, p); expect(p.y).toBeGreaterThan(0.2); expect(p.y).toBeLessThan(2.5); expect(inside(p.x, p.z), `bee ${i} ${p.x}, ${p.z}`).toBe(true); }
      for (let i = 0; i < LP.LIFE_COUNTS.butterflies; i++) { Q.butterflyPose(i, T, p); expect(inside(p.x, p.z), `butterfly ${i} ${p.x}, ${p.z}`).toBe(true); }
      for (let i = 0; i < LP.LIFE_COUNTS.swallows; i++) { Q.swallowPose(i, T, p); expect(p.y).toBeGreaterThanOrEqual(5); expect(inside(p.x, p.z), `swallow ${i} ${p.x}, ${p.z}`).toBe(true); }
    }
  });
  it('lets the creatures look at the cat when she is near and never run from her or come at her', () => {
    const life = build(new THREE.Scene()).life({});
    life.update(0.1, 0, at(-60, 0));
    expect(life.state().noticed.lizard).toBe(0);
    const l = life.state().lizard;
    life.update(0.1, 0.1, at(l.x + 1.5, l.z));
    expect(life.state().noticed.lizard).toBeGreaterThan(0.9);
    expect(life.state().lizard).toEqual(l); // it did not run
    const pose = { x: 0, y: 0, z: 0 };
    Q.beePose(0, 5, undefined, pose);
    const y0 = pose.y;
    Q.beePose(0, 5, at(LP.MARKED_ROW.x, LP.MARKED_ROW.z), pose);
    expect(pose.y - y0).toBeLessThanOrEqual(0.4 + 1e-9); // a near cat only lifts a swarm a little
    expect(Q.humAt(LP.MARKED_ROW.x, LP.MARKED_ROW.z, 0)).toBeGreaterThan(Q.humAt(LP.MARKED_ROW.x + 30, LP.MARKED_ROW.z, 0));
    life.dispose();
  });
  it('rings only the sounds the game already has (trill, tick, creak), softly, and only when the cat is near a spot', async () => {
    const real = await import('../src/audiosounds.js');
    expect(real).toBeTruthy();
    for (const pick of Object.values(Q.SOUND_OF)) { expect(['trill', 'tick', 'creak']).toContain(pick[0]); expect(pick[1]).toBeLessThanOrEqual(0.5); }
    const played = /** @type {string[]} */ ([]);
    const audio = { trill: () => played.push('trill'), tick: () => played.push('tick'), creak: () => played.push('creak') };
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(-40, 0)); // far from every ringing spot
    expect(played).toEqual([]);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(LP.SOUND_SPOTS.barn.x, LP.SOUND_SPOTS.barn.z));
    expect(played).toContain('creak');
    life.dispose();
  });
  it('disposes cleanly, twice', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    expect(() => { life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.getObjectByName('lavender:life')).toBeUndefined();
  });
  it('is gentle: no sting, no fright, no farmer, and no random number or clock in the life files', () => {
    for (const f of ['lavenderlife.js', 'lavenderlifemove.js']) {
      const src = readSource(`src/world/${f}`);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
      expect(src.replace(/\/\/.*$/gm, '').replace(/\/\*\*.*?\*\//g, ''), f).not.toMatch(/\b(sting|stung|scream|flee|chase|attack|hurt|health|farmer)\b/i);
    }
    expect(readSource('src/world/lavenderlifemove.js')).not.toMatch(/from 'three'/);
  });
});

describe('Lavender Valley: the story (The Slow Afternoon, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod;
  beforeAll(async () => {
    SR = await import('../src/placestory/lavender/beats.js');
    ({ LAVENDER_LINES: lines } = await import('../src/placestory/lavender/words.js'));
    ({ start: startStory } = await import('../src/placestory/lavender/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig() {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: /** @type {string | null} */ (null) };
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'lavender', resumed: false, marks: false, reducedMotion: true, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {},
      addItem: (/** @type {any} */ it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    return {
      sc, cat, writes, said, items, held, heard, story, frame,
      frames(/** @type {number} */ secs, dt = 0.1) { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at(/** @type {{ x: number, z: number }} */ p) { cat.position.set(p.x, ground.y(p.x, p.z), p.z); frame(); },
      pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, ground.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
      /** the whole story, by the player's own steps */
      play() {
        this.pick('bunch'); this.at({ x: SR.RACK.x + 1, z: SR.RACK.z }); this.press();
        for (const stop of SR.ROUTE) { this.at(stop); this.frames(25); }
        this.at(SR.HOLLOW); this.frame();
        this.at({ x: SR.ROW.x + 1, z: SR.ROW.z }); this.press(); this.frames(7);
        this.at(SR.VIEW); this.frames(0.3);
      },
    };
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('lavender')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('lavender');
    expect(Object.keys(saveMod.cleanPlaceStories({ lavender: { step: 2, flags: 1 } }))).toEqual(['lavender']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/lavender/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/lavender/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach and clear of every collider', () => {
    for (const [name, p] of Object.entries({ basket: SR.BASKET, rack: SR.RACK, start: SR.SPOTS.START, hollow: SR.HOLLOW, row: SR.ROW, view: SR.VIEW, ...Object.fromEntries(SR.ROUTE.map((r, i) => [`stop${i}`, r])) })) {
      const q = /** @type {{ x: number, z: number }} */ (p);
      expect(F.reachesWithin(q.x, q.z, 0.75), `${name} is reached`).toBe(true);
      expect(area.colliders.every((/** @type {any} */ c) => Math.hypot(q.x - c.x, q.z - c.z) - c.r > 0.3), `${name} clear of a collider`).toBe(true);
    }
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each step', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['lavender.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.BUNCH);
    rig.at(SR.VIEW);
    expect(rig.story.state.viewed).toBe(false); // (the bench comes last)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ hung: true, found: true, settled: true, viewed: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'bunch', 'bee', 'sit', 'bench'].map((k) => lines[`lavender.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(4);
    expect(rig.items.size).toBe(0);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SR.RACK);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (no bunch in her mouth yet)
    rig.pick('bunch'); rig.at({ x: SR.RACK.x + 1, z: SR.RACK.z });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['lavender.prompt.bunch']);
    rig.press();
    rig.at(SR.ROW);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the bees come first)
  });
  it('lets the lead bee wait for her at every stop and never leave her behind, and the sit only wait when she stands up', () => {
    const rig = storyRig();
    rig.pick('bunch'); rig.at(SR.RACK); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.BEES);
    rig.at({ x: 48, z: 44 }); rig.frames(60); // far away: the bee waits at the first stop
    expect(rig.story.bee.i).toBe(0);
    rig.at(SR.ROUTE[0]); rig.frames(2);
    expect(rig.story.bee.i).toBeGreaterThan(0);
    expect(SR.settleStep(3, false, 5)).toBe(3);
    expect(SR.settleStep(3, true, 5)).toBe(SR.SETTLE_S);
    expect(SR.beeStep({ x: 0, z: 0, i: 9 }, { x: 0, z: 0 }, 1).i).toBe(9);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the end', () => {
    const rig = storyRig();
    for (let n = 1; n <= 4; n++) { expect(rig.story.beat).toBe(n); rig.at({ x: 48, z: 44 }); rig.frames(SR.NUDGE_S + 1); }
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('gives the cue marks a goal at every beat, a thing to take, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().take[0].id).toBe('bunch');
    rig.pick('bunch');
    expect(rig.story.cue().goal).toEqual(SR.RACK);
    rig.at(SR.RACK); rig.press();
    expect(rig.story.cue().key).toMatch(/^2\./);
    rig.frames(SR.NUDGE_S + 1);
    expect(rig.story.cue().goal).toEqual(SR.ROW);
    rig.frames(SR.NUDGE_S + 1);
    expect(rig.story.cue().goal).toEqual(SR.VIEW);
    rig.frames(SR.NUDGE_S + 1);
    expect(rig.story.cue()).toBeNull();
  });
  it('keeps every line in plain words: no foreign word, no real name, no danger, a prompt that says what to press', () => {
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/);
      expect(line, id).not.toMatch(/\b(sting|stung|danger|scared|afraid|chase|lost|fail|hurt|provence|france|french|apprentice)\b/i); // ("apprentice" is a rank word of the series: the everyday set may not say it)
      if (id.startsWith('lavender.prompt.')) expect(line, id).toMatch(/^E — /);
    }
  });
});

describe('Lavender Valley: the landmark and walls beauty pass (the farmhouse and barn roof rebuilt, the terrace walls and bridge in stone courses)', async () => {
  const W = await import('../src/world/lavenderwalls.js');
  const Hs = await import('../src/world/lavenderhouse.js');
  const geoSig = (/** @type {THREE.BufferGeometry | null} */ g) => (g ? Array.from(/** @type {Float32Array} */ (g.attributes.position.array)).map((v) => Math.round(v * 1000)).join(',') : '');
  const tris = (/** @type {THREE.BufferGeometry | null} */ g) => (g ? g.attributes.position.count / 3 : 0);
  /** What the farmhouse and the barn's roof put in the kit: [bucket, geometry]. */
  const drawn = (/** @type {'house' | 'barn'} */ which) => {
    /** @type {[string, THREE.BufferGeometry][]} */ const out = [];
    const kit = { put: (/** @type {string} */ k, /** @type {unknown} */ _m, /** @type {THREE.BufferGeometry} */ g) => { out.push([k, g]); }, meshes: () => [] };
    const flatGround = { y: () => 0 };
    if (which === 'house') Hs.drawFarmhouse(/** @type {never} */ (kit), /** @type {never} */ ({ paint: null }), flatGround);
    else Hs.drawBarnRoof(/** @type {never} */ (kit), /** @type {never} */ ({ paint: null }), P.BARN.x, 3.6, P.BARN.z, P.BARN.w, P.BARN.d, 2.2);
    return out;
  };

  it('lays the same wall stones every time (seeded: no random number, no clock), and the same farmhouse', () => {
    expect(geoSig(W.wallsGeometry(1))).toBe(geoSig(W.wallsGeometry(1)));
    expect(geoSig(W.wallsGeometry(0.5))).toBe(geoSig(W.wallsGeometry(0.5)));
    expect(drawn('house').map(([k, g]) => k + geoSig(g)).join('|')).toBe(drawn('house').map(([k, g]) => k + geoSig(g)).join('|'));
    for (const f of ['lavenderfacets', 'lavenderwalls', 'lavenderhouse']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/); // nothing moves: reduced motion is the same still frame
    }
  });
  it('keeps the stones on the wall faces: inside the walk, off every ramp and the stream, on the risers and the bridge only', () => {
    const g = /** @type {THREE.BufferGeometry} */ (W.wallsGeometry(1));
    const pos = g.attributes.position, B = P.LAVENDER_BOUNDS, D = P.BRIDGE_DECK;
    const rz = P.RISERS.map((r) => r.z);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      expect(x >= B.minX - 0.01 && x <= B.maxX + 0.01, `x ${x}`).toBe(true);
      const onRiser = rz.some((w) => z >= w - 0.001 && z <= w + 0.12), onBridge = z >= D.minZ - 0.2 && z <= D.maxZ + 0.2 && Math.abs(x) <= P.BED_HW + 0.3;
      expect(onRiser || onBridge, `a stone off the walls at ${x}, ${z}`).toBe(true);
      if (onRiser && !onBridge) {
        expect(Math.abs(x) > P.BED_HW + 0.3, `stone in the stream at ${x}`).toBe(true);
        for (const c of P.CROSSINGS) if (Math.abs(c.z - z) < 0.2) expect(Math.abs(x - c.x) >= P.RAMP_W / 2 + 0.2, `stone on the ramp at ${c.x}`).toBe(true);
      }
    }
  });
  it('adds no collider and stays clear of every solid', () => {
    expect(area.colliders.length).toBe(P.lavenderColliders().length + clusterColliders(LIVELY).length + LIVELY.stacks.length);
    const g = /** @type {THREE.BufferGeometry} */ (W.wallsGeometry(1)), pos = g.attributes.position;
    for (const c of P.lavenderColliders()) for (let i = 0; i < pos.count; i += 7) expect(Math.hypot(pos.getX(i) - c.x, pos.getZ(i) - c.z), `a wall stone inside a collider at ${c.x}, ${c.z}`).toBeGreaterThan(c.r - 0.05);
  });
  it('is capped: the walls at most 850 triangles, LOW at most half of them, LITE none, and the rebuilt shapes add at most 1,500 net triangles with them', () => {
    const full = tris(W.wallsGeometry(1)), low = tris(W.wallsGeometry(0.5));
    expect(full).toBeGreaterThan(300);
    expect(full).toBeLessThanOrEqual(850);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(low).toBeGreaterThan(0);
    expect(W.wallsGeometry(0)).toBeNull();
    const house = drawn('house').reduce((n, [, g]) => n + tris(g), 0), barn = drawn('barn').reduce((n, [, g]) => n + tris(g), 0);
    expect(house).toBeLessThanOrEqual(1200);
    expect(barn).toBeLessThanOrEqual(240); // 200 in round one; round two adds the gable's planks (the net 1,500 below still holds)
    expect(full + (house - 614) + (barn - 12)).toBeLessThanOrEqual(1500); // 614 and 12: what the plain farmhouse (with its courtyard) and the barn's plain roof drew
  });
  it('lays the courses by tier: all of them by default, half on LOW, none on LITE, once only, one mesh and no light', () => {
    const run = (/** @type {Parameters<typeof W.applyWalls>[1]} */ tier) => { const s = new THREE.Scene(); const added = W.applyWalls(s, tier); const again = W.applyWalls(s, tier); return { s, added, again }; };
    const full = run(null), low = run({ name: 'low', rung: 3 }), lite = run({ name: 'lite', bare: true, rung: 7 });
    expect(full.added.length).toBe(1);
    expect(full.again.length).toBe(0);
    expect(full.added[0].name).toBe(W.WALLS_MESH);
    expect(full.added[0].castShadow).toBe(false);
    expect(full.s.children.some((o) => /** @type {{ isLight?: boolean }} */ (o).isLight)).toBe(false);
    expect(tris(low.added[0].geometry)).toBeLessThanOrEqual(tris(full.added[0].geometry) / 2);
    expect(lite.added.length).toBe(0);
    expect(lite.s.children.length).toBe(0);
  });
  it('keeps the farmhouse and the barn roof where they were: inside the old footprints, never a hole on any tier (they are drawn with the place, not by tier)', () => {
    const F = P.FARMHOUSE, parts = drawn('house');
    expect(parts.length).toBeGreaterThan(5);
    for (const [, g] of parts.filter(([k, q]) => (k === 'flat' || k === 'solid') && tris(q) > 200)) { // the shell's own big geometries (the roof core and the detail), not the courtyard's pieces
      g.computeBoundingBox();
      const bb = /** @type {THREE.Box3} */ (g.boundingBox);
      expect(bb.min.x).toBeGreaterThanOrEqual(F.x - 3.2);
      expect(bb.max.x).toBeLessThanOrEqual(F.x + 3.2);
      expect(bb.min.z).toBeGreaterThanOrEqual(F.z - 2.5);
      expect(bb.max.z).toBeLessThanOrEqual(F.z + 2.5);
      expect(bb.min.y).toBeGreaterThanOrEqual(-0.05);
      expect(bb.max.y).toBeLessThanOrEqual(5.4);
    }
    for (const [, g] of drawn('barn')) {
      g.computeBoundingBox();
      const bb = /** @type {THREE.Box3} */ (g.boundingBox), b = P.BARN;
      expect(bb.min.x).toBeGreaterThanOrEqual(b.x - b.w / 2 - 0.9);
      expect(bb.max.x).toBeLessThanOrEqual(b.x + b.w / 2 + 0.9);
      expect(bb.min.z).toBeGreaterThanOrEqual(b.z - b.d / 2 - 1.1);
      expect(bb.max.z).toBeLessThanOrEqual(b.z + b.d / 2 + 1.1);
    }
  });
});

// ---- the far view and the air (beauty pass): src/world/lavenderfar.js -----------------------------------------------------------------------------------------------------------------------
describe('Lavender Valley: the far view and the air (beauty pass)', () => {
  const mkFar = (opts = {}) => {
    const sc = new THREE.Scene();
    const a = build(sc);
    const life = a.life({ reducedMotion: false, ...opts });
    return { sc, life };
  };
  const tris = (/** @type {any} */ o) => { const g = o.geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const far = (/** @type {THREE.Scene} */ sc) => ['lavender:far-ridges', 'lavender:far-clouds'].map((n) => sc.getObjectByName(n)).filter(Boolean);
  const sig = (/** @type {THREE.Scene} */ sc) => far(sc).map((/** @type {any} */ o) => Array.from(o.geometry.attributes.position.array.slice(0, 600)).join(',')).join('|');

  it('draws the same ridges and clouds every time (seeded), in two merged meshes, within the triangle budget', async () => {
    const F = await import('../src/world/lavenderfar.js');
    const a = mkFar(), b = mkFar();
    expect(sig(a.sc)).toBe(sig(b.sc));
    expect(far(a.sc)).toHaveLength(2);
    expect(far(a.sc).reduce((s, o) => s + tris(o), 0)).toBeLessThanOrEqual(2500);
    expect(/** @type {any} */ (a.life).far.ridges).toBe(F.RIDGES.length);
    for (const o of /** @type {any[]} */ (far(a.sc))) { expect(o.castShadow).toBe(false); expect(o.material.map ?? null).toBeNull(); expect(o.userData.noCast).toBe(true); expect(o.userData.noContactShadow).toBe(true); }
    a.life.dispose(); b.life.dispose();
  });
  it('keeps every ridge and cloud far outside the walk: off the paths, the colliders and every story point, and the village hill keeps its sky', async () => {
    const F = await import('../src/world/lavenderfar.js');
    const { sc, life } = mkFar();
    for (const o of /** @type {any[]} */ (far(sc))) {
      const p = o.geometry.attributes.position;
      let m = Infinity;
      for (let i = 0; i < p.count; i++) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(p.getX(i)) - B.maxX), Math.max(0, Math.abs(p.getZ(i)) - B.maxZ)));
      expect(m, o.name).toBeGreaterThan(70);
    }
    for (const h of F.RIDGES) expect(F.crestAt(h, 0), 'low to the north').toBeLessThanOrEqual(h.lo);
    life.dispose();
  });
  it('is capped by the tier: LOW draws at most half, LITE (bare or rung 7) none', () => {
    const full = mkFar(), low = mkFar({ tier: { name: 'low', rung: 3 } }), lite = mkFar({ tier: { bare: true, rung: 7 } });
    const sum = (/** @type {{ sc: THREE.Scene }} */ x) => far(x.sc).reduce((s, o) => s + tris(o), 0);
    expect(sum(low)).toBeLessThanOrEqual(sum(full) / 2 + 1);
    expect(sum(low)).toBeGreaterThan(0);
    expect(far(lite.sc)).toHaveLength(0);
    expect(/** @type {any} */ (lite.life).far.level).toBe('lite');
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds one steady frame under reduced motion, and drifts the clouds and their shadows with the clock otherwise', () => {
    const still = mkFar({ reducedMotion: true }), live = mkFar();
    const fs = /** @type {any} */ (still.life).far, fl = /** @type {any} */ (live.life).far;
    const t0 = fs.t, s0 = fl.t;
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(fs.t).toBe(t0);
    expect(fs.spin).toBe(0);
    expect(fl.t).toBeGreaterThan(s0);
    expect(fl.spin).toBeGreaterThan(0);
    still.life.dispose(); live.life.dispose();
  });
  it('keeps the respect rules: plain colours, no text, no light, nothing glowing, no clock or random number in the drawing', () => {
    expect(readSource('src/world/lavenderfar.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|sacred/i);
    const { sc, life } = mkFar();
    sc.traverse((o) => expect(/** @type {any} */ (o).isLight, o.name).toBeFalsy());
    life.dispose();
  });
});

describe('Lavender Valley: the painted ground (beauty pass; the shared nature kit, src/world/natureground*.js; lavenderground.js)', async () => {
  const K = await import('../src/world/natureground.js');
  const LG = await import('../src/world/lavenderground.js');
  const earthOf = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh} */ (sc.getObjectByName('lavender:earthflat'));
  const mk = (/** @type {unknown} */ tier = null, reducedMotion = false) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ scene: sc, reducedMotion, tier }); return { sc, life }; };
  const dressTris = (/** @type {THREE.Scene} */ sc) => { const d = /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName('natureground:dressing')); return d?.isMesh ? d.geometry.attributes.position.count / 3 : 0; };
  const bytes = K.paintBytes(LG.LAVENDER_GROUND_RECIPE);
  const R = LG.LAVENDER_GROUND_RECIPE.box;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w), j = Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };

  it('paints the terraces\' own earth mesh (its material is the kit\'s, read by world x and z), with no new mesh for the floor, and the old look back on dispose', () => {
    const { sc, life } = mk();
    const earth = earthOf(sc);
    expect(earth.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(earth.userData.ground).toBe(true);
    expect(sc.children.filter((c) => c.name.startsWith('natureground')).map((c) => c.name)).toEqual(['natureground:dressing']);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    expect(LG.LAVENDER_GROUND_RECIPE.box).toEqual({ minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }); // edge to edge over the walk
    life.dispose();
    expect(earth.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
    expect(sc.getObjectByName('natureground:dressing')).toBeUndefined();
  });
  it('keeps the cart track calm (the clearest strip), the open terraces patterned, and no cobble line along the stream\'s bed', () => {
    const mode = (/** @type {number} */ x, /** @type {number} */ z) => at(x, z)[3] / 255;
    for (const [ax, az, bx, bz] of P.PATHS[0].segs) expect(mode((ax + bx) / 2, (az + bz) / 2), `track ${ax},${az}`).toBeLessThan(0.3);
    expect(mode(-30, 30)).toBeGreaterThan(0.2); // open grass in the south-west
    expect(mode(0, 30)).toBeLessThan(0.6); // the dry bed: no cobble strip (it read as a blue-grey line across the lawn)
  });
  it('strews pebbles, stones and dry tufts the same every time, in one mesh: inside the walk, clear of paths, ramps, the bridge, colliders, risers and the lavender rows, level ground only, capped, LOW about half, LITE none', () => {
    const a = LG.lavenderDressingPlacements(), b = LG.lavenderDressingPlacements();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThan(40);
    const rows = LG.rowLines();
    for (const p of a) {
      expect(p.x, 'inside').toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(K.pathGap(LG.LAVENDER_GROUND_PATHS, p.x, p.z), `path ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(K.pathGap(rows, p.x, p.z), `row ${p.x},${p.z}`).toBeGreaterThan(0.9);
      for (const c of P.lavenderColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z), `collider ${c.x},${c.z}`).toBeGreaterThan(c.r);
      for (const w of P.RISERS) expect(Math.abs(p.z - w.z), 'riser').toBeGreaterThan(1.5);
      expect(Math.abs(ground.y(p.x + 0.3, p.z) - ground.y(p.x - 0.3, p.z)) < 0.02 && Math.abs(ground.y(p.x, p.z + 0.3) - ground.y(p.x, p.z - 0.3)) < 0.02, `level ${p.x},${p.z}`).toBe(true);
      expect(p.y, 'stands on the ground').toBeCloseTo(ground.y(p.x, p.z), 2);
      expect(p.x > P.BRIDGE_DECK.minX - 0.5 && p.x < P.BRIDGE_DECK.maxX + 0.5 && p.z > P.BRIDGE_DECK.minZ - 0.5 && p.z < P.BRIDGE_DECK.maxZ + 0.5, 'bridge').toBe(false);
    }
    const hi = mk(), lo = mk({ name: 'low', rung: 3 }), lite = mk({ name: 'low', label: 'lite', rung: 5 });
    expect(dressTris(hi.sc)).toBeGreaterThan(0);
    expect(dressTris(hi.sc)).toBeLessThanOrEqual(2500); // the pass's triangle budget
    expect(dressTris(lo.sc) / dressTris(hi.sc)).toBeLessThan(0.7);
    expect(dressTris(lo.sc)).toBeGreaterThan(0);
    expect(dressTris(lite.sc)).toBe(0);
    expect(earthOf(lite.sc).material).toBeInstanceOf(K.PaintedGroundMaterial); // LITE keeps the colours: never a hole
    for (const x of [hi, lo, lite]) x.life.dispose();
  });
  it('holds the same frame under reduced motion (nothing moves), adds no light or collider, and draws no random number or clock', () => {
    const live = mk(null, false), still = mk(null, true);
    expect(dressTris(still.sc)).toBe(dressTris(live.sc));
    for (let i = 0; i < 30; i++) { live.life.update(1 / 30, i / 30, undefined); still.life.update(1 / 30, i / 30, undefined); }
    expect(dressTris(still.sc)).toBe(dressTris(live.sc));
    live.sc.traverse((o) => expect(/** @type {any} */ (o).isLight, o.name).toBeFalsy());
    expect(build(new THREE.Scene()).colliders.length).toBe(area.colliders.length);
    expect(readSource('src/world/lavenderground.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|canvas/i);
    live.life.dispose(); still.life.dispose();
  });
});

// ---- the big plants beauty pass (src/world/lavendertrees.js): cypresses, and a spreading tree for the olives and the plane tree ------------------------------------------------------------------
describe('Lavender Valley, big plants (cypresses, olives, the plane tree)', () => {

  const trees = () => { const p = T.treePlan(); return [...p.cypress, ...p.spread]; };
  const built = (/** @type {'high' | 'low' | 'lite'} */ tier, reduced = false) => { const sc = new THREE.Scene(); const done = T.drawCrowns(sc, tier, reduced); return { sc, done }; };

  it('plans the same trees every time, one for each tree of the plan', () => {
    expect(T.treePlan()).toEqual(T.treePlan());
    expect(T.treePlan().cypress.length).toBe(P.cypressRows().length);
    expect(T.treePlan().spread.length).toBe(P.oliveTerraces().length + 1);
  });
  it('keeps every tree inside the valley, off the paths and the stream, each on a trunk circle the walk already collides with', () => {
    const solids = P.lavenderColliders();
    for (const t of trees()) {
      expect(t.x).toBeGreaterThan(B.minX); expect(t.x).toBeLessThan(B.maxX);
      expect(t.z).toBeGreaterThan(B.minZ); expect(t.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(t.x, t.z), `path gap at ${t.x},${t.z}`).toBeGreaterThan(0.8);
      expect(Math.abs(t.x), 'not in the dry stream').toBeGreaterThan(P.BED_HW);
      expect(solids.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.05), `a collider under the tree at ${t.x},${t.z}`).toBe(true);
    }
  });
  it('draws at most three new meshes and a capped number of triangles on HIGH, and every tree has a new crown', () => {
    const { sc, done } = built('high');
    const meshes = /** @type {unknown[]} */ ([]); sc.traverse((o) => { if (/** @type {import('three').InstancedMesh} */ (o).isInstancedMesh) meshes.push(o); });
    expect(meshes.length).toBe(3); // the spires, the near spreading trees and the far ones (fewer triangles)
    expect(done.size).toBe(trees().length);
    expect(T.crownTriangles()).toBeGreaterThan(0);
    expect(T.crownTriangles()).toBeLessThanOrEqual(5000);
  });
  it('draws the cypress as a slim straight spire: widest just above the ground, foot buried, a point on top, every face turned outward, and far trees with fewer triangles', async () => {
    const S = await import('../src/world/lavenderspire.js');
    const g = S.spireGeometry(), p = g.attributes.position, n = g.attributes.normal;
    let top = -9, bottom = 9, widest = 0, widestY = 0, inward = 0;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i);
      top = Math.max(top, y); bottom = Math.min(bottom, y);
      if (r > widest) { widest = r; widestY = y; }
      if (n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i) < -1e-6) inward++;
    }
    expect(inward, 'a face that looks inward').toBe(0);
    expect(bottom, 'the foot is below the ground').toBeLessThan(-0.2);
    expect(top).toBeCloseTo(S.SPIRE_HEIGHT, 3);
    expect(widestY, 'widest just above the ground').toBeLessThan(0.15 * S.SPIRE_HEIGHT);
    expect(widest * 2 / S.SPIRE_HEIGHT, 'slim').toBeLessThan(0.25);
    const { sc } = built('high');
    const tris = /** @type {Record<string, number>} */ ({});
    sc.traverse((o) => { const m = /** @type {import('three').InstancedMesh} */ (o); if (m.isInstancedMesh) tris[m.name] = m.geometry.attributes.position.count / 3; });
    expect(tris['natureplant:crown-spreader-far']).toBeLessThan(0.7 * tris['natureplant:crown-spreader']);
    const [near, far] = T.splitByDistance(T.treePlan().spread);
    expect(near.length + far.length).toBe(P.oliveTerraces().length + 1);
    expect(near.some((c) => c.x === P.planeTree().x && c.z === P.planeTree().z), 'the plane tree beside the path is a near tree').toBe(true);
  });
  it('draws about half of them on LOW and leaves the old drawing on every tree it drops (none is bare)', () => {
    const all = built('high').done.size, { done } = built('low');
    expect(done.size).toBeGreaterThan(0);
    expect(done.size).toBeLessThanOrEqual(Math.ceil(all * 0.7));
    expect(trees().filter((t) => !done.has(`${t.x},${t.z}`)).length + done.size).toBe(all); // each tree is either new or left to the old drawing
  });
  it('draws none of it on LITE (every tree keeps its old crown)', () => {
    const { sc, done } = built('lite');
    expect(done.size).toBe(0);
    expect(sc.children.length).toBe(0);
    expect(T.crownTriangles()).toBe(0);
  });
  it('holds one still frame under reduced motion (the clock moves nothing); the wind moves otherwise', () => {
    built('high', true);
    T.tickCrowns(1, { x: 0, z: 0 }); const a = T.liveClocks();
    T.tickCrowns(9.5, { x: 3, z: 3 }); expect(T.liveClocks()).toEqual(a);
    built('high', false);
    T.tickCrowns(1, { x: 0, z: 0 }); const c = T.liveClocks();
    T.tickCrowns(9.5, { x: 0, z: 0 }); expect(T.liveClocks()).not.toEqual(c);
  });
  it('replaces the whole old tree: the stage draws no old trunk or crown where a new crown stands, and draws no random number', () => {
    const src = readSource('src/world/lavenderparts.js');
    expect(src).toMatch(/done\.has\(`\$\{c\.x\},\$\{c\.z\}`\)\) continue/);
    expect(src).toMatch(/done\.has\(`\$\{o\.x\},\$\{o\.z\}`\)\) continue/);
    expect(src).toMatch(/done\.has\(`\$\{p\.x\},\$\{p\.z\}`\)\) return/);
    expect(readSource('src/world/lavendertrees.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

// ---- wind and motion (beauty pass): src/world/lavenderwind.js ------------------------------------------------------------------------------------------------------------------------------
describe('Lavender Valley: wind and motion (beauty pass)', async () => {
  const W = await import('../src/world/lavenderwind.js');
  const mk = (/** @type {'high' | 'low' | 'lite'} */ quality, reducedMotion = false) => {
    const sc = new THREE.Scene();
    const a = build(sc, { water: { quality, reducedMotion } });
    return { sc, life: a.life({ reducedMotion }) };
  };
  const tris = (/** @type {any} */ o) => o.geometry.attributes.position.count / 3;
  const sig = (/** @type {THREE.Scene} */ sc) => ['lavender:leaves'].map((n) => { const o = /** @type {any} */ (sc.getObjectByName(n)); return o ? Array.from(o.geometry.attributes.position.array).join(',') : ''; }).join('|');

  it('draws the same leaves every time (seeded), in one merged mesh, unlit, no flower stalks: at most 500 new triangles, no light, no shadow', () => {
    const a = mk('high'), b = mk('high');
    expect(sig(a.sc)).toBe(sig(b.sc));
    const parts = ['lavender:leaves'].map((n) => /** @type {any} */ (a.sc.getObjectByName(n)));
    expect(parts.every(Boolean)).toBe(true);
    expect(parts.reduce((s, o) => s + tris(o), 0)).toBeLessThanOrEqual(500);
    for (const o of parts) { expect(o.castShadow).toBe(false); expect(o.userData.noCast).toBe(true); expect(o.material.isMeshBasicMaterial, 'unlit: never black from below').toBe(true); }
    expect(a.sc.getObjectByName('lavender:stalks')).toBeUndefined();
    a.life.dispose(); b.life.dispose();
  });
  it('drops a leaf of 12 to 15 cm, falling from the plane tree', () => {
    const g = W.leafGeometry(P.planeTree(), 3);
    g.computeBoundingBox();
    const size = /** @type {THREE.Box3} */ (g.boundingBox);
    expect(size.max.x - size.min.x).toBeGreaterThanOrEqual(0.12);
    expect(size.max.x - size.min.x).toBeLessThanOrEqual(0.15);
    expect(g.attributes.position.count / 3).toBe(3 * 2);
  });
  it('draws about half on LOW and none on LITE (the rows keep their old material)', () => {
    const hi = mk('high'), lo = mk('low'), li = mk('lite');
    const n = (/** @type {THREE.Scene} */ sc, /** @type {string} */ k) => { const o = /** @type {any} */ (sc.getObjectByName(k)); return o ? tris(o) : 0; };
    expect(n(lo.sc, 'lavender:leaves')).toBeLessThanOrEqual(Math.ceil(n(hi.sc, 'lavender:leaves') * 0.55));
    expect(n(lo.sc, 'lavender:leaves')).toBeGreaterThan(0);
    expect(n(li.sc, 'lavender:leaves')).toBe(0);
    expect(/** @type {any} */ (li.sc.getObjectByName('lavender:rows')).geometry.attributes.aBend).toBeUndefined();
    for (const x of [hi, lo, li]) x.life.dispose();
  });
  it('sways the rows by a vertex weight only: no new triangle, the foot and the leaf strip stay put', () => {
    const { sc, life } = mk('high');
    const rows = /** @type {any} */ (sc.getObjectByName('lavender:rows'));
    const w = rows.geometry.attributes.aBend, y = rows.geometry.attributes.position;
    expect(w.count).toBe(y.count);
    let top = 0, foot = 0;
    for (let i = 0; i < w.count; i++) { if (w.getX(i) > 0.5) top++; if (w.getX(i) === 0) foot++; expect(w.getX(i)).toBeGreaterThanOrEqual(0); expect(w.getX(i)).toBeLessThanOrEqual(1); }
    expect(top).toBeGreaterThan(0); expect(foot).toBeGreaterThan(0);
    life.dispose();
  });
  it('holds one still frame under reduced motion (no leaf hangs in the air); the wind moves otherwise', () => {
    const still = mk('high', true);
    expect(still.sc.getObjectByName('lavender:leaves')).toBeUndefined();
    still.life.update(1, 1, { x: 0, z: 0 }); const a = W.windClocks();
    still.life.update(0.1, 9.5, { x: 3, z: 3 }); expect(W.windClocks()).toEqual(a);
    still.life.dispose();
    const live = mk('high', false);
    live.life.update(0.1, 1, { x: 0, z: 0 }); const c = W.windClocks();
    live.life.update(0.1, 2, { x: 0, z: 0 }); expect(W.windClocks()).not.toEqual(c);
    live.life.dispose();
  });
  it('draws no random number and reads no clock of its own', () => {
    expect(readSource('src/world/lavenderwind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    });
  });

// ---- light and colour (beauty pass): src/world/lavenderlight.js ---------------------------------------------------------------------------------------------------------------------------
describe('Lavender Valley: light and colour (beauty pass)', () => {
  const mkLight = (opts = {}) => {
    const sc = new THREE.Scene();
    const a = build(sc);
    const life = a.life({ scene: sc, reducedMotion: false, ...opts });
    return { sc, life, a };
  };
  it('places the shade by the plan alone: the same trees every time, inside the walk, off the paths, counts capped', async () => {
    const Lt = await import('../src/world/lavenderlight.js');
    const a = Lt.shadePlan('high', ground), b = Lt.shadePlan('high', ground);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(20);
    expect(a.length).toBeLessThanOrEqual(Lt.MAX_SHADE);
    for (const s of a) {
      expect(s.x, 'x').toBeGreaterThan(B.minX); expect(s.x, 'x').toBeLessThan(B.maxX);
      expect(s.z, 'z').toBeGreaterThan(B.minZ); expect(s.z, 'z').toBeLessThan(B.maxZ);
      expect(P.onPath(s.x, s.z), `a tree's centre is on a path at ${s.x},${s.z}`).toBe(false);
      expect(s.pool).toBeGreaterThan(0.5); expect(s.pool).toBeLessThan(6);
      expect(s.deep).toBeGreaterThan(0); expect(s.deep).toBeLessThanOrEqual(1);
    }
  });
  it('adds no mesh, light or texture: the drawn land takes a shader edit and nothing new is drawn', () => {
    const base = new THREE.Scene(); const ba = build(base); const bl = ba.life({ scene: base, reducedMotion: false });
    const names = (/** @type {THREE.Scene} */ s) => { /** @type {string[]} */ const n = []; s.traverse((o) => n.push(o.name)); return n; };
    const meshesWithout = names(base).length; // counted now: the big plants' crowns are held by the module, so the next build takes them back out of this scene
    const { sc, life } = mkLight();
    expect(names(sc).length).toBeGreaterThan(0);
    sc.traverse((o) => expect(/** @type {any} */ (o).isLight, o.name).toBeFalsy());
    expect(names(sc).filter((n) => /light|shade/i.test(n))).toEqual([]);
    expect(/** @type {any} */ (life).light.shaded).toBeGreaterThan(0);
    expect(names(sc).length).toBe(meshesWithout); // the same meshes with and without the light's own shader (it is the stage's wrap that adds it)
    life.dispose(); bl.dispose();
  });
  it('is capped by the tier: LOW keeps half of the shade and no dapple, LITE none and no shader edit', () => {
    const hi = mkLight(), low = mkLight({ tier: { name: 'low', rung: 3 } }), lite = mkLight({ tier: { bare: true, rung: 7 } });
    const L = (/** @type {{ life: any }} */ x) => x.life.light;
    expect(L(low).shades).toBeLessThanOrEqual(L(hi).shades / 2 + 2);
    expect(L(low).shades).toBeGreaterThan(0);
    expect(L(hi).dapple).toBe(true); expect(L(low).dapple).toBe(false);
    expect(L(lite).shades).toBe(0); expect(L(lite).shaded).toBe(0); expect(L(lite).level).toBe('lite');
    for (const x of [hi, low, lite]) x.life.dispose();
  });
  it('holds one steady frame under reduced motion, and moves the dapple with the clock otherwise', () => {
    const still = mkLight({ reducedMotion: true }), live = mkLight();
    const t0 = still.life.light.t, s0 = live.life.light.t;
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(still.life.light.t).toBe(t0);
    expect(live.life.light.t).toBeGreaterThan(s0);
    still.life.dispose(); live.life.dispose();
  });
  it('keeps the rules: no random number, no clock read, no canvas, no text, no light of its own', () => {
    expect(readSource('src/world/lavenderlight.js')).not.toMatch(/canvas|CanvasTexture|fillText|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|DirectionalLight|emissive|sacred/i);
  });
});

// ---- the first view (beauty pass): src/world/lavenderfirst.js ----------------------------------------------------------------------------------------------------------------------------
describe('Lavender Valley: the first view (beauty pass)', () => {
  const mk = (opts = {}) => { const sc = new THREE.Scene(); const a = build(sc); const life = a.life({ reducedMotion: false, ...opts }); return { sc, life, a }; };
  const mesh = (/** @type {THREE.Scene} */ sc) => /** @type {any} */ (sc.getObjectByName('lavender:first-view'));
  const tris = (/** @type {any} */ o) => (o ? o.geometry.attributes.position.count / 3 : 0);
  const sig = (/** @type {THREE.Scene} */ sc) => Array.from(mesh(sc).geometry.attributes.position.array.slice(0, 900)).join(',');

  it('draws the same verge every time (seeded), as one merged mesh within the triangle budget and the per-kind caps', async () => {
    const F = await import('../src/world/lavenderfirst.js');
    const a = mk(), b = mk();
    expect(sig(a.sc)).toBe(sig(b.sc));
    expect(tris(mesh(a.sc))).toBeLessThanOrEqual(F.MAX_TRIANGLES);
    expect(tris(mesh(a.sc))).toBeGreaterThan(600);
    const n = /** @type {any} */ (a.life).first.counts;
    for (const k of /** @type {(keyof typeof F.CAPS)[]} */ (Object.keys(F.CAPS))) expect(n[k], k).toBeLessThanOrEqual(F.CAPS[k]);
    const m = mesh(a.sc);
    expect(m.castShadow).toBe(false); expect(m.material.map ?? null).toBeNull(); expect(m.userData.noCast).toBe(true);
    a.life.dispose(); b.life.dispose();
  });
  it('stands inside the valley floor, off every path, collider, stream and the spawn, on flat ground (nothing floats)', async () => {
    const F = await import('../src/world/lavenderfirst.js');
    const g = P.createLavenderGround(), sol = P.lavenderColliders(), sites = F.firstViewSites();
    expect(sites.length).toBeGreaterThan(20);
    for (const p of sites) {
      expect(Math.abs(p.x) <= B.maxX - 2 && p.z <= B.maxZ - 1.5 && p.z >= 21 - 7, `${p.kind} inside`).toBe(true);
      expect(g.y(p.x, p.z), 'on the valley floor').toBe(0);
      expect(P.pathGap(p.x, p.z), 'off the paths').toBeGreaterThan(0.4);
      expect(P.inStream(p.x, p.z)).toBe(false);
      expect(Math.hypot(p.x - P.LAVENDER_SPAWN.x, p.z - P.LAVENDER_SPAWN.z), 'off the spawn').toBeGreaterThan(3);
      for (const c of sol) expect(Math.hypot(p.x - c.x, p.z - c.z), 'off the colliders').toBeGreaterThan(c.r + 0.5);
    }
  });
  it('is capped by the tier: LOW draws at most half, LITE none', () => {
    const full = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } });
    expect(tris(mesh(low.sc))).toBeLessThanOrEqual(tris(mesh(full.sc)) / 2 + 80);
    expect(tris(mesh(low.sc))).toBeGreaterThan(0);
    expect(mesh(lite.sc)).toBeUndefined();
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds the same still frame under reduced motion (nothing in it moves), and disposes cleanly', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const before = sig(still.sc);
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(sig(still.sc)).toBe(before);
    expect(sig(live.sc)).toBe(before);
    still.life.dispose(); live.life.dispose();
    expect(still.sc.getObjectByName('lavender:first-view')).toBeUndefined();
  });
  it('keeps the respect rules: no text, no light, nothing glowing, no clock or random number in the drawing', () => {
    expect(readSource('src/world/lavenderfirst.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|sacred/i);
  });
});

describe('Lavender Valley: the dry stream (water and weather beauty pass)', () => {
  const mk = (opts = {}) => { const sc = new THREE.Scene(); const a = build(sc); const life = a.life({ reducedMotion: false, ...opts }); return { sc, life, a }; };
  const mesh = (/** @type {THREE.Scene} */ sc) => /** @type {any} */ (sc.getObjectByName('lavender:stream'));
  const stones = (/** @type {THREE.Scene} */ sc) => /** @type {any} */ (sc.getObjectByName('naturewater:stones'));
  const tris = (/** @type {any} */ o) => (o ? o.geometry.attributes.position.count / 3 : 0);
  const sig = (/** @type {THREE.Scene} */ sc) => Array.from(mesh(sc).geometry.attributes.position.array.slice(-1200)).join(','); // the reeds are the end of the buffer

  it('draws the same stream every time (seeded): two meshes, within the triangle budget and the caps', async () => {
    const S = await import('../src/world/lavenderstream.js');
    const a = mk(), b = mk();
    expect(sig(a.sc)).toBe(sig(b.sc));
    const n = /** @type {any} */ (a.life).stream;
    expect(n.counts.cobbles).toBeLessThanOrEqual(S.CAPS.cobbles); expect(n.counts.reeds).toBeLessThanOrEqual(S.CAPS.reeds); expect(n.counts.stones).toBeLessThanOrEqual(S.CAPS.stones);
    expect(tris(mesh(a.sc)) + n.counts.stones * 80).toBeLessThanOrEqual(S.MAX_TRIANGLES);
    expect(tris(mesh(a.sc))).toBeGreaterThan(800);
    expect(stones(a.sc)).toBeDefined();
    expect(mesh(a.sc).castShadow).toBe(false); expect(mesh(a.sc).material.map ?? null).toBeNull();
    a.life.dispose(); b.life.dispose();
  });
  it('stands in the dry bed only, level, off the paths, the bridge, the colliders and the spawn', async () => {
    const S = await import('../src/world/lavenderstream.js');
    const g = P.createLavenderGround(), sol = P.lavenderColliders(), s = S.streamSites();
    expect(s.cobbles.length).toBeGreaterThan(30); expect(s.reeds.length).toBe(0); expect(s.stones.length).toBeGreaterThan(4);
    for (const p of [...s.cobbles, ...s.reeds, ...s.stones]) {
      expect(Math.abs(p.x), 'inside the bed').toBeLessThan(P.BED_HW);
      expect(p.y, 'on the bed floor').toBeCloseTo(g.y(p.x, p.z) + 0.02, 6);
      expect(P.pathGap(p.x, p.z), 'off the paths').toBeGreaterThan(0.4);
      expect(Math.abs(p.z - P.BRIDGE.z), 'clear of the bridge').toBeGreaterThan(2);
      expect(Math.hypot(p.x - P.LAVENDER_SPAWN.x, p.z - P.LAVENDER_SPAWN.z)).toBeGreaterThan(3);
      for (const c of sol) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + 0.4);
    }
  });
  it('is capped by the tier: LOW at most half, LITE none', () => {
    const full = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } });
    expect(tris(mesh(low.sc))).toBeLessThanOrEqual(tris(mesh(full.sc)) / 2 + 60);
    expect(tris(mesh(low.sc))).toBeGreaterThan(0);
    expect(mesh(lite.sc)).toBeUndefined(); expect(stones(lite.sc)).toBeUndefined();
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds one still frame under reduced motion (the cobbles and stones never move)', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const before = sig(still.sc);
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, 3 + i / 30, undefined); }
    expect(sig(still.sc)).toBe(before);
    expect(sig(live.sc)).toBe(before);
    still.life.dispose(); live.life.dispose();
    expect(still.sc.getObjectByName('lavender:stream')).toBeUndefined();
  });
  it('keeps the rules: no text, no light, nothing glowing, no clock or random number in the drawing', () => {
    expect(readSource('src/world/lavenderstream.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|sacred/i);
  });
});

// ---- the nature corners (beauty pass): src/world/lavendercorners.js ----------------------------------------------------------------------------------------------------------------------
describe('Lavender Valley: the nature corners (beauty pass)', () => {
  const mk = (opts = {}) => { const sc = new THREE.Scene(); const a = build(sc); const life = a.life({ reducedMotion: false, ...opts }); return { sc, life, a }; };
  const mesh = (/** @type {THREE.Scene} */ sc) => /** @type {any} */ (sc.getObjectByName('lavender:corners'));
  const kit = (/** @type {THREE.Scene} */ sc) => /** @type {any} */ (sc.getObjectByName('natureplant:grass'));
  const tris = (/** @type {any} */ o) => (o ? o.geometry.attributes.position.count / 3 : 0);
  const sig = (/** @type {THREE.Scene} */ sc) => Array.from(mesh(sc).geometry.attributes.position.array.slice(0, 900)).join(',');

  it('draws the same corners every time (seeded), as one merged mesh plus one kit call, within the triangle and draw-call budget', async () => {
    const C = await import('../src/world/lavendercorners.js');
    const a = mk(), b = mk();
    expect(sig(a.sc)).toBe(sig(b.sc));
    const own = tris(mesh(a.sc)), tufts = /** @type {any} */ (a.life).corners.tufts;
    expect(own).toBeLessThanOrEqual(C.MAX_TRIANGLES);
    expect(own).toBeGreaterThan(700);
    expect(tufts).toBeLessThanOrEqual(C.MAX_TUFTS);
    expect(/** @type {any} */ (a.life).corners.triangles).toBeLessThanOrEqual(2500); // the pass's whole budget, our own pieces and the kit's tufts
    expect(/** @type {any} */ (a.life).corners.draws).toBeLessThanOrEqual(2);
    const m = mesh(a.sc);
    expect(m.castShadow).toBe(false); expect(m.material.map ?? null).toBeNull(); expect(m.userData.noCast).toBe(true);
    expect(kit(a.sc)).toBeDefined();
    a.life.dispose(); b.life.dispose();
  });
  it('stands on the open valley floor, off every path, row, collider and the spawn pad, and nothing in it is taller than a stepped-over thing', async () => {
    const C = await import('../src/world/lavendercorners.js');
    const { onRow } = await import('../src/world/lavenderfirst.js');
    const g = P.createLavenderGround(), sol = P.lavenderColliders();
    expect(C.CORNERS.length).toBe(2); // two good corners (the nest and the snail went in round two)
    for (const c of C.CORNERS) {
      expect(g.y(c.x, c.z), `${c.id} on the valley floor`).toBe(0);
      expect(P.terraceAt(c.x, c.z)?.id).toBe('T1');
      expect(P.pathGap(c.x, c.z), `${c.id} beside the path, not on it`).toBeGreaterThan(1.3);
      expect(P.pathGap(c.x, c.z), `${c.id} within sight of the path`).toBeLessThan(3.2);
      expect(P.inStream(c.x, c.z)).toBe(false);
      expect(onRow(c.x, c.z, g, sol), `${c.id} off the lavender rows`).toBe(false);
      expect(Math.hypot(c.x - P.LAVENDER_SPAWN.x, c.z - P.LAVENDER_SPAWN.z), 'off the spawn pad').toBeGreaterThan(3.4);
      for (const k of sol) expect(Math.hypot(c.x - k.x, c.z - k.z), `${c.id} off the colliders`).toBeGreaterThan(k.r + 0.5);
    }
    for (const t of C.TUFTS) {
      expect(P.pathGap(t.x, t.z), 'a tuft off the paths').toBeGreaterThan(0.9);
      expect(Math.hypot(t.x - P.LAVENDER_SPAWN.x, t.z - P.LAVENDER_SPAWN.z)).toBeGreaterThan(3.4);
      expect(g.y(t.x, t.z)).toBe(0);
      for (const k of sol) expect(Math.hypot(t.x - k.x, t.z - k.z), 'a tuft outside every collider').toBeGreaterThan(0);
    }
    const { geometry } = C.cornersGeometry('high'), pos = geometry.attributes.position;
    let top = -Infinity, low = Infinity;
    for (let i = 0; i < pos.count; i++) { top = Math.max(top, pos.getY(i)); low = Math.min(low, pos.getY(i)); }
    expect(top, 'nothing taller than the cat steps over').toBeLessThanOrEqual(C.MAX_HEIGHT);
    expect(low, 'sunk into the ground, never floating').toBeLessThan(0);
    // every piece lies within its corner's own circle plus the small finds scattered beside it: nothing strays onto a path
    const walk = P.PATHS.flatMap((p) => p.segs);
    expect(walk.length).toBeGreaterThan(0);
    for (let i = 0; i < pos.count; i += 3) expect(P.pathGap(pos.getX(i), pos.getZ(i)), 'every triangle off the paths').toBeGreaterThan(0.3);
  });
  it('is capped by the tier: LOW draws at most half of what the pass adds, LITE none', () => {
    const full = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } });
    const sum = (/** @type {{ life: any }} */ x) => x.life.corners.triangles;
    expect(sum(low)).toBeLessThanOrEqual(sum(full) / 2);
    expect(sum(low)).toBeGreaterThan(0);
    expect(mesh(lite.sc)).toBeUndefined();
    expect(kit(lite.sc)?.children?.length ?? 0).toBe(0);
    expect(sum(lite)).toBe(0);
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds the same still frame under reduced motion (nothing of ours moves), and disposes cleanly', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const before = sig(still.sc);
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(sig(still.sc)).toBe(before);
    expect(sig(live.sc)).toBe(before);
    still.life.dispose(); live.life.dispose();
    expect(still.sc.getObjectByName('lavender:corners')).toBeUndefined();
    expect(kit(still.sc)).toBeUndefined();
  });
  it('keeps the rules: no random number, no clock, no text, no light, nothing glowing, no loose Points', () => {
    for (const f of ['lavendercorners.js', 'lavendercornershape.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|emissive|THREE\.Points|sacred/i);
  });
});

// ---- the wild animals (beauty pass): src/world/lavenderwild.js, the nature kit's hares and hedgehog --------------------------------------------------------------------------------------------
describe('Lavender Valley: the wild animals (beauty pass)', () => {
  const mk = (opts = {}) => { const sc = new THREE.Scene(); const a = build(sc); const life = /** @type {any} */ (a.life({ reducedMotion: false, ...opts })); return { sc, life }; };
  const pose = (/** @type {any} */ l) => JSON.stringify(l.wild.animals.map((/** @type {any} */ a) => [a.x, a.z, a.yaw].map((v) => Math.round(v * 1000))));
  it('stands the same animals every time, two kinds, three in all, inside the valley floor, 1 to 4 m off the paths, clear of colliders, rows and the spawn', async () => {
    const W = await import('../src/world/lavenderwild.js');
    expect(JSON.stringify(W.wildSites())).toBe(JSON.stringify(W.wildSites()));
    const sites = W.wildSites(), g = P.createLavenderGround(), sol = P.lavenderColliders();
    expect(sites.length).toBe(3);
    expect(new Set(sites.map((s) => s.kind)).size).toBe(2);
    for (const p of sites) {
      expect(g.y(p.x, p.z), 'on the flat valley floor').toBe(0);
      expect(P.pathGap(p.x, p.z), 'off the paths, within sight of one').toBeGreaterThanOrEqual(1);
      expect(P.pathGap(p.x, p.z)).toBeLessThanOrEqual(4);
      expect(P.inStream(p.x, p.z)).toBe(false);
      expect(Math.hypot(p.x - P.LAVENDER_SPAWN.x, p.z - P.LAVENDER_SPAWN.z)).toBeGreaterThan(3);
      for (const c of sol) expect(Math.hypot(p.x - c.x, p.z - c.z), 'off the colliders').toBeGreaterThan(c.r + 0.5);
      expect(W.wildFree(p.x, p.z)).toBe(true);
    }
    const a = mk(), b = mk();
    expect(pose(a.life)).toBe(pose(b.life));
    for (const l of [a, b]) l.life.dispose();
  });
  it('draws one mesh within the budget, LOW at most half the triangles, LITE none', () => {
    const hi = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } });
    expect(hi.life.wild.info.drawCalls).toBe(1);
    expect(hi.life.wild.info.count).toBe(3);
    expect(hi.life.wild.info.triangles).toBeLessThanOrEqual(2500);
    expect(low.life.wild.info.triangles).toBeGreaterThan(0);
    expect(low.life.wild.info.triangles).toBeLessThanOrEqual(hi.life.wild.info.triangles / 2);
    expect(lite.life.wild).toBeNull();
    expect(lite.sc.getObjectByName('lavender:wild')).toBeUndefined();
    for (const l of [hi, low, lite]) l.life.dispose();
  });
  it('keeps off the paths and rows while they move, looks up and goes a little way off when the cat comes near, and holds still under reduced motion', async () => {
    const W = await import('../src/world/lavenderwild.js');
    const live = mk(), held = mk({ reducedMotion: true });
    const first = pose(held.life);
    const cat = { x: W.wildSites()[0].x + 1.5, z: W.wildSites()[0].z + 1 };
    for (let i = 0; i < 300; i++) { live.life.update(1 / 30, i / 30, i < 150 ? undefined : cat); held.life.update(1 / 30, i / 30, cat); for (const an of live.life.wild.animals) expect(W.wildFree(an.x, an.z)).toBe(true); }
    expect(pose(held.life)).toBe(first);
    expect(pose(live.life)).not.toBe(first);
    for (const l of [live, held]) l.life.dispose();
    expect(live.sc.getObjectByName('lavender:wild')).toBeUndefined();
  });
  it('keeps the respect rules: the kit stays out of the start-up chunk and nothing here uses a random number, a clock or a light', () => {
    expect(readSource('src/world/lavenderwild.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive/);
    expect(readSource('src/world/lavender.js')).not.toMatch(/natureanimals|lavenderwild/);
    expect(readSource('src/world/lavenderstagec.js')).toMatch(/natureanimals/);
  });
  it('cues: the bench goal leads by the ramp to the top terrace (play-test batch 5)', async () => {
    const { lavenderCue } = await import('../src/placestory/lavender/cue.js');
    const base = { apprentice: { x: 0, z: 0 }, bee: { x: 0, z: 0, i: 0 }, holding: null, bunchAt: null, sitting: false, stops: 4 };
    const cues = [0, 1, 2, 3, 4].map((beat) => lavenderCue({ ...base, beat })).filter(Boolean);
    const bench = cues.find((c) => c && c.key === '4.bench');
    expect(bench && bench.via).toEqual({ x: 8, z: -12 });
    expect(bench && bench.cueText).toMatch(/ramp/);
    for (const c of cues) expect(c && c.cueText).toMatch(/^(Pick|Carry|Follow|Walk|Go|Climb)/);
  });
});

describe('Lavender Valley: the clumps look pass (2026-12-22): the rows are bushy clumps with flower spikes on dry earth, warm stone, layered blue hills', async () => {
  const R = await import('../src/world/lavenderrows.js');
  const F = await import('../src/world/lavenderfar.js');
  const V = await import('../src/world/lavendervalleyplan.js');
  const rowTris = (/** @type {'high' | 'low' | 'lite'} */ quality) => { const sc = new THREE.Scene(); build(sc, { water: { quality, reducedMotion: false } }); return /** @type {any} */ (sc.getObjectByName('lavender:rows')).geometry.attributes.position.count / 3; };

  it('builds a clump as a seeded mound with spikes standing out of it: the same every time, coloured, more spikes near a path, fewer on the low tiers', () => {
    const a = R.clumpGeometry(3, 0, -4, 0.5, 0.48, R.SPIKES.near, R.SIDES.near), b = R.clumpGeometry(3, 0, -4, 0.5, 0.48, R.SPIKES.near, R.SIDES.near);
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    for (const k of ['position', 'normal', 'uv', 'color']) expect(a.attributes[k], k).toBeTruthy();
    const far = R.clumpGeometry(3, 0, -4, 0.6, 0.5, R.SPIKES.far, R.SIDES.far);
    expect(a.attributes.position.count).toBeGreaterThan(far.attributes.position.count);
    let top = -Infinity;
    for (let i = 0; i < a.attributes.position.count; i++) top = Math.max(top, a.attributes.position.getY(i));
    expect(top, 'the spikes stand above the mound').toBeGreaterThan(0.48);
    expect(R.spikesFor(1, 'high')).toBe(R.SPIKES.near);
    expect(R.spikesFor(20, 'high')).toBe(R.SPIKES.far);
    expect(R.spikesFor(1, 'low')).toBeLessThan(R.SPIKES.near);
    expect(R.spikesFor(1, 'lite')).toBe(R.SPIKES.lite);
    expect(readSource('src/world/lavenderrows.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|natureplant\.js|natureground\.js|naturewater\.js|grass\.js/);
    expect(readSource('src/world/lavenderland.js')).toMatch(/ROW_LOOK\.earth/); // the dry earth strip between the clumps
  });
  it('keeps the rows in one mesh within a triangle cap, each lower tier cheaper', () => {
    const high = rowTris('high'), low = rowTris('low'), lite = rowTris('lite');
    expect(high).toBeLessThanOrEqual(46000);
    expect(low).toBeLessThan(high);
    expect(lite).toBeLessThan(low / 1.5);
  });
  it('paints the walls in warm pale stone and the far ridges in layered blues, each farther one higher and hazier', () => {
    for (let i = 1; i < F.RIDGES.length; i++) { expect(F.RIDGES[i].hi).toBeGreaterThan(F.RIDGES[i - 1].hi); expect(F.RIDGES[i].haze).toBeGreaterThan(F.RIDGES[i - 1].haze); }
    const blue = (/** @type {number} */ h) => (h & 0xff) - ((h >> 16) & 0xff);
    expect(blue(F.RIDGES[2].hex)).toBeGreaterThan(blue(F.RIDGES[0].hex));
    const c = new THREE.Color(V.LOOK.stone), hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl, THREE.SRGBColorSpace);
    expect(hsl.l, 'pale').toBeGreaterThan(0.7);
    expect(c.r, 'warm').toBeGreaterThan(c.b);
  });
});
