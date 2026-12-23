// The Harvest Hollow contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing is planted on a path, and that the built place is what the plan says.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/hollowplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/hollow.js';
import { stackPerch, clusterColliders, LIVELY_GOALS } from '../src/world/lively/plan.js';
const WITH_PLAN = () => [...P.hollowColliders(), ...LIVELY.stacks.map((k) => stackPerch(k).collider), ...clusterColliders(LIVELY)]; // the place's colliders, then the lively plan's stacks and solid pieces
import * as LP from '../src/world/hollowlifeplan.js';

stubCanvasDocument();
const { loadHollowStages } = await import('../src/world/hollowstages.js');
await loadHollowStages();
const { build } = await import('../src/world/hollow.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');
const FAUNA = await import('../src/world/hollowfauna.js');

const inside = (x, z, m = 0) => x >= P.HOLLOW_BOUNDS.minX + m && x <= P.HOLLOW_BOUNDS.maxX - m && z >= P.HOLLOW_BOUNDS.minZ + m && z <= P.HOLLOW_BOUNDS.maxZ - m;

describe('Harvest Hollow: the plan', () => {
  it('names the place and pins the numbers (60 x 60 m, the spawn on the lane, the zones)', () => {
    expect(P.HOLLOW_NAME).toBe('Harvest Hollow');
    expect(P.HOLLOW_BOUNDS).toEqual({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
    expect(P.HOLLOW_SPAWN).toEqual({ x: 0, z: 26 });
    expect(P.ZONES.map((z) => z.id)).toEqual(['lane', 'green', 'orchard', 'patch', 'burrow']);
    expect(P.ORCHARD.cols).toEqual([-24, -18, -12]);
    expect(P.ORCHARD.rows).toEqual([-9, -3, 3, 9]);
    expect(P.orchardTrees()).toHaveLength(12);
    expect(P.BURROW).toEqual({ x: 0, z: -23.4, r: 2.3, doorR: 0.62 });
    expect(P.SCARECROW).toEqual({ x: 21, z: -6.4, yaw: -0.5 });
    expect(P.GREAT_OAK).toEqual({ x: -5.2, z: -24.6, s: 2.5 });
    expect(P.ringTrees()).toHaveLength(33);
    expect(P.pumpkins()).toHaveLength(23);
    expect(P.LEAF_PILES).toHaveLength(7);
  });
  it('puts the cat\'s arrival ON a path (the cart lane), facing up it, inside the bounds', () => {
    expect(inside(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBeLessThanOrEqual(-1); // 1 m inside the lane's edge at least
    expect(P.zoneAt(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBe('lane');
  });
  it('joins the paths: the lane reaches the green, and the green reaches the orchard, the patch and the burrow door', () => {
    expect(P.onPath(0, 3)).toBe(true);
    for (const [x, z] of [[-20, 0], [20, 0], [0, -19]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    expect(P.onPath(P.BURROW.x, P.BURROW.z + P.BURROW.r + 0.5), 'the burrow door has a path to it').toBe(true);
    expect(P.GREEN.r).toBeGreaterThan(3);
  });
  it('keeps every tree, pumpkin and the scarecrow off the paths, and everything inside the bounds', () => {
    for (const t of [...P.ringTrees(), ...P.orchardTrees()]) { expect(P.pathGap(t.x, t.z) - 0.42 * t.s, `tree ${t.x},${t.z}`).toBeGreaterThan(1); expect(inside(t.x, t.z), `tree ${t.x},${t.z}`).toBe(true); }
    for (const p of P.pumpkins()) { expect(P.pathGap(p.x, p.z) - p.r, `pumpkin ${p.x},${p.z}`).toBeGreaterThan(0.5); expect(p.x).toBeGreaterThan(P.PATCH.minX); expect(p.x).toBeLessThan(P.PATCH.maxX); }
    expect(P.pathGap(P.SCARECROW.x, P.SCARECROW.z)).toBeGreaterThan(2);
    for (const c of P.hollowColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.HOLLOW_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
  });
  it('leaves the arrival, the green and the burrow door clear of every collider, and counts them', () => {
    const cs = P.hollowColliders();
    expect(cs).toHaveLength(33 + 12 + 3 + 23 + 7); // ring, orchard, oak + mound + scarecrow, pumpkins, leaf piles
    for (const [x, z, r] of [[P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z, 1], [0, 0, P.GREEN.r - 0.5], [P.BURROW.x, P.BURROW.z + P.BURROW.r + 0.5, 0.6]]) {
      for (const c of cs) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r);
    }
  });
  it('makes every pumpkin and leaf pile solid where it is drawn (owner 2026-12-10: the cat walked through a pumpkin)', () => {
    const cs = P.hollowColliders();
    for (const p of [...P.pumpkins(), ...P.LEAF_PILES]) expect(cs.some((c) => c.x === p.x && c.z === p.z && c.r >= p.r), `${p.x},${p.z}`).toBe(true);
  });
  it('never sticks her: every open spot (a quarter-metre grid) is joined to the arrival, so the pumpkins close no pocket', () => {
    const area = { bounds: P.HOLLOW_BOUNDS, colliders: P.hollowColliders(), waters: [] };
    const n = 240, at = (i) => P.HOLLOW_BOUNDS.minX + i * 0.25; // the hollow is square, 60 m
    const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
    const start = [Math.round((P.HOLLOW_SPAWN.x - at(0)) * 4), Math.round((P.HOLLOW_SPAWN.z - at(0)) * 4)];
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) if (!seen.has(`${p},${q}`) && open(p, q)) { seen.add(`${p},${q}`); stack.push([p, q]); }
    }
    const stranded = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (open(i, j) && !seen.has(`${i},${j}`)) stranded.push([at(i), at(j)]);
    expect(stranded).toEqual([]);
  });
  it('is the same every time (seeded streams: the same trees, the same pumpkins)', () => {
    expect(JSON.stringify(P.ringTrees())).toBe(JSON.stringify(P.ringTrees()));
    expect(JSON.stringify(P.pumpkins())).toBe(JSON.stringify(P.pumpkins()));
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/hollowplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Harvest Hollow: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the always-evening look, no weather and no strays', () => {
    expect(area.name).toBe('Harvest Hollow');
    expect(area.bounds).toEqual(P.HOLLOW_BOUNDS);
    expect(area.spawn).toEqual(P.HOLLOW_SPAWN);
    expect(area.colliders).toEqual(WITH_PLAN());
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap); // (the lively plan's friendly cats)
    expect(area.pois).toHaveLength(P.HOLLOW_POIS.length);
  });
  it('draws the ground, the paths, the ring and the stage\'s pieces, in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['hollow:bark', 'hollow:leaves', 'hollowb:apples', 'hollowb:pumpkins', 'hollowb:mound', 'hollowb:cloth']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    // 2026-12-23 lively plan (lively/plans/hollow.js): one merged mesh and 3 tip meshes, measured +5,000 triangles net
    expect(tris).toBeLessThan(40700); // 34,000 until the first-view pass added about 1,300 (dry-grass tufts and a leaf skirt), a raise of 4.4%; 30,000 until the rock-and-bark pass added about 2,300; 32,500 until the landmark-and-walls pass added about 1,460 net (the mound skin, plank door, oak limbs and swing), a raise of 4.6%
    expect(scene.children.length).toBeLessThan(40);
  });
  it('has life (slice 2) that disposes cleanly, twice', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = a.life({});
    expect(s.children.length).toBe(before + 2); // the life's group and the big-plants pass's group
    expect(() => { life.update(0.016, 0, { x: 0, z: 20 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
});

describe('Harvest Hollow: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  it('plans the leaves as plain, deterministic data: the same T gives the same pose, none outside the bounds, none below the ground', () => {
    expect(LP.LEAF_PLAN).toHaveLength(LP.LEAVES.count);
    expect(JSON.stringify(LP.LEAF_PLAN)).toBe(JSON.stringify(LP.LEAF_PLAN));
    for (const T of [0, 3.3, 41.3, 500]) for (let i = 0; i < LP.LEAVES.count; i++) {
      const a = LP.leafPose(i, T, { x: 0, y: 0, z: 0 }), b = LP.leafPose(i, T, { x: 9, y: 9, z: 9 });
      expect(a).toEqual(b);
      expect(inside(a.x, a.z), `leaf ${i} at ${T}`).toBe(true);
      expect(a.y).toBeGreaterThanOrEqual(LP.LEAVES.ground);
      expect(a.y).toBeLessThan(10);
    }
    const early = LP.leafPose(0, 1, { x: 0, y: 0, z: 0 }), later = LP.leafPose(0, 1.5, { x: 0, y: 0, z: 0 });
    expect(early.y).not.toBe(later.y); // they do fall
  });
  it('keeps the animal plan plain: no THREE, no clock, no Math.random in the plans or the drawing', () => {
    for (const f of ['src/world/hollowlifeplan.js', 'src/world/hollowlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/hollowlifeplan.js')).not.toMatch(/from 'three'/);
  });
  it('stands Burdock by her burrow, off every path and the cart lane, clear of every solid thing', () => {
    expect(P.pathGap(LP.BURDOCK.x, LP.BURDOCK.z) - LP.BURDOCK.radius).toBeGreaterThan(1);
    expect(P.zoneAt(LP.BURDOCK.x, LP.BURDOCK.z)).toBe('burrow');
    expect(Math.hypot(LP.BURDOCK.x - P.BURROW.x, LP.BURDOCK.z - P.BURROW.z)).toBeLessThan(6);
    for (const c of P.hollowColliders()) expect(Math.hypot(c.x - LP.BURDOCK.x, c.z - LP.BURDOCK.z) - c.r - LP.BURDOCK.radius, `collider ${c.x},${c.z}`).toBeGreaterThan(0.4);
    expect(P.pathGap(LP.BURDOCK.x, LP.BURDOCK.z)).toBeGreaterThan(P.PATHS[0].w / 2 + 1); // and the lane is the first path
  });
  it('has Burdock look up at the oak, then at the cat within 10 m, with the apple bubble only then', () => {
    const o = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, look: 0, near: false, bubble: null };
    LP.burdockPose(2, at(0, 26), o);
    expect(o).toMatchObject({ near: false, bubble: null, look: 0 });
    expect(o.pitch).toBeLessThan(-0.3); // head up
    const upYaw = o.yaw;
    LP.burdockPose(2, at(0, -15), o);
    expect(o).toMatchObject({ near: true, bubble: 'apple', look: 1, pitch: 0 });
    expect(o.yaw).toBeCloseTo(Math.atan2(0 - LP.BURDOCK.x, -15 - LP.BURDOCK.z), 5);
    expect(o.yaw).not.toBeCloseTo(upYaw, 1);
    LP.burdockPose(2, at(LP.BURDOCK.x, LP.BURDOCK.z + 10), o);
    expect(o.near).toBe(true);
    LP.burdockPose(2, at(LP.BURDOCK.x, LP.BURDOCK.z + 10.1), o);
    expect(o.near).toBe(false);
    LP.burdockPose(2, undefined, o);
    expect(o.bubble).toBeNull();
    expect(Math.abs(LP.burdockPose(1.7, undefined, o).bob)).toBeLessThan(0.05); // she hums, she does not wander
    expect(o.x).toBe(LP.BURDOCK.x);
  });
  it('keeps the squirrel on its orchard branch, never on the ground, watching the cat; the tail flicks and rests', () => {
    const o = { x: 0, y: 0, z: 0, yaw: 0, flick: 0, lift: 0 };
    expect(P.zoneAt(LP.SQUIRREL.x, LP.SQUIRREL.z)).toBe('orchard');
    expect(LP.SQUIRREL.y).toBeGreaterThan(1.5);
    for (let T = 0; T < 60; T += 0.37) { LP.squirrelPose(T, at(0, 20), o); expect([o.x, o.y, o.z]).toEqual([LP.SQUIRREL.x, LP.SQUIRREL.y, LP.SQUIRREL.z]); }
    LP.squirrelPose(2, at(0, 20), o);
    expect(o.yaw).toBeCloseTo(Math.atan2(0 - LP.SQUIRREL.x, 20 - LP.SQUIRREL.z), 0);
    let flicked = false, rested = false;
    for (let T = 0; T < 9; T += 0.05) { LP.squirrelPose(T, undefined, o); if (Math.abs(o.flick) > 0.1) flicked = true; if (o.flick === 0) rested = true; }
    expect(flicked && rested).toBe(true);
  });
  it('draws leaves, Burdock, her bubble, the squirrel and its branch; moves with the clock; holds still under reduced motion', () => {
    const run = (reducedMotion) => {
      const s = new THREE.Scene(), life = build(s).life({ reducedMotion });
      const pts = () => Array.from(/** @type {THREE.Points} */ (life.group.getObjectByName('hollow:leaves-falling')).geometry.attributes.position.array).join();
      const first = pts();
      for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1, at(-3, -14));
      const out = { first, last: pts(), names: life.group.children.map((c) => c.name), bubble: life.state().bubble, look: life.state().burdockLook, sq: /** @type {THREE.Object3D} */ (life.group.getObjectByName('hollow:squirrel')).rotation.y };
      life.dispose();
      return out;
    };
    const live = run(false), held = run(true);
    for (const k of ['hollow:leaves-falling', 'hollow:burdock', 'hollow:burdock:bubble', 'hollow:squirrel', 'hollow:squirrel:branch']) expect(live.names, k).toContain(k);
    expect(live.last).not.toBe(live.first);
    expect(held.last).toBe(held.first);
    expect(live.bubble).toBe('apple');
    expect(held.bubble).toBe('apple'); // the bubble is not motion
  });
  it('is the plan\'s numbers: the leaf pool is one draw under the stage\'s budget', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    let draws = 0;
    life.group.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh || /** @type {THREE.Points} */ (o).isPoints || /** @type {THREE.Sprite} */ (o).isSprite) draws++; });
    expect(draws).toBeLessThanOrEqual(13); // 13 with the nature corners (+2). the undergrowth pass's two kit draws (HQ's rule: +2 per approved pass), measured 11: leaves, Burdock (2), bubble, branch, squirrel (2), and the nature kit's birds and insects (2)
    life.dispose();
  });
});

