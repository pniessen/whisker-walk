// The Alpine Village contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world builder uses the plan's numbers (test/alpinevillage.contract.test.js holds the plan's own rows), the slope never drops her, every free point is walked to from the spawn,
// nothing stands on a path, the built place and its budget, the seams.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/alpineplan.js';
import { validateGround, MAX_PATH_GRADE } from '../src/ground.js';

stubCanvasDocument();
const { loadAlpineStages } = await import('../src/world/alpinestages.js');
await loadAlpineStages();
const { build } = await import('../src/world/alpine.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const W = await import('../src/world/alpinewoodpile.js');
const T = await import('../src/world/alpinetrees.js');

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const G = P.ALPINE_GROUND;
const B = P.ALPINE_BOUNDS;
const colliders = P.ALPINE_COLLIDERS();
const free = (/** @type {number} */ x, /** @type {number} */ z) => colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);
const STEP = 0.5;
const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
const cellOf = (/** @type {number} */ x, /** @type {number} */ z) => [Math.round((x - B.minX) / STEP), Math.round((z - B.minZ) / STEP)];
/** The cells she can walk to from the spawn: 0.5 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders. */
function flood() {
  const seen = new Uint8Array(nx * nz);
  const [si, sj] = cellOf(P.ALPINE_SPAWN.x, P.ALPINE_SPAWN.z);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [x2, z2] = at(p, q);
      if (!free(x2, z2) || !G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return seen;
}
const reached = flood();
const walkedTo = (/** @type {number} */ x, /** @type {number} */ z) => { const [i, j] = cellOf(x, z); return reached[i * nz + j] === 1; };

describe('Alpine Village: the world builder uses the plan', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, spawn, colliders, points of interest and the ground, with the north edge at the rock wall\'s face', () => {
    expect(area.name).toBe('Alpine Village');
    expect(area.name).toBe(P.ALPINEVILLAGE_NAME);
    expect(area.spawn).toEqual(P.ALPINEVILLAGE_SPAWN);
    expect(area.bounds).toEqual({ ...P.ALPINEVILLAGE_BOUNDS, minZ: P.ROCK_WALL.z + 0.4 }); // she stops a paw's width short of the wall
    expect(area.colliders).toEqual(P.alpineVillageColliders());
    expect(area.pois).toEqual(P.ALPINEVILLAGE_POIS.map((p) => ({ ...p })));
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.perches).toEqual([]); // the viewing hut's deck is the one perch, and it comes with the cable car (a later slice)
  });
  it('draws the sloped lawn at the plan\'s heights (not a flat plane) and lays the soft trails on it', () => {
    const lawn = /** @type {THREE.Mesh} */ (scene.children.find((c) => c.userData.ground && !c.userData.trail));
    const pos = lawn.geometry.attributes.position;
    let worst = 0, top = -1;
    for (let i = 0; i < pos.count; i++) {
      worst = Math.max(worst, Math.abs(pos.getZ(i) - P.slopeY(pos.getX(i), -pos.getY(i))));
      top = Math.max(top, pos.getZ(i));
    }
    expect(worst).toBeLessThan(1e-6);
    expect(top).toBeCloseTo(P.SLOPE.rise, 5); // 10 m up at the north edge
    const trail = /** @type {THREE.Mesh} */ (scene.getObjectByName('pathTrail'));
    const tp = trail.geometry.attributes.position;
    for (let i = 0; i < tp.count; i++) expect(tp.getY(i)).toBeGreaterThan(P.slopeY(tp.getX(i), tp.getZ(i)) - 1e-6);
  });
  it('draws the village, the peaks and the wall in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['alpine:peak', 'alpine:snow', 'alpine:wall', 'alpine:pine', 'alpine:flower', 'alpine:roof', 'alpine:plaster', 'alpine:fence', 'alpine:hay', 'alpine:wire']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.visible) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(24000); // the design's budget (docs/superpowers/specs/2026-12-10-alpine-village-design.md, section 9)
    expect(scene.children.length).toBeLessThan(80);
  });
  it('is quiet in slice 1: no life, no story, no jobs, no collectibles', () => {
    expect(area.collectibles).toEqual([]);
    expect(area.tippables).toEqual([]);
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Alpine Village: the walk (never stuck, never dropped)', () => {
  it('has a slope the ground accepts and nowhere steeper than the plan\'s cap or 1 in 3', () => {
    const grade = P.SLOPE.rise / (P.ALPINEVILLAGE_BOUNDS.maxZ - P.ALPINEVILLAGE_BOUNDS.minZ);
    expect(grade).toBeLessThan(MAX_PATH_GRADE);
    expect(Math.atan(grade) * 180 / Math.PI).toBeLessThan(P.SLOPE.maxDeg);
    expect(validateGround({ base: 0, strips: [{ x0: 0, z0: 42, y0: 0, x1: 0, z1: -42, y1: P.SLOPE.rise, width: 240 }] })).toEqual([]);
    for (const [x, z] of [[0, 42], [0, 0], [-30, -20], [47, -40], [0, -41.5]]) expect(G.y(x, z)).toBeCloseTo(P.slopeY(x, z), 2); // the ground the cat stands on is the ground that is drawn
  });
  it('never drops her: from every cell, a step to any open neighbour inside the bounds is legal (no ledge, no wall, no stair edge anywhere)', () => {
    let bad = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = at(i, j);
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const p = i + di, q = j + dj;
        if (p < 0 || q < 0 || p >= nx || q >= nz) continue;
        const [x2, z2] = at(p, q);
        if (!G.canStep(x, z, x2, z2) || !G.canStep(x2, z2, x, z)) bad++;
      }
    }
    expect(bad).toBe(0);
  });
  it('from the spawn she walks to every free point: nothing open is stranded', () => {
    expect(walkedTo(P.ALPINE_SPAWN.x, P.ALPINE_SPAWN.z)).toBe(true);
    let open = 0, miss = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = at(i, j);
      if (!free(x, z)) continue;
      open++;
      if (reached[i * nz + j] !== 1) miss++;
    }
    expect(open).toBeGreaterThan(10000);
    expect(miss).toBe(0);
  });
  it('walks to every place of interest, the three meadows, both stations\' doors and each hay hut\'s side, and every one is free ground', () => {
    for (const p of P.ALPINE_POIS) { expect(free(p.x, p.z), `${p.x},${p.z} is free`).toBe(true); expect(walkedTo(p.x, p.z), `${p.x},${p.z} is walked to`).toBe(true); }
    for (const m of [P.WEST_MEADOW, P.MID_MEADOW, P.EAST_MEADOW]) expect(walkedTo(m.x, m.z)).toBe(true);
    for (const s of [P.VALLEY_STATION, P.TOP_STATION]) expect(walkedTo(s.x, s.z + 3.2)).toBe(true);
    for (const h of P.HAY_HUTS) { expect(walkedTo(h.x, h.z + 2.5)).toBe(true); expect(walkedTo(h.x, h.z), 'between the feet').toBe(true); }
  });
  it('lets her pass the pasture\'s open gate on both runs, and the fence posts are the only solid things round it', () => {
    for (const z of [P.PASTURE.minZ, P.PASTURE.maxZ]) expect(walkedTo(P.PASTURE.gate.at, z), `the gate at z ${z}`).toBe(true);
    expect(walkedTo((P.PASTURE.minX + P.PASTURE.maxX) / 2, (P.PASTURE.minZ + P.PASTURE.maxZ) / 2)).toBe(true); // inside it
  });
  it('stands nothing on a path: every collider is clear of every path\'s edge, and the paths run end to end from the spawn lane', () => {
    for (const c of colliders) expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r - 1e-9);
    for (const g of P.PATHS) for (const [x1, z1, x2, z2] of g.segs) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      expect(free(x, z), `path point ${x.toFixed(1)},${z.toFixed(1)} is free`).toBe(true);
      expect(walkedTo(x, z), `path point ${x.toFixed(1)},${z.toFixed(1)} is walked to`).toBe(true);
    }
  });
  it('keeps the wall a limit: the area stops her short of its face, and no point of her ground is on or past it', () => {
    expect(B.minZ).toBeGreaterThan(P.ROCK_WALL.z);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (reached[i * nz + j] === 1) expect(at(i, j)[1]).toBeGreaterThan(P.ROCK_WALL.z);
  });
});

