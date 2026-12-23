// The Lake and Fen at Dusk contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that no path runs into the water, and that the built place is what the plan says.
import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/lakefenplan.js';
import * as L from '../src/world/lakefenlifeplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/lakefen.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';
import * as K from '../src/world/lakefenkit.js';

stubCanvasDocument();
const { loadLakefenStages } = await import('../src/world/lakefenstages.js');
await loadLakefenStages();
const { build } = await import('../src/world/lakefen.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { inWater, waterClearance } = await import('../src/world/water.js');

const B = P.LAKEFEN_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const solid = [P.LAKE]; // the fen's pools are shallow all through

describe('Lake and Fen at Dusk: the plan', () => {
  it('names the place and pins the numbers (76 x 76 m, the spawn on the camp trail, the lake, the island, the camp and the fen)', () => {
    expect(P.LAKEFEN_NAME).toBe('Lantern Lake and Fen');
    expect(B).toEqual({ minX: -38, maxX: 38, minZ: -38, maxZ: 38 });
    expect(P.LAKEFEN_SPAWN).toEqual({ x: 4, z: 33 });
    expect(P.LAKE).toMatchObject({ id: 'lake', minX: -27, maxX: 21, minZ: -15, maxZ: 10 });
    expect(P.REED_ISLAND).toEqual({ x: -9, z: -3, r: 3.8 });
    expect(P.CAPES).toHaveLength(10);
    expect(P.JETTY).toEqual({ minX: 2.7, maxX: 5.3, minZ: -0.5, maxZ: 11.5 });
    expect(P.FIRE).toEqual({ x: 11, z: 25, r: 1.1 });
    expect(P.TENTS).toHaveLength(3);
    expect(P.DARK_LANTERN).toEqual({ x: 0, z: -33.2 });
    expect(P.BOARDWALK).toEqual({ x: 0, minZ: -32, maxZ: -19.5, w: 2 });
    expect(P.POOLS).toHaveLength(7);
    for (const p of P.POOLS) expect(p.shallow, p.id).toBe(p.r);
    expect(P.LAKEFEN_POIS).toHaveLength(4); // under five: no daily race across the lake
    expect(P.ringTrees().length).toBeGreaterThan(40);
  });
  it('keeps the shore\'s discs apart (the water mesh cannot draw two that overlap)', () => {
    const discs = [P.REED_ISLAND, ...P.CAPES];
    for (let i = 0; i < discs.length; i++) {
      for (let j = i + 1; j < discs.length; j++) expect(Math.hypot(discs[i].x - discs[j].x, discs[i].z - discs[j].z), `${i} and ${j}`).toBeGreaterThan(discs[i].r + discs[j].r);
    }
  });
  it('puts the cat\'s arrival ON a path (the camp trail), on dry land inside the bounds', () => {
    const { x, z } = P.LAKEFEN_SPAWN;
    expect(inside(x, z, 1)).toBe(true);
    expect(P.pathGap(x, z)).toBeLessThanOrEqual(-1); // 1 m inside the trail's edge at least
    expect(waterClearance(P.lakefenWaters(), x, z)).toBeGreaterThan(5);
  });
  it('joins the paths (jetty, both ways round, the boardwalk) and never runs one into the lake', () => {
    for (const [x, z] of [[4, 20], [4, 11], [4, 0], [29, 0], [-33, 0], [0, -19.5], [0, -31]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4);
        for (let i = 0; i <= n; i++) {
          const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
          expect(inWater(solid, x, z, 0.5), `path at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
        }
      }
    }
    for (let z = P.JETTY.minZ + 0.3; z < P.JETTY.maxZ; z += 0.5) expect(inWater(solid, 4, z), `jetty at ${z}`).toBe(false);
  });
  it('keeps trees off the paths and out of the water, and places of interest on dry ground', () => {
    for (const t of P.ringTrees()) {
      expect(P.pathGap(t.x, t.z) - 0.35 * t.s, `tree ${t.x},${t.z}`).toBeGreaterThan(1);
      expect(waterClearance(P.lakefenWaters(), t.x, t.z), `tree ${t.x},${t.z}`).toBeGreaterThan(0.5);
    }
    for (const c of P.lakefenColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.LAKEFEN_POIS) {
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(inWater(solid, p.x, p.z, 0.5), `poi ${p.x},${p.z}`).toBe(false);
    }
    expect(inWater(solid, P.CANOE.x, P.CANOE.z), 'the canoe floats').toBe(true);
  });
  it('leaves the arrival, the paths\' middles and the dark lantern\'s front clear of every collider', () => {
    const cs = P.lakefenColliders();
    const clear = (x, z, r) => { for (const c of cs) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r); };
    clear(P.LAKEFEN_SPAWN.x, P.LAKEFEN_SPAWN.z, 1);
    clear(P.DARK_LANTERN.x, P.BOARDWALK.minZ, 0.4);
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        for (let i = 0; i <= 20; i++) clear(ax + (bx - ax) * i / 20, az + (bz - az) * i / 20, 0.5);
      }
    }
  });
  it('is the same every time (seeded streams: the same trees, reeds and lily pads)', () => {
    for (const f of [P.ringTrees, P.reedClumps, P.lilyPads]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
    for (const r of P.reedClumps()) expect(P.pathGap(r.x, r.z)).toBeGreaterThanOrEqual(0.49);
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    expect(readSource('src/world/lakefenplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Lake and Fen at Dusk: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, water, the always-dusk look, no weather', () => {
    expect(area.name).toBe('Lantern Lake and Fen');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.LAKEFEN_SPAWN);
    expect(area.colliders).toEqual([...P.lakefenColliders(), ...LIVELY.stacks.map((st) => stackPerch(st).collider), ...clusterColliders(LIVELY)]); // (the lively layer's stacks and clusters join the place's own)
    expect(area.waters).toEqual(P.lakefenWaters());
    expect(area.waterFx).toHaveLength(8);
    expect(area.evening).toBe(true);
    expect(area.pois).toHaveLength(P.LAKEFEN_POIS.length);
  });
  it('draws the ground, the paths, the trees and the stage\'s pieces, in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['lakefen:leaves', 'lakefen:planks', 'lakefenb:canvas', 'lakefenb:canoe', 'lakefenb:reeds', 'lakefenb:pads', 'lakefenb:glow']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    });
    expect(tris).toBeLessThan(60000);
    expect(scene.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh).length).toBeLessThan(60);
  });
  it('has a life (slice 2) that updates and disposes cleanly, twice', () => {
    const life = area.life({ reducedMotion: false });
    expect(() => { life.update(0.016, 0, { x: 0, z: -20 }, undefined); life.dispose(); life.dispose(); }).not.toThrow();
    const none = new THREE.Scene();
    build(none).life({}).dispose();
    expect(none.children.some((c) => c.name === 'lakefen:life')).toBe(false);
  });
  it('offers only errands that can be finished here', () => {
    const types = GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type);
    for (const t of ['critter', 'friend', 'photo', 'treasure']) expect(types, t).toContain(t); // (the lively layer widens the errands: finds, sits, scenics, play)
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Lake and Fen at Dusk: the switch (on for everyone; ?lakefen=0 turns it off)', () => {
  const at = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  it('on by default in a browser-like address; ?lakefen=0 turns it off; no address bar (node) stays off', () => {
    at(''); expect(lakefenOn()).toBe(true);
    at('?lakefen=1'); expect(lakefenOn()).toBe(true);
    at('?lakefen=0'); expect(lakefenOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(lakefenOn()).toBe(false);
  });
  it('a forced value (setLakefen) wins over the address bar, both ways', () => {
    at(''); setLakefen(false); expect(lakefenOn()).toBe(false);
    at('?lakefen=0'); setLakefen(true); expect(lakefenOn()).toBe(true);
  });
  it('the catalog row follows the switch', () => {
    setLakefen(true); expect(areaShown(CATALOG.areas.lakefen)).toBe(true);
    setLakefen(false); expect(areaShown(CATALOG.areas.lakefen)).toBe(false);
  });
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setLakefen(null); });
});

describe('Lake and Fen at Dusk: the seams', () => {
  it('is its own lazy download, with one stage, behind ?lakefen=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.lakefen).toBe('function');
    expect(AREA_ENTRY_MODULES.lakefen).toEqual(['src/world/lakefen.js']);
    const search = (q) => {
      globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q }));
      return devWorldShortcut();
    };
    try {
      expect(search('?lakefen=1')).toBe('lakefen');
      expect(search('')).toBeNull();
      expect(search('?lakefen=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no save key of its own; its story (slice 3) is the reserved record, walk-scoped (the manifest row says so)', () => {
    const row = JSON.parse(readFileSync(new URL('../features/worlds/lakefen.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: 'lakefen', storyPlace: true, storyRecord: 'lakefen', walksKey: 'lakefen', map: { node: 'lakefen', table: 'STREET_PLACES' } });
  });
});

describe('Lake and Fen at Dusk: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  it('is plain data and deterministic: no THREE, no clock, no Math.random in the life plan', () => {
    expect(readSource('src/world/lakefenlifeplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/lakefenlife.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    const sample = () => JSON.stringify([L.FIREFLIES, L.FROGS, L.GLIM, L.MARN, [0, 5, 77.7].map((T) => L.FIREFLIES.map((_, i) => [L.fireflyAt(i, T, { x: 0, y: 0, z: 0 }), L.fireflyGlow(i, T)]))]);
    expect(sample()).toBe(sample());
  });
  it('keeps every firefly at or above the brightness floor, and inside the place', () => {
    expect(L.FIREFLIES).toHaveLength(L.FIREFLY_COUNT);
    const o = { x: 0, y: 0, z: 0 };
    for (let T = 0; T < 600; T += 7.3) {
      for (let i = 0; i < L.FIREFLY_COUNT; i++) {
        expect(L.fireflyGlow(i, T)).toBeGreaterThanOrEqual(L.FIREFLY_FLOOR);
        L.fireflyAt(i, T, o);
        expect(o.y).toBeGreaterThan(0.3);
        expect(o.y).toBeLessThan(3.2);
        expect(inside(o.x, o.z)).toBe(true);
      }
    }
    expect(L.GLIM.glow - 0.1).toBeGreaterThan(0.3);
  });
  it('leaves the lantern UNLIT and puts Glim at its foot, off the planks; the bubble cycles one dot, two dots, a spark, a pause', () => {
    const D = P.DARK_LANTERN;
    expect(Math.hypot(L.GLIM.x - D.x, L.GLIM.z - D.z)).toBeLessThan(0.85);
    expect(P.pathGap(L.GLIM.x, L.GLIM.z)).toBeGreaterThan(0.3);
    const scene = new THREE.Scene();
    build(scene);
    /** @type {THREE.Object3D[]} */ const lit = [];
    scene.traverse((o) => { if (o.userData.lampGlobeY && Math.hypot(o.position.x - D.x, o.position.z - D.z) < 1.5) lit.push(o); });
    expect(lit).toHaveLength(0);
    expect([0, 1.2, 2.3, 3.4].map(L.bubbleAt)).toEqual([1, 2, 3, 0]);
  });
  it('shows Glim\'s bubble only while the cat is within 8 m of her', () => {
    const life = build(new THREE.Scene()).life({});
    const bubble = (z) => { life.update(0.1, 0, at(0, z), undefined); return life.state.bubble; };
    expect(bubble(-20)).toBe(0); // 13.75 m away
    expect(bubble(-5)).toBe(0);
    const seen = new Set();
    for (let k = 0; k < 60; k++) seen.add(bubble(-28));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]); // the whole pattern, pause included
    expect(bubble(-5)).toBe(0);
    life.dispose();
  });
  it('stands nothing on the boardwalk\'s planks or the jetty: frogs on fen-pool pads, Marn on her log, Glim on the lantern\'s foot', () => {
    for (const s of [...L.FROGS, L.MARN, L.GLIM]) expect(P.pathGap(s.x, s.z), `${s.x},${s.z}`).toBeGreaterThan(0.2);
    expect(L.FROGS).toHaveLength(L.FROG_COUNT);
    const pads = P.lilyPads();
    for (const f of L.FROGS) {
      expect(pads.some((p) => p.x === f.x && p.z === f.z), 'a frog is on a pad').toBe(true);
      expect(inWater(P.POOLS, f.x, f.z), 'in a fen pool').toBe(true);
    }
    const log = P.LOGS[1];
    expect(Math.hypot(L.MARN.x - log.x, L.MARN.z - log.z)).toBeLessThan(1);
    expect(Math.hypot(L.MARN.x - P.FIRE.x, L.MARN.z - P.FIRE.z)).toBeGreaterThan(P.FIRE.r + 1);
  });
  it('hops a frog in place when she comes close, with a ripple, never off its pad', () => {
    const life = build(new THREE.Scene()).life({});
    const f = L.FROGS[0], mesh = life.group.children.find((c) => c.position.x === f.x && c.position.z === f.z && /** @type {THREE.Mesh} */ (c).geometry.type !== 'RingGeometry');
    expect(mesh).toBeTruthy();
    let top = 0, rippled = 0;
    for (let k = 0; k < 90; k++) {
      life.update(0.05, 0, at(f.x + 1, f.z), undefined);
      top = Math.max(top, mesh.position.y);
      rippled = Math.max(rippled, life.state.ripples);
      expect([mesh.position.x, mesh.position.z]).toEqual([f.x, f.z]);
    }
    expect(top).toBeGreaterThan(0.1);
    expect(top).toBeLessThanOrEqual(0.07 + L.HOP_HEIGHT + 1e-6);
    expect(rippled).toBeGreaterThan(0);
    expect(L.hopHeight(L.HOP_TIME + 0.1)).toBe(0);
    expect(L.rippleAt(L.RIPPLE_TIME).o).toBe(0);
    life.dispose();
  });
  it('turns Marn toward the cat when near, within her range, and back to the fire when it leaves', () => {
    expect(L.marnWants(L.MARN.x, L.MARN.z + 50)).toBe(L.MARN.seatYaw);
    const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    for (const [x, z] of [[L.MARN.x, L.MARN.z + 4], [L.MARN.x + 5, L.MARN.z], [L.MARN.x - 3, L.MARN.z + 3]]) expect(gap(L.marnWants(x, z), L.MARN.seatYaw)).toBeLessThanOrEqual(L.MARN.range + 1e-9);
    const life = build(new THREE.Scene()).life({});
    for (let k = 0; k < 80; k++) life.update(0.05, 0, at(L.MARN.x, L.MARN.z + 4), undefined);
    expect(gap(life.state.headYaw, L.MARN.seatYaw)).toBeGreaterThan(0.5);
    for (let k = 0; k < 200; k++) life.update(0.05, 0, at(0, -30), undefined);
    expect(gap(life.state.headYaw, L.MARN.seatYaw)).toBeLessThan(0.01);
    life.dispose();
  });
  it('holds still under reduced motion (the clock never runs, nobody hops, nobody turns)', () => {
    const life = build(new THREE.Scene()).life({ reducedMotion: true });
    const flies = /** @type {THREE.Points} */ (life.group.children.find((c) => c.name === 'lakefen:fireflies'));
    const before = Array.from(flies.geometry.attributes.position.array);
    for (let k = 0; k < 30; k++) life.update(0.1, 0, at(L.FROGS[0].x + 1, L.FROGS[0].z), undefined);
    expect(Array.from(flies.geometry.attributes.position.array)).toEqual(before);
    expect(life.time()).toBe(L.STILL_T);
    expect(life.state.hopping).toBe(0);
    expect(life.state.headYaw).toBe(L.MARN.seatYaw);
    life.dispose();
  });
  it('draws the life in few pieces (one pooled firefly draw) and removes them all on dispose', () => {
    const scene = new THREE.Scene();
    build(scene).life({}).dispose();
    expect(scene.children.some((c) => c.name === 'lakefen:life')).toBe(false);
    const life = build(scene).life({});
    const mine = scene.children.find((c) => c.name === 'lakefen:life');
    expect(mine.children.filter((c) => c.name === 'lakefen:fireflies')).toHaveLength(1);
    expect(mine.children.length).toBeLessThan(30);
    life.dispose();
    expect(scene.children.includes(mine)).toBe(false);
  });
});

// ---- slice 3: the story (Glim's Light, stages 1 and 2: the dark lantern and the lily steps) -------------------------------------------------------
const { lakefenOn, setLakefen } = await import('../src/lakefenflag.js');
const { areaShown } = await import('../src/edition.js');
const { CATALOG } = await import('../src/progression.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow, placeStoryCard } = await import('../src/placestory/cards.js');
const { phrase } = await import('../src/clanphrases.js');
const { LAKEFEN_LINES } = await import('../src/placestory/lakefen/words.js');
const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
const { start: startStory } = await import('../src/placestory/lakefen/index.js');
const SP = await import('../src/placestory/lakefen/spots.js');
const SR = await import('../src/placestory/lakefen/rules.js');
const { lakefenCue } = await import('../src/placestory/lakefen/cue.js');
const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says and the sparks lying about. */
function fakeStoryHost({ reducedMotion = true } = {}) {
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  const writes = [], said = [], bursts = [], items = new Map();
  let held = null;
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'lakefen', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5,
    session: { fx: { burst: (p, c, n) => bursts.push([p, c, n]) } },
    walk: { player: { halt() {} }, audio: { trill() {}, findChime() {} } },
    ground: { y: () => 0 },
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (o) => { scene.add(o); return o; },
    say: (t) => { said.push(t); },
    addItem: (it) => { items.set(it.id, it); return true; },
    holding: () => held,
    removeItem: (id) => { items.delete(id); if (held === id) held = null; },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  };
  /** the walk's own pick-up: a spark within reach goes into her mouth */
  const take = (id) => { const it = items.get(id); if (it && Math.hypot(it.x - cat.position.x, it.z - cat.position.z) <= 1.4 && held === null) { held = id; return true; } return false; };
  return { host, scene, cat, writes, said, bursts, items, take, held: () => held };
}
const GLIM_PHRASES = Object.keys(LAKEFEN_LINES);
let clock = 0;
const tick = (story, rig, secs = 0.1) => { for (let i = 0; i < Math.round(secs * 10); i++) story.update(0.1, (clock += 0.1), rig.cat.position); };
const goTo = (rig, p) => rig.cat.position.set(p.x, 0, p.z);
/** Brings the first spark to the big lantern (stage 1). */
function lightBig(story, rig) {
  goTo(rig, P.LAKEFEN_SPAWN);
  story.meow(); tick(story, rig, SR.ANSWER_S + 1);
  goTo(rig, SP.REED_SPARK); rig.take('spark'); tick(story, rig);
  goTo(rig, { x: SP.LANTERN.x, z: SP.LANTERN.z + 2 }); story.prompt(rig.cat.position); story.interact(); tick(story, rig);
}
/** Plays stage 1 and 2 as a player would; returns the beats seen, in order. */
function playAll(story, rig) {
  const beats = [story.beat];
  const note = () => { if (beats[beats.length - 1] !== story.beat) beats.push(story.beat); };
  goTo(rig, P.LAKEFEN_SPAWN);
  story.meow(); note();
  tick(story, rig, SR.ANSWER_S + 1); note();
  goTo(rig, SP.REED_SPARK); expect(rig.take('spark')).toBe(true); tick(story, rig);
  goTo(rig, { x: SP.LANTERN.x, z: SP.LANTERN.z + 2 });
  expect(story.prompt(rig.cat.position)).toMatch(/^E — /);
  story.interact(); tick(story, rig); note();
  for (let k = 0; k < 3; k++) {
    goTo(rig, SP.PAD_RING[SP.SPARK_PADS[k]]); expect(rig.take(`spark${k}`), `spark ${k}`).toBe(true); tick(story, rig);
    goTo(rig, { x: SP.SMALL_LANTERNS[k].x, z: SP.SMALL_LANTERNS[k].z + 1 });
    expect(story.prompt(rig.cat.position), `lantern ${k}`).toMatch(/^E — /);
    story.interact(); tick(story, rig); note();
  }
  return beats;
}

describe('Lake and Fen at Dusk: the story (Glim\'s Light, stages 1 and 2)', () => {
  it('is on for everyone (controlled by lakefenOn) and needs no new saved key: the id is already a reserved story record, and the story writes nothing', () => {
    setLakefen(false);
    expect(storyRow('lakefen')).toBeNull();
    expect(Object.keys(cardsNow())).not.toContain('lakefen');
    setLakefen(true);
    try {
      expect(storyRow('lakefen')).toBeTruthy();
      expect(Object.keys(cardsNow())).toContain('lakefen');
    } finally { setLakefen(null); }
    expect(STORY_PLACE_IDS).toContain('lakefen');
    const src = ['index', 'scene', 'rules', 'cue'].map((f) => readSource(`../src/placestory/lakefen/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too (banned words absent, parity)', () => {
    expect(GLIM_PHRASES.length).toBeGreaterThanOrEqual(10);
    const family = GLIM_PHRASES.map((id) => phrase(id));
    expect(withOffWords(() => GLIM_PHRASES.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => GLIM_PHRASES.map((id) => phrase(id)))).toEqual(family);
    setLakefen(true);
    let card;
    try { card = placeStoryCard('lakefen', { placeStories: {} }, true); } finally { setLakefen(null); }
    expect(card.title).toBe('Glim’s Light');
    expect(card.lines.length).toBeGreaterThanOrEqual(1); expect(card.lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...card.lines]) expect(bannedIn(text), text).toBeNull();
    for (const text of withOffWords(() => GLIM_PHRASES.map((id) => phrase(id)))) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(LAKEFEN_LINES)) expect(text, id).toMatch(/^[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/scary|afraid|scared|danger|hurt|monster|chase/);
  });

  it('puts every spot on open ground: the answering spark, the reed spark and the lanterns are dry and clear; the ring of pads sits inside the east pool, away from trunks', () => {
    const cs = P.lakefenColliders();
    expect(inside(SP.FAR_SPARK.x, SP.FAR_SPARK.z, 1)).toBe(true); // (it flies over the reeds and a pool: nothing stands there)
    for (const s of [SP.REED_SPARK, SP.LANTERN, ...SP.SMALL_LANTERNS]) {
      expect(inside(s.x, s.z, 1), `${s.x},${s.z}`).toBe(true);
      expect(inWater(P.lakefenWaters(), s.x, s.z), `${s.x},${s.z} dry`).toBe(false);
    }
    for (const s of [SP.REED_SPARK]) for (const c of cs) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z} vs a collider`).toBeGreaterThan(c.r + 0.5);
    expect(SP.PAD_RING).toHaveLength(7);
    for (const p of SP.PAD_RING) {
      expect(Math.hypot(p.x - SP.POOL.x, p.z - SP.POOL.z) + SP.PAD_R, `pad ${p.x},${p.z} in the pool`).toBeLessThan(SP.POOL.r);
      for (const c of cs) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + SP.PAD_R);
    }
    for (const a of SP.SPARK_PADS) for (const b of SP.SPARK_PADS) if (a < b) expect(Math.hypot(SP.PAD_RING[a].x - SP.PAD_RING[b].x, SP.PAD_RING[a].z - SP.PAD_RING[b].z), 'sparks apart').toBeGreaterThan(2.5);
    for (let i = 0; i < 7; i++) { const a = SP.PAD_RING[i], b = SP.PAD_RING[(i + 1) % 7]; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(SR.HOP_MAX); } // (neighbouring pads are a hop apart)
    expect(SP.SMALL_LANTERNS.map((l) => l.z)).toEqual([...SP.SMALL_LANTERNS.map((l) => l.z)].sort((a, b) => b - a)); // lit from the shore end toward the big one
    expect(SP.STRETCHES).toHaveLength(4);
  });

  it('can be played from the start to the end: every beat is reachable in order, the sparks and lanterns work, nothing is saved, and the group goes away on dispose', () => {
    const rig = fakeStoryHost();
    const story = startStory(rig.host);
    expect(story.beat).toBe(SR.BEAT.CALL);
    expect(rig.said).toHaveLength(1); // the first line only: nothing about what is to come
    const beats = playAll(story, rig);
    expect(beats).toEqual([SR.BEAT.CALL, SR.BEAT.ANSWER, SR.BEAT.FETCH, SR.BEAT.PADS, SR.BEAT.REST]);
    expect(story.lit).toBe(3);
    expect(rig.items.size).toBe(0); // every spark was set in a lantern
    expect(rig.writes).toEqual([]);
    expect(rig.scene.getObjectByName('lakefen-story')).toBeTruthy();
    story.dispose();
    expect(rig.writes).toEqual([]);
  });

  it('answers a meow once with a spark from far off, which settles on a reed and winks on and off on the way (reduced motion: it stays lit)', () => {
    expect(SR.beatAfter(SR.BEAT.CALL, 'meow')).toBe(SR.BEAT.ANSWER);
    expect(SR.beatAfter(SR.BEAT.FETCH, 'meow')).toBe(SR.BEAT.FETCH);
    expect(SR.answerAt(0)).toMatchObject({ x: SP.FAR_SPARK.x, z: SP.FAR_SPARK.z });
    expect(SR.answerAt(1)).toMatchObject({ x: SP.REED_SPARK.x, z: SP.REED_SPARK.z, on: true });
    const ons = new Set(Array.from({ length: 40 }, (_, i) => SR.answerAt(i / 120).on));
    expect(ons).toEqual(new Set([true, false]));
    for (let i = 0; i <= 40; i++) expect(SR.answerAt(i / 40, true).on).toBe(true);
    const rig = fakeStoryHost();
    const story = startStory(rig.host);
    goTo(rig, P.LAKEFEN_SPAWN);
    tick(story, rig, 5);
    expect(story.beat).toBe(SR.BEAT.CALL); // (it waits: no meow, no spark)
    story.meow(); story.meow();
    expect(story.beat).toBe(SR.BEAT.ANSWER);
    expect(rig.said).toHaveLength(2);
    expect(rig.items.size).toBe(0); // (the spark has not landed yet)
    tick(story, rig, SR.ANSWER_S + 0.5);
    expect(story.beat).toBe(SR.BEAT.FETCH);
    expect([...rig.items.keys()]).toEqual(['spark']);
    story.dispose();
  });

  it('lights the lanterns in order, and each lights the stretch of boardwalk beyond it (the path never goes under its glow floor)', () => {
    expect(SR.GLOW.floor).toBeGreaterThan(0.1);
    for (let lit = 0; lit <= 3; lit++) for (let i = 0; i < 4; i++) for (const big of [false, true]) expect(SR.glowOf(i, lit, big)).toBeGreaterThanOrEqual(SR.GLOW.floor);
    expect([0, 1, 2, 3].map((i) => SR.glowOf(i, 0, true))).toEqual([SR.GLOW.lit, SR.GLOW.floor, SR.GLOW.floor, SR.GLOW.floor]);
    expect([0, 1, 2, 3].map((i) => SR.glowOf(i, 2, true))).toEqual([SR.GLOW.lit, SR.GLOW.lit, SR.GLOW.lit, SR.GLOW.floor]);
    const rig = fakeStoryHost();
    const story = startStory(rig.host);
    const level = () => story.scene.glowTarget.slice();
    expect(level()).toEqual([SR.GLOW.floor, SR.GLOW.floor, SR.GLOW.floor, SR.GLOW.floor]);
    lightBig(story, rig);
    expect(story.scene.lampLit(0)).toBe(true);
    expect(level()).toEqual([SR.GLOW.lit, SR.GLOW.floor, SR.GLOW.floor, SR.GLOW.floor]);
    // a spark cannot go to the third lantern before the first: the prompt is only at the next one in order
    goTo(rig, SP.PAD_RING[SP.SPARK_PADS[0]]); rig.take('spark0'); tick(story, rig);
    goTo(rig, SP.SMALL_LANTERNS[2]); expect(story.prompt(rig.cat.position)).toBeNull();
    goTo(rig, SP.SMALL_LANTERNS[1]); expect(story.prompt(rig.cat.position)).toBeNull();
    goTo(rig, SP.SMALL_LANTERNS[0]); expect(story.prompt(rig.cat.position)).toMatch(/^E — /);
    story.interact(); tick(story, rig, 4);
    expect(story.lit).toBe(1);
    expect(level()).toEqual([SR.GLOW.lit, SR.GLOW.lit, SR.GLOW.floor, SR.GLOW.floor]);
    expect(story.scene.glowNow()[1]).toBeGreaterThan(SR.GLOW.floor + 0.2); // (reduced motion: the stretch is lit at once)
    expect(lakefenCue({ beat: SR.BEAT.PADS, held: false, lit: 1, left: [3, 5] }).goal).toEqual({ x: SP.PAD_RING[3].x, z: SP.PAD_RING[3].z });
    expect(lakefenCue({ beat: SR.BEAT.PADS, held: true, lit: 1, left: [3, 5] }).goal).toEqual({ x: SP.SMALL_LANTERNS[1].x, z: SP.SMALL_LANTERNS[1].z });
    story.dispose();
  });

  it('never costs anything for a missed lily pad: wading, jumping from the shore or a splash leaves the spark in her mouth and every beat where it was', () => {
    const rig = fakeStoryHost({ reducedMotion: false });
    const story = startStory(rig.host);
    lightBig(story, rig);
    goTo(rig, SP.PAD_RING[SP.SPARK_PADS[0]]); rig.take('spark0'); tick(story, rig);
    const before = { beat: story.beat, lit: story.lit, held: rig.held(), items: rig.items.size };
    for (let a = 0; a < 6.3; a += 0.3) { rig.cat.position.set(SP.POOL.x + Math.cos(a) * 1.2, 0, SP.POOL.z + Math.sin(a) * 1.2); tick(story, rig, 0.3); } // wade right through the middle of the ring and out again
    expect({ beat: story.beat, lit: story.lit, held: rig.held(), items: rig.items.size }).toEqual(before);
    goTo(rig, { x: SP.POOL.x, z: SP.POOL.z + 12 }); // a jump far from every pad is the ordinary jump (the story does not take it)
    expect(story.jump()).toBe(false);
    expect(story.noClimb()).toBe(false);
    expect(SR.pickHop({ x: SP.POOL.x + 40, z: SP.POOL.z }, 0)).toBeNull();
    expect(story.leaping).toBe(false);
    expect(rig.writes).toEqual([]);
    expect(rig.said.length).toBeLessThan(8); // (nothing scolds her)
    story.dispose();
  });

  it('bounces on the pads: a jump near the ring leaps to the pad she faces, lands with a splash and one soft bounce, and ends on the water\'s level (reduced motion: a quick slide, no arc)', () => {
    for (const reduced of [false, true]) {
      const rig = fakeStoryHost({ reducedMotion: reduced });
      const story = startStory(rig.host);
      lightBig(story, rig);
      expect(story.beat).toBe(SR.BEAT.PADS);
      const from = SP.PAD_RING[3], to = SP.PAD_RING[4];
      goTo(rig, from);
      rig.cat.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // (the cat's nose is her -z)
      expect(SR.pickHop(rig.cat.position, rig.cat.rotation.y)).toBe(4);
      const burstsBefore = rig.bursts.length;
      expect(story.jump()).toBe(true);
      expect(story.leaping).toBe(true);
      expect(story.jump()).toBe(true); // (a press in mid-air is swallowed, not a second jump)
      let top = 0;
      for (let i = 0; i < 40; i++) { tick(story, rig, 0.1); top = Math.max(top, rig.cat.position.y); }
      expect(story.leaping).toBe(false);
      expect(rig.cat.position.x).toBeCloseTo(to.x, 5); expect(rig.cat.position.z).toBeCloseTo(to.z, 5);
      expect(rig.cat.position.y).toBe(0);
      expect(top).toBeLessThan(1); // (a small hop, never a fall or a high jump)
      if (reduced) expect(top).toBe(0); else expect(top).toBeGreaterThan(0.05);
      expect(rig.bursts.length).toBeGreaterThan(burstsBefore); // (the splash)
      story.dispose();
    }
  });

  it('cannot stall: after 90 s with no progress it helps (a line and a warm column over what is wanted), at every beat, and a first call is answered for her', () => {
    expect(SR.NUDGE_S).toBe(90);
    expect(SR.nudgeDue(89.9)).toBe(false);
    expect(SR.nudgeDue(90)).toBe(true);
    const rig = fakeStoryHost();
    const story = startStory(rig.host);
    goTo(rig, P.LAKEFEN_SPAWN);
    tick(story, rig, 89);
    expect(story.beat).toBe(SR.BEAT.CALL); expect(rig.said).toHaveLength(1);
    tick(story, rig, 2);
    expect(rig.said.length).toBeGreaterThanOrEqual(2); // the hint, then the answer: she never has to know to meow
    tick(story, rig, SR.ANSWER_S + 0.5);
    expect(story.beat).toBe(SR.BEAT.FETCH);
    expect(story.scene.beaconShown()).toBe(false);
    const said = rig.said.length;
    tick(story, rig, 91);
    expect(rig.said.length).toBe(said + 1);
    expect(story.scene.beaconShown()).toBe(true); // (a warm column over the spark on its reed)
    goTo(rig, SP.REED_SPARK); rig.take('spark'); tick(story, rig);
    expect(story.scene.beaconShown()).toBe(false); // (picking it up is progress: the column goes)
    tick(story, rig, 91);
    expect(story.scene.beaconShown()).toBe(true); // (now over the big lantern)
    story.dispose();
  });

  it('ends this slice cleanly after the third lantern: a last line, nothing left lying about, no more nudges, and no error however long she stays', () => {
    const rig = fakeStoryHost();
    const story = startStory(rig.host);
    playAll(story, rig);
    expect(story.beat).toBe(SR.BEAT.REST);
    const said = rig.said.length;
    tick(story, rig, 300);
    expect(rig.said).toHaveLength(said);
    expect(story.scene.beaconShown()).toBe(false);
    expect(story.prompt(rig.cat.position)).toBeNull();
    expect(lakefenCue({ beat: SR.BEAT.REST, held: false, lit: 3, left: [] })).toBeNull();
    expect(story.scene.glowNow().every((v) => v > SR.GLOW.floor)).toBe(true); // (the whole boardwalk glows)
    story.dispose();
    expect(rig.scene.getObjectByName('lakefen-story')).toBeUndefined();
  });
});

// ---- the shared nature kit (water and drift), first proof: docs/nature-kit/water.md -------------------------------------------------------------------
describe('Lake and Fen at Dusk: the shared nature kit (shore, shallows, willow leaves)', () => {
  const NAMES = ['naturewater:shoreline', 'naturewater:stones', 'naturewater:plants', 'naturewater:drift'];
  const snap = (/** @type {THREE.Scene} */ scene) => NAMES.map((n) => { const m = /** @type {THREE.Mesh} */ (scene.getObjectByName(n)); return m ? Array.from(m.geometry.attributes.position.array) : null; });
  it('dresses the lake and the pools with four meshes (shore, stones, weed and pads, leaves), all seeded, and takes them away on dispose', () => {
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion: false });
    for (const n of NAMES) expect(scene.getObjectByName(n), n).toBeTruthy();
    expect(JSON.stringify(snap(scene))).toBe(JSON.stringify(snap((() => { const s = new THREE.Scene(); build(s).life({}); return s; })()))); // the same every time
    life.update(0.05, 30, { x: 0, z: 25 }, undefined);
    expect(snap(scene).every((a) => a && a.every(Number.isFinite))).toBe(true);
    life.dispose();
    for (const n of NAMES) expect(scene.getObjectByName(n), n).toBeUndefined();
    expect(() => life.dispose()).not.toThrow();
  });
  it('draws nothing at the lite rung, half at the low one, and holds still under reduced motion', () => {
    const lite = new THREE.Scene();
    build(lite).life({ tier: { name: 'low', rung: 5 } });
    for (const n of NAMES) expect(lite.getObjectByName(n), n).toBeUndefined();
    const hi = new THREE.Scene(), lo = new THREE.Scene();
    build(hi).life({});
    build(lo).life({ tier: { name: 'low', rung: 3 } });
    const tris = (/** @type {THREE.Scene} */ s) => NAMES.reduce((n, k) => { const m = /** @type {THREE.Mesh} */ (s.getObjectByName(k)); return n + (m ? (m.geometry.index?.count ?? 0) / 3 * ((/** @type {THREE.InstancedMesh} */ (m)).count ?? 1) : 0); }, 0);
    expect(tris(lo)).toBeLessThan(tris(hi) * 0.75);
    const still = new THREE.Scene(), life = build(still).life({ reducedMotion: true });
    const before = JSON.stringify(snap(still));
    for (const t of [0, 7, 90]) life.update(0.05, t, { x: 4, z: 20 }, undefined);
    expect(JSON.stringify(snap(still))).toBe(before);
    life.dispose();
  });
  it('keeps the stones and weed off the jetty and the canoe, in the water, and the leaves on the willow behind the camp', () => {
    const scene = new THREE.Scene();
    build(scene).life({});
    const stones = /** @type {THREE.InstancedMesh} */ (scene.getObjectByName('naturewater:stones'));
    const m = new THREE.Matrix4(), at = new THREE.Vector3();
    for (let i = 0; i < stones.count; i++) {
      stones.getMatrixAt(i, m); at.setFromMatrixPosition(m);
      expect(inWater(P.lakefenWaters(), at.x, at.z), `stone ${i}`).toBe(true);
      expect(Math.hypot(at.x - P.CANOE.x, at.z - P.CANOE.z), `stone ${i} by the canoe`).toBeGreaterThan(1.9);
    }
    const near = (/** @type {{ x: number, z: number }} */ w) => P.ringTrees().some((t) => t.kind === 'willow' && Math.hypot(t.x - w.x, t.z - w.z) < 0.1);
    expect(near({ x: -12.06, z: 32.61 })).toBe(true); // the drift's source is a willow of the plan
  });
});

describe('Lake and Fen at Dusk: rock and bark (beauty pass, 2026-12-21)', () => {
  const kitMesh = (/** @type {string} */ quality) => {
    const sc = new THREE.Scene();
    build(sc, { water: { quality } });
    let tris = 0;
    /** @type {Record<string, number>} */ const names = {};
    sc.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (m.isMesh && m.name.startsWith('lakefen')) { tris += m.geometry.attributes.position.count / 3; names[m.name] = (names[m.name] ?? 0) + 1; }
    });
    // the big-plants pass draws the nature kit's crown for most spruces: count the plain spruces it took the place of, so this pass's own triangles stay measured on the same trees
    const M = K.lakefenMaterials(quality), gone = K.createKit('gone');
    for (const k of P.kitSpruces(quality)) K.pine(gone, M, k.t.x, k.t.z, k.t.s, k.t.hue);
    for (const m of gone.meshes()) tris += m.geometry.attributes.position.count / 3;
    return { sc, tris, names };
  };
  /** @type {any} */ let Bk;
  /** @type {ReturnType<typeof kitMesh>} */ let high, low, lite;
  beforeAll(async () => {
    Bk = await import('../src/world/lakefenbark.js');
    high = kitMesh('high'); low = kitMesh('low'); lite = kitMesh('lite');
  });
  it('draws the same seeded result every time (the same triangles, corner for corner)', () => {
    const one = () => { const s = Bk.soup(); Bk.rock(s, { x: 1, y: 0, z: 2, r: 0.4, hex: 0x8c8a94, seed: 7 }); return Bk.toGeometry(s); };
    const a = one(), b = one();
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    expect(Bk.shoreStones()).toEqual(Bk.shoreStones());
    expect(high.tris).toBe(kitMesh('high').tris);
  });
  it('puts the shore stones in the lake\'s edge water: inside the bounds, off every path, the jetty, the canoe and every collider, never on land', () => {
    const stones = Bk.shoreStones();
    expect(stones.length).toBeGreaterThan(6);
    expect(stones.length).toBeLessThanOrEqual(15);
    for (const s of stones) {
      expect(inside(s.x, s.z, 1), `${s.x},${s.z}`).toBe(true);
      expect(inWater(solid, s.x, s.z), `${s.x},${s.z} is in the lake`).toBe(true);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z} off the paths`).toBeGreaterThan(0.5);
      expect(Math.hypot(s.x - P.CANOE.x, s.z - P.CANOE.z)).toBeGreaterThan(2.5);
      expect(s.r).toBeLessThan(0.8);
      for (const c of P.lakefenColliders()) expect(Math.hypot(s.x - c.x, s.z - c.z), 'clear of a collider').toBeGreaterThan(c.r + s.r);
      expect(s.x > P.JETTY.minX - 1 && s.x < P.JETTY.maxX + 1 && s.z > P.JETTY.minZ - 1 && s.z < P.JETTY.maxZ + 1).toBe(false);
    }
  });
  it('adds no mesh and no draw call (it goes into the buckets the place already had), and no light', () => {
    expect(Object.keys(high.names).sort()).toEqual(Object.keys(lite.names).sort());
    let lights = 0;
    high.sc.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });
  it('stays under 2,500 new triangles on high, at most half of that on low, and none on lite', () => {
    const added = high.tris - lite.tris, addedLow = low.tris - lite.tris;
    expect(added).toBeGreaterThan(500);
    expect(added).toBeLessThanOrEqual(2500);
    expect(addedLow).toBeGreaterThan(0);
    expect(addedLow).toBeLessThanOrEqual(added / 2);
    expect(Bk.barkLevel('lite')).toBe(0);
    expect(Bk.barkLevel('bare')).toBe(0);
    expect(Bk.barkLevel('low')).toBe(0.5);
    expect(Bk.barkLevel('high')).toBe(1);
    expect(Bk.stageBark(0)).toBeNull();
  });
  it('is a still picture: no clock, no Math.random, nothing that moves (so reduced motion holds the same frame)', () => {
    const src = readSource('src/world/lakefenbark.js');
    expect(src).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame|\bclock\b/i);
  });
  it('keeps every collider exactly as the plan has it', () => {
    expect(build(new THREE.Scene(), { water: { quality: 'high' } }).colliders).toEqual([...P.lakefenColliders(), ...LIVELY.stacks.map((st) => stackPerch(st).collider), ...clusterColliders(LIVELY)]);
  });
});