describe('Harvest Hollow: birds and insects (beauty pass, the nature kit)', () => {
  const F = FAUNA;
  const make = (o = {}) => { const s = new THREE.Scene(), life = build(s).life(o); return { s, life }; };
  const kitDraws = (life) => life.group.children.filter((c) => /^hollow:(birds|insects)$/.test(c.name));
  const dump = (life) => kitDraws(life).map((g) => Array.from(/** @type {THREE.Mesh} */ (g.children[0]).geometry.attributes.position.array).join()).join('|');
  it('plans the same birds and insects every time, inside the bounds, off every path and collider, at the real apples', () => {
    const a = F.faunaPlan(), b = F.faunaPlan();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.birds).toHaveLength(2);
    expect(a.insects).toHaveLength(2);
    const solid = P.hollowColliders();
    for (const p of [...a.birds, ...a.insects.map((i) => ({ x: i.x, z: i.z }))]) {
      expect(inside(p.x, p.z, 2)).toBe(true);
      if (!p.kind || p.kind === 'songbird' || p.kind === 'crow') { // birds stand on the ground: off the paths and out of every trunk and pumpkin
        expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0);
        for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z}`).toBeGreaterThan(c.r);
      }
    }
    expect(P.zoneAt(a.birds[0].x, a.birds[0].z)).toBe('orchard');
    expect(P.zoneAt(a.birds[1].x, a.birds[1].z)).toBe('patch');
    expect(a.sites.length).toBeGreaterThan(0);
    for (const s of a.sites) expect(s[1]).toBeLessThan(0.6); // windfalls in the grass, not flowers in the air
  });
  it('counts: two kit draws and under 2,500 triangles on high; LOW at most half; LITE none', () => {
    const tris = (o) => { const { life } = make(o); const g = F.createHollowFauna(o); const out = { n: g.birds.info.count + g.insects.info.count, t: g.info().triangles, d: g.info().drawCalls, kit: kitDraws(life).length }; g.dispose(); life.dispose(); return out; };
    const high = tris({ tier: { rung: 0 } }), low = tris({ tier: { rung: 4 } }), lite = tris({ tier: { rung: 7 } });
    expect(high.n).toBe(4);
    expect(high.t).toBeLessThanOrEqual(2500);
    expect(high.d).toBeLessThanOrEqual(2);
    expect(low.n).toBeLessThanOrEqual(high.n / 2);
    expect(low.t).toBeLessThanOrEqual(high.t / 2);
    expect(lite.n).toBe(0);
    expect(lite.t).toBe(0);
  });
  it('moves with the clock, and holds one steady frame under reduced motion', () => {
    const run = (reducedMotion) => { const { life } = make({ reducedMotion }); const first = dump(life); for (let i = 0; i < 80; i++) life.update(0.1, i * 0.1, { x: 0, z: 20 }); const out = { first, last: dump(life), kit: kitDraws(life).length }; life.dispose(); return out; };
    const live = run(false), held = run(true);
    expect(live.kit).toBe(2);
    expect(live.last).not.toBe(live.first);
    expect(held.last).toBe(held.first);
  });
  it('keeps every bird where it may stand while the cat walks the lane and the orchard path', () => {
    const { life } = make();
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: i < 200 ? 0 : -i / 10 + 20, z: i < 200 ? 26 - i * 0.12 : 0 });
    const f = kitDraws(life);
    for (const g of f) for (const v of /** @type {THREE.Mesh} */ (g.children[0]).geometry.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
    life.dispose();
  });
});

describe('Harvest Hollow: the seams', () => {
  it('is its own lazy download, with one stage; ?hollow=1 still starts a solo walk there', async () => {
    expect(typeof AREA_LOADERS.hollow).toBe('function');
    expect(AREA_ENTRY_MODULES.hollow).toEqual(['src/world/hollow.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?hollow=1')).toBe('hollow');
      expect(search('')).toBeNull();
      expect(search('?hollow=0')).toBeNull();
      expect(search('?snowville=1')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('is a catalog row and a map place behind its flag (the map step); its walk count and its story record are reserved (src/reservedplaces.js); the story is walk-scoped (slice 3)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/hollow.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: 'hollow', storyPlace: true, storyRecord: 'hollow', walksKey: 'hollow', map: { node: 'hollow', table: 'STREET_PLACES' }, region: 'suburban' });
  });
});

describe('Harvest Hollow: today\'s errands', () => {
  it('offers the errands the lively plan can finish here (finds, scenics, boxes, friends, as in src/world/lively/plan.js)', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual([...LIVELY_GOALS].filter((t) => GOAL_POOL.some((g) => g.type === t && goalFits(g, area))).sort());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type)).toEqual(expect.arrayContaining(['critter', 'friend', 'photo', 'treasure']));
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

// ---- slice 3: the story (Burdock's Long Sleep, stages 1 and 2: the apples and the pantry) ----------------------------------------------------
const { setHollow } = await import('../src/hollowflag.js');
const { CATALOG } = await import('../src/progression.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow } = await import('../src/placestory/cards.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { phrase } = await import('../src/clanphrases.js');
const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
const { HOLLOW_LINES } = await import('../src/placestory/hollow/words.js');
const { start: startStory } = await import('../src/placestory/hollow/index.js');
const SR = await import('../src/placestory/hollow/rules.js');
const SP = await import('../src/placestory/hollow/spots.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = [], said = [], colliders = [], items = new Map();
  const held = { id: null };
  const session = { fx: { burst() {} }, pounceTime: 0, areaLife: life };
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'hollow', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5, session,
    walk: { audio: { chime() {}, trill() {}, findChime() {} } },
    ground: { y: () => 0 },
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
    host, scene, life, cat, writes, said, colliders, items, held, session, story, frame,
    frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (p) => cat.position.set(p.x, 0, p.z),
    /** a hop that comes down at `p`: the pounce runs `secs`, then the paws are down */
    hop(p, secs = 0.3) { cat.position.set(p.x, 0, p.z); session.pounceTime = secs; for (let i = 0; i < Math.round(secs / 0.1) || i < 1; i++) frame(secs < 0.1 ? secs : 0.1); session.pounceTime = 0; frame(); },
    /** the walk's own pick-up of one thing lying here */
    pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    /** E, if the story offers a line here */
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
  };
}
const nearTo = (p, d = 1.2) => ({ x: p.x, z: p.z + d });

describe('Harvest Hollow: the story (Burdock\'s Long Sleep, stages 1 and 2)', () => {
  it('is on for everyone (?hollow=0 turns it off) and needs no new saved key: the story record and the walk count are already accepted (reserved place id), and the story writes nothing', () => {
    setHollow(false);
    expect(storyRow('hollow')).toBeNull();
    expect(Object.keys(cardsNow())).not.toContain('hollow');
    setHollow(true);
    try {
      expect(storyRow('hollow')).toBeTruthy();
      expect(Object.keys(cardsNow())).toContain('hollow');
    } finally { setHollow(null); }
    expect(STORY_PLACE_IDS).toContain('hollow');
    expect(Object.keys(cleanPlaceStories({ hollow: { step: 2, flags: 1 } }))).toEqual(['hollow']); // (the sanitizer already holds the record: no new key, so no SAVE_FORMAT step)
    const src = ['index', 'rules', 'props', 'cue', 'spots'].map((f) => readSource(`src/placestory/hollow/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/hollow/rules.js')).not.toMatch(/from 'three'/);
  });

  it('puts every story spot on open ground and reaches it from the arrival, with the cart and the shelf solid (the cat is never shut in)', () => {
    const solid = [...P.hollowColliders(), { x: SP.CART.x, z: SP.CART.z, r: SP.CART.r }, { x: SP.SHELF.x, z: SP.SHELF.z, r: SP.SHELF.r }];
    const area = { bounds: P.HOLLOW_BOUNDS, colliders: solid, waters: [] };
    const n = 240, at = (i) => P.HOLLOW_BOUNDS.minX + i * 0.25;
    const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
    const cell = (p) => [Math.round((p.x - at(0)) * 4), Math.round((p.z - at(0)) * 4)];
    const seen = new Set([String(cell(P.HOLLOW_SPAWN))]), stack = [cell(P.HOLLOW_SPAWN)];
    while (stack.length) {
      const [i, j] = stack.pop();
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) if (!seen.has(`${p},${q}`) && open(p, q)) { seen.add(`${p},${q}`); stack.push([p, q]); }
    }
    const spots = { 'by the trunk': nearTo(SP.APPLE_TREE, 1.4), 'by the cart': nearTo(SP.CART), 'by the shelf': nearTo(SP.SHELF, 1.3), ...Object.fromEntries(SP.APPLE_SPOTS.map((s, i) => [`apple ${i}`, s])), ...Object.fromEntries(SP.ACORN_SPOTS.map((s, i) => [`acorn ${i}`, s])) };
    for (const [name, p] of Object.entries(spots)) {
      expect(inside(p.x, p.z, 1), name).toBe(true);
      expect(open(...cell(p)), `${name} is open`).toBe(true);
      expect(seen.has(String(cell(p))), `${name} is reached`).toBe(true);
    }
    for (const p of [...SP.APPLE_SPOTS, ...SP.ACORN_SPOTS, SP.BURDOCK_AT_TREE, SP.BURDOCK_AT_SHELF, ...SP.BURDOCK_ROUTE, ...SP.trailMarks()]) for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${p.x},${p.z} vs a solid thing at ${c.x},${c.z}`).toBeGreaterThan(0.2);
    const stranded = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (open(i, j) && !seen.has(`${i},${j}`)) stranded.push([at(i), at(j)]);
    expect(stranded).toEqual([]);
    expect(SP.trailMarks().length).toBeGreaterThanOrEqual(12);
    expect(SP.trailMarks().every((m) => inside(m.x, m.z, 1))).toBe(true);
    expect(SP.SQUIRREL_FROM.y).toBeGreaterThan(1.5); // (its branch)
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too', () => {
    const ids = Object.keys(HOLLOW_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    setHollow(true);
    let card;
    try { card = cardsNow().hollow; } finally { setHollow(null); }
    const lines = card.lines();
    expect(lines.length).toBeGreaterThanOrEqual(1); expect(lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...lines, ...card.done]) expect(bannedIn(text), text).toBeNull();
    for (const text of withOffWords(() => ids.map((id) => phrase(id)))) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(HOLLOW_LINES)) expect(text, id).toMatch(/^(E — )?[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|frost|winter|sleep/); // (no danger; nothing of the later stages is promised)
    for (const id of ids.filter((k) => k.startsWith('hollow.story.'))) expect(phrase(id).length, id).toBeLessThanOrEqual(120);
  });

  it('shakes the tree the same way every time: three apples for a real hop that comes down by the trunk, and never otherwise', () => {
    const tree = SP.APPLE_TREE, hop = (dx, dz, air = 0.3) => ({ x: tree.x + dx, z: tree.z + dz, air });
    expect(SR.shakeApples(tree, hop(0.9, 0), false)).toBe(3);
    for (let a = 0; a < 360; a += 15) for (const r of [0.8, 1.5, SR.SHAKE_R - 0.001]) expect(SR.shakeApples(tree, hop(Math.cos(a) * r, Math.sin(a) * r), false), `${a} deg at ${r} m`).toBe(3);
    for (let a = 0; a < 360; a += 15) for (const r of [SR.SHAKE_R + 0.05, 4, 9, 30]) expect(SR.shakeApples(tree, hop(Math.cos(a) * r, Math.sin(a) * r), false), `${a} deg at ${r} m`).toBe(0); // (too far)
    for (const air of [0, 0.05, SR.HOP_MIN_S - 0.01]) expect(SR.shakeApples(tree, hop(0.9, 0, air), false), `a hop of ${air} s`).toBe(0); // (a step is not a hop)
    expect(SR.shakeApples(tree, hop(0.9, 0), true)).toBe(0); // (a tree shaken once holds no more)
    expect(SR.shakeApples(tree, hop(0.9, 0), false)).toBe(SR.shakeApples(tree, hop(0.9, 0), false));
    // the hop-watcher: the paws come down on the frame the pounce ends, with the time they were up
    let h = { air: 0 }, landed = 0;
    for (const pouncing of [false, true, true, true, false, false]) { const s = SR.hopStep(h, pouncing, 0.1); h = { air: s.air }; landed = landed || s.landed; }
    expect(landed).toBeCloseTo(0.3, 5);
    expect(SR.hopStep({ air: 0 }, false, 0.1).landed).toBe(0);
    for (const t of [-1, 0, 0.3, SR.FALL_S, 5]) expect(SR.applePose(t, 3, 0)).toBeGreaterThanOrEqual(0);
    expect(SR.applePose(0.3, 3, 0)).toBeLessThan(3);
    expect(SR.applePose(5, 3, 0)).toBe(0);
  });

  it('reaches every beat from the start, in order, and ends the first half cleanly', () => {
    const none = { shaken: false, carted: false, belled: false, shelved: false, nutted: false };
    const order = ['shaken', 'carted', 'belled', 'shelved', 'nutted'];
    let beat = SR.BEAT.SHAKE;
    const seen = [beat];
    for (const fact of order) {
      expect(SR.beatAfter(beat, none), `${fact} not yet`).toBe(beat);
      const facts = { ...none, ...Object.fromEntries(order.slice(0, order.indexOf(fact) + 1).map((f) => [f, true])) };
      const next = SR.beatAfter(beat, facts);
      expect(next).toBe(beat + 1);
      beat = next; seen.push(beat);
    }
    expect(seen).toEqual(Object.values(SR.BEAT));
    expect(SR.beatAfter(SR.BEAT.TOLD, { shaken: true, carted: true, belled: true, shelved: true, nutted: true })).toBe(SR.BEAT.TOLD); // (stage 2 ends the slice: nothing after it)
    expect(SR.beatAfter(SR.BEAT.SHAKE, { ...none, nutted: true, shelved: true })).toBe(SR.BEAT.SHAKE); // (no skipping ahead)
    expect(Object.values(SR.BEAT).map(SR.stageOf)).toEqual([1, 1, 1, 2, 2, 0]);
    expect(SR.squirrelWay(0)).toEqual({ way: 0, nut: false, done: false });
    expect(SR.squirrelWay(SR.WATCH_S + SR.RUN_S).way).toBe(1);
    expect(SR.squirrelWay(SR.WATCH_S + SR.RUN_S + SR.LEAVE_S).nut).toBe(true);
    expect(SR.squirrelWay(1000)).toEqual({ way: 0, nut: true, done: true });
  });

  it('can be played from the start to the end with hops and presses: three apples to the cart and a bell, a trail and four acorns to the shelf, the squirrel\'s nut; nothing is saved', () => {
    const r = storyRig();
    const { story, life } = r;
    r.at(P.HOLLOW_SPAWN); r.frame();
    expect(story.beat).toBe(SR.BEAT.SHAKE);
    expect(r.said[0]).toBe(phrase('hollow.story.look'));
    expect(life.state().burdock).toMatchObject({ x: SP.BURDOCK_AT_TREE.x, z: SP.BURDOCK_AT_TREE.z }); // (she stands under the apple tree, not at her door)
    expect(life.state().bubble).toBe(null); // (the cat is across the hollow)
    expect(r.colliders).toHaveLength(2); // the cart and the shelf
    // a walk past the tree does nothing; a hop far from it does nothing
    r.at(P.HOLLOW_SPAWN); r.frames(2);
    r.hop({ x: 0, z: 10 });
    expect(story.state.fallen).toBe(false);
    r.hop(nearTo(SP.APPLE_TREE, 1.2), 0.05); // (too short to be a hop)
    expect(story.state.fallen).toBe(false);
    // by the trunk the story says what to press, and a real hop shakes the tree
    r.at(nearTo(SP.APPLE_TREE, 1.2));
    expect(story.prompt(r.cat.position)).toBe(phrase('hollow.prompt.shake'));
    r.hop(nearTo(SP.APPLE_TREE, 1.2));
    expect(story.state.fallen).toBe(true);
    r.frames(2);
    expect([...r.items.keys()].sort()).toEqual(['apple0', 'apple1', 'apple2']);
    expect(story.state.falling).toBe(0);
    expect(story.beat).toBe(SR.BEAT.CART);
    // each apple to the cart, one at a time
    r.at(nearTo(SP.CART, 1.2));
    expect(story.prompt(r.cat.position)).toBeNull(); // (nothing in her mouth: nothing to say)
    for (let i = 0; i < 3; i++) {
      r.pick(`apple${i}`);
      r.at(nearTo(SP.CART, 1.2));
      expect(r.press(), `apple ${i}`).toBe(phrase('hollow.prompt.cart'));
      r.frame();
      expect(story.state.carted).toBe(i + 1);
      expect(r.items.has(`apple${i}`)).toBe(false);
    }
    expect(r.said).toContain(phrase('hollow.story.cart'));
    // the leaf and the bell, then the pantry opens
    r.frames(1);
    expect(story.state.bell).toBe(true);
    expect(story.state.icon).toBe('leaf');
    expect(r.said).toContain(phrase('hollow.story.leaf'));
    r.frames(SR.BELL_S + 1);
    expect(story.beat).toBe(SR.BEAT.PANTRY);
    expect(story.state.trail).toBe(true);
    expect(r.said).toContain(phrase('hollow.story.trail'));
    expect([...r.items.keys()].sort()).toEqual(['acorn0', 'acorn1', 'acorn2', 'acorn3']);
    expect(life.state().burdock).toMatchObject({ x: SP.BURDOCK_AT_SHELF.x, z: SP.BURDOCK_AT_SHELF.z }); // (reduced motion: she is at her door at once)
    // four acorns, one at a time
    for (let i = 0; i < 4; i++) {
      r.pick(`acorn${i}`);
      r.at(nearTo(SP.SHELF, 1.3));
      expect(r.press(), `acorn ${i}`).toBe(phrase('hollow.prompt.shelf'));
      r.frame();
      expect(story.state.shelved).toBe(i + 1);
    }
    expect(story.beat).toBe(SR.BEAT.NUT);
    expect(r.said).toContain(phrase('hollow.story.full'));
    // the squirrel watches, then leaves a nut on the shelf
    let atShelf = false;
    for (let i = 0; i < 200 && story.beat !== SR.BEAT.TOLD; i++) { r.frame(); const q = life.state().squirrel; if (Math.hypot(q.x - SP.SQUIRREL_TO.x, q.z - SP.SQUIRREL_TO.z) < 0.5) atShelf = true; }
    expect(atShelf).toBe(true);
    expect(story.state.nut).toBe(true);
    expect(r.said).toContain(phrase('hollow.story.nut'));
    expect(story.beat).toBe(SR.BEAT.TOLD);
    expect(r.said.at(-1)).toBe(phrase('hollow.story.told'));
    const q = life.state().squirrel;
    expect([q.x, q.y, q.z]).toEqual([LP.SQUIRREL.x, LP.SQUIRREL.y, LP.SQUIRREL.z]); // (home on its branch again)
    r.frames(5);
    expect(story.beat).toBe(SR.BEAT.TOLD); // (the first half ends here: nothing after it)
    expect(r.writes).toEqual([]);
    story.dispose();
    r.frame();
    expect(life.state().burdock).toMatchObject({ x: LP.BURDOCK.x, z: LP.BURDOCK.z }); // (the life is her own again)
    life.dispose();
  });

  it('shakes the tree with E as well as with a hop, from anywhere near the trunk (the verb is a pure function of the hop and the tree)', () => {
    const r = storyRig();
    r.at({ x: SP.APPLE_TREE.x + SR.SHAKE_R + 0.4, z: SP.APPLE_TREE.z });
    expect(r.press()).toBe(phrase('hollow.prompt.shake'));
    r.frames(1);
    expect(r.story.state.fallen).toBe(true);
    r.at(nearTo(SP.APPLE_TREE, 1.2));
    expect(r.story.prompt(r.cat.position)).toBeNull(); // (shaken: nothing more to shake)
    r.hop(nearTo(SP.APPLE_TREE, 1.2));
    expect(r.story.state.lying.length + r.story.state.falling).toBe(3); // (never more than three)
    r.at({ x: SP.APPLE_TREE.x + SR.SHAKE_R + 3, z: SP.APPLE_TREE.z });
    expect(r.story.prompt(r.cat.position)).toBeNull();
    r.story.dispose(); r.life.dispose();
  });

  it('cannot stall: ninety seconds of nothing and the story takes the next step itself, all the way to the end, and nothing is lost or saved', () => {
    const r = storyRig();
    r.at(P.HOLLOW_SPAWN);
    r.frames(SR.NUDGE_S - 5, 0.25);
    expect(r.story.state.fallen).toBe(false); // (not yet)
    r.frames(10, 0.25);
    expect(r.story.state.fallen).toBe(true); // (the 90-second gust)
    expect(r.said).toContain(phrase('hollow.story.gust'));
    const beats = new Set();
    for (let i = 0; i < 6000 && r.story.beat !== SR.BEAT.TOLD; i++) { r.frame(0.25); beats.add(r.story.beat); }
    expect([...beats].sort()).toEqual([SR.BEAT.CART, SR.BEAT.BELL, SR.BEAT.PANTRY, SR.BEAT.NUT, SR.BEAT.TOLD].sort());
    expect(r.story.state).toMatchObject({ carted: 3, shelved: 4, bell: true, nut: true });
    expect(r.writes).toEqual([]);
    r.story.dispose(); r.life.dispose();
  });

  it('keeps the walk moving when she is in the middle of a carry: a held apple is the one the nudge takes', () => {
    const r = storyRig();
    r.at(nearTo(SP.APPLE_TREE, 1.2)); r.hop(nearTo(SP.APPLE_TREE, 1.2)); r.frames(2);
    r.pick('apple1');
    for (let i = 0; i < 400 && r.story.state.carted === 0; i++) r.frame(0.25);
    expect(r.story.state.carted).toBe(1);
    expect(r.held.id).toBeNull(); // (the held apple went to the cart)
    expect(r.items.has('apple1')).toBe(false);
    r.story.dispose(); r.life.dispose();
  });

  it('gives Burdock her bubble (apple, then leaf, then acorn), walks her to the pantry under motion, and puts the life back at the end of the walk', () => {
    const r = storyRig({ reducedMotion: false });
    r.at({ x: SP.BURDOCK_AT_TREE.x + 4, z: SP.BURDOCK_AT_TREE.z + 4 });
    r.frames(1);
    expect(r.life.state().bubble).toBe('apple');
    r.hop(nearTo(SP.APPLE_TREE, 1.2)); r.frames(0.3);
    expect(r.story.state.falling).toBe(3); // (they fall, they do not just appear)
    expect(r.items.size).toBe(0);
    r.frames(1.5);
    expect(r.items.size).toBe(3);
    for (let i = 0; i < 3; i++) { r.pick(`apple${i}`); r.at(nearTo(SP.CART, 1.2)); r.press(); r.frame(); }
    expect(r.story.state.bell).toBe(false); // (the leaf is still drifting down)
    r.frames(SR.LEAF_S + 0.5);
    expect(r.story.state.bell).toBe(true);
    r.at({ x: SP.BURDOCK_AT_TREE.x + 4, z: SP.BURDOCK_AT_TREE.z + 4 });
    r.frames(0.5);
    expect(r.life.state().bubble).toBe('leaf');
    r.frames(SR.BELL_S + 0.5);
    expect(r.story.beat).toBe(SR.BEAT.PANTRY);
    expect(r.story.state.walking).toBe(true);
    r.frames(2);
    expect(r.life.state().bubble).toBe('acorn');
    expect(Number.isFinite(r.story.state.stand.heading)).toBe(true); // (she faces the way she walks)
    let guard = 0;
    while (r.story.state.walking && guard++ < 600) r.frame(0.25);
    expect(r.story.state.walking).toBe(false);
    expect(r.story.state.stand).toMatchObject({ x: SP.BURDOCK_AT_SHELF.x, z: SP.BURDOCK_AT_SHELF.z });
    r.frame();
    expect(Math.abs(r.life.state().burdock.x - SP.BURDOCK_AT_SHELF.x)).toBeLessThan(1e-6);
    expect(r.writes).toEqual([]);
    r.story.dispose(); r.frame();
    expect(r.life.state().burdock.x).toBe(LP.BURDOCK.x);
    r.life.dispose();
  });

  it('asks for the shared cue marks only: a goal, a caller, the things to take (no arrows)', async () => {
    const { hollowCue } = await import('../src/placestory/hollow/cue.js');
    const base = { burdock: { x: 1, z: 2 }, holding: null, apples: [], acorns: [], carted: 0, shelved: 0 };
    expect(hollowCue({ ...base, beat: SR.BEAT.SHAKE })).toMatchObject({ key: '1.shake', goal: { x: SP.APPLE_TREE.x, z: SP.APPLE_TREE.z }, caller: { x: 1, z: 2 } });
    expect(hollowCue({ ...base, beat: SR.BEAT.CART, apples: [{ id: 'apple0', x: -10, z: -3 }] })).toMatchObject({ key: '1.apples.0', take: [{ id: 'apple0' }] });
    expect(hollowCue({ ...base, beat: SR.BEAT.CART, holding: 'apple0' })).toMatchObject({ key: '1.cart.0', goal: { x: SP.CART.x, z: SP.CART.z } });
    expect(hollowCue({ ...base, beat: SR.BEAT.PANTRY, acorns: [{ id: 'acorn0', x: -7, z: -22 }] })).toMatchObject({ key: '2.acorns.0' });
    expect(hollowCue({ ...base, beat: SR.BEAT.PANTRY, holding: 'acorn2', shelved: 2 })).toMatchObject({ key: '2.shelf.2', goal: { x: SP.SHELF.x, z: SP.SHELF.z } });
    // play-test 2026-12-22 (batch 4): each step's words say the action, the thing and where, with the key
    expect(hollowCue({ ...base, beat: SR.BEAT.SHAKE }).cueText).toMatch(/apple tree.*ring.*press E/);
    expect(hollowCue({ ...base, beat: SR.BEAT.PANTRY }).cueText).toMatch(/Pick up an acorn \(E\).*oak.*shelf/);
    for (const b of [SR.BEAT.BELL, SR.BEAT.NUT, SR.BEAT.TOLD]) expect(hollowCue({ ...base, beat: b })).toBeNull();
  });

  it('keeps the life\'s own behaviour when no story asks: Burdock at her door, the squirrel on its branch, her apple picture', () => {
    const s = new THREE.Scene(), life = build(s).life({ reducedMotion: true });
    life.update(0.1, 0, { x: LP.BURDOCK.x, z: LP.BURDOCK.z + 4 });
    expect(life.state()).toMatchObject({ bubble: 'apple', burdock: { x: LP.BURDOCK.x, z: LP.BURDOCK.z } });
    life.story.stand({ x: -8, z: -3, lookX: -12, lookZ: -3 }); life.story.icon('acorn');
    life.update(0.1, 0, { x: -8, z: 0 });
    expect(life.state()).toMatchObject({ bubble: 'acorn', burdock: { x: -8, z: -3 } });
    life.story.stand(undefined); life.story.icon(null);
    life.update(0.1, 0, { x: LP.BURDOCK.x, z: LP.BURDOCK.z + 4 });
    expect(life.state()).toMatchObject({ bubble: 'apple', burdock: { x: LP.BURDOCK.x, z: LP.BURDOCK.z } });
    life.dispose();
  });
});

// ---- the map step: Harvest Hollow on both maps and a way in, on for everyone (?hollow=0 turns it off) ----------------------------------------------------------
describe('Harvest Hollow: on the maps and a way in, on for everyone; ?hollow=0 turns it off', () => {
  const ids = () => Object.keys(CATALOG.areas);
  const save = () => ({ edition: 'canon', points: 5000, walks: Object.fromEntries([...ids(), 'den'].map((id) => [id, 9])), area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: ids() }, equipped: { cat: 'tabby' } });
  afterEach(() => { setHollow(null); });

  it('the switch: on in a browser address (no value, =1), off only with ?hollow=0, a forced value wins, off with no address bar', async () => {
    const { hollowOn } = await import('../src/hollowflag.js');
    const at = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return hollowOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?hollow=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?hollow=0')).toBe(false);
      setHollow(false); expect(at('')).toBe(false);
      setHollow(true); expect(at('?hollow=0')).toBe(true);
    } finally { setHollow(null); delete (/** @type {any} */ (globalThis)).location; }
    expect(hollowOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });
  it('with ?hollow=0: no stop, no road, no signpost, not a shown area; the catalog row stays (a reserved id with a flag)', async () => {
    const { walkMapModel } = await import('../src/worldwalk/model.js');
    const { liveEndsFor } = await import('../src/gateways.js');
    const { areaShown } = await import('../src/edition.js');
    expect(CATALOG.areas.hollow).toMatchObject({ name: 'Harvest Hollow', price: 0, flag: 'hollow', requires: { area: 'farm', walks: 2 } });
    setHollow(false);
    const m = walkMapModel(save(), CATALOG);
    expect(m.stops.some((s) => s.id === 'hollow')).toBe(false);
    expect(m.links.some((l) => l.a === 'hollow' || l.b === 'hollow')).toBe(false);
    expect(liveEndsFor('river', CATALOG)).toEqual([]);
    expect(liveEndsFor('hollow', CATALOG)).toEqual([]);
    expect(areaShown(CATALOG.areas.hollow)).toBe(false);
  });
  it('with the flag: a stop on the walkable map joined to the River by the road, a label name, a landmark; both ends of the way in are live', async () => {
    const { walkMapModel } = await import('../src/worldwalk/model.js');
    const { buildGraph, reachable } = await import('../src/worldwalk/graph.js');
    const { BOARD_LANDMARKS } = await import('../src/worldwalk/landmarks2.js');
    const { liveEndsFor } = await import('../src/gateways.js');
    setHollow(true);
    const m = walkMapModel(save(), CATALOG);
    expect(m.stops.find((s) => s.id === 'hollow')).toMatchObject({ name: 'Harvest Hollow', open: true });
    expect(m.links.some((l) => (l.a === 'river' && l.b === 'hollow') || (l.a === 'hollow' && l.b === 'river'))).toBe(true);
    const seen = reachable(buildGraph(m.stops, m.links, []), 'neighborhood');
    expect(seen.has('hollow')).toBe(true);
    expect(typeof BOARD_LANDMARKS.hollow).toBe('function');
    expect(liveEndsFor('river', CATALOG).map((e) => e.id)).toEqual(['river-hollow']);
    expect(liveEndsFor('hollow', CATALOG).map((e) => e.id)).toEqual(['hollow-river']);
  });
  it('the picture and the thumbnail are baked, and the walks key and story record are the reserved ones (no save change)', async () => {
    const { existsSync } = await import('node:fs');
    expect(existsSync('public/places/hollow.jpg') && existsSync('public/places/thumb/hollow.webp')).toBe(true);
    const { defaultState } = await import('../src/progsanitize.js');
    expect(defaultState().walks.hollow).toBe(0);
    expect(STORY_PLACE_IDS).toContain('hollow');
  });
});

describe('Harvest Hollow: the signposts stand on ground she can reach (the River end and the Hollow end)', () => {
  it('each end has walkable ground within reach, reached on foot from its place\'s spawn, its posts clear of every collider, and the landing is walkable', async () => {
    const { floodFrom } = await import('./helpers/flood.js');
    const { endById, arrivalFor, GATE_REACH, GATE_HALF } = await import('../src/gateways.js');
    const river = await import('../src/world/river.js');
    const mods = { river: { world: river, spawn: river.SPAWN }, hollow: { world: { build }, spawn: P.HOLLOW_SPAWN } };
    for (const [areaId, via] of [['river', 'river-hollow'], ['hollow', 'hollow-river']]) {
      const e = endById(via).end;
      const area = mods[areaId].world.build(new THREE.Scene(), { gateEnds: [e] });
      const f = floodFrom(area, mods[areaId].spawn, (x, z) => isWalkableAt(area, x, z));
      let spots = 0;
      for (let dx = -GATE_REACH; dx <= GATE_REACH; dx += 0.1) for (let dz = -GATE_REACH; dz <= 0; dz += 0.1) {
        const x = e.x + dx, z = e.z + dz;
        if (Math.hypot(dx, dz) <= GATE_REACH - 0.05 && isWalkableAt(area, x, z) && f.reaches(x, z)) spots++;
      }
      expect(spots, `${via}: walkable spots within reach`).toBeGreaterThan(0);
      for (const p of [{ x: e.x - GATE_HALF, z: e.z }, { x: e.x + GATE_HALF, z: e.z }]) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${via}: post (${p.x}, ${p.z}) vs collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(1.2);
      // she lands where this end's arrival says, inside its place, on ground that is walkable and reached from the spawn
      const land = arrivalFor(e.id);
      const toArea = mods[e.to].world.build(new THREE.Scene(), { gateEnds: [endById(e.twin).end] });
      const g = floodFrom(toArea, mods[e.to].spawn, (x, z) => isWalkableAt(toArea, x, z));
      expect(land.areaId).toBe(e.to);
      expect(isWalkableAt(toArea, land.x, land.z) && g.reaches(land.x, land.z), `${e.id}: landing (${land.x}, ${land.z}) is walkable ground`).toBe(true);
    }
  }, 120000);
});

const T =await import('../src/world/hollowtrees.js');
describe('Harvest Hollow: the big plants pass (hollowtrees.js)', () => {
  const draws = (tier, reducedMotion = false) => {
    const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion });
    const g = s.getObjectByName('hollow:bigplants');
    let tris = 0, calls = 0;
    g?.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh) { calls++; tris += (m.geometry.attributes.position.count / 3) * m.count; } });
    const spare = /** @type {THREE.Object3D[]} */ ([]);
    s.traverse((o) => { if (o.userData.spare) spare.push(o); });
    return { s, a, life, g, tris, calls, spare };
  };
  it('plans the same trees every call, inside the bounds, off the paths, on a collider of the same tree, capped', () => {
    const plan = T.bigTreePlan();
    expect(JSON.stringify(T.bigTreePlan())).toBe(JSON.stringify(plan));
    const all = [...plan.autumn, ...plan.apple, ...plan.far];
    expect(all.length, 'every tree: the oak, the ring and the orchard').toBe(1 + P.ringTrees().length + P.orchardTrees().length);
    const cols = P.hollowColliders();
    for (const t of all) {
      expect(inside(t.x, t.z, 1), `(${t.x}, ${t.z}) inside`).toBe(true);
      expect(P.pathGap(t.x, t.z), `(${t.x}, ${t.z}) off the paths`).toBeGreaterThan(0.5);
      expect(cols.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.01), `(${t.x}, ${t.z}) has its collider`).toBe(true);
    }
    expect(plan.far.every((t) => P.pathGap(t.x, t.z) >= P.NEAR_PATH), 'the cheap crown only well back from the paths').toBe(true);
  });
  it('hangs the apples on the crown: seven an orchard tree, inside its leaf cover, the same every call', () => {
    const t = T.bigTreePlan().apple[0], a = T.appleSpots(0);
    expect(JSON.stringify(T.appleSpots(0))).toBe(JSON.stringify(a));
    expect(a.length).toBe(P.ORCHARD.apples);
    for (const p of a) {
      expect(Math.hypot(p.x - t.x, p.z - t.z), 'under the crown').toBeLessThan(2.6 * t.scale);
      expect(p.y, 'hangs between the limbs').toBeGreaterThan(1.9 * t.scale);
      expect(p.y).toBeLessThan(3.1 * t.scale);
    }
  });
  it('draws every tree on every setting, with shade: HIGH net of the plain trees within 5,000 triangles; LOW cheaper; LITE the far shape; apples on HIGH only', () => {
    const hi = draws('high'), lo = draws('low'), lite = draws('lite');
    const all = 1 + P.ringTrees().length + P.orchardTrees().length;
    const planCount = (/** @type {ReturnType<typeof draws>} */ r) => { let n = 0; r.g?.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh && !m.name.includes('shadow')) n += m.count; }); return n; };
    const plain = (/** @type {ReturnType<typeof draws>} */ r) => r.spare.reduce((n, o) => n + ((o.type === 'Mesh' ? /** @type {THREE.Mesh} */ (o).geometry.attributes.position.count : 0) / 3), 0);
    for (const r of [hi, lo, lite]) {
      expect(planCount(r), 'every tree drawn').toBe(all);
      expect(r.spare.every((o) => !o.visible), 'the plain trees hidden').toBe(true);
      expect(r.tris).toBeGreaterThan(0);
    }
    expect(hi.tris - plain(hi), 'net triangles against the plain trees').toBeLessThan(5000);
    expect(lo.tris).toBeLessThan(hi.tris);
    expect(lite.tris).toBeLessThan(lo.tris);
    const hang = (/** @type {ReturnType<typeof draws>} */ r) => (() => { let v; r.s.traverse((o) => { if (o.userData.hang) v = o.visible; }); return v; })();
    expect([hang(hi), hang(lo), hang(lite)]).toEqual([true, false, false]);
    expect(hi.calls).toBeLessThanOrEqual(6);
    for (const r of [hi, lo, lite]) r.life.dispose();
    expect(hi.s.getObjectByName('hollow:bigplants')).toBeUndefined();
  });
  it('is steady under reduced motion and moves with the clock otherwise', () => {
    const still = draws('high', true), live = draws('high');
    const clock = (/** @type {ReturnType<typeof draws>} */ r) => /** @type {any} */ (r.g?.children[0].children[0]).material.userData.plantUniforms.uTime.value;
    for (const r of [still, live]) { r.life.update(0.1, 3, { x: 0, z: 20 }); r.life.update(0.1, 9, { x: 0, z: 20 }); }
    expect(clock(still)).toBe(7.3);
    expect(clock(live)).toBe(9);
  });
});

// Beauty pass "rock and bark" (src/world/hollowrockbark.js): fluted bark, buttress roots, moss and lichen on the trunks; fitted stones round the burrow's door and fieldstones at the mound's and the oak's foot. Two merged meshes, no collider, no motion.
describe('Harvest Hollow: rock and bark (beauty pass)', async () => {
  const RBK = await import('../src/world/hollowrockbark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('hollow-rb:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  it('adds two meshes of at most 2,500 triangles, not casting, and no collider', () => {
    const s = new THREE.Scene(), a = build(s), ms = meshes(s);
    expect(ms.map((m) => m.name).sort()).toEqual(['hollow-rb:bark', 'hollow-rb:stones']);
    const tris = sum(ms.map(trisOf));
    expect(tris, `rock and bark triangles ${tris}`).toBeLessThanOrEqual(2500);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(a.colliders).toEqual(WITH_PLAN());
  });
  it('draws the same stones every time, inside the place, off the paths and the doorstep, against the mound or the oak', () => {
    expect(JSON.stringify(RBK.stonePlan())).toBe(JSON.stringify(RBK.stonePlan()));
    const stones = RBK.stonePlan();
    expect(stones.length).toBeGreaterThanOrEqual(8);
    expect(stones.length).toBeLessThanOrEqual(RBK.RB.fieldstones + 2);
    for (const s of stones) {
      expect(inside(s.x, s.z, 1), 'inside').toBe(true);
      expect(P.pathGap(s.x, s.z), 'off the paths').toBeGreaterThan(s.r);
      expect(Math.hypot(s.x - P.BURROW.x, s.z - (P.BURROW.z + P.BURROW.r * 0.86 + 0.55)), 'off the doorstep').toBeGreaterThan(0.9 + s.r);
      const near = Math.min(Math.hypot(s.x - P.BURROW.x, s.z - P.BURROW.z) - P.BURROW.r, Math.hypot(s.x - P.GREAT_OAK.x, s.z - P.GREAT_OAK.z) - P.GREAT_OAK.s * 0.5);
      expect(near, 'lies against the mound or the oak').toBeLessThan(1.2);
    }
  });
  it('textures only trunks that stand in the place, in a capped number', () => {
    const ch = RBK.chosenTrunks();
    expect(ch.length).toBeLessThanOrEqual(RBK.RB.trees);
    expect(ch.length).toBeGreaterThan(10);
    for (const t of ch) expect(inside(t.x, t.z), 'inside').toBe(true);
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThan(sum(full) * 0.62);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowrockbark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "light and colour" (src/world/hollowlight.js): the sun painted into the vertex colours the place already has (no triangles) and one soft mesh of ground shade and sun patches. No collider, no light, no motion.
describe('Harvest Hollow: light and colour (beauty pass)', async () => {
  const LCM = await import('../src/world/hollowlight.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name === LCM.LC.name);
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  it('adds one mesh of at most 500 triangles, not casting, with no collider', () => {
    const s = new THREE.Scene(), a = build(s), ms = meshes(s);
    expect(ms).toHaveLength(1);
    expect(trisOf(ms[0])).toBeLessThanOrEqual(500);
    expect(/** @type {THREE.Mesh} */ (ms[0]).castShadow).toBe(false);
    expect(a.colliders).toEqual(WITH_PLAN());
  });
  it('shades trees that stand inside the place, the same every time, and leaves the paths clear of ovals', () => {
    expect(JSON.stringify(LCM.treeShades())).toBe(JSON.stringify(LCM.treeShades()));
    expect(LCM.treeShades().length).toBeLessThanOrEqual(LCM.LC.trees);
    for (const t of LCM.treeShades()) expect(inside(t.x, t.z), 'tree inside').toBe(true);
    expect(LCM.pathPatches).toBeUndefined();
  });
  it('is about half on LOW, nothing on LITE, and the same under reduced motion', () => {
    const full = trisOf(meshes(build1(undefined))[0]);
    expect(trisOf(meshes(build1({ name: 'low', rung: 3 }))[0])).toBeLessThan(full * 0.62);
    expect(meshes(build1({ bare: true }))).toHaveLength(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(trisOf(meshes(s)[0])).toBe(full);
  });
  it('paints the crowns once, and a second pass changes nothing', () => {
    const s = new THREE.Scene(); build(s);
    const m = /** @type {THREE.Mesh} */ (s.children.find((c) => c.name === 'hollow:leaves'));
    expect(m.userData.lcGraded).toBe(true);
    const before = Array.from(m.geometry.attributes.color.array).join();
    LCM.gradeAll(s);
    expect(Array.from(m.geometry.attributes.color.array).join()).toBe(before);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowlight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "landmark and walls" (src/world/hollowlandmark.js): the burrow's grass skin, plank door on the mound's slope, roots, toadstools and tufts; the oak's limbs, leaf fringe, brackets and rope swing; the scarecrow's patches. Two merged meshes (one with the grass map), no collider, no motion.
describe('Harvest Hollow: landmark and walls (beauty pass)', async () => {
  const LMK = await import('../src/world/hollowlandmark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('hollow-lm:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  it('adds two meshes of at most 1,800 triangles (net of the door it replaces, under 1,500), not casting, and no collider', () => {
    const s = new THREE.Scene(), a = build(s), ms = meshes(s);
    expect(ms.map((m) => m.name).sort()).toEqual([LMK.LM.name, LMK.LM.skin].sort());
    const tris = sum(ms.map(trisOf));
    expect(tris, `landmark triangles ${tris}`).toBeLessThanOrEqual(1800);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(a.colliders).toEqual(WITH_PLAN());
  });
  it('plans the same tufts and toadstools every time, inside the place, off the paths and the doorstep, in capped numbers', () => {
    expect(JSON.stringify(LMK.tuftPlan())).toBe(JSON.stringify(LMK.tuftPlan()));
    expect(JSON.stringify(LMK.toadPlan())).toBe(JSON.stringify(LMK.toadPlan()));
    expect(LMK.tuftPlan().length).toBeGreaterThan(10);
    expect(LMK.tuftPlan().length).toBeLessThanOrEqual(LMK.LM.tufts);
    expect(LMK.toadPlan().length).toBeLessThanOrEqual(LMK.LM.toadstools);
    for (const t of [...LMK.tuftPlan(), ...LMK.toadPlan()]) {
      expect(inside(t.x, t.z, 1), 'inside').toBe(true);
      expect(P.pathGap(t.x, t.z), 'off the paths').toBeGreaterThan(0.4);
      expect(Math.hypot(t.x - P.BURROW.x, t.z - (P.BURROW.z + P.BURROW.r * 0.86 + 0.55)), 'off the doorstep').toBeGreaterThan(0.9);
    }
  });
  it("sets the door on the mound's slope, tilted back, at the burrow", () => {
    const F = LMK.doorFrame();
    expect(F.phi).toBeGreaterThan(0.2);
    expect(F.phi).toBeLessThan(0.9);
    expect(Math.abs(F.cx - P.BURROW.x)).toBeLessThan(0.01);
    expect(F.cz).toBeGreaterThan(P.BURROW.z + 1.5);
    expect(F.cz).toBeLessThan(P.BURROW.z + P.BURROW.r + 0.3);
  });
  it('is the same on a second build, about half on LOW, only the plain door on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThanOrEqual(sum(full) * 0.55);
    expect(low).toBeGreaterThan(0);
    const lite = meshes(build1({ bare: true })).map(trisOf);
    expect(lite).toHaveLength(1); // the door is still there, as a plain disc and ring
    expect(sum(lite)).toBeLessThan(150);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowlandmark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "first view" (src/world/hollowfirstview.js): dry-grass tufts in the cart lane's verge and the near meadow, and fallen leaves round the leaf heaps' feet. One merged mesh, no collider, no motion.
describe('Harvest Hollow: first view (beauty pass)', async () => {
  const FVW = await import('../src/world/hollowfirstview.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('hollow-fv:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  it('adds one mesh of at most 1,500 triangles, not casting, and no collider', () => {
    const s = new THREE.Scene(), a = build(s), ms = meshes(s);
    expect(ms.map((m) => m.name)).toEqual([FVW.FV.name]);
    const tris = sum(ms.map(trisOf));
    expect(tris, `first-view triangles ${tris}`).toBeLessThanOrEqual(1500);
    expect(tris).toBeGreaterThan(600);
    expect(/** @type {THREE.Mesh} */ (ms[0]).castShadow).toBe(false);
    expect(a.colliders).toEqual(WITH_PLAN());
  });
  it('plans the same tufts and leaves every time, inside the place, off the paths and the colliders, in capped numbers', () => {
    expect(JSON.stringify(FVW.tuftPlan())).toBe(JSON.stringify(FVW.tuftPlan()));
    expect(JSON.stringify(FVW.skirtPlan())).toBe(JSON.stringify(FVW.skirtPlan()));
    expect(FVW.tuftPlan().length).toBeGreaterThan(60);
    expect(FVW.tuftPlan().length).toBeLessThanOrEqual(FVW.FV.tufts);
    expect(FVW.skirtPlan().length).toBeGreaterThan(20);
    expect(FVW.skirtPlan().length).toBeLessThanOrEqual(P.LEAF_PILES.length * FVW.FV.leavesPerHeap);
    for (const t of [...FVW.tuftPlan(), ...FVW.skirtPlan()]) {
      expect(inside(t.x, t.z, 1), 'inside').toBe(true);
      expect(P.pathGap(t.x, t.z), 'off the paths').toBeGreaterThan(0.1);
      for (const c of P.hollowColliders()) expect(Math.hypot(t.x - c.x, t.z - c.z), 'off the colliders').toBeGreaterThan(c.r);
    }
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThanOrEqual(sum(full) * 0.62);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowfirstview.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "ground texture, round two" (src/world/hollowground.js, the shared nature kit): the lawn's own material is painted edge to edge (no new draw), and one merged dressing mesh (tufts, fieldstones, pebbles) sits in the life.
describe('Harvest Hollow: the painted ground (beauty pass, the nature kit)', async () => {
  const K = await import('../src/world/natureground.js');
  const HG = await import('../src/world/hollowground.js');
  const bytes = K.paintBytes(HG.HOLLOW_GROUND_RECIPE);
  const R = HG.HOLLOW_GROUND_RECIPE.box;
  const mode = (/** @type {number} */ x, /** @type {number} */ z) => bytes.data[(Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h) * bytes.w + Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w)) * 4 + 3] / 255;
  const dressOf = (/** @type {unknown} */ tier) => { const s = new THREE.Scene(), life = /** @type {{ dispose: () => void }} */ (build(s).life({ tier })); const d = /** @type {THREE.Mesh | undefined} */ (s.getObjectByName('natureground:dressing')); return { s, life, d, tris: d?.isMesh ? d.geometry.attributes.position.count / 3 : 0 }; };
  it('paints the lawn itself (no new mesh), keeps the paths calm and the open grass textured, and gives the old look back on dispose', () => {
    const s = new THREE.Scene(); build(s);
    const lawn = /** @type {THREE.Mesh} */ (s.children.find((c) => c.userData.ground && !c.userData.trail));
    expect(lawn.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) expect(mode((ax + bx) / 2, (az + bz) / 2), `path ${ax},${az}`).toBeLessThan(0.25);
    expect(mode(-8, 20)).toBeGreaterThan(0.3);
    const life = /** @type {{ dispose: () => void }} */ (build(s).life({}));
    life.dispose(); life.dispose();
  });
  it('strews at most 2,500 triangles in one mesh inside the life: same every time, LOW about half, LITE none, reduced motion the same', () => {
    const hi = dressOf(undefined), again = dressOf(undefined), low = dressOf({ name: 'low', rung: 3 }), lite = dressOf({ bare: true }), still = dressOf({ reducedMotion: true });
    expect(hi.tris).toBeGreaterThan(1000);
    expect(hi.tris).toBeLessThanOrEqual(2500);
    expect(again.tris).toBe(hi.tris);
    expect(still.tris).toBe(hi.tris);
    expect(low.tris / hi.tris).toBeGreaterThan(0.3);
    expect(low.tris / hi.tris).toBeLessThan(0.7);
    expect(lite.tris).toBe(0);
    expect(hi.s.children.filter((c) => c.name === 'natureground:dressing')).toEqual([]); // it lives in the life's group, not loose in the scene
    hi.life.dispose();
    expect(hi.d?.parent).toBeNull();
  });
  it('places the dressing the same every time, inside the place, off the paths, the colliders, the patch and the burrow, and draws no random number or clock', () => {
    const a = HG.hollowDressingPlacements();
    expect(JSON.stringify(HG.hollowDressingPlacements())).toBe(JSON.stringify(a));
    expect(a.length).toBeGreaterThan(40);
    const colliders = P.hollowColliders();
    for (const p of a) {
      expect(inside(p.x, p.z, 1), `${p.kind} inside`).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z} off the paths`).toBeGreaterThan(0);
      expect(colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r), `${p.kind} ${p.x},${p.z} off colliders`).toBe(true);
      expect(Math.hypot(p.x - P.BURROW.x, p.z - P.BURROW.z), 'off the burrow').toBeGreaterThan(P.BURROW.r);
    }
    expect(readSource('src/world/hollowground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// ---- the wind and motion pass (hollowwind.js): long grass beside the paths, small tumbling leaves, a breeze in the crowns, grass and cloth ----
const W = await import('../src/world/hollowwind.js');
describe('Harvest Hollow: wind and motion', () => {
  const grassTris = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); const life = a.life({ tier }); const g = /** @type {THREE.Mesh | undefined} */ (s.getObjectByName(W.WIND.grassName)); const n = g ? g.geometry.attributes.position.count / 3 : 0; life.dispose(); return n; };
  it('plans the same clumps every time, inside the place, off the paths, colliders, patch, green and points of interest', () => {
    const a = W.grassPlan(), b = W.grassPlan();
    expect(b).toEqual(a);
    expect(a.length).toBeGreaterThan(30);
    expect(a.length).toBeLessThanOrEqual(W.WIND.clumps);
    const colliders = P.hollowColliders();
    for (const g of a) {
      expect(inside(g.x, g.z, 2), 'inside').toBe(true);
      expect(P.pathGap(g.x, g.z), 'off the paths').toBeGreaterThan(0.9);
      expect(Math.hypot(g.x - P.GREEN.x, g.z - P.GREEN.z), 'off the green').toBeGreaterThan(P.GREEN.r);
      for (const c of colliders) expect(Math.hypot(g.x - c.x, g.z - c.z), 'off colliders').toBeGreaterThan(c.r + 0.5);
      for (const p of P.HOLLOW_POIS) expect(Math.hypot(g.x - p.x, g.z - p.z), 'off the points of interest').toBeGreaterThan(1.2);
    }
  });
  it('is one mesh; with the leaves at most 500 new triangles; LOW about half; LITE none of the grass', () => {
    const full = grassTris(undefined), low = grassTris({ name: 'low', rung: 3 }), lite = grassTris({ bare: true });
    expect(full).toBe(W.grassPlan().length * W.WIND.blades);
    expect(full + 2 * LP.LEAVES.count).toBeLessThanOrEqual(500);
    expect(low).toBeLessThanOrEqual(full * 0.55);
    expect(low).toBeGreaterThan(0);
    expect(lite).toBe(0);
  });
  it('keeps small leaves: 72, 36 and 24 on the settings, 12 to 15 cm, the same on a second build', () => {
    expect([W.leafCount(undefined), W.leafCount({ name: 'low', rung: 3 }), W.leafCount({ bare: true })]).toEqual([72, 36, 24]);
    const run = () => { const f = W.createLeafFall(72, false); f.update(12.3); const p = Array.from(f.mesh.geometry.attributes.position.array); f.dispose(); return p; };
    expect(run()).toEqual(run());
    const f = W.createLeafFall(72, false);
    for (let T = 0; T < 40; T += 3.7) {
      f.update(T);
      const p = f.mesh.geometry.attributes.position.array;
      for (let i = 0; i < 72; i++) { // corner 0 (base) to corner 2 (tip) of leaf i
        const o = i * 18, len = Math.hypot(p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]);
        expect(len, `leaf ${i} length`).toBeGreaterThan(0.11);
        expect(len, `leaf ${i} length`).toBeLessThan(0.16);
        expect(p[o + 1]).toBeGreaterThan(0.0);
      }
    }
    f.dispose();
  });
  const uniformsOf = (/** @type {any} */ mesh) => { const u = /** @type {any} */ ({}); mesh?.material?.onBeforeCompile?.({ uniforms: u, vertexShader: '#include <common>\n#include <begin_vertex>' }); return u; };
  it('holds still under reduced motion: every leaf on the grass, nothing in the air, the sway amount 0', () => {
    const s = new THREE.Scene(), life = build(s).life({ reducedMotion: true });
    const p = Array.from(/** @type {THREE.Mesh} */ (life.group.getObjectByName('hollow:leaves-falling')).geometry.attributes.position.array);
    for (let i = 0; i < 72; i++) for (let k = 0; k < 6; k++) expect(p[i * 18 + k * 3 + 1], 'on the ground').toBeLessThan(0.12);
    life.update(1, 1, undefined);
    expect(Array.from(/** @type {THREE.Mesh} */ (life.group.getObjectByName('hollow:leaves-falling')).geometry.attributes.position.array)).toEqual(p);
    expect(uniformsOf(s.getObjectByName('hollow:leaves')).uWindAmp.value).toBe(0);
    life.dispose();
  });
  it("sways crowns, the scarecrow's cloth, the tufts and the grass when the clock runs (not on LITE); never moves a collider", () => {
    const probe = (/** @type {any} */ opts, /** @type {string} */ name) => {
      const s = new THREE.Scene(), a = build(s), life = a.life(opts), m = /** @type {THREE.Mesh | undefined} */ (s.getObjectByName(name));
      const free = m?.geometry.attributes.aSway ? Array.from(m.geometry.attributes.aSway.array).filter((v, i) => i % 2 === 0 && v > 0).length : 0;
      const out = { amp: uniformsOf(m).uWindAmp?.value ?? null, free, colliders: JSON.stringify(a.colliders) };
      life.dispose();
      return out;
    };
    for (const name of ['hollow:leaves', 'hollowb:leaves', 'hollowb:apples', 'hollowb:cloth', 'hollowb:straw', W.WIND.grassName, 'hollow-lm:all']) {
      const live = probe({}, name);
      expect(live.amp, name).toBeGreaterThan(0);
      expect(live.free, `${name} has free vertices`).toBeGreaterThan(0);
    }
    expect(probe({ tier: { bare: true } }, 'hollow:leaves').amp, 'LITE: no sway').toBe(null);
    expect(probe({}, 'hollow:leaves').colliders).toBe(JSON.stringify(WITH_PLAN()));
    expect(W.crownWeight(P.GREAT_OAK.x, 0.5, P.GREAT_OAK.z), 'the foot of a trunk is fixed').toBe(0);
    expect(W.crownWeight(P.GREAT_OAK.x, 9, P.GREAT_OAK.z), 'the top of the oak moves most').toBeGreaterThan(1);
  });
  it('draws the leaves and the grass unlit (no black back faces), fine blades rooted within 3 cm of the clump place', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    const g = /** @type {THREE.Mesh} */ (s.getObjectByName(W.WIND.grassName)), lf = /** @type {THREE.Mesh} */ (life.group.getObjectByName('hollow:leaves-falling'));
    expect(/** @type {THREE.Material} */ (g.material).type).toBe('MeshBasicMaterial');
    expect(/** @type {THREE.Material} */ (lf.material).type).toBe('MeshBasicMaterial');
    const p = g.geometry.attributes.position.array, plan = W.grassPlan();
    for (let t = 0; t < p.length / 9; t++) {
      const c = plan[Math.floor(t / W.WIND.blades)], o = t * 9;
      expect(Math.hypot((p[o] + p[o + 3]) / 2 - c.x, (p[o + 2] + p[o + 5]) / 2 - c.z), 'root near the clump').toBeLessThan(0.031);
      expect(Math.hypot(p[o] - p[o + 3], p[o + 2] - p[o + 5]), 'blade width').toBeLessThan(0.101);
    }
    life.dispose();
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowwind.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "undergrowth" (src/world/hollowundergrowth.js): the kit's meadow of goldenrod, asters and seeding grass on the lane's banks and beside the north path. One kit draw, no collider, no light.
describe('Harvest Hollow: undergrowth (beauty pass)', async () => {
  const UGR = await import('../src/world/hollowundergrowth.js');
  const { meadowPlacements } = await import('../src/world/natureplant.js');
  const mk = (/** @type {any} */ o) => UGR.createHollowUndergrowth(o);
  const tri = (/** @type {any} */ o) => { const g = mk(o); const out = { t: g.info().triangles, d: g.info().drawCalls, n: g.objects.length }; g.dispose(); return out; };
  it('plans the same tufts every time, inside the place, off the paths, the green, the doorstep and every collider, in a capped number', () => {
    const a = meadowPlacements(UGR.meadowOptions()), b = meadowPlacements(UGR.meadowOptions());
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.length).toBeGreaterThan(30);
    expect(a.length).toBeLessThanOrEqual(UGR.UG.tufts);
    const cols = P.hollowColliders();
    for (const t of a) {
      expect(inside(t.x, t.z, 2), 'inside').toBe(true);
      expect(P.pathGap(t.x, t.z), 'off the paths').toBeGreaterThan(0.4);
      expect(Math.hypot(t.x - P.GREEN.x, t.z - P.GREEN.z), 'off the green').toBeGreaterThan(P.GREEN.r);
      expect(Math.hypot(t.x - P.BURROW.x, t.z - (P.BURROW.z + P.BURROW.r * 0.86 + 0.55)), 'off the doorstep').toBeGreaterThan(1.2);
      for (const c of cols) expect(Math.hypot(t.x - c.x, t.z - c.z), 'off colliders').toBeGreaterThan(c.r + 0.4);
    }
    expect(a.filter((t) => t.z > 10).length, 'the arrival banks are the thickest drift').toBeGreaterThan(a.length * 0.5);
  });
  it('is one kit draw under 2,500 triangles, in the life, with no collider; LOW at most half; LITE none', () => {
    const hi = tri(undefined), low = tri({ tier: { name: 'low', rung: 3 } }), lite = tri({ tier: { bare: true } });
    expect(hi.d).toBe(1);
    expect(hi.t, `undergrowth triangles ${hi.t}`).toBeLessThanOrEqual(UGR.UG.maxTriangles);
    expect(low.t).toBeLessThanOrEqual(hi.t * 0.55);
    expect(low.t).toBeGreaterThan(0);
    expect(lite).toEqual({ t: 0, d: 0, n: 0 });
    const s = new THREE.Scene(), a = build(s), life = a.life({});
    expect(life.group.children.filter((c) => c.name === UGR.UG.name)).toHaveLength(1);
    expect(a.colliders).toEqual(WITH_PLAN());
    life.dispose();
  });
  it('holds one still frame under reduced motion, and the same plants on a second build', () => {
    const pos = (/** @type {any} */ o) => { const g = mk(o); const m = /** @type {THREE.Mesh} */ (g.objects[0].children[0]); const out = Array.from(m.geometry.attributes.position.array).join(); g.dispose(); return out; };
    expect(pos({})).toBe(pos({}));
    const g = mk({ reducedMotion: true }), mesh = /** @type {THREE.Mesh} */ (g.objects[0].children[0]);
    const before = Array.from(mesh.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) g.update(i * 0.5, { x: 3, z: 20 });
    expect(Array.from(mesh.geometry.attributes.position.array).join()).toBe(before);
    g.dispose();
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowundergrowth.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "nature corners" (src/world/hollowcorners.js): three composed groups beside the cart lane and the orchard path (an oak limb with brackets and bracken, a stump with a snail and honey fungus, a fieldstone with windfall apples),
// one merged mesh and the kit's ferns, in the life. No collider, no light; the ferns sway on the life's clock.
describe('Harvest Hollow: nature corners (beauty pass)', async () => {
  const HC = await import('../src/world/hollowcorners.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const lifeOf = (/** @type {any} */ o) => {
    const s = new THREE.Scene(), a = build(s), life = /** @type {{ dispose: () => void }} */ (a.life({ scene: s, ...o }));
    const g = /** @type {THREE.Object3D | undefined} */ (s.getObjectByName('hollow:corners'));
    /** @type {THREE.Object3D[]} */ const ms = []; g?.traverse((c) => { if (/** @type {THREE.Mesh} */ (c).isMesh) ms.push(c); });
    return { s, a, life, g, tris: ms.reduce((n, c) => n + trisOf(c), 0), draws: ms.length };
  };
  const storySpots = [{ x: -9, z: -1.9 }, { x: -10.7, z: -3.6 }, { x: -11.3, z: -1.5 }, { x: -12.9, z: -1.3 }, { x: 3.3, z: -20.3 }];
  it('adds at most 2 draws and 2,500 triangles, not casting, and no collider', () => {
    const r = lifeOf(undefined);
    expect(r.draws).toBe(2);
    expect(r.tris, `corner triangles ${r.tris}`).toBeLessThanOrEqual(2500);
    expect(r.tris).toBeGreaterThan(1200);
    expect(/** @type {THREE.Mesh} */ (r.g?.children[0]).castShadow).toBe(false);
    expect(r.a.colliders).toEqual(WITH_PLAN());
    r.life.dispose(); r.life.dispose();
    expect(r.g?.parent).toBeNull();
  });
  it('sets every corner and its ferns inside the place, close beside a path, clear of every collider, spot and story point', () => {
    const colliders = P.hollowColliders(), spots = [...P.HOLLOW_POIS, ...storySpots];
    expect(HC.HOLLOW_CORNERS.map((c) => c.id)).toEqual(['log', 'stump', 'windfall']);
    for (const c of HC.HOLLOW_CORNERS) {
      for (const p of [{ x: c.x, z: c.z }, ...HC.cornerFerns(c)]) {
        expect(inside(p.x, p.z, 1), `${c.id} inside`).toBe(true);
        expect(P.pathGap(p.x, p.z), `${c.id} off the paths`).toBeGreaterThan(0.6);
        for (const k of colliders) expect(Math.hypot(p.x - k.x, p.z - k.z), `${c.id} off the colliders`).toBeGreaterThan(k.r + 0.4);
        for (const k of spots) expect(Math.hypot(p.x - k.x, p.z - k.z), `${c.id} clear of the spots`).toBeGreaterThan(1.4);
      }
      expect(P.pathGap(c.x, c.z), `${c.id} close to a path`).toBeLessThan(3.5);
      for (const f of HC.cornerFerns(c)) expect(f.scale, 'the kit size, never enlarged').toBeLessThanOrEqual(1);
    }
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const hi = lifeOf(undefined), again = lifeOf(undefined), low = lifeOf({ tier: { name: 'low', rung: 3 } }), lite = lifeOf({ tier: { bare: true } }), still = lifeOf({ reducedMotion: true });
    expect(again.tris).toBe(hi.tris);
    expect(still.tris).toBe(hi.tris);
    expect(low.tris).toBeGreaterThan(0);
    expect(low.tris, `LOW ${low.tris} of ${hi.tris}`).toBeLessThanOrEqual(hi.tris * 0.62);
    expect(lite.tris).toBe(0);
    expect(JSON.stringify(HC.cornerTriangles())).toBe(JSON.stringify(HC.cornerTriangles()));
    for (const r of [hi, again, low, lite, still]) r.life.dispose();
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/hollowcorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