describe('Alpine Village: the seams', () => {
  it('is its own lazy download, with one stage, behind ?alpine=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.alpine).toBe('function');
    expect(AREA_ENTRY_MODULES.alpine).toEqual(['src/world/alpine.js']);
    const search = (/** @type {string} */ q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?alpine=1')).toBe('alpine');
      expect(search('')).toBeNull();
      expect(search('?alpine=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place or jobs; its walk count is the reserved one (src/reservedplaces.js) and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/alpine.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: true, storyRecord: 'alpine', map: null, jobs: null, walksKey: 'alpine' });
    expect(readSource('src/reservedplaces.js')).toMatch(/\balpine\b/);
  });
  it('uses only its own names: no real resort, street or person in the place\'s files', () => {
    const banned = /zermatt|matterhorn|innsbruck|chamonix|st\.? moritz|heidi|swiss|tirol|davos/i;
    for (const f of ['alpineplan', 'alpinevillageplan', 'alpine', 'alpinestageb', 'alpinestages', 'alpinekit', 'alpinebuildings', 'alpinelife', 'alpinelifemove']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

describe('Alpine Village: the life (slice 2)', () => {
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
  it('keeps every creature in the world, at every time, and gives the same pose for the same T', async () => {
    const M = await import('../src/world/alpinelifemove.js');
    const L = await import('../src/world/alpinevillagelifeplan.js');
    const o = /** @type {any} */ (M.newPose());
    for (let T = 0; T < 600; T += 7.3) {
      for (const h of L.HERD) { M.herdPose(h, T, undefined, o); expect(inside(o.x, o.z), `herd at ${T}`).toBe(true); const a = { ...o }; M.herdPose(h, T, undefined, o); expect(o).toEqual(a); }
      for (const s of L.SWALLOWS) { M.swallowPose(s, T, o); expect(inside(o.x, o.z), `swallow at ${T}`).toBe(true); }
      M.eaglePose(T, o); expect(inside(o.x, o.z), `eagle at ${T}`).toBe(true);
      for (const c of [L.CHEESEMAKER_DAIRY, L.CHEESEMAKER_FOUNTAIN]) { M.cheesemakerPose(c, T, undefined, o); expect(inside(o.x, o.z)).toBe(true); expect(free(o.x, o.z), `cheesemaker at ${T}`).toBe(true); }
    }
    M.roundPose(L.HERD[0], 0, 0.35, 9, o);
    expect([o.x, o.z]).toEqual([L.HERD[0].spot.x, L.HERD[0].spot.z]); // a round starts at its spot
  });
  it('lets the animals look up at the cat within their radius, gently: no one runs, flees or is chased', async () => {
    const M = await import('../src/world/alpinelifemove.js');
    const L = await import('../src/world/alpinevillagelifeplan.js');
    const o = /** @type {any} */ (M.newPose());
    const h = L.HERD[0];
    const rest = 8 + Math.hypot(h.route[0].x - h.spot.x, h.route[0].z - h.spot.z) / 0.35 - 7; // a moment into its first rest, standing
    M.herdPose(h, rest, undefined, o);
    const cat = at(o.x, o.z + 3);
    M.herdPose(h, rest, cat, o);
    expect(o.moving).toBe(0);
    expect(o.near && o.look > 0.9).toBe(true);
    expect(o.yaw).toBeCloseTo(0, 5); // she is due south of it: it faces her
    M.herdPose(h, rest, at(o.x, o.z + 30), o);
    expect(o.near || o.look > 0.01).toBe(false);
    const m = /** @type {any} */ (M.newPose());
    M.marmotPose(0, at(L.MARMOT.x + 4, L.MARMOT.z), m);
    expect(m.near && m.look > 0.9).toBe(true);
    const a = /** @type {any} */ (M.newPose()), b = /** @type {any} */ (M.newPose()); // the herd's pace is a stroll
    for (let T = 0; T < 200; T += 0.5) { M.roundPose(h, T, 0.35, 9, a); M.roundPose(h, T + 0.5, 0.35, 9, b); expect(Math.hypot(b.x - a.x, b.z - a.z) / 0.5).toBeLessThanOrEqual(0.36); }
  });
  it('keeps the marmot off every path and the herd in the pasture, with the counts the spec names', async () => {
    const L = await import('../src/world/alpinevillagelifeplan.js');
    expect(P.pathGap(L.MARMOT.x, L.MARMOT.z)).toBeGreaterThanOrEqual(3);
    for (const h of L.HERD) for (const p of [h.spot, ...h.route]) expect(p.x >= P.PASTURE.minX && p.x <= P.PASTURE.maxX && p.z >= P.PASTURE.minZ && p.z <= P.PASTURE.maxZ).toBe(true);
    expect(L.LIFE_COUNTS).toEqual({ cows: 3, goats: 2, swallows: 3, eagles: 1, marmots: 1, cheesemakers: 2 });
  });
  it('draws the herd, birds, marmot and cheesemakers; moves with the clock; holds still under reduced motion; disposes twice', () => {
    const run = (/** @type {boolean} */ reducedMotion, /** @type {{ x: number, z: number }} */ cat) => {
      const s = new THREE.Scene(), life = build(s).life({ reducedMotion });
      const poses = () => JSON.stringify({ ...life.state(), frames: 0 });
      const first = poses();
      for (let i = 0; i < 60; i++) life.update(0.1, i * 0.1, cat);
      const out = { first, last: poses(), names: life.group.children.map((/** @type {THREE.Object3D} */ c) => c.name), state: life.state() };
      life.dispose(); life.dispose(); life.update(0.016, 0, undefined);
      return out;
    };
    const far = at(B.maxX - 2, B.minZ + 2), live = run(false, far), held = run(true, far), greeted = run(false, at(P.FOUNTAIN.x + 3, P.FOUNTAIN.z));
    for (const k of ['alpine:cow:0', 'alpine:cow:2', 'alpine:goat:3', 'alpine:goat:4', 'alpine:swallow:0', 'alpine:swallow:2', 'alpine:eagle', 'alpine:marmot', 'alpine:cheesemaker:0', 'alpine:cheesemaker:1']) expect(live.names, k).toContain(k);
    expect(live.last).not.toBe(live.first);
    expect(held.last).toBe(held.first);
    expect(greeted.state.cheesemakers[1].look).toBeGreaterThan(0.5); // the fountain's cheesemaker greets her when she comes near
  });
  it('proves the nature kit: five choughs and six butterflies on the meadows, one draw call each, fewer on LOW, none on LITE, held under reduced motion', async () => {
    const L = await import('../src/world/alpinevillagelifeplan.js');
    const scene = new THREE.Scene(), make = (/** @type {any} */ ctx) => build(new THREE.Scene()).life(ctx);
    const life = build(scene).life({ reducedMotion: false, tier: { rung: 0 } });
    expect(scene.children.map((/** @type {THREE.Object3D} */ c) => c.name)).toEqual(expect.arrayContaining(['alpine:choughs', 'alpine:butterflies']));
    expect(life.choughs.info).toMatchObject({ count: L.CHOUGHS.length, drawCalls: 1 });
    expect(life.butterflies.info).toMatchObject({ count: L.BUTTERFLY_HOMES.length, drawCalls: 1 });
    expect(life.choughs.info.triangles + life.butterflies.info.triangles).toBeLessThan(5500);
    const lo = make({ reducedMotion: false, tier: { rung: 4 } }), lite = make({ reducedMotion: false, tier: { rung: 6 } }), bare = make({ reducedMotion: false, tier: { bare: true, rung: 7 } });
    expect(lo.choughs.info.count).toBe(3);
    expect(lo.butterflies.info.count).toBe(3);
    for (const l of [lite, bare]) { expect(l.choughs.info.count).toBe(0); expect(l.butterflies.info.count).toBe(0); }
    // the choughs are on the ground, look up at 6 m, flutter off at 3 m, land out of her reach, and come back
    const c0 = life.choughs.birds[0], home = { x: c0.x, z: c0.z };
    let T = 0;
    const tick = (/** @type {{ x: number, z: number } | undefined} */ cat, /** @type {number} */ secs) => { for (let i = 0; i < secs * 20; i++) { T += 0.05; life.update(0.05, T, cat); } };
    tick({ x: 0, z: 30 }, 3);
    expect(c0.y).toBeCloseTo(P.slopeY(c0.x, c0.z), 1);
    tick({ x: c0.x, z: c0.z + 5 }, 2);
    expect(c0.alert).toBeGreaterThan(0.8);
    tick({ x: c0.x, z: c0.z + 2.5 }, 0.1);
    expect(c0.mode).toBe(1);
    tick({ x: c0.x, z: c0.z + 2.5 }, 4);
    expect(c0.mode).toBe(2);
    expect(Math.hypot(c0.x - home.x, c0.z - home.z)).toBeGreaterThan(2);
    tick({ x: 0, z: 30 }, 30);
    expect(c0.mode).toBe(0);
    for (const b of life.choughs.birds) expect(inside(b.x, b.z)).toBe(true);
    // reduced motion: one pose, held; LOW and LITE and the others dispose cleanly
    const still = make({ reducedMotion: true }), first = JSON.stringify({ ...still.state(), frames: 0 });
    for (let i = 0; i < 40; i++) still.update(0.1, i * 0.1, { x: 31, z: -6 });
    expect(JSON.stringify({ ...still.state(), frames: 0 })).toBe(first);
    for (const l of [life, lo, lite, bare, still]) { l.dispose(); l.dispose(); }
  });
  it('birds and insects pass: two songbirds and two bees, two draws, about 2,300 triangles, inside the walk, off the lanes and every collider, half on LOW, none on LITE, steady under reduced motion, the same every time', async () => {
    const W2 = await import('../src/world/alpinewings.js'), V = await import('../src/world/alpinevillageplan.js');
    const make = (/** @type {any} */ tier, /** @type {boolean} */ still) => W2.createAlpineWings({ tier, reducedMotion: still });
    const a = make({ rung: 0 }, false), b = make({ rung: 0 }, false), lo = make({ rung: 4 }, false), lite = make({ rung: 6 }, false), bare = make({ bare: true, rung: 7 }, false), held = make({ rung: 0 }, true);
    expect(a.songbirds.info).toMatchObject({ count: 2, drawCalls: 1 });
    expect(a.bees.info).toMatchObject({ count: 2, drawCalls: 1 });
    expect(a.songbirds.info.triangles + a.bees.info.triangles).toBeLessThanOrEqual(2500);
    expect(lo.songbirds.info.count + lo.bees.info.count).toBeLessThanOrEqual(2);
    expect(lo.songbirds.info.triangles + lo.bees.info.triangles).toBeLessThanOrEqual((a.songbirds.info.triangles + a.bees.info.triangles) / 2 + 1);
    for (const l of [lite, bare]) { expect(l.songbirds.info.count).toBe(0); expect(l.bees.info.count).toBe(0); }
    // where they live: inside the walk, off every lane (with the lane's visible edge), clear of colliders, trees and rocks
    const solid = V.alpineVillageColliders();
    for (const h of [...W2.SONGBIRDS, ...W2.BEE_HOMES]) {
      expect(inside(h.x, h.z), `${h.x},${h.z} inside`).toBe(true);
      expect(V.pathGap(h.x, h.z), `${h.x},${h.z} off the lanes`).toBeGreaterThan(1.3);
      for (const c of solid) expect(Math.hypot(h.x - c.x, h.z - c.z), `${h.x},${h.z} clear of a collider`).toBeGreaterThan(c.r + 0.5);
    }
    // the same seed, the same story; the birds stay on grass off the lanes while she walks about; a held frame does not move
    const run = (/** @type {ReturnType<typeof make>} */ w, /** @type {number} */ secs) => { for (let i = 0; i < secs * 10; i++) w.update(i * 0.1, { x: 0, z: 34 }); return JSON.stringify([...w.songbirds.birds.map((/** @type {any} */ q) => [q.x, q.z, q.y]), ...w.bees.insects.map((/** @type {any} */ q) => [q.x, q.y, q.z])]); }
    expect(run(a, 40)).toBe(run(b, 40));
    for (const q of a.songbirds.birds) { expect(inside(q.x, q.z)).toBe(true); expect(V.pathGap(q.x, q.z)).toBeGreaterThan(-0.5); }
    const first = run(held, 0.1), last = run(held, 30);
    expect(last).toBe(first);
    expect(readSource('src/world/alpinewings.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const w of [a, b, lo, lite, bare, held]) { w.dispose(); w.dispose(); }
  });
  it('birds and insects, round two: the swallows and the eagle are the kit\'s soarers (one draw each, names kept), inside the walk, half on LOW, none on LITE, steady under reduced motion, the same every time', async () => {
    const S = await import('../src/world/alpinesoarers.js');
    const make = (/** @type {'high' | 'low' | 'lite'} */ q, /** @type {boolean} */ still) => S.createAlpineSoarers({ reducedMotion: still }, q);
    const a = make('high', false), b = make('high', false), lo = make('low', false), lite = make('lite', false), held = make('high', true);
    expect(a.objects.map((o) => o.name)).toEqual(['alpine:swallow:0', 'alpine:swallow:1', 'alpine:swallow:2', 'alpine:eagle']);
    expect([...a.swallows, a.eagle].every((g) => g.info.count === 1 && g.info.drawCalls === 1)).toBe(true);
    const tris = (/** @type {ReturnType<typeof make>} */ s) => [...s.swallows, s.eagle].reduce((n, g) => n + g.info.triangles, 0);
    expect(tris(a)).toBeLessThanOrEqual(4 * 800);
    expect(lo.swallows.map((g) => g.info.count)).toEqual([1, 0, 1]);
    expect(tris(lo)).toBeLessThan(tris(a));
    expect(tris(lite)).toBe(0);
    const run = (/** @type {ReturnType<typeof make>} */ s, /** @type {number} */ secs) => { for (let i = 0; i < secs * 10; i++) s.update(i * 0.1, { x: 0, z: 34 }); return JSON.stringify([...s.swallows, s.eagle].flatMap((g) => g.birds.map((/** @type {any} */ q) => [q.x, q.z, q.y]))); };
    expect(run(a, 60)).toBe(run(b, 60));
    for (let T = 0; T < 600; T += 7.3) { run(a, 0); a.update(T, undefined); for (const g of [...a.swallows, a.eagle]) for (const q of g.birds) expect(inside(q.x, q.z), `soarer at ${T}`).toBe(true); }
    const first = run(held, 0.1), last = run(held, 30);
    expect(last).toBe(first);
    expect(readSource('src/world/alpinesoarers.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const s of [a, b, lo, lite, held]) { s.dispose(); s.dispose(); }
  });
  it('is pure and seeded, loads with the stage chunk behind the one flag, and its sound is the existing ambient layers', () => {
    for (const f of ['src/world/alpinelifemove.js', 'src/world/alpinelife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/alpinelifemove.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/alpine.js')).not.toMatch(/alpinelife\.js/);
    expect(readSource('src/world/alpinestageb.js')).toMatch(/createAlpineLife/);
    expect(readSource('src/audioambient.js')).toMatch(/areaKey === 'alpine'/);
  });
  it('trickles water from the fountain bowl: pooled, capped, seeded, inside the basin, LOW half, LITE none, frozen under reduced motion, no new light or collider', async () => {
    const D = await import('../src/world/alpinefountaindrips.js');
    const F = P.FOUNTAIN;
    expect(readSource('src/world/alpinefountaindrips.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(D.dripSpots(12)).toEqual(D.dripSpots(12)); // same seed, same result
    const lip = 3, water = 1;
    for (const s of D.dripSpots(12)) for (let t = 0; t < 30; t += 0.37) {
      const d = D.dripAt(s, t, lip, water), r = Math.hypot((d.fall ? d.x : d.rx) - F.x, (d.fall ? d.z : d.rz) - F.z);
      expect(r).toBeGreaterThan(0.3); expect(r).toBeLessThan(F.r - 0.28); // outside the pillar, inside the basin's water
      if (d.fall) { expect(d.y).toBeLessThanOrEqual(lip); expect(d.y).toBeGreaterThanOrEqual(water); }
      expect(d).toEqual(D.dripAt(s, t, lip, water));
    }
    for (const c of colliders) if (!(c.x === F.x && c.z === F.z)) for (const s of D.dripSpots(12)) expect(Math.hypot(F.x + Math.cos(s.a) * 0.78 - c.x, F.z + Math.sin(s.a) * 0.78 - c.z)).toBeGreaterThanOrEqual(c.r); // clear of every other collider
    expect([D.dripSlots(null), D.dripSlots({ name: 'low' }), D.dripSlots({ shadows: false }), D.dripSlots({ bare: true })]).toEqual([24, 12, 0, 0]);
    const run = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion) => {
      const s = new THREE.Scene(), before = { lights: 0, meshes: 0 };
      s.traverse((o) => { if (/** @type {any} */ (o).isLight) before.lights++; });
      const life = build(s).life({ reducedMotion, tier }), pts = [];
      s.traverse((o) => { if (o instanceof THREE.Points && o.name === 'alpine:fountaindrips') pts.push(o); });
      const snap = () => JSON.stringify([...(pts[0]?.geometry.getAttribute('position').array ?? [])]);
      const a = snap(); for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1, undefined);
      const b = snap(); let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
      const out = { n: pts.length, count: pts[0]?.geometry.drawRange.count ?? 0, a, b, lights: lights - before.lights };
      life.dispose(); return out;
    };
    const hi = run(null, false), lo = run({ name: 'low' }, false), lite = run({ shadows: false }, false), still = run(null, true);
    expect([hi.n, hi.count, lo.count, lite.count]).toEqual([1, 24, 12, 0]);
    expect(hi.b).not.toBe(hi.a); // it moves
    expect(still.b).toBe(still.a); // reduced motion holds one frame
    expect(still.a).toBe(run(null, true).a); // the same frame every time
    expect(hi.lights + lo.lights + still.lights).toBe(0);
  });
  it('keeps the fountain\'s water cheap: one merged mesh of 1728 triangles (4-sided tubes) plus the one Points, so two new draws; the rim stones are 20-faced', () => {
    const s = new THREE.Scene(), life = build(s).life({ reducedMotion: false, tier: null });
    const water = [], pts = [];
    s.traverse((o) => { if (o instanceof THREE.Mesh && o.name.startsWith('alpine:fountain')) water.push(o); if (o instanceof THREE.Points && o.name === 'alpine:fountaindrips') pts.push(o); });
    expect(water.map((m) => m.name)).toEqual(['alpine:fountainwater']); // arcs, plume, streaks and rings in one draw
    const g = water[0].geometry;
    expect((g.index ? g.index.count : g.attributes.position.count) / 3).toBe(1728); // 12 arcs 8x4, 6 plume 6x4, 48 streaks of 8, 12 rings of 24
    expect(water.length + pts.length).toBe(2);
    life.dispose();
    expect(readSource('src/world/alpinebuildings.js')).toMatch(/lump\(c, 'stone'[^\n]*\{ detail: 0 \}/);
  });
});

describe('Alpine Village: firewood stacked at the chalets (beauty pass)', () => {
  const high = W.woodpilePlan(P.CHALETS, 'high'), low = W.woodpilePlan(P.CHALETS, 'low');
  const countLogs = (/** @type {typeof high} */ plan) => plan.reduce((n, p) => n + p.logs.length, 0);
  const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
  const meshesIn = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isMesh) n++; }); return n; };
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  it('puts one neat pile on the outer side wall of each of the six chalets, the same every time', () => {
    expect(high.map((p) => p.i)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(W.woodpilePlan(P.CHALETS, 'high')).toEqual(high);
    for (const p of high) {
      expect(p.logs.length).toBe(17);
      expect(Math.sign(p.chalet.x)).toBe(p.side);
    }
  });
  it('keeps every log inside its chalet\'s own collider circle, against the wall, and clear of every other collider, so no new collider is needed', () => {
    for (const p of high) for (const l of p.logs) {
      const wx = p.chalet.x + l.x, wz = p.chalet.z + l.z;
      expect(Math.abs(l.x), 'against the side wall').toBeLessThanOrEqual(3.45 + 1e-9);
      expect(Math.abs(l.x)).toBeGreaterThanOrEqual(3.2);
      expect(Math.abs(l.z), 'within 0.9 m of the chalet\'s z').toBeLessThanOrEqual(0.9);
      expect(Math.hypot(wx - p.chalet.x, wz - p.chalet.z)).toBeLessThanOrEqual(3.6);
      for (const c of colliders) if (c.x !== p.chalet.x || c.z !== p.chalet.z) expect(Math.hypot(wx - c.x, wz - c.z), `${wx},${wz}`).toBeGreaterThanOrEqual(c.r);
      expect(l.y).toBeLessThanOrEqual(0.9);
    }
  });
  it('draws LOW at half the piles, LITE none, and under 1,800 triangles in one mesh with no light and no collider', () => {
    expect(W.woodpileLevel(null)).toBe('high');
    expect(W.woodpileLevel({ name: 'low' })).toBe('low');
    expect(W.woodpileLevel({ shadows: false })).toBe('low');
    expect(W.woodpileLevel({ rung: 3 })).toBe('low');
    expect(W.woodpileLevel({ bare: true })).toBe('lite');
    expect(W.woodpileLevel({ rung: 7 })).toBe('lite');
    expect(countLogs(low)).toBeLessThanOrEqual(countLogs(high) / 2);
    expect(countLogs(low)).toBeGreaterThan(0);
    expect(W.woodpilePlan(P.CHALETS, 'lite')).toEqual([]);
    const g = W.woodpileGeometry(high);
    expect(tris(g)).toBeLessThan(1800);
    expect(tris(W.woodpileGeometry(low))).toBeLessThan(tris(g) / 2 + 1);
    g.dispose();
    const mk = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion) => { const s = new THREE.Scene(), life = build(s).life({ reducedMotion, tier }); return { s, life }; };
    const hi = mk(null, false), lo = mk({ name: 'low' }, false), lite = mk({ bare: true }, false);
    const own = (/** @type {any} */ l) => meshesIn(l.group) - ['marmots', 'hare', 'burrow'].reduce((n, k) => n + meshesIn(l.wild[k].object), 0); // the nature kit's animals drop out on LITE too: they have their own row
    expect(own(hi.life) - own(lite.life), 'one new draw').toBe(1);
    expect(own(lo.life) - own(lite.life)).toBe(1);
    expect(lights(hi.s)).toBe(0);
    expect(hi.life.woodpiles.castShadow).toBe(false);
    expect(lite.life.woodpiles).toBeUndefined();
    expect(build(new THREE.Scene()).colliders).toEqual(P.alpineVillageColliders());
    for (const k of ['update', 'state', 'dispose', 'group']) expect(hi.life, k).toHaveProperty(k);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
  });
  it('holds the same frame under reduced motion, every time, and frees what it made', () => {
    const frame = (/** @type {boolean} */ rm) => { const { life } = { life: build(new THREE.Scene()).life({ reducedMotion: rm }) }; const a = Array.from(life.woodpiles.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 30 }); const b = Array.from(life.woodpiles.geometry.attributes.position.array).join(); life.dispose(); return [a, b]; };
    const [a, b] = frame(true), [c, d] = frame(true), [e, f] = frame(false);
    expect(b).toBe(a); expect(c).toBe(a); expect(d).toBe(a); expect(e).toBe(a); expect(f).toBe(a);
  });
  it('draws no random number, no clock, and no words', () => {
    expect(readSource('src/world/alpinewoodpile.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// ---- slice 4: the story (The Bells of the Village, src/placestory/alpine/) -----------------------------------------------------------------------------------------------------------------------
const { storyRow } = await import('../src/placestory/hook.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { start: startStory } = await import('../src/placestory/alpine/index.js');
const SR = await import('../src/placestory/alpine/rules.js');
const SS = await import('../src/placestory/alpine/spots.js');
const { ALPINE_LINES } = await import('../src/placestory/alpine/words.js');
const { phrase } = await import('../src/clanphrases.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = /** @type {any[]} */ ([]), said = /** @type {string[]} */ ([]), trills = /** @type {number[]} */ ([]);
  const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
  const host = /** @type {any} */ ({
    place: 'alpine', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
    walk: { audio: { chime() {}, trill: (/** @type {number} */ v) => trills.push(v), findChime() {} } },
    ground: area.ground,
    add: (/** @type {any} */ o) => { scene.add(o); return o; },
    say: (/** @type {string} */ t) => { said.push(t); },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  });
  let t = 0;
  const story = startStory(host);
  const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
  const rig = {
    scene, cat, writes, said, story, frame, trills, area,
    frames: (/** @type {number} */ secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, 0, p.z); frame(); },
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    /** walks the cat from where she is to `p` in 1 m steps (the animal keeps her steps) */
    walkTo(/** @type {{ x: number, z: number }} */ p) {
      const n = Math.max(1, Math.ceil(Math.hypot(p.x - cat.position.x, p.z - cat.position.z) / 1));
      const x0 = cat.position.x, z0 = cat.position.z;
      for (let i = 1; i <= n; i++) { cat.position.set(x0 + ((p.x - x0) * i) / n, 0, z0 + ((p.z - z0) * i) / n); frame(0.25); }
    },
    /** one animal: to its meadow, call it, home by the way she came */
    bring(/** @type {number} */ i) {
      this.walkTo({ x: SS.ANIMALS[i].at.x + 2, z: SS.ANIMALS[i].at.z });
      const line = this.press();
      this.walkTo({ x: SS.HOME.x, z: SS.HOME.z });
      this.frames(4);
      return line;
    },
  };
  return rig;
}

describe('Alpine Village: the story (The Bells of the Village)', () => {
  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(storyRow('alpine')).toBeTruthy();
    expect(STORY_PLACE_IDS).toContain('alpine');
    expect(Object.keys(cleanPlaceStories({ alpine: { step: 2, flags: 1 } }))).toEqual(['alpine']);
    const src = ['index', 'rules', 'props', 'cue', 'spots', 'words'].map((f) => readSource(`src/placestory/alpine/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/alpine/rules.js')).not.toMatch(/from 'three'/);
  });
  it('keeps its words plain: no banned word, every id in the phrase table (both word sets share it), nothing that names a real place', () => {
    const banned = /\b(scary|dark|lost|trapped|hurt|dead|grave|haunted|fight|fall|falls|drop|edge|cliff|storm|avalanche|swiss|alps|yodel)\b/i;
    for (const [id, text] of Object.entries(ALPINE_LINES)) {
      expect(text, id).not.toMatch(banned);
      expect(phrase(id), id).toBe(text);
    }
  });
  it('has every spot on ground she can reach and clear of every collider', () => {
    const solid = [...P.ALPINE_COLLIDERS()];
    const spots = { ...Object.fromEntries(SS.ANIMALS.flatMap((a) => [[`${a.id}`, a.at], [`${a.id}-rest`, a.rest]])), home: SS.HOME, bell: SS.BELL_POST, cheese: SS.CHEESE };
    for (const [name, p] of Object.entries(spots)) {
      expect(walkedTo(p.x, p.z), `${name} is reached`).toBe(true);
      if (name !== 'bell' && name !== 'cheese') expect(solid.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r), `${name} stands in a collider`).toBe(false);
    }
    expect(solid.some((c) => Math.hypot(SS.BELL_POST.x - c.x, SS.BELL_POST.z - c.z) < c.r + 1.2), 'the bell post is clear of every collider').toBe(false);
  });
  it('plays whole, in the story\'s order, with no save write, and each animal ends up at home', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(ALPINE_LINES['alpine.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.BRUNA);
    expect(rig.bring(0)).toBe(ALPINE_LINES['alpine.prompt.call1']);
    expect(rig.story.beat).toBe(SR.BEAT.HEIDI);
    expect(rig.story.state).toMatchObject({ home: 1, cheese: true, fountain: false });
    expect(rig.bring(1)).toBe(ALPINE_LINES['alpine.prompt.call2']);
    expect(rig.story.state).toMatchObject({ home: 2, fountain: true });
    expect(rig.bring(2)).toBe(ALPINE_LINES['alpine.prompt.call3']);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state.toll).toBeGreaterThanOrEqual(0);
    rig.frames(SR.TOLL_S + 1);
    expect(rig.said).toEqual(expect.arrayContaining([ALPINE_LINES['alpine.story.home1'], ALPINE_LINES['alpine.story.home2'], ALPINE_LINES['alpine.story.home3'], ALPINE_LINES['alpine.story.thanks']]));
    expect(rig.said.at(-1)).toBe(ALPINE_LINES['alpine.story.thanks']);
    expect(rig.story.herd.every((h) => h.phase === 'home')).toBe(true);
    expect(rig.story.herd.every((h, i) => Math.hypot(h.x - SS.ANIMALS[i].rest.x, h.z - SS.ANIMALS[i].rest.z) < 0.1)).toBe(true);
    expect(rig.writes).toEqual([]);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
  });
  it('offers the call only for the bell that rings, only near it, and says what to press', () => {
    const rig = storyRig();
    rig.at(SS.ANIMALS[1].at); // (Heidi's meadow: her bell is not ringing yet)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SS.ANIMALS[0].at.x + SS.CALL_R + 3, z: SS.ANIMALS[0].at.z });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SS.ANIMALS[0].at.x + 2, z: SS.ANIMALS[0].at.z });
    expect(rig.story.prompt(rig.cat.position)).toMatch(/^E — call /);
  });
  it('rings its bell (sooner as she nears), and a glow shows where it is after the wait, never before', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at({ x: SS.ANIMALS[0].at.x + 30, z: SS.ANIMALS[0].at.z });
    rig.frames(20);
    expect(rig.trills.length).toBeGreaterThan(0);
    expect(rig.trills.every((v) => v === SS.ANIMALS[0].pitch)).toBe(true);
    expect(SR.ringEvery(2)).toBeLessThan(SR.ringEvery(60));
    expect(rig.story.state.shimmer).toBe(false);
    rig.frames(SR.SHIMMER_S);
    expect(rig.story.state.shimmer).toBe(true);
  });
  it('cannot be stalled: a walk that does nothing sees each animal brought home by the story', () => {
    const rig = storyRig();
    rig.at({ x: 0, z: 36 });
    rig.frames(SR.NUDGE_S * 3 + 10, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state.home).toBe(3);
    expect(rig.writes).toEqual([]);
  });
  it('lets an animal follow only along her own steps, never ahead of her and never closer than the gap', () => {
    const cat = { x: 0, z: 0 };
    const f = SR.newFollow({ x: -4, z: 0 }, cat);
    for (let i = 0; i < 400; i++) {
      cat.x += 0.5; cat.z = Math.sin(cat.x * 0.3) * 3; // a wiggling walk
      SR.followStep(f, cat, 0.25);
      expect(f.x).toBeLessThanOrEqual(cat.x + 1e-6);
      expect(SR.pathLeft(f, cat)).toBeGreaterThanOrEqual(SR.GAP - 1e-6);
    }
    expect(Math.hypot(cat.x - f.x, cat.z - f.z)).toBeLessThan(12);
  });
  it('draws its things as plain meshes the host can free, and holds still under reduced motion', () => {
    const rig = storyRig({ reducedMotion: true });
    const names = /** @type {string[]} */ ([]);
    rig.scene.traverse((o) => { if (o.name.startsWith('alpine-story:')) names.push(o.name); });
    for (const n of ['cow', 'goat', 'shimmer', 'bubble', 'cheese', 'sparkle', 'village-bell']) expect(names, n).toContain(`alpine-story:${n}`);
    const first = rig.story.herd.map((h) => `${h.x},${h.z}`).join();
    rig.frames(30);
    expect(rig.story.herd.map((h) => `${h.x},${h.z}`).join()).toBe(first);
  });
});

describe('Alpine Village: the rock and bark pass (weathering laid on the rock wall, the chalets and the boulders)', async () => {
  const S = await import('../src/world/alpinestone.js');
  const weather = (/** @type {Record<string, unknown>} */ ctx) => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const life = area.life({ reducedMotion: false, ...ctx });
    return { scene, life, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('alpine:weather')) };
  };
  const tris = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const posOf = (/** @type {THREE.Mesh | undefined} */ m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array);
  it('is one mesh, one draw call, under 2,500 triangles, and the same every time (seeded, no clock)', () => {
    const a = weather({}), b = weather({});
    expect(a.scene.children.filter((c) => c.name === 'alpine:weather')).toHaveLength(1);
    expect(tris(a.mesh)).toBeGreaterThan(1500);
    expect(tris(a.mesh)).toBeLessThanOrEqual(2500);
    expect(posOf(a.mesh)).toEqual(posOf(b.mesh));
    expect(readSource('src/world/alpinestone.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the place and clear of every path (nothing low enough to be walked on lies on one)', () => {
    const p = /** @type {THREE.Mesh} */ (weather({}).mesh).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x >= P.ALPINEVILLAGE_BOUNDS.minX - 1 && x <= P.ALPINEVILLAGE_BOUNDS.maxX + 1, `x ${x}`).toBe(true);
      expect(z >= P.ROCK_WALL.z - 0.01 && z <= P.ALPINEVILLAGE_BOUNDS.maxZ, `z ${z}`).toBe(true);
      if (y < P.slopeY(x, z) + 0.35) expect(P.pathGap(x, z), `low piece at ${x}, ${z} lies on a path`).toBeGreaterThan(0);
    }
  });
  it('LOW draws about half, LITE none; reduced motion is the same still picture (nothing moves); dispose takes it away', () => {
    const high = weather({}), low = weather({ tier: { name: 'low' } }), lite = weather({ tier: { shadows: false } });
    expect(tris(low.mesh)).toBeLessThanOrEqual(tris(high.mesh) * 0.55);
    expect(tris(low.mesh)).toBeGreaterThan(0);
    expect(lite.mesh).toBeUndefined();
    const still = weather({ reducedMotion: true }), before = posOf(still.mesh);
    for (let i = 0; i < 20; i++) still.life.update(1 / 30, i / 30, { x: 0, z: 30 });
    expect(posOf(still.mesh)).toEqual(before);
    high.life.dispose();
    expect(high.scene.getObjectByName('alpine:weather')).toBeUndefined();
  });
  it('colours the boulders in their own vertices (moss on top and at the foot, no triangles laid on), and covers the six chalets and the dairy', () => {
    /** @type {THREE.BufferGeometry[]} */ const got = [];
    const c = { kit: { put: (/** @type {string} */ _k, /** @type {THREE.Material} */ _m, /** @type {THREE.BufferGeometry} */ g) => { got.push(g); } }, M: { paint: new THREE.MeshBasicMaterial() } };
    S.boulder(c, 0x7d7466, 0, 0, 0, 1, 61, { detail: 1, squash: 0.65 });
    expect(got).toHaveLength(1);
    expect(got[0].attributes.position.count / 3).toBe(80); // the icosahedron's own faces and nothing more
    const col = got[0].attributes.color, pos = got[0].attributes.position;
    let mossy = 0, plain = 0;
    for (let i = 0; i < col.count; i++) { if (col.getY(i) > col.getX(i) * 1.03) mossy++; else plain++; }
    expect(mossy).toBeGreaterThan(5);
    expect(plain).toBeGreaterThan(5); // moss in places, bare stone between
    expect(S.houses()).toHaveLength(P.CHALETS.length + 1);
  });
  it('the wall is courses that run its whole length: no cracks, loose shelves or flat lichen triangles', () => {
    expect(readSource('src/world/alpinestone.js')).not.toMatch(/weatherRock|LICHEN\[Math|ledges: a slab/);
    const acc = S.makeAcc(false);
    S.weatherWall(acc);
    expect(acc.triangles()).toBeGreaterThan(300);
    expect(acc.triangles()).toBeLessThan(1000);
  });
});

describe('Alpine Village: the nature kit\'s marmots, hare and burrow', () => {
  const mk = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion = false) => build(new THREE.Scene()).life({ reducedMotion, tier });
  const meshes = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isMesh) n++; }); return n; };
  it('puts two marmots at the burrow under the north wall and one hare on the meadow, one draw call each, off the paths, feet on the slope', async () => {
    const L = await import('../src/world/alpinevillagelifeplan.js'), V = await import('../src/world/alpinevillageplan.js');
    const life = mk({ rung: 0 }), { marmots, hare, burrow } = life.wild;
    expect([marmots.info.count, hare.info.count, burrow.info.count]).toEqual([2, 1, 1]);
    for (const r of [marmots, hare, burrow]) { expect(r.info.drawCalls).toBe(1); expect(meshes(r.object)).toBe(1); }
    expect(marmots.info.triangles / 2).toBeLessThanOrEqual(900);
    expect(hare.info.triangles).toBeLessThanOrEqual(900);
    for (const p of [...L.MARMOTS, L.HARE, L.MARMOT_BURROW]) expect(V.pathGap(p.x, p.z), `${p.x},${p.z}`).toBeGreaterThan(1);
    for (const m of L.MARMOTS) expect(Math.hypot(/** @type {number[]} */ (m.den)[0] - L.MARMOT_BURROW.x, /** @type {number[]} */ (m.den)[1] - L.MARMOT_BURROW.z)).toBeLessThan(1.2);
    const arr = /** @type {THREE.Mesh} */ (hare.object.children[0]).geometry.attributes.position.array;
    let low = Infinity;
    for (let i = 0; i < arr.length; i += 3) low = Math.min(low, arr[i + 1] - V.slopeY(arr[i], arr[i + 2]));
    expect(Math.abs(low)).toBeLessThan(0.06);
    life.dispose();
  });
  it('draws about half on LOW (one marmot and the hare, leaner), none on LITE, and holds still under reduced motion', () => {
    const hi = mk({ rung: 0 }), lo = mk({ rung: 4 }), lite = mk({ rung: 7 }), bare = mk({ rung: 0, bare: true });
    expect(lo.wild.marmots.info.count).toBe(1);
    expect(lo.wild.marmots.info.triangles).toBeLessThan(hi.wild.marmots.info.triangles / 2);
    expect(lo.wild.burrow.info.triangles).toBeLessThan(hi.wild.burrow.info.triangles);
    for (const l of [lite, bare]) for (const k of ['marmots', 'hare', 'burrow']) expect(l.wild[k].info.count, k).toBe(0);
    const held = mk({ rung: 0 }, true), first = JSON.stringify(held.state().wild);
    for (let i = 0; i < 40; i++) held.update(0.1, i * 0.1, { x: 10, z: -36 });
    expect(JSON.stringify(held.state().wild)).toBe(first);
    for (const l of [hi, lo, lite, bare, held]) { l.dispose(); l.dispose(); }
  });
  it('meets the cat calmly: the marmots sit up, then trot home to the burrow and turn to watch her; the hare stays on its meadow', async () => {
    const L = await import('../src/world/alpinevillagelifeplan.js');
    const life = mk({ rung: 0 }), w = () => life.state().wild;
    for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1, { x: L.MARMOT.x, z: L.MARMOT.z + 30 });
    for (let i = 0; i < 40; i++) life.update(0.1, 4 + i * 0.1, { x: L.MARMOT.x, z: L.MARMOT.z + 6 });
    expect(w()[0].alert).toBeGreaterThan(0.8);
    expect(w()[0].sit).toBeGreaterThan(0.5);
    for (let i = 0; i < 120; i++) life.update(0.1, 8 + i * 0.1, { x: L.MARMOT.x + 0.2, z: L.MARMOT.z + 1.6 });
    for (const [k, m] of L.MARMOTS.entries()) expect(Math.hypot(w()[k].x - /** @type {number[]} */ (m.den)[0], w()[k].z - /** @type {number[]} */ (m.den)[1]), `marmot ${k}`).toBeLessThan(0.6);
    const hareAt = w()[2];
    expect(Math.hypot(hareAt.x - L.HARE.x, hareAt.z - L.HARE.z)).toBeLessThan(8);
    life.dispose();
  });
});

describe('Alpine Village: the painted ground (the shared nature kit, src/world/natureground*.js; alpineground.js)', async () => {
  const K = await import('../src/world/natureground.js');
  const AG = await import('../src/world/alpineground.js');
  const scene = new THREE.Scene();
  build(scene);
  const lawn = /** @type {THREE.Mesh} */ (scene.children.find((c) => c.userData.ground && !c.userData.trail));
  const bytes = K.paintBytes(AG.ALPINE_GROUND_RECIPE);
  const R = AG.ALPINE_GROUND_RECIPE.box;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w), j = Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };
  it('paints the sloped lawn itself, edge to edge (its material is the kit\'s meadow, read by world x and z), with no new mesh and the slope untouched', () => {
    expect(lawn.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(lawn.material.name).toBe('natureground:meadow');
    expect(R).toEqual({ minX: -80, maxX: 80, minZ: -80, maxZ: 80 }); // the lawn is builder.ground(160)
    expect(scene.children.filter((c) => c.name.startsWith('natureground'))).toEqual([]);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
  });
  it('paints worn earth on the paths (the calmest strip), scree at the wall foot and keeps the open meadow textured', () => {
    const mode = (/** @type {number} */ x, /** @type {number} */ z) => at(x, z)[3] / 255;
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) expect(mode((ax + bx) / 2, (az + bz) / 2), `path ${ax},${az}`).toBeLessThan(0.25);
    expect(mode(10, P.ROCK_WALL.z + 0.6)).toBeGreaterThan(0.7); // stones at the foot of the wall
    expect(mode(-30, -10)).toBeGreaterThan(0.4);
    expect(mode(-30, -10)).toBeLessThan(0.6);
  });
  it('strews tufts, stones and pebbles in the life: one mesh, about half on LOW, none on LITE, never on a path or a collider, and gives the lawn its old look back on dispose', () => {
    const counts = /** @type {Record<string, number>} */ ({});
    for (const [name, tier] of /** @type {[string, unknown][]} */ ([['high', null], ['low', { name: 'low', rung: 3 }], ['lite', { name: 'low', label: 'lite', rung: 5 }]])) {
      const s2 = new THREE.Scene();
      const life = /** @type {{ dispose: () => void }} */ (build(s2).life({ tier }));
      const d = /** @type {THREE.Mesh} */ (s2.getObjectByName('natureground:dressing'));
      counts[name] = d?.isMesh ? d.geometry.attributes.position.count / 3 : 0;
      const turf = /** @type {THREE.Mesh} */ (s2.children.find((c) => c.userData.ground && !c.userData.trail));
      expect(turf.material).toBeInstanceOf(K.PaintedGroundMaterial);
      life.dispose();
      expect(s2.getObjectByName('natureground:dressing')).toBeUndefined();
      expect(turf.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
    }
    expect(counts.high).toBeGreaterThan(3000);
    expect(counts.high).toBeLessThan(16000);
    expect(counts.low / counts.high).toBeGreaterThan(0.3);
    expect(counts.low / counts.high).toBeLessThan(0.7);
    expect(counts.lite).toBe(0);
    for (const p of AG.alpineDressingPlacements()) {
      expect(P.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r), `${p.kind} ${p.x},${p.z}`).toBe(true);
    }
  });
});

describe('Alpine Village: the big plants (the slope\'s spruce and fir, src/world/alpinetrees.js)', () => {
  const mk = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion) => { const scene = new THREE.Scene(), life = /** @type {any} */ (build(scene).life({ reducedMotion, tier })); return { scene, life }; };
  const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  it('is the same plan every time, drawn only at the plan\'s own trunks (so on no path and on a collider), inside the bounds, 4.6 m apart', () => {
    const a = T.crownPlan();
    expect(T.crownPlan()).toEqual(a);
    expect(a.length).toBeGreaterThanOrEqual(8);
    expect(a.length).toBeLessThanOrEqual(11); // counts capped
    for (const c of a) {
      expect(colliders.some((k) => k.x === c.x && k.z === c.z), 'a crown stands on a collider trunk').toBe(true);
      expect(P.pathGap(c.x, c.z)).toBeGreaterThan(1);
      expect(c.x).toBeGreaterThan(B.minX); expect(c.x).toBeLessThan(B.maxX); expect(c.z).toBeGreaterThan(B.minZ); expect(c.z).toBeLessThan(B.maxZ);
      expect(c.y).toBeCloseTo(P.slopeY(c.x, c.z) - 0.05, 6);
    }
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) expect(Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z)).toBeGreaterThanOrEqual(4.6);
    expect(a.some((c) => c.mix) && a.some((c) => !c.mix)).toBe(true); // two shapes, spruce and fir
  });
  it('draws two kit crown groups (two draws), the young spruces in the old pine mesh, within about 2500 new triangles, and no new collider', () => {
    const { scene, life } = mk(null, false);
    expect(life.trees).toHaveLength(2);
    for (const g of life.trees) { expect(g.stats.draws).toBe(1); expect(g.object.parent).toBe(scene); }
    const pine = /** @type {THREE.Mesh} */ (scene.getObjectByName('alpine:pine'));
    const stems = T.stemGeometry();
    expect(pine.geometry.attributes.position.count).toBe(stems.attributes.position.count);
    const crowns = life.trees.reduce((/** @type {number} */ n, /** @type {any} */ g) => n + g.stats.count * g.stats.trianglesEach, 0);
    const old = P.slopeTrees().length * 48; // the three cones (16 triangles each) it replaces; the trunks stay
    expect(crowns + trisOf(stems) - old).toBeLessThanOrEqual(2500);
    expect(P.alpineVillageColliders()).toEqual(build(new THREE.Scene()).colliders);
    life.dispose();
  });
  it('draws the young spruces right side out: every upper face points up and out of the tree, every underside down (not a hollow tent)', () => {
    const g = T.stemGeometry(), p = g.attributes.position, n = p.count / 3;
    let up = 0, down = 0;
    for (let f = 0; f < n; f++) {
      const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, f * 3 + k));
      const normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(), centre = v[0].clone().add(v[1]).add(v[2]).divideScalar(3);
      // the first corner is on the tree's axis (the tier's apex, or the post under it)
      if (normal.y > 0) { up++; expect(normal.x * (centre.x - v[0].x) + normal.z * (centre.z - v[0].z), 'an upper face leans outward').toBeGreaterThan(0); } else down++;
    }
    expect(up).toBe(down); // 12 upper and 12 under faces a tier, all the right way round
    g.dispose();
  });
  it('LOW and LITE add nothing and keep the old cones (at most half of HIGH, and the trees still stand)', () => {
    const hi = mk(null, false), lo = mk({ name: 'low' }, false), lite = mk({ shadows: false, bare: true }, false);
    for (const x of [lo, lite]) { expect(x.life.trees).toBeUndefined(); expect(trisOf(/** @type {THREE.Mesh} */ (x.scene.getObjectByName('alpine:pine')).geometry)).toBeGreaterThan(P.slopeTrees().length * 40); }
    const geo = (/** @type {any} */ x) => /** @type {THREE.Mesh} */ (x.scene.getObjectByName('alpine:pine')).geometry;
    expect(geo(lo)).not.toBe(geo(hi));
    hi.life.dispose(); lo.life.dispose(); lite.life.dispose();
  });
  it('puts the old cones back on dispose, and under reduced motion holds one still frame', () => {
    const { scene, life } = mk(null, true);
    const pine = /** @type {THREE.Mesh} */ (scene.getObjectByName('alpine:pine')), young = pine.geometry;
    const uni = life.trees.map((/** @type {any} */ g) => g.object.children[0].material.userData.plantUniforms.uTime.value);
    for (let i = 0; i < 20; i++) life.update(1 / 30, i / 3, { x: -40, z: 25 });
    expect(life.trees.map((/** @type {any} */ g) => g.object.children[0].material.userData.plantUniforms.uTime.value)).toEqual(uni);
    life.dispose();
    expect(pine.geometry).not.toBe(young);
    expect(life.trees[0].object.parent).toBeNull();
  });
  it('is seeded and clock-free: no random number, no clock', () => {
    expect(readSource('src/world/alpinetrees.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Alpine Village: light and colour (soft shade where things meet the ground, lit and shaded sides, src/world/alpinelight.js)', async () => {
  const LT = await import('../src/world/alpinelight.js');
  const lit = (/** @type {Record<string, unknown>} */ ctx) => {
    const scene = new THREE.Scene();
    const life = /** @type {{ dispose: () => void }} */ (build(scene).life({ reducedMotion: false, ...ctx }));
    return { scene, life, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('alpine:light')) };
  };
  const tris = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const posOf = (/** @type {THREE.Mesh | undefined} */ m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array);
  it('is one transparent mesh, one draw call, at most 500 triangles, and the same every time (seeded, no clock)', () => {
    const a = lit({}), b = lit({});
    expect(a.scene.children.filter((c) => c.name === 'alpine:light')).toHaveLength(1);
    expect(tris(a.mesh)).toBeGreaterThan(250);
    expect(tris(a.mesh)).toBeLessThanOrEqual(500);
    expect(posOf(a.mesh)).toEqual(posOf(b.mesh));
    const mat = /** @type {THREE.MeshBasicMaterial} */ (/** @type {THREE.Mesh} */ (a.mesh).material);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(/** @type {THREE.Mesh} */ (a.mesh).castShadow).toBe(false);
    expect(readSource('src/world/alpinelight.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the place; every dark core (alpha 0.3 and over) lies clear of every path and on the ground, never in the air', () => {
    const m = /** @type {THREE.Mesh} */ (lit({}).mesh), p = m.geometry.attributes.position, c = m.geometry.attributes.color;
    let high = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x >= B.minX - 8 && x <= B.maxX + 8 && z >= P.ROCK_WALL.z - 0.01 && z <= B.maxZ + 8, `${x}, ${z}`).toBe(true);
      if (c.getW(i) >= 0.3 && y < P.slopeY(x, z) + 0.2) expect(P.pathGap(x, z), `dark core at ${x}, ${z} lies on a path`).toBeGreaterThan(0);
      if (y > P.slopeY(x, z) + 6) high++;
    }
    expect(high).toBe(0);
  });
  it('LOW draws about half, LITE none; reduced motion is the same still picture; dispose takes it away', () => {
    const hi = tris(lit({}).mesh), low = tris(lit({ tier: { name: 'low', rung: 3 } }).mesh);
    expect(low / hi).toBeGreaterThan(0.3);
    expect(low / hi).toBeLessThan(0.7);
    expect(lit({ tier: { shadows: false } }).mesh).toBeUndefined();
    expect(posOf(lit({ reducedMotion: true }).mesh)).toEqual(posOf(lit({}).mesh));
    const s = lit({});
    s.life.dispose();
    expect(s.scene.getObjectByName('alpine:light')).toBeUndefined();
  });
  it('shades the grass through the painted ground\'s zones (no triangles) and keeps the pools off the paths', () => {
    expect(LT.LIGHT_ZONES.length).toBeGreaterThanOrEqual(2);
    const z = LT.treeShadeZone([{ x: 0, z: 0, r: 1 }]);
    expect(z.near(2.2, 2.2)).toBeLessThan(0); // inside the pool, away from the sun
    expect(z.near(-9, -9)).toBeGreaterThan(z.within); // far off: none
  });
});

describe('Alpine Village: the landmark and walls pass (fountain courses, quoins, upper windows, boarded gables, shingle courses)', async () => {
  const WL = await import('../src/world/alpinewalls.js');
  const walls = (/** @type {Record<string, unknown>} */ ctx) => {
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion: false, ...ctx });
    return { scene, life, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('alpine:walls')) };
  };
  const wtris = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const wpos = (/** @type {THREE.Mesh | undefined} */ m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array);
  it('is one mesh, one draw call, at most 1,500 triangles, and the same every time (seeded, no clock)', () => {
    const a = walls({}), b = walls({});
    expect(a.scene.children.filter((c) => c.name === 'alpine:walls')).toHaveLength(1);
    expect(wtris(a.mesh)).toBeGreaterThan(1000);
    expect(wtris(a.mesh)).toBeLessThanOrEqual(1500);
    expect(wpos(a.mesh)).toEqual(wpos(b.mesh));
    expect(readSource('src/world/alpinewalls.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the place and off every path (nothing low lies on one; the pieces are on walls, roofs and the basin)', () => {
    const p = /** @type {THREE.Mesh} */ (walls({}).mesh).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x >= P.ALPINEVILLAGE_BOUNDS.minX && x <= P.ALPINEVILLAGE_BOUNDS.maxX && z >= P.ROCK_WALL.z && z <= P.ALPINEVILLAGE_BOUNDS.maxZ, `${x}, ${z}`).toBe(true);
      if (y < P.slopeY(x, z) + 0.3) expect(P.pathGap(x, z), `low piece at ${x}, ${z} lies on a path`).toBeGreaterThan(0);
    }
  });
  it('LOW draws at most about half, LITE none; reduced motion is the same still picture; dispose takes it away', () => {
    const high = walls({}), low = walls({ tier: { name: 'low' } }), lite = walls({ tier: { shadows: false } });
    expect(wtris(low.mesh)).toBeLessThanOrEqual(wtris(high.mesh) * 0.55);
    expect(wtris(low.mesh)).toBeGreaterThan(0);
    expect(lite.mesh).toBeUndefined();
    const still = walls({ reducedMotion: true }), before = wpos(still.mesh);
    for (let i = 0; i < 20; i++) still.life.update(1 / 30, i / 30, { x: 0, z: 30 });
    expect(wpos(still.mesh)).toEqual(before);
    high.life.dispose();
    expect(high.scene.getObjectByName('alpine:walls')).toBeUndefined();
    expect(WL.createAlpineWalls({ scene: new THREE.Scene(), tier: { shadows: false } }).triangles).toBe(0);
  });
});

describe('Alpine Village: the nature corners (a fallen spruce, a cut stump and a mossy boulder with a nest; src/world/alpinecorners.js)', async () => {
  const C = await import('../src/world/alpinecorners.js');
  const mk = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion) => { const scene = new THREE.Scene(), life = /** @type {any} */ (build(scene).life({ reducedMotion, tier })); return { scene, life, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('alpine:corners')) }; };
  const own = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const fernTris = (/** @type {any} */ life) => (life.cornerFerns ? life.cornerFerns.stats.count * life.cornerFerns.stats.trianglesEach : 0);
  it('is the same every time (seeded, no clock) and is two draws: one merged mesh of our own and one call to the kit\'s fern', () => {
    const a = mk(null, false), b = mk(null, false);
    expect(a.scene.children.filter((c) => c.name === 'alpine:corners')).toHaveLength(1);
    expect(Array.from(/** @type {THREE.Mesh} */ (a.mesh).geometry.attributes.position.array)).toEqual(Array.from(/** @type {THREE.Mesh} */ (b.mesh).geometry.attributes.position.array));
    expect(a.life.cornerFerns.stats.draws).toBe(1);
    expect(a.life.cornerFerns.object.parent).toBe(a.scene);
    expect(readSource('src/world/alpinecorners.js') + readSource('src/world/alpinecornerlathe.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    a.life.dispose(); b.life.dispose();
  });
  it('stays inside the place, 1 to 3 m off every path, and off every collider but its own three small ones (log, stump, boulder); at most 2,500 triangles (own mesh plus ferns)', () => {
    const { mesh, life } = mk(null, false), p = /** @type {THREE.Mesh} */ (mesh).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ, `${x}, ${z}`).toBe(true);
      if (y < P.slopeY(x, z) + 0.3) expect(P.pathGap(x, z), `low piece at ${x}, ${z} lies on a path`).toBeGreaterThan(0);
      expect(colliders.some((k) => !P.CORNER_COLLIDERS.includes(k) && Math.hypot(x - k.x, z - k.z) < k.r), `piece at ${x}, ${z} is inside a collider`).toBe(false);
    }
    // the log, the stump and the boulder each have a small collider that holds them (the log's four circles sit on its axis)
    const { log, stump, boulder } = C.CORNERS, onLog = (/** @type {{ x: number, z: number }} */ k) => { const t = ((k.x - log.a[0]) * (log.b[0] - log.a[0]) + (k.z - log.a[1]) * (log.b[1] - log.a[1])) / (Math.hypot(log.b[0] - log.a[0], log.b[1] - log.a[1]) ** 2); return t > 0 && t < 1 && Math.hypot(log.a[0] + t * (log.b[0] - log.a[0]) - k.x, log.a[1] + t * (log.b[1] - log.a[1]) - k.z) < 0.1; };
    expect(P.CORNER_COLLIDERS.filter(onLog)).toHaveLength(4);
    expect(P.CORNER_COLLIDERS.some((k) => k.x === stump.x && k.z === stump.z && k.r >= stump.r - 0.05)).toBe(true);
    expect(P.CORNER_COLLIDERS.some((k) => k.x === boulder.x && k.z === boulder.z && k.r >= boulder.r)).toBe(true);
    for (const f of C.cornerFootprints()) { expect(f.gap, 'a big piece stands clear of the path').toBeGreaterThan(0.7); expect(f.gap).toBeLessThan(3.2); }
    for (const f of C.FERNS) { expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.9); expect(colliders.every((k) => Math.hypot(f.x - k.x, f.z - k.z) > k.r + 0.3)).toBe(true); }
    expect(own(mesh) + fernTris(life)).toBeLessThanOrEqual(2500);
    expect(own(mesh)).toBeGreaterThan(900);
    expect(P.alpineVillageColliders()).toEqual(build(new THREE.Scene()).colliders);
    life.dispose();
  });
  it('LOW draws at most about half of what HIGH adds (and every big thing is still there), LITE none', () => {
    const hi = mk(null, false), lo = mk({ name: 'low' }, false), lite = mk({ shadows: false, bare: true }, false);
    expect(own(lo.mesh) + fernTris(lo.life)).toBeLessThanOrEqual((own(hi.mesh) + fernTris(hi.life)) * 0.55);
    expect(own(lo.mesh)).toBeGreaterThan(300);
    expect(lite.mesh).toBeUndefined();
    expect(lite.life.cornerFerns).toBeUndefined();
    expect(C.cornersFerns('lite')).toEqual([]);
    hi.life.dispose(); lo.life.dispose(); lite.life.dispose();
  });
  it('holds one still frame under reduced motion and takes everything away on dispose', () => {
    const { scene, life, mesh } = mk(null, true), before = Array.from(/** @type {THREE.Mesh} */ (mesh).geometry.attributes.position.array);
    const uni = () => life.cornerFerns.object.children[0].material.userData.plantUniforms.uTime.value, t0 = uni();
    for (let i = 0; i < 20; i++) life.update(1 / 30, i / 3, { x: 3, z: 36 });
    expect(Array.from(/** @type {THREE.Mesh} */ (mesh).geometry.attributes.position.array)).toEqual(before);
    expect(uni()).toBe(t0);
    life.dispose();
    expect(scene.getObjectByName('alpine:corners')).toBeUndefined();
    expect(life.cornerFerns.object.parent).toBeNull();
  });
});

describe('Alpine Village: the first view (tussock grass and harebells by the arrival lane, src/world/alpinefirstview.js)', async () => {
  const F = await import('../src/world/alpinefirstview.js');
  const mk = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion) => { const scene = new THREE.Scene(), life = /** @type {any} */ (build(scene).life({ reducedMotion, tier })); return { scene, life }; };
  const tris = (/** @type {any} */ x) => x.life.firstView.reduce((/** @type {number} */ n, /** @type {any} */ p) => n + p.stats.count * p.stats.trianglesEach, 0);
  const draws = (/** @type {any} */ x) => x.life.firstView.reduce((/** @type {number} */ n, /** @type {any} */ p) => n + p.stats.draws, 0);
  it('is the same plan every time, inside its zone, off every path and collider, on the ground, the sprays sharing a stand\'s root, counts capped', () => {
    const a = F.standPlan(), z = F.FIRST_VIEW_ZONE;
    expect(F.standPlan()).toEqual(a);
    expect(a).toHaveLength(F.STANDS);
    expect(F.sprayPlan().length).toBeLessThanOrEqual(a.length);
    for (const s of [...a, ...F.sprayPlan()]) {
      expect(s.x >= z.minX - 0.3 && s.x <= z.maxX + 0.3 && s.z >= z.minZ - 0.3 && s.z <= z.maxZ + 0.3, `${s.x},${s.z} in the zone`).toBe(true);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z} off the paths`).toBeGreaterThan(1);
      expect(s.y).toBeCloseTo(P.slopeY(s.x, s.z), 5);
      expect(colliders.every((c) => Math.hypot(s.x - c.x, s.z - c.z) >= c.r + 0.3), `${s.x},${s.z} clear of colliders`).toBe(true);
    }
    for (const s of F.sprayPlan()) expect(a.some((g) => Math.hypot(g.x - s.x, g.z - s.z) < 0.3), 'a spray rises from a stand\'s root').toBe(true);
    expect(readSource('src/world/alpinefirstview.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('is two draws and under 1,500 triangles on HIGH, about half on LOW, nothing on LITE, adds no collider, and holds one still frame under reduced motion', () => {
    const hi = mk(null, false), lo = mk({ name: 'low' }, false), lite = mk({ shadows: false, bare: true }, false);
    expect(draws(hi)).toBe(2);
    expect(tris(hi)).toBeGreaterThan(700);
    expect(F.standPlan().every((s) => s.scale >= 1 && s.scale <= 1.5)).toBe(true); // the kit's natural size, never a boulder
    expect(tris(hi)).toBeLessThanOrEqual(1500);
    expect(tris(lo)).toBeGreaterThan(0);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2 + 150);
    expect(tris(lite)).toBe(0);
    expect(P.alpineVillageColliders()).toEqual(build(new THREE.Scene()).colliders);
    const still = mk(null, true), uni = () => still.life.firstView.map((/** @type {any} */ p) => p.object.children[0].material.userData.plantUniforms.uTime.value);
    const before = uni();
    for (let i = 0; i < 20; i++) still.life.update(1 / 30, i / 3, { x: 3, z: 34 });
    expect(uni()).toEqual(before);
    still.life.dispose();
    expect(still.life.firstView[0].object.parent).toBeNull();
    for (const x of [hi, lo, lite]) x.life.dispose();
  });
});

describe('Alpine Village: wind and motion (a travelling breeze, aired cloths, pennants, src/world/alpinewind.js)', async () => {
  const WI = await import('../src/world/alpinewind.js');
  const mkw = (/** @type {Record<string, unknown>} */ ctx) => { const scene = new THREE.Scene(), life = /** @type {any} */ (build(scene).life({ reducedMotion: false, ...ctx })); return { scene, life, mesh: /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('alpine:wind')) }; };
  const wt = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  const wp = (/** @type {THREE.Mesh | undefined} */ m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array);
  it('is one mesh, one draw call, at most 500 triangles, the same every time (seeded, no random number)', () => {
    const a = mkw({}), b = mkw({});
    expect(a.scene.children.filter((c) => c.name === 'alpine:wind')).toHaveLength(1);
    expect(wt(a.mesh)).toBeGreaterThan(100);
    expect(wt(a.mesh)).toBeLessThanOrEqual(500);
    expect(wp(a.mesh)).toEqual(wp(b.mesh));
    expect(readSource('src/world/alpinewind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    a.life.dispose(); b.life.dispose();
  });
  it('stays inside the place, off every path and collider at foot height; cloth and pennants hang 2 m up, on the balconies', () => {
    const p = /** @type {THREE.Mesh} */ (mkw({}).mesh).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ, `${x}, ${z}`).toBe(true);
      if (y - P.slopeY(x, z) < 1.5) {
        expect(P.pathGap(x, z), `grass at ${x}, ${z} lies on a path`).toBeGreaterThan(0);
        expect(colliders.every((k) => Math.hypot(x - k.x, z - k.z) >= k.r - 0.2), `grass at ${x}, ${z} is inside a collider`).toBe(true);
      } else expect(y - P.slopeY(x, z)).toBeGreaterThan(2.3);
    }
  });
  it('sways what stands there with a weight, never a free base: trunks, stones and the sunk ground weigh 0, tips more than middles', () => {
    expect(WI.swayWeight('spruce', 0, P.slopeY(0, 0) + 0.5, 0)).toBe(0);
    expect(WI.swayWeight('spruce', 0, P.slopeY(0, 0) + 6, 0)).toBeGreaterThan(WI.swayWeight('spruce', 0, P.slopeY(0, 0) + 3, 0));
    expect(WI.swayWeight('tuft', 0, P.slopeY(0, 0) + 0.1, 0)).toBe(0);
    expect(WI.swayWeight('tuft', 0, P.slopeY(0, 0) + 0.5, 0)).toBeGreaterThan(0);
    expect(WI.swayWeight('nothing', 0, 9, 0)).toBe(0);
    const { scene, life } = mkw({});
    for (const n of ['alpine:pine', 'alpine:hedge', 'alpine:flower', 'alpine:stalk']) expect(/** @type {THREE.Mesh} */ (scene.getObjectByName(n)).geometry.getAttribute('aSway'), n).toBeTruthy();
    const gust = [0, 5, 10, 15, 20, 25].map((t) => WI.gustAt(t, 0, 20));
    expect(Math.max(...gust)).toBeLessThanOrEqual(1); expect(Math.min(...gust)).toBeGreaterThanOrEqual(0);
    expect(WI.gustAt(3, -40, 10)).not.toBe(WI.gustAt(3, 40, 30)); // the gust travels: two places differ at one moment
    life.dispose();
  });
  it('LOW draws at most about half, LITE none; reduced motion holds the amount at 0; dispose gives the materials and the scene back', () => {
    const hi = mkw({}), lo = mkw({ tier: { name: 'low' } }), lite = mkw({ tier: { shadows: false, bare: true } });
    expect(wt(lo.mesh)).toBeLessThanOrEqual(wt(hi.mesh) * 0.55);
    expect(wt(lo.mesh)).toBeGreaterThan(0);
    expect(lite.mesh).toBeUndefined();
    const still = mkw({ reducedMotion: true }), u = still.life.wind.uniforms;
    for (let i = 0; i < 20; i++) still.life.update(1 / 30, i / 30, { x: 0, z: 30 });
    expect(u.uWindAmp.value).toBe(0); expect(u.uWindT.value).toBe(0);
    const live = hi.life.wind.uniforms, hedge = /** @type {THREE.Mesh} */ (hi.scene.getObjectByName('alpine:hedge')), own = hedge.material;
    for (let i = 0; i < 30; i++) hi.life.update(1 / 30, i / 30, { x: 0, z: 30 });
    expect(live.uWindAmp.value).toBeGreaterThan(0); expect(live.uWindT.value).toBeGreaterThan(0.5);
    hi.life.dispose();
    expect(hi.scene.getObjectByName('alpine:wind')).toBeUndefined();
    expect(hedge.material).not.toBe(own);
    expect(hedge.geometry.getAttribute('aSway')).toBeUndefined();
  });
});