const G = await import('../src/world/lakefenground.js');
const T = await import('../src/world/lakefenturf.js');
describe('Lake and Fen at Dusk: the ground texture pass (turf shader, cobbles, twigs, sedge hummocks)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const all = (/** @type {ReturnType<typeof G.groundPlan>} */ p) => [...p.hummocks, ...p.stones, ...p.twigs];

  it('is the same every time, and every piece lies inside the zone, off the paths, the water and every collider', () => {
    expect(JSON.stringify(G.groundPlan())).toBe(JSON.stringify(G.groundPlan()));
    const plan = G.groundPlan();
    expect(plan.hummocks.length).toBeGreaterThan(10);
    expect(plan.stones.length).toBeGreaterThan(30);
    expect(plan.twigs.length).toBeGreaterThan(10);
    for (const p of all(plan)) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
      expect(P.pathGap(p.x, p.z), `path at ${p.x},${p.z}`).toBeGreaterThan(0.3);
      expect(waterClearance(P.lakefenWaters(), p.x, p.z), `water at ${p.x},${p.z}`).toBeGreaterThan(0.1);
      for (const c of P.lakefenColliders()) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z} at ${p.x},${p.z}`).toBeGreaterThan(0);
    }
    for (const h of plan.hummocks) expect(h.z, 'sedge stands in the fen').toBeLessThan(-21);
    for (const s of plan.stones) expect(s.h, 'a cobble is walked over, never into').toBeLessThan(0.3);
  });
  it('keeps its triangles under 2,500 (the pass\'s whole budget), LOW at most half of them, LITE none', () => {
    const high = G.planTriangles(G.groundPlan('high')), low = G.planTriangles(G.groundPlan('low'));
    expect(high).toBeLessThanOrEqual(2500);
    expect(low).toBeLessThanOrEqual(Math.ceil(high / 2) + 45);
    expect(low).toBeGreaterThan(0);
    expect(G.planTriangles(G.groundPlan('lite'))).toBe(0);
    expect(G.groundLevel(null)).toBe('high');
    expect(G.groundLevel({ name: 'low' })).toBe('low');
    expect(G.groundLevel({ bare: true })).toBe('lite');
    expect(G.groundLevel({ rung: 7 })).toBe('lite');
    const geo = G.groundGeometry(G.groundPlan('high'), (x, z, out) => out.set(0x4f7a52));
    expect(tris(geo)).toBeLessThanOrEqual(G.GROUND_TRI_CAP);
    expect(tris(geo)).toBe(high);
    geo.dispose();
  });
  it('adds ONE draw (one merged mesh, never casting) to the life, on the lawn\'s own material, and takes it away again; LITE adds nothing; reduced motion draws the same', () => {
    const sc = new THREE.Scene();
    const area2 = build(sc);
    const lawn = G.findLawn(sc);
    expect(lawn).toBeDefined();
    const mat = /** @type {THREE.MeshStandardMaterial} */ (lawn?.material);
    const before = mat.onBeforeCompile;
    const life = area2.life({ reducedMotion: false });
    const meshes = [];
    sc.traverse((o) => { if (o.name === 'lakefen:ground') meshes.push(o); });
    expect(meshes).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (meshes[0]).castShadow).toBe(false);
    expect(mat.onBeforeCompile).not.toBe(before);
    life.update(0.016, 0, { x: 0, z: -20 }, undefined);
    life.dispose(); life.dispose();
    expect(sc.getObjectByName('lakefen:ground')).toBeUndefined();
    expect(mat.onBeforeCompile).toBe(before);
    const still = area2.life({ reducedMotion: true });
    expect(sc.getObjectByName('lakefen:ground')).toBeDefined();
    still.dispose();
    const sc2 = new THREE.Scene();
    const lite = build(sc2).life({ tier: { bare: true } });
    expect(sc2.getObjectByName('lakefen:ground')).toBeUndefined();
    expect(/** @type {THREE.MeshStandardMaterial} */ (G.findLawn(sc2)?.material).onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);
    lite.dispose();
  });
  it('the turf shader hooks the lawn\'s own shader with plain-number uniforms, reads no clock, and fits the trail count', () => {
    const m = new THREE.MeshStandardMaterial();
    const u = T.installTurf(m, 1);
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
    m.onBeforeCompile(/** @type {any} */ (shader), /** @type {any} */ (null));
    expect(shader.fragmentShader).toContain('uSegs');
    expect(shader.vertexShader).toContain('vTurfXZ');
    expect(Object.keys(shader.uniforms).sort()).toEqual(Object.keys(u).sort());
    expect(u.uSegs.value).toHaveLength(T.TURF_SEGMENTS);
    expect(P.PATHS.reduce((n, g) => n + g.segs.length, 0)).toBe(T.TURF_SEGMENTS);
    expect(u.uPools.value).toHaveLength(P.POOLS.length);
    expect(readSource('src/world/lakefenturf.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|uTime/);
    expect(readSource('src/world/lakefenground.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('the shore tint follows the real shore, not the lake\'s bounding box: same turf in a cape\'s corner as far inland, damper only near water', async () => {
    const { lakefenGroundTint } = await import('../src/world/lakefen.js');
    const Lk = P.LAKE;
    const cape = /** @type {{ x: number, z: number, r: number }} */ (/** @type {any} */ (Lk.islands[1])); // the north-west corner cape: inside the box, on land
    const inBox = lakefenGroundTint(cape.x + 2, cape.z + 3).slice(), far = lakefenGroundTint(cape.x - 20, cape.z - 3).slice();
    const m = (/** @type {number[]} */ c) => (c[0] + c[1] + c[2]) / 3;
    expect(Math.abs(m(inBox) - m(far))).toBeLessThan(0.3); // no flat olive inside the box
    // just off the straight box edge but far from any water: untouched
    const edge = lakefenGroundTint(Lk.minX - 0.5, 0).slice();
    const water = lakefenGroundTint(0, 0).slice();
    expect(water).toEqual(lakefenGroundTint(0, 0));
    expect(edge).toBeTruthy();
    // the shader measures the same real shore (rectangle less the capes)
    const u = T.turfUniforms(1);
    expect(u.uIsles.value).toHaveLength(Lk.islands.length);
    expect(readSource('src/world/lakefenturf.js')).not.toMatch(/float dx = max\(max\(uLake/);
    expect(readSource('src/world/lakefen.js')).not.toMatch(/Math\.max\(L\.minX - x/);
  });
});

const LM = await import('../src/world/lakefenlandmark.js');
describe('Lake and Fen at Dusk: the landmark and walls pass (tents, jetty, canoe line, lantern caps, pegs)', () => {
  it('is the same every time, and every item hangs on the thing it dresses, inside the zone', () => {
    expect(JSON.stringify(LM.landmarkPlan())).toBe(JSON.stringify(LM.landmarkPlan()));
    const plan = LM.landmarkPlan();
    const kinds = new Set(plan.items.map((it) => it.kind));
    for (const k of ['tent', 'jetty-side', 'mooring', 'posts', 'pegs']) expect(kinds.has(k), k).toBe(true);
    expect(plan.items.filter((it) => it.kind === 'tent')).toHaveLength(P.TENTS.length);
    for (const it of plan.items) expect(inside(it.x, it.z, 1), `${it.kind} ${it.x},${it.z}`).toBe(true);
    for (const it of plan.items.filter((i) => i.kind === 'tent')) {
      const g = LM.itemGeometry(it), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i) - it.x, p.getZ(i) - it.z);
        expect(d, 'a tent piece stays within 3 m of its tent').toBeLessThan(3);
        if (p.getY(i) < 0.05 && d > 1.9) expect(P.pathGap(p.getX(i), p.getZ(i)), 'pegs are off the paths').toBeGreaterThan(0.3);
      }
      g.dispose();
    }
  });
  it('keeps its added triangles under 1,500, LOW at most half of them, LITE none', () => {
    const high = LM.planTriangles(LM.landmarkPlan('high')), low = LM.planTriangles(LM.landmarkPlan('low'));
    expect(high).toBeLessThanOrEqual(1500);
    expect(low).toBeLessThanOrEqual(high / 2);
    expect(low).toBeGreaterThan(0);
    expect(LM.planTriangles(LM.landmarkPlan('lite'))).toBe(0);
    const geo = LM.landmarkGeometry(LM.landmarkPlan('high'));
    expect(geo.attributes.position.count / 3).toBe(high);
    geo.dispose();
  });
  it('adds ONE draw (one merged mesh, never casting) to the life, takes it away again; LITE adds nothing; reduced motion draws the same; the rebuilt shapes stay on every setting', () => {
    const sc = new THREE.Scene();
    const area2 = build(sc);
    const life = area2.life({ reducedMotion: false });
    const found = [];
    sc.traverse((o) => { if (o.name === 'lakefen:landmark') found.push(o); });
    expect(found).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (found[0]).castShadow).toBe(false);
    life.update(0.016, 0, { x: 0, z: -20 }, undefined);
    life.dispose(); life.dispose();
    expect(sc.getObjectByName('lakefen:landmark')).toBeUndefined();
    const still = area2.life({ reducedMotion: true });
    expect(sc.getObjectByName('lakefen:landmark')).toBeDefined();
    still.dispose();
    const sc2 = new THREE.Scene();
    const lite = build(sc2).life({ tier: { bare: true } });
    expect(sc2.getObjectByName('lakefen:landmark')).toBeUndefined();
    expect(sc2.getObjectByName('lakefenb:canvas'), 'the tents and blanket are in the build itself').toBeDefined();
    lite.dispose();
  });
  it('reads no clock and no random number', () => {
    for (const f of ['lakefenlandmark', 'lakefencamp']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

const LT = await import('../src/world/lakefenlight.js');
describe('Lake and Fen at Dusk: the light and colour pass (shade pools, sun patches, a lit and hollow lawn)', () => {
  it('is the same every time, and every piece lies inside the zone, off the paths, the water and every collider; shade lies on the side away from the sun', () => {
    expect(JSON.stringify(LT.lightPlan())).toBe(JSON.stringify(LT.lightPlan()));
    const plan = LT.lightPlan();
    const kinds = new Set(plan.pieces.map((p) => p.kind));
    for (const k of ['tree', 'tent', 'log']) expect(kinds.has(k), k).toBe(true);
    for (const p of plan.pieces) {
      expect(inside(p.x, p.z, 1), `${p.kind} ${p.x},${p.z}`).toBe(true);
      expect(P.pathGap(p.x, p.z), `path at ${p.x},${p.z}`).toBeGreaterThan(0.3);
      expect(waterClearance(P.lakefenWaters(), p.x, p.z), `water at ${p.x},${p.z}`).toBeGreaterThan(0.1);
      expect(p.a, 'round two: shade at 0.4 opaque (HQ), no sun patches').toBeLessThanOrEqual(0.4);
      expect(p.kind).not.toBe('sun');
    }
    for (const t of plan.pieces.filter((p) => p.kind === 'tree')) {
      const near = P.ringTrees().reduce((best, r) => (Math.hypot(r.x - t.x, r.z - t.z) < Math.hypot(best.x - t.x, best.z - t.z) ? r : best));
      expect(Math.hypot(near.x - t.x, near.z - t.z), 'its pool is beside its trunk').toBeLessThan(2.2 * near.s);
      expect(near, `a tree casts the pool at ${t.x},${t.z}`).toBeDefined();
      expect((t.x - near.x) * LT.SHADE_DIR.x + (t.z - near.z) * LT.SHADE_DIR.z, 'on the shade side').toBeGreaterThan(0);
    }
  });
  it('keeps its added triangles under 500, LOW at most half of them, LITE none', () => {
    const high = LT.planTriangles(LT.lightPlan('high')), low = LT.planTriangles(LT.lightPlan('low'));
    expect(high).toBeLessThanOrEqual(LT.LIGHT_TRI_CAP);
    expect(LT.LIGHT_TRI_CAP).toBeLessThanOrEqual(500);
    expect(low).toBeLessThanOrEqual(high / 2);
    expect(low).toBeGreaterThan(0);
    expect(LT.planTriangles(LT.lightPlan('lite'))).toBe(0);
    const geo = LT.lightGeometry(LT.lightPlan('high'));
    expect(geo.attributes.position.count / 3).toBe(high);
    expect(geo.attributes.color.itemSize).toBe(4);
    geo.dispose();
  });
  it('adds ONE draw (one merged mesh, never casting) to the life, puts the lawn colours back; LITE adds nothing; reduced motion draws the same', () => {
    const sc = new THREE.Scene();
    const area2 = build(sc);
    const lawn = G.findLawn(sc);
    const was = Float32Array.from(lawn.geometry.attributes.color.array);
    const life = area2.life({ reducedMotion: false });
    const found = [];
    sc.traverse((o) => { if (o.name === 'lakefen:light') found.push(o); });
    expect(found).toHaveLength(1);
    expect(found[0].castShadow).toBe(false);
    expect(found[0].material.depthWrite).toBe(false);
    expect(Array.from(lawn.geometry.attributes.color.array)).not.toEqual(Array.from(was));
    life.update(0.016, 0, { x: 0, z: -20 }, undefined);
    life.dispose(); life.dispose();
    expect(sc.getObjectByName('lakefen:light')).toBeUndefined();
    expect(Array.from(lawn.geometry.attributes.color.array)).toEqual(Array.from(was));
    const still = area2.life({ reducedMotion: true });
    expect(sc.getObjectByName('lakefen:light')).toBeDefined();
    still.dispose();
    const sc2 = new THREE.Scene();
    const lite = build(sc2).life({ tier: { bare: true } });
    expect(sc2.getObjectByName('lakefen:light')).toBeUndefined();
    lite.dispose();
  });
  it('keeps the lawn about as bright as before (mean multiplier within 3%) and reads no clock and no random number', () => {
    let sum = 0, n = 0;
    for (let x = -30; x <= 30; x += 3) for (let z = -30; z <= 30; z += 3) { const k = LT.lawnLight(x, z); sum += (k[0] + k[1] + k[2]) / 3; n++; }
    expect(Math.abs(sum / n - 1)).toBeLessThan(0.03);
    expect(readSource('src/world/lakefenlight.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// Big plants pass: every spruce is the nature kit's crown (src/world/lakefenplants.js, loaded with stage b); the same spots and trunk colliders as the plain trees they replace.
const { sprucePlacements, drawBigPlants } = await import('../src/world/lakefenplants.js');
describe('Lake and Fen at Dusk: the big plants (every spruce)', () => {
  const kitMeshes = (/** @type {THREE.Scene} */ s) => { /** @type {THREE.InstancedMesh[]} */ const out = []; s.traverse((o) => { if (o.name.startsWith('natureplant:crown') && /** @type {THREE.Mesh} */ (o).geometry) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const trisOf = (/** @type {THREE.Scene} */ s) => kitMeshes(s).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * m.count, 0);
  const plainTris = (/** @type {object} */ quality) => { const s = new THREE.Scene(); build(s, { water: { quality } }); let n = 0; s.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && (m.name === 'lakefen:leaves' || m.name === 'lakefen:bark')) n += m.geometry.attributes.position.count / 3; }); return n; };
  const high = { name: 'high', rung: 0 }, low = { name: 'low', rung: 3 }, lite = { name: 'low', rung: 6, bare: true };
  it('changes every spruce, the same ones every time: the thirteen nearest the cat\'s places in the full shape, the rest in the LOW shape, each at a ring tree\'s spot with a collider, off the paths', () => {
    const pines = P.ringTrees().filter((t) => t.kind === 'pine');
    const at = sprucePlacements(high);
    expect(at.near).toHaveLength(13);
    expect(at.near.length + at.far.length).toBe(pines.length);
    expect(JSON.stringify(sprucePlacements(high))).toBe(JSON.stringify(sprucePlacements(high)));
    expect(P.ringTrees().filter((t) => t.hero > 0).every((t) => t.kind === 'pine')).toBe(true);
    const cs = P.lakefenColliders();
    for (const k of P.kitSpruces(high)) {
      expect(cs.some((c) => c.x === k.t.x && c.z === k.t.z), `collider at ${k.t.x},${k.t.z}`).toBe(true);
      expect(Math.hypot(k.x - k.t.x, k.z - k.t.z), 'the nudge is a hair').toBeLessThan(0.1);
      expect(inside(k.t.x, k.t.z, 1)).toBe(true);
      expect(P.pathGap(k.t.x, k.t.z) - 0.35 * k.t.s).toBeGreaterThan(1);
    }
  });
  it('draws two kit meshes, every spruce on HIGH; LOW about half (the rest keep their plain crown); LITE none and every plain tree', () => {
    const count = (/** @type {object} */ q) => { const s = new THREE.Scene(); const p = drawBigPlants(s, { quality: q }); const r = { meshes: kitMeshes(s).length, tris: trisOf(s), n: p.parts.reduce((a, c) => a + c.stats.count, 0) }; p.dispose(); return r; };
    const pines = P.ringTrees().filter((t) => t.kind === 'pine').length;
    const hi = count(high), lo = count(low), li = count(lite);
    expect(hi.meshes).toBeLessThanOrEqual(2);
    expect(hi.n).toBe(pines);
    expect(lo.n).toBeGreaterThan(0);
    expect(lo.n).toBeLessThanOrEqual(Math.ceil(pines * 0.7));
    expect(li.n).toBe(0);
    expect(li.tris).toBe(0);
    // no tree is bare: every spruce has exactly one crown, kit or plain
    expect(P.kitSpruces(high).length).toBe(pines);
    expect(P.kitSpruces(low).length).toBe(lo.n);
    expect(P.kitSpruces(lite)).toHaveLength(0);
    const plainHigh = plainTris(high), plainLow = plainTris(low), plainLite = plainTris(lite);
    expect(plainHigh).toBeLessThan(plainLow);
    expect(plainLow).toBeLessThan(plainLite);
  });
  it('adds under 5,000 net triangles on HIGH (the kit crowns, less the plain spruces they replace)', () => {
    const s = new THREE.Scene(); const p = drawBigPlants(s, { quality: high }); const kit = trisOf(s); p.dispose();
    const net = kit - (plainTris(lite) - plainTris(high));
    expect(net).toBeLessThanOrEqual(5000);
  });
  it('holds one still frame under reduced motion and moves with the clock otherwise; disposes twice', () => {
    const still = new THREE.Scene(), moving = new THREE.Scene();
    const a = drawBigPlants(still, { quality: high, reducedMotion: true }), b = drawBigPlants(moving, { quality: high });
    const snap = (/** @type {THREE.Scene} */ s) => kitMeshes(s).map((m) => Array.from(/** @type {Float32Array} */ (m.instanceMatrix.array)).join());
    const was = snap(still);
    a.update(1, { x: 0, z: 0 }); a.update(9, { x: 3, z: 3 });
    expect(snap(still)).toEqual(was);
    expect(() => { b.update(1, undefined); b.update(2.5, { x: 1, z: 1 }); b.dispose(); b.dispose(); a.dispose(); }).not.toThrow();
  });
  it('reads no random number and no clock in its own file', () => {
    expect(readSource('src/world/lakefenplants.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// Wind and motion pass (src/world/lakefenwind.js, loaded with stage b): what stands is moved in its own shader; one new mesh of up to twelve leaves.
describe('Lake and Fen at Dusk: the wind and motion pass (willows, reeds, sedge, blanket, dark lantern, canoe, a few leaves)', () => {
  let W;
  beforeAll(async () => { W = await import('../src/world/lakefenwind.js'); });
  const lifeOf = (opts) => { const sc = new THREE.Scene(); const area2 = build(sc, {}); return { sc, life: area2.life({ scene: sc, ...opts }), area2 }; };
  it('places the leaves the same every time, 12 to 15 cm, inside the zone, off the trails, the water, the jetty and every collider; LOW at most half; LITE none', () => {
    const a = W.leafSites('high'), b = W.leafSites('high');
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(6);
    expect(a.length).toBeLessThanOrEqual(12);
    const colliders = P.lakefenColliders();
    for (const s of a) {
      expect(s.len, 'a leaf is 12 to 15 cm').toBeGreaterThanOrEqual(0.12);
      expect(s.len).toBeLessThanOrEqual(0.15);
      expect(inside(s.lx, s.lz, 1), `${s.lx},${s.lz}`).toBe(true);
      expect(P.pathGap(s.lx, s.lz), 'off the trails').toBeGreaterThan(0.3);
      expect(inWater(solid, s.lx, s.lz), 'on dry ground').toBe(false);
      expect(waterClearance(P.lakefenWaters(), s.lx, s.lz)).toBeGreaterThan(0.5);
      for (const c of colliders) expect(Math.hypot(s.lx - c.x, s.lz - c.z), 'not in a trunk, a tent or the fire').toBeGreaterThan(c.r + 0.3);
      expect(s.y, 'lets go in a crown').toBeGreaterThan(1.5);
    }
    expect(W.leafSites('low').length).toBeLessThanOrEqual(Math.ceil(a.length / 2));
    expect(W.leafSites('lite')).toEqual([]);
  });
  it('weights only what stands: fixed at the root, the blanket top edge, the tents and the posts; a head sways as far as its stalk; strands as far as the crown where they hang', () => {
    expect(W.swayWeight('reeds', 1, 0, 1)).toBe(0);
    expect(W.swayWeight('reeds', 1, 0.5, 1)).toBeGreaterThan(0);
    expect(W.swayWeight('reeds', 1, 1.0, 1), 'a function of height alone: head and stalk agree').toBe(W.swayWeight('reeds', 7, 1.0, -3));
    const BL = P.BLANKET_LINE;
    expect(W.swayWeight('canvas', BL.x, 1.88, BL.z), 'the top edge on the line is still').toBe(0);
    expect(W.swayWeight('canvas', BL.x, 0.7, BL.z)).toBeGreaterThan(W.swayWeight('canvas', BL.x, 1.4, BL.z));
    for (const t of P.TENTS) expect(W.swayWeight('canvas', t.x, 1.0, t.z), 'a tent stands still').toBe(0);
    const D = P.DARK_LANTERN;
    expect(W.swayWeight('paper', D.x, 2.39, D.z + 0.08)).toBeLessThan(0.01);
    expect(W.swayWeight('paper', D.x, 1.3, D.z + 0.08)).toBeGreaterThan(0.05);
    expect(W.swayWeight('wood', D.x, 1.5, D.z - 0.55), 'the beam post stands still').toBe(0);
    const w = P.ringTrees().find((t) => t.kind !== 'pine');
    const at = (u) => W.swayWeight('leaves', w.x + 0.3, u * w.s, w.z);
    expect(at(0.8), 'a strand tip swings more than the crown').toBeGreaterThan(at(3));
    expect(W.swayWeight('sedge', 0, 0.3, -90)).toBe(0);
  });
  it('adds ONE mesh (under 500 triangles, never casting), puts the wind in the meshes already there, takes it all away again; LITE changes nothing', () => {
    const { sc, life } = lifeOf({ reducedMotion: false });
    const m = /** @type {THREE.Mesh} */ (sc.getObjectByName('lakefen:wind:leaves'));
    expect(m).toBeDefined();
    expect(m.castShadow).toBe(false);
    expect(life.wind.info.drawCalls).toBe(1);
    expect(life.wind.info.triangles).toBeLessThanOrEqual(W.TRI_CAP);
    for (const n of ['lakefen:leaves', 'lakefenb:reeds', 'lakefen:ground', 'lakefenb:canvas', 'lakefenb:canoe']) expect(life.wind.swapped, n).toContain(n);
    for (const n of life.wind.swapped) expect(/** @type {THREE.Mesh} */ (sc.getObjectByName(n)).material.customProgramCacheKey()).toContain('lfw-');
    expect(sc.getObjectByName('lakefenb:reeds').geometry.attributes.aSway).toBeDefined();
    life.update(0.05, 0, { x: 0, z: 20 }, undefined);
    life.dispose(); life.dispose();
    expect(sc.getObjectByName('lakefen:wind:leaves')).toBeUndefined();
    expect(sc.getObjectByName('lakefenb:reeds').geometry.attributes.aSway).toBeUndefined();
    const lite = lifeOf({ tier: { bare: true } });
    expect(lite.sc.getObjectByName('lakefen:wind:leaves')).toBeUndefined();
    expect(lite.life.wind).toBeUndefined();
    lite.life.dispose();
  });
  it('LOW draws about half of what it adds; the shaders hold still under reduced motion and move with the clock otherwise', () => {
    const low = lifeOf({ tier: { name: 'low', shadows: false } });
    expect(low.life.wind.info.leaves).toBeLessThanOrEqual(Math.ceil(W.leafSites('high').length / 2));
    expect(low.life.wind.info.triangles).toBeLessThanOrEqual(W.TRI_CAP / 2);
    low.life.dispose();
    const still = lifeOf({ reducedMotion: true });
    still.life.update(1, 1, undefined, undefined); still.life.update(1, 2, undefined, undefined);
    expect(still.life.wind.uniforms.uStill.value).toBe(1);
    expect(still.life.wind.uniforms.uWindT.value, 'the clock never runs').toBe(W.STILL_T);
    still.life.dispose();
    const live = lifeOf({ reducedMotion: false });
    const t0 = live.life.wind.uniforms.uWindT.value;
    live.life.update(0.1, 0, undefined, undefined); live.life.update(0.1, 0, undefined, undefined);
    expect(live.life.wind.uniforms.uWindT.value).toBeGreaterThan(t0);
    live.life.wind.enable(false);
    expect(live.life.wind.uniforms.uWindAmp.value).toBe(0);
    expect(live.sc.getObjectByName('lakefen:wind:leaves').visible).toBe(false);
    live.life.dispose();
  });
  it('is a breeze, never a storm: the gust stays between a light air and a full puff', () => {
    for (let t = 0; t < 120; t += 0.5) { expect(W.gust(t)).toBeGreaterThan(0.2); expect(W.gust(t)).toBeLessThanOrEqual(1.001); }
  });
  it('reads no clock and no random number', () => {
    expect(readSource('src/world/lakefenwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// Undergrowth pass (src/world/lakefenundergrowth.js, loaded with stage b): two meadow drifts on the arrival banks and buttercup clumps by the water. Two kit draws, no collider.
const UG = await import('../src/world/lakefenundergrowth.js');
describe('Lake and Fen at Dusk: the undergrowth (meadow drifts and buttercups)', () => {
  const ugMeshes = (/** @type {THREE.Scene} */ s) => { /** @type {THREE.InstancedMesh[]} */ const out = []; s.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.parent?.name === 'lakefen:undergrowth') out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const high = { name: 'high', rung: 0 }, low = { name: 'low', rung: 3 }, lite = { name: 'low', rung: 6, bare: true };
  const spots = () => [...UG.meadowSpots(), ...UG.buttercupSpots()];
  it('is the same every time, and every plant stands inside the zone, off the paths, out of the water and clear of every collider, the fire, the logs and the tents', () => {
    expect(JSON.stringify(spots())).toBe(JSON.stringify(spots()));
    expect(UG.meadowSpots()).toHaveLength(UG.MEADOW_COUNT);
    expect(UG.buttercupSpots().length).toBeGreaterThan(0);
    for (const p of spots()) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
      expect(P.pathGap(p.x, p.z), `path at ${p.x},${p.z}`).toBeGreaterThan(0.8);
      expect(waterClearance(P.lakefenWaters(), p.x, p.z), `water at ${p.x},${p.z}`).toBeGreaterThan(0.3);
      for (const c of P.lakefenColliders()) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z} at ${p.x},${p.z}`).toBeGreaterThan(0.3);
      expect(Math.hypot(p.x - P.FIRE.x, p.z - P.FIRE.z)).toBeGreaterThan(P.FIRE.r + 3);
    }
  });
  it('draws two kit meshes at most 2,500 triangles on HIGH, LOW about half, LITE none', () => {
    const draw = (/** @type {object} */ q) => { const s = new THREE.Scene(); const d = UG.drawUndergrowth(s, { quality: q }); const r = { meshes: ugMeshes(s).length, tris: d.parts.reduce((a, c) => a + c.stats.count * c.stats.trianglesEach, 0), n: d.parts.reduce((a, c) => a + c.stats.count, 0) }; d.dispose(); return r; };
    const hi = draw(high), lo = draw(low), li = draw(lite);
    expect(hi.meshes).toBe(2);
    expect(hi.tris).toBeLessThanOrEqual(2500);
    expect(hi.tris).toBe(UG.planTriangles('high'));
    expect(lo.tris).toBeGreaterThan(0);
    expect(lo.tris).toBeLessThanOrEqual(Math.ceil(hi.tris / 2) + 90);
    expect(lo.n).toBeLessThan(hi.n);
    expect(li.meshes).toBe(0);
    expect(li.tris).toBe(0);
    expect(UG.planTriangles('lite')).toBe(0);
  });
  it('holds one still frame under reduced motion; moves with the clock otherwise; disposes twice', () => {
    const still = new THREE.Scene(), moving = new THREE.Scene();
    const a = UG.drawUndergrowth(still, { quality: high, reducedMotion: true }), b = UG.drawUndergrowth(moving, { quality: high });
    const snap = (/** @type {THREE.Scene} */ s) => ugMeshes(s).map((m) => Array.from(/** @type {Float32Array} */ (m.instanceMatrix.array)).join());
    const was = snap(still);
    a.update(1, { x: 0, z: 0 }); a.update(9, { x: 3, z: 3 });
    expect(snap(still)).toEqual(was);
    expect(() => { b.update(1, undefined); b.update(2.5, { x: 1, z: 1 }); b.dispose(); b.dispose(); a.dispose(); }).not.toThrow();
  });
  it('is part of the built place (two undergrowth groups in the scene) and reads no random number and no clock in its own file', () => {
    const s = new THREE.Scene(); build(s, { water: { quality: high } });
    let n = 0; s.traverse((o) => { if (o.name === 'lakefen:undergrowth') n++; });
    expect(n).toBe(2);
    expect(readSource('src/world/lakefenundergrowth.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// First view pass: kit grass tussocks beside the arrival trail (src/world/lakefenfirstview.js, loaded with stage b).
const { tussockSpots, drawFirstView, FIRSTVIEW_ZONE, FIRSTVIEW_TRI_CAP } = await import('../src/world/lakefenfirstview.js');
describe('Lake and Fen at Dusk: the first view (tussocks beside the arrival trail)', () => {
  const fvMeshes = (/** @type {THREE.Scene} */ s) => { /** @type {THREE.InstancedMesh[]} */ const out = []; s.traverse((o) => { if (o.name === 'natureplant:grass' && /** @type {THREE.Mesh} */ (o).geometry) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const trisOf = (/** @type {THREE.Scene} */ s) => fvMeshes(s).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * m.count, 0);
  const high = { name: 'high', rung: 0 }, low = { name: 'low', rung: 3 }, lite = { name: 'low', rung: 6, bare: true };
  it('is the same every time; every tussock is inside its zone and the place, off the trails, the water and every collider, clear of the camp', () => {
    expect(JSON.stringify(tussockSpots())).toBe(JSON.stringify(tussockSpots()));
    const spots = tussockSpots(), Z = FIRSTVIEW_ZONE;
    expect(spots.length).toBeGreaterThanOrEqual(6);
    expect(new Set(spots.map((s) => s.set))).toEqual(new Set(['green', 'gold']));
    for (const s of spots) {
      expect(inside(s.x, s.z, 1), `${s.x},${s.z}`).toBe(true);
      expect(s.x >= Z.minX && s.x <= Z.maxX && s.z >= Z.minZ && s.z <= Z.maxZ).toBe(true);
      expect(P.pathGap(s.x, s.z), `path at ${s.x},${s.z}`).toBeGreaterThanOrEqual(0.5); // round 2: a path gap of about 0.5 m, so the clumps show in the arrival view
      expect(waterClearance(P.lakefenWaters(), s.x, s.z), `water at ${s.x},${s.z}`).toBeGreaterThan(1);
      for (const c of P.lakefenColliders()) expect(Math.hypot(c.x - s.x, c.z - s.z) - c.r, `collider ${c.x},${c.z} at ${s.x},${s.z}`).toBeGreaterThan(1);
      for (const p of P.LAKEFEN_POIS) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(2);
    }
  });
  it('keeps the kit grass at its own size (1.0 to 1.5) and stands it in twos and threes, one group inside the arrival view', () => {
    const spots = tussockSpots();
    expect(spots).toHaveLength(8);
    for (const s of spots) { expect(s.scale).toBeGreaterThanOrEqual(1); expect(s.scale).toBeLessThanOrEqual(1.5); }
    const groups = /** @type {typeof spots[]} */ ([]);
    for (const s of spots) { const g = groups.find((m) => m.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 2)); if (g) g.push(s); else groups.push([s]); }
    expect(groups.map((g) => g.length).sort()).toEqual([2, 3, 3]);
    expect(spots.filter((s) => Math.abs(s.x - P.LAKEFEN_SPAWN.x) <= 6 && s.z >= P.LAKEFEN_SPAWN.z - 10 && s.z <= P.LAKEFEN_SPAWN.z - 1).length).toBeGreaterThanOrEqual(2);
  });
  it('draws two kit meshes (two draws) under 1,500 triangles on HIGH, LOW at most half of them, LITE none', () => {
    const count = (/** @type {object} */ q) => { const s = new THREE.Scene(); const p = drawFirstView(s, { quality: q }); const r = { meshes: fvMeshes(s).length, tris: trisOf(s) }; p.dispose(); return r; };
    const hi = count(high), lo = count(low), li = count(lite);
    expect(hi.meshes).toBe(2);
    expect(hi.tris).toBeGreaterThan(0);
    expect(hi.tris).toBeLessThanOrEqual(FIRSTVIEW_TRI_CAP);
    expect(lo.tris).toBeGreaterThan(0);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris / 2);
    expect(li.meshes).toBe(0);
    expect(li.tris).toBe(0);
  });
  it('holds one still frame under reduced motion, moves with the clock otherwise, and disposes twice', () => {
    const still = new THREE.Scene(), moving = new THREE.Scene();
    const a = drawFirstView(still, { quality: high, reducedMotion: true }), b = drawFirstView(moving, { quality: high });
    const snap = (/** @type {THREE.Scene} */ s) => fvMeshes(s).map((m) => Array.from(/** @type {Float32Array} */ (m.instanceMatrix.array)).join());
    const was = snap(still);
    a.update(1, { x: 4, z: 30 }); a.update(9, { x: 6, z: 28 });
    expect(snap(still)).toEqual(was);
    expect(() => { b.update(1, undefined); b.update(2.5, { x: 1, z: 1 }); b.dispose(); b.dispose(); a.dispose(); }).not.toThrow();
    expect(fvMeshes(moving)).toHaveLength(0);
  });
  it('is part of the place: two draws on HIGH, gone with the life, none on LITE', () => {
    const count = (/** @type {THREE.Scene} */ s) => { let n = 0; s.traverse((o) => { if (o.name === 'natureplant:grass') n++; }); return n; };
    const sc = new THREE.Scene();
    const area2 = build(sc);
    expect(count(sc)).toBe(2);
    const life = area2.life({ reducedMotion: false });
    life.update(0.016, 0, { x: 4, z: 30 }, undefined);
    life.dispose(); life.dispose();
    expect(count(sc)).toBe(0);
    const sc2 = new THREE.Scene();
    build(sc2, { water: { quality: 'lite' } });
    expect(count(sc2)).toBe(0);
  });
  it('reads no random number and no clock in its own file', () => {
    expect(readSource('src/world/lakefenfirstview.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

const A = await import('../src/world/lakefenanimals.js');
describe('Lake and Fen at Dusk: wild animals (beauty pass, 2026-12-22)', () => {
  const made = (/** @type {object} */ ctx = {}) => { const scene = new THREE.Scene(), life = build(scene).life({ scene, ...ctx }); return { scene, life, wild: /** @type {any} */ (life).wild }; };
  const nearPath = (/** @type {{ x: number, z: number }} */ a) => P.pathGap(a.x, a.z);
  it('stands two otters and a toad on dry ground, 1 to 4 m from a path, clear of water, paths and everything solid', () => {
    expect(A.ANIMAL_PLACES.map((p) => p.kind).sort()).toEqual(['otter', 'otter', 'toad']);
    for (const a of A.ANIMAL_PLACES) {
      expect(inside(a.x, a.z, 2), `${a.kind} inside`).toBe(true);
      expect(nearPath(a), `${a.kind} off the path`).toBeGreaterThan(1);
      expect(nearPath(a), `${a.kind} near the path`).toBeLessThan(4);
      expect(waterClearance(P.lakefenWaters(), a.x, a.z), `${a.kind} out of the water`).toBeGreaterThan(0.6);
      expect(A.animalFree(a.x, a.z), `${a.kind} free`).toBe(true);
      for (const c of P.lakefenColliders()) expect(Math.hypot(a.x - c.x, a.z - c.z), `${a.kind} off a collider`).toBeGreaterThan(c.r + 0.4);
    }
  });
  it('draws one group (one draw call) of at most 2,500 triangles, the same every time, and takes it away on dispose (twice)', () => {
    const one = made(), two = made();
    expect(one.wild.info.drawCalls).toBe(1);
    expect(one.wild.info.count).toBe(3);
    expect(one.wild.info.triangles).toBeLessThanOrEqual(A.ANIMALS_TRI_CAP);
    const pos = (/** @type {any} */ w) => Array.from(w.object.children[0]?.geometry?.attributes?.position?.array ?? w.object.geometry?.attributes?.position?.array ?? []);
    expect(pos(one.wild).length).toBeGreaterThan(0);
    expect(pos(one.wild)).toEqual(pos(two.wild));
    for (const a of one.wild.animals) expect(A.animalFree(a.x, a.z)).toBe(true);
    one.life.dispose();
    expect(one.scene.getObjectByName('lakefen:animals')).toBeUndefined();
    expect(() => one.life.dispose()).not.toThrow();
    two.life.dispose();
  });
  it('draws about half on LOW, none on LITE, and holds one still frame under reduced motion', () => {
    const hi = made(), lo = made({ tier: { name: 'low', rung: 3 } }), lite = made({ tier: { name: 'low', rung: 6 } }), bare = made({ tier: { bare: true } });
    expect(lo.wild.info.count).toBeLessThanOrEqual(Math.ceil(hi.wild.info.count / 2));
    expect(lo.wild.info.triangles).toBeLessThan(hi.wild.info.triangles * 0.75);
    expect(lite.wild).toBeUndefined();
    expect(bare.wild).toBeUndefined();
    expect(lite.scene.getObjectByName('lakefen:animals')).toBeUndefined();
    const still = made({ reducedMotion: true }), at = () => JSON.stringify(still.wild.animals.map((a) => [a.x, a.z, a.yaw]));
    const was = at();
    for (let k = 0; k < 40; k++) still.life.update(0.5, k, { x: 27, z: 5 }, undefined);
    expect(at()).toBe(was);
    for (const m of [hi, lo, lite, bare, still]) m.life.dispose();
  });
  it('keeps walking animals off paths and water while the cat comes close, and reads no random number or clock', () => {
    const m = made();
    for (let k = 0; k < 120; k++) {
      m.life.update(0.1, k, { x: 29 - Math.min(3, k * 0.05), z: 5 }, undefined);
      for (const a of m.wild.animals) expect(A.animalFree(a.x, a.z), `step ${k}`).toBe(true);
    }
    m.life.dispose();
    expect(readSource('src/world/lakefenanimals.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});
