// The Redwood Fog contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, the spawn, the points of interest, the water, and a walk flood over the walk's own ground rules (src/ground.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import * as P from '../src/world/redwoodfogplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/redwoodfog.js';
import { clusterColliders } from '../src/world/lively/plan.js';
import { STEP_MAX, MAX_GRADE, MAX_PATH_GRADE } from '../src/ground.js';

stubCanvasDocument();
const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.REDWOODFOG_BOUNDS;
const S = P.REDWOODFOG_SPAWN;
const G = P.REDWOODFOG_GROUND;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
let cached; // built once: rebuilding the lists for each cell of the flood is slow on CI
const colliders = () => (cached ??= P.redwoodfogColliders());
const hit = (x, z, pad = CAT_R) => colliders().find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const wet = (x, z) => P.inWater(x, z) && !P.onPath(x, z);
let flooded; // the flood is the slow part: once
/** The cells (0.25 m) a cat WALKING can reach from the spawn: four neighbours, each step asked of the ground's own canStep both ways, the colliders, the creek's shallows. */
function flood() {
  if (flooded) return flooded;
  const step = 0.25, seen = new Map(), q = [[Math.round(S.x / step), Math.round(S.z / step)]];
  while (q.length) {
    const [i, j] = q.pop(), key = i + ',' + j;
    if (seen.has(key)) continue;
    const x = i * step, z = j * step;
    seen.set(key, G.y(x, z));
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x2 = (i + di) * step, z2 = (j + dj) * step;
      if (!inside(x2, z2) || seen.has((i + di) + ',' + (j + dj)) || hit(x2, z2) || wet(x2, z2)) continue;
      if (G.canStep(x, z, x2, z2) && G.canStep(x2, z2, x, z)) q.push([i + di, j + dj]);
    }
  }
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let b = -d; b <= d; b += step) if (Math.hypot(a, b) <= d && seen.has(Math.round((x + a) / step) + ',' + Math.round((z + b) / step))) return true; return false; };
  return (flooded = { seen, near, step });
}

describe('Redwood Fog: the plan', () => {
  it('pins its name, bounds and spawn', () => {
    expect(P.REDWOODFOG_NAME).toBe('The Redwood Hollow');
    expect(B).toEqual({ minX: -50, maxX: 50, minZ: -40, maxZ: 40 });
    expect(S).toEqual({ x: -42, z: 34 });
  });
  it('puts the arrival 1 m inside a path, inside the bounds, clear of every collider', () => {
    expect(inside(S.x, S.z)).toBe(true);
    expect(P.pathGap(S.x, S.z)).toBeLessThanOrEqual(-1);
    expect(hit(S.x, S.z)).toBeUndefined();
  });
  it('keeps every point of interest inside the bounds and free to stand on', () => {
    expect(P.REDWOODFOG_POIS.length).toBeGreaterThan(0);
    for (const p of P.REDWOODFOG_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(hit(p.x, p.z), `(${p.x}, ${p.z})`).toBeUndefined(); }
  });
  it('lets the cat reach every point of interest on foot', () => {
    const { seen, near, step } = flood();
    expect(seen.size).toBeGreaterThan(100000);
    for (const p of P.REDWOODFOG_POIS) expect(near(p.x, p.z, 0.5), `(${p.x}, ${p.z})`).toBe(true);
    for (const l of P.LOGS) { // both mouths of every hollow log, both ends of every flat top
      for (const e of [l.from, l.to]) expect(l.hollow ? near(e[0], e[1], 1.6) : seen.has(Math.round(e[0] / step) + ',' + Math.round(e[1] / step)), `${l.id} (${e})`).toBe(true);
    }
  });
  it('never lets her walk into water that no path covers', () => {
    const { seen, step } = flood();
    for (const key of seen.keys()) { const [i, j] = key.split(',').map(Number); expect(wet(i * step, j * step)).toBe(false); }
  });
  it('leaves no open ground she cannot get to, except inside the cabin\'s walls and a cell or two (under 0.1 m2 each) where two circles meet', () => {
    const { seen, step } = flood();
    const c = P.CABIN, lost = [];
    for (let x = B.minX; x <= B.maxX; x += step) for (let z = B.minZ; z <= B.maxZ; z += step) {
      if (hit(x, z) || wet(x, z) || seen.has(Math.round(x / step) + ',' + Math.round(z / step))) continue;
      if (Math.abs(x - c.x) <= c.w / 2 && Math.abs(z - c.z) <= c.d / 2) continue;
      lost.push([x, z]);
    }
    expect(lost.length, JSON.stringify(lost.slice(0, 8))).toBeLessThanOrEqual(3);
  });
});

describe('Redwood Fog: the layout', () => {
  it('stands nothing solid on a path (the deck rails stand on the footbridge by design)', () => {
    const rails = P.DECKS.footbridge;
    const onDeck = (c) => c.r <= 0.1 && (Math.abs(c.x - rails.minX) < 1e-6 || Math.abs(c.x - rails.maxX) < 1e-6);
    const bad = colliders().filter((c) => !onDeck(c) && P.pathGap(c.x, c.z) < c.r).map((c) => `${c.x},${c.z} r${c.r}`);
    expect(bad).toEqual([]);
  });
  it('keeps every trunk, stump and log out of the creek and off the cabin', () => {
    for (const t of [...P.BIG_TREES.spots, { x: P.DOOR_TREE.x, z: P.DOOR_TREE.z, s: P.DOOR_TREE.s }]) expect(P.creekDist(t.x, t.z) - t.s, `trunk (${t.x}, ${t.z})`).toBeGreaterThan(1);
    for (const s of P.STUMPS) expect(P.creekDist(s.x, s.z) - s.r).toBeGreaterThan(1);
    for (const l of P.LOGS) {
      for (let t = 0; t <= 1; t += 0.05) {
        const x = l.from[0] + (l.to[0] - l.from[0]) * t, z = l.from[1] + (l.to[1] - l.from[1]) * t;
        expect(P.creekDist(x, z) - l.r, `${l.id} at ${x},${z}`).toBeGreaterThan(0.5);
        expect(Math.hypot(Math.max(0, Math.abs(x - P.CABIN.x) - P.CABIN.w / 2), Math.max(0, Math.abs(z - P.CABIN.z) - P.CABIN.d / 2)) - l.r, `${l.id} at ${x},${z}`).toBeGreaterThan(1);
      }
    }
  });
  it('gives each walk-along log a ramp no steeper than the walk allows, and a flat top at the ramp\'s height', () => {
    for (const l of P.LOGS.filter((k) => !k.hollow)) {
      const k = P.LOG_RAMPS.find((r) => r.id === l.id);
      expect(k, l.id).toBeDefined();
      expect(k.rise / Math.hypot(k.to.x - k.from.x, k.to.z - k.from.z)).toBeLessThanOrEqual(MAX_PATH_GRADE + 1e-9);
      expect(G.y((l.from[0] + l.to[0]) / 2, (l.from[1] + l.to[1]) / 2)).toBeCloseTo(k.rise, 5);
      expect(G.y(k.from.x, k.from.z)).toBeCloseTo(0, 5);
    }
  });
  it('lets her up the stairs of roots and along the logs, and never drops her: every step is legal both ways, and the top has a wall all round but the ramp', () => {
    const { seen, step } = flood();
    for (const k of P.LOG_RAMPS) {
      const run = Math.hypot(k.to.x - k.from.x, k.to.z - k.from.z), n = Math.ceil(run / 0.1);
      let last = 0;
      for (let i = 0; i <= n; i++) {
        const x = k.from.x + ((k.to.x - k.from.x) * i) / n, z = k.from.z + ((k.to.z - k.from.z) * i) / n, y = G.y(x, z);
        expect(y, `${k.id} step ${i}`).toBeGreaterThanOrEqual(last - 1e-9);
        expect(y - last, `${k.id} step ${i}`).toBeLessThan(STEP_MAX + MAX_GRADE * (run / n));
        last = y;
        if (i) expect(G.canStep(x, z, k.from.x + ((k.to.x - k.from.x) * (i - 1)) / n, k.from.z + ((k.to.z - k.from.z) * (i - 1)) / n)).toBe(true); // down is as legal as up
      }
    }
    // the flood stands on a top only by the ramp: every log-top cell it reached is a cell of the top, none is a step off its side
    for (const [key, y] of seen) {
      if (y < 1) continue;
      const [i, j] = key.split(',').map(Number);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x2 = (i + di) * step, z2 = (j + dj) * step;
        if (inside(x2, z2) && !hit(x2, z2) && !wet(x2, z2) && G.y(x2, z2) < y - 0.5) expect(G.canStep(i * step, j * step, x2, z2), `a drop at ${i * step},${j * step}`).toBe(false);
      }
    }
  });
  it('keeps the hollow logs\' passages a metre wide and open at both ends', () => {
    for (const l of P.LOGS.filter((k) => k.hollow)) {
      const len = Math.hypot(l.to[0] - l.from[0], l.to[1] - l.from[1]), dx = (l.to[0] - l.from[0]) / len, dz = (l.to[1] - l.from[1]) / len;
      for (let t = -1.5; t <= len + 1.5; t += 0.25) { // along the middle of the passage, a little past each mouth
        const x = l.from[0] + dx * t, z = l.from[1] + dz * t;
        expect(hit(x, z), `${l.id} at ${t}`).toBeUndefined();
        for (const side of [-1, 1]) expect(hit(x - dz * side * 0.2, z + dx * side * 0.2), `${l.id} at ${t} (${side})`).toBeUndefined(); // 0.4 m of passage the cat's own width needs (0.7), minus her margin
      }
      const along = (c) => (c.x - l.from[0]) * dx + (c.z - l.from[1]) * dz;
      const wall = colliders().filter((c) => c.r === 0.25 && along(c) > -0.1 && along(c) < len + 0.1 && Math.abs((c.x - l.from[0]) * -dz + (c.z - l.from[1]) * dx) < 0.9);
      expect(Math.min(...wall.map((c) => Math.abs((c.x - l.from[0]) * -dz + (c.z - l.from[1]) * dx))) * 2 - 0.5).toBeGreaterThan(1.19); // two wall rows, wall circles' inner faces 1.2 m apart
    }
  });
  it('lets the crossings stand: the ford and the footbridge are open, and nothing else crosses the creek', () => {
    const { seen, step } = flood();
    const d = P.DECKS.footbridge, cx = (d.minX + d.maxX) / 2;
    for (let z = d.minZ; z <= d.maxZ; z += 0.5) expect(seen.has(Math.round(cx / step) + ',' + Math.round(z / step)), `deck at ${z}`).toBe(true);
    // every cell of the creek's band the flood reached is on a path (the ford, the bridge's own path)
    let crossings = 0;
    for (const key of seen.keys()) { const [i, j] = key.split(',').map(Number); if (P.inWater(i * step, j * step)) { crossings += 1; expect(P.onPath(i * step, j * step)).toBe(true); } }
    expect(crossings).toBeGreaterThan(0);
  });
  it('scatters fern tufts clear of paths, water and trunks, and the far cards past the north edge', () => {
    for (const t of P.fernTufts()) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.8); expect(P.inWater(t.x, t.z)).toBe(false); }
    expect(P.fernTufts().length).toBe(26);
    for (const c of P.farCards()) expect(c.z).toBeLessThan(B.minZ);
    expect(P.farCards().length).toBe(30);
  });
});

describe('Redwood Fog: the built world', async () => {
  const { AREA_LOADERS } = await import('../src/world/areas.js');
  const pack = await AREA_LOADERS.redwoodfog();
  const scene = new THREE.Scene();
  const area = pack.world.build(scene, {});
  it('hands the walk the plan\'s own numbers', () => {
    expect(area.name).toBe(P.REDWOODFOG_NAME);
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(S);
    expect(area.colliders.length).toBe(colliders().length + LIVELY.stacks.length + clusterColliders(LIVELY).length); // (the lively plan adds its stacks and its clusters' solid pieces)
    expect(area.ground).toBe(G);
    expect(area.pois).toEqual(P.REDWOODFOG_POIS.map((p) => ({ ...p })));
    expect(area.waters).toEqual([]);
  });
  it('carries the lively plan: its finds, scenics, tips, boxes, animals, moments and perches (test/lively.contract.test.js)', () => {
    expect(area.collectibles.map((c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id));
    expect(area.perches).toHaveLength(LIVELY.stacks.length);
    for (const k of ['scenics', 'tippables', 'boxes', 'critterSpawns', 'moments']) expect(area[k].length, k).toBeGreaterThan(0);
  });
  it('adds no light and keeps its fog soft and bright (near 5 m or more, far 35 m or more, pale)', () => {
    scene.traverse((o) => expect(o.isLight, o.name).not.toBe(true));
    expect(scene.fog.near).toBeGreaterThanOrEqual(5);
    expect(scene.fog.far).toBeGreaterThanOrEqual(35);
    const c = scene.fog.color;
    expect(c.r + c.g + c.b).toBeGreaterThan(2);
  });
  it('draws its grove in a handful of merged meshes, the two hollow logs\' pieces fading as parts', () => {
    const meshes = [];
    scene.traverse((o) => { if (o.isMesh && o.name.startsWith('redwoodfog:')) meshes.push(o.name); });
    expect(meshes.sort()).toEqual(['redwoodfog:cabin', 'redwoodfog:cards', 'redwoodfog:deck', 'redwoodfog:ferns', 'redwoodfog:floor', 'redwoodfog:glow', 'redwoodfog:inner', 'redwoodfog:logs', 'redwoodfog:ramp', 'redwoodfog:trunks', 'redwoodfog:tube', 'redwoodfog:water']);
    let fade = null;
    scene.traverse((o) => { if (o.userData.viewFade) fade = o.userData.viewFade; });
    expect(fade).not.toBeNull();
  });
});

// Slice 2 (the life): a jay, five slugs, the fog's slow cycle and the sound spots, all a pure function of one clock.
describe('Redwood Fog: the life (slice 2)', async () => {
  const LP = await import('../src/world/redwoodfoglifeplan.js');
  const Q = await import('../src/world/redwoodfoglifepose.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const { AREA_LOADERS } = await import('../src/world/areas.js');
  const pack = await AREA_LOADERS.redwoodfog();
  const build = () => { const s = new THREE.Scene(); return { s, area: pack.world.build(s, {}) }; };
  it('builds a life that disposes cleanly, twice', () => {
    const { s, area } = build();
    const life = area.life({});
    expect(() => { life.update(0.016, 0, { x: 0, z: 20 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.getObjectByName('redwoodfog:life')).toBeUndefined();
  });
  it('draws one jay and the plan\'s slugs, at their own spots', () => {
    const { s, area } = build();
    const life = area.life({});
    expect(life.group.children.map((c) => c.name).sort()).toEqual(['redwoodfog:jay', ...LP.SLUG_SPOTS.map((_p, i) => 'redwoodfog:slug' + i)].sort());
    expect(life.state().slugs).toBe(LP.LIFE_COUNTS.slugs);
    const jay = life.group.getObjectByName('redwoodfog:jay');
    expect([jay.position.x, jay.position.z]).toEqual([LP.JAY_PORCH.x, LP.JAY_PORCH.z]);
    life.dispose();
    expect(s.children.some((c) => c.name === 'redwoodfog:life')).toBe(false);
  });
  it('flies the jay between its two spots no faster than a walk, and it is a pure function of T', () => {
    const a = {}, b = {};
    let prev = null;
    for (let T = 0; T < 200; T += 0.1) {
      Q.jayPose(T, a);
      if (prev) expect(Math.hypot(a.x - prev.x, a.z - prev.z) / 0.1).toBeLessThanOrEqual(Q.JAY_SPEED + 1e-6);
      prev = { x: a.x, z: a.z };
    }
    Q.jayPose(5, a); Q.jayPose(5, b);
    expect(a).toEqual(b);
    Q.jayPose(Q.JAY_REST + Q.FLIGHT_S + 1, a);
    expect([a.x, a.z]).toEqual([LP.JAY_TRAIL.x, LP.JAY_TRAIL.z]);
  });
  it('keeps each slug within a metre of its hiding spot', () => {
    const o = {};
    LP.SLUG_SPOTS.forEach((s, i) => { for (let T = 0; T < 300; T += 7) { Q.slugPose(i, T, o); expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeLessThan(1); } });
  });
  it('keeps the fog soft and never under the plan\'s floors, and half-way when still', () => {
    const f = {};
    for (let T = 0; T <= LP.FOG.cycleS; T += 1.5) { Q.fogAt(T, f); expect(f.near).toBeGreaterThanOrEqual(LP.FOG.nearFloorM); expect(f.far).toBeGreaterThanOrEqual(LP.FOG.farFloorM); }
    const { s, area } = build();
    const life = area.life({ reducedMotion: false });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, undefined);
    expect(s.fog.far).toBeGreaterThanOrEqual(LP.FOG.farFloorM);
    expect(s.fog.far).not.toBe(Q.fogAt(0, {}, true).far);
    life.dispose();
  });
  it('holds everything still under reduced motion', () => {
    const run = (reducedMotion) => { const { s, area } = build(), life = area.life({ reducedMotion }); for (let i = 0; i < 60; i++) life.update(0.1, i * 0.1, { x: -6, z: 14 }); const o = { j: life.state().jay, f: s.fog.far }; life.dispose(); return o; };
    const a = run(true), b = run(true);
    expect(a).toEqual(b);
    expect(a.j.flying).toBe(false);
    expect([a.j.x, a.j.z]).toEqual([LP.JAY_PORCH.x, LP.JAY_PORCH.z]);
  });
  it('turns the jay to the cat when she is near the porch, and not when she is far', () => {
    const { area } = build(), life = area.life({});
    life.update(0.1, 0, { x: LP.JAY_PORCH.x - 3, z: LP.JAY_PORCH.z });
    expect(life.state().jay.notice).toBeGreaterThan(0.9);
    life.update(0.1, 0.1, { x: -40, z: 30 });
    expect(life.state().jay.notice).toBe(0);
    life.dispose();
  });
  it('rings only existing sounds, one by one, and only near a sound spot', () => {
    const { area } = build(), rung = [];
    const audio = new Proxy({}, { get: (_t, name) => (v) => rung.push([name, v]) });
    const life = area.life({ audio });
    life.update(0.1, 0, { x: -40, z: 30 });
    expect(rung).toEqual([]);
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, { x: LP.SOUND_SPOTS[1].x, z: LP.SOUND_SPOTS[1].z });
    const names = new Set(rung.map((r) => r[0]));
    const sounds = readSource('src/audiosounds.js');
    for (const n of Object.values(Q.SOUND_OF).map((p) => p[0])) expect(sounds, n).toMatch(new RegExp('\\b' + n + '\\('));
    expect(names.size).toBeGreaterThan(0);
    for (const [, v] of rung) expect(v).toBeLessThanOrEqual(1);
    life.dispose();
  });
  it('reads no clock and draws no random number, and the pose file holds no THREE', () => {
    for (const f of ['src/world/redwoodfoglifeplan.js', 'src/world/redwoodfoglifepose.js', 'src/world/redwoodfoglife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/redwoodfoglifepose.js')).not.toMatch(/from 'three'/);
  });
});

// ---- slice 3, the story: The Ranger's Lantern (src/placestory/redwoodfog/), walk-scoped ------------------------------------------------------------------------------------------------
describe("Redwood Fog: the story, The Ranger's Lantern (slice 3)", async () => {
  const SB = await import('../src/placestory/redwoodfog/beats.js');
  const { REDWOODFOG_LINES } = await import('../src/placestory/redwoodfog/words.js');
  const { start: startStory } = await import('../src/placestory/redwoodfog/index.js');
  const { redwoodfogCue } = await import('../src/placestory/redwoodfog/cue.js');
  const hook = await import('../src/placestory/hook.js');
  const saveMod = await import('../src/placestory/save.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const { phrase } = await import('../src/clanphrases.js');
  const BANNED = /\b(scary|dark|lost|trapped|hurt|dead|haunted|fight|fall|falls|falling|drop|dropped|tumble|crash|danger|late|hurry|miss|missed|broken|adrift|spider|bear|thunder|night|warning)\b/i;
  const files = ['index', 'beats', 'props', 'cue', 'words'];
  function storyRig({ reducedMotion = true, camera = undefined } = {}) {
    const sc = new THREE.Scene(), cat = new THREE.Object3D();
    sc.fog = new THREE.Fog(0xc9d6dc, 20, 80);
    const writes = [], said = [], heard = [], items = new Map(), held = { id: null };
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const session = { fx: { burst() {} } };
    const host = {
      place: 'redwoodfog', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session,
      walk: { camera, audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); }, trill() { heard.push('trill'); } } },
      ground: G, record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (o) => { sc.add(o); return o; }, say: (t) => { said.push(t); }, addCollider: () => {},
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id, hold: (id) => { if (!items.has(id)) return false; held.id = id; return true; },
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    return {
      cat, writes, said, items, held, story, frame, heard, sc,
      frames(secs, dt = 0.1) { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at(p) { cat.position.set(p.x, G.y(p.x, p.z), p.z); frame(); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, G.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
    };
  }
  /** Walks the first three beats: the jay's stops, the five slugs, the lantern in her mouth. */
  const toCarry = (rig) => { for (const p of SB.JAY_ROUTE) { rig.at(p); rig.at(p); } for (const s of SB.SLUGS) rig.at(s); rig.pick('lantern'); };

  it('stands a tall light over the next place, seen through the fog, gone when she is there (play-fix 17)', () => {
    const rig = storyRig();
    const col = rig.sc.getObjectByName('redwoodfog-story:light-column');
    const over = (g) => Math.hypot(col.position.x - g.x, col.position.z - g.z) < 0.5;
    rig.frame();
    expect(over(rig.story.targets()[0])).toBe(true);
    toCarry(rig);
    expect(rig.story.beat).toBe(SB.BEAT.CARRY);
    rig.at({ x: SB.HOOK_STAND.x + 12, z: SB.HOOK_STAND.z });
    expect([over(SB.HOOK_STAND), col.visible]).toEqual([true, true]);
    rig.at(SB.HOOK_STAND);
    expect(col.visible).toBe(false);
  });
  it('is registered like the other dev-switch stories, writes nothing, needs no new saved key, and keeps its sources plain', async () => {
    expect(hook.storyRow('redwoodfog')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('redwoodfog');
    const src = files.map((f) => readSource(`src/placestory/redwoodfog/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory|localStorage/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/redwoodfog/beats.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/placestory/redwoodfog/cue.js')).not.toMatch(/pillar\(|twinkle\(|callRings\(/); // the shared marks are cuestory.js's: this file only says what is wanted
    expect(readSource('src/placestory/list.js')).toMatch(/load: \(\) => import\('\.\/redwoodfog\/index\.js'\)/); // (a lazy chunk: nothing of it in the start-up code)
    const { STORY_CARDS } = await import('../src/placestory/cards.js');
    const card = STORY_CARDS.redwoodfog;
    expect([card.title, card.preview, ...card.done].every((t) => typeof t === 'string' && !BANNED.test(t))).toBe(true); // (a card with a title, a hook and an end, in the same plain words)
  });
  it('says every line in plain words, the same in both word sets: no danger, no names, no foreign words, no series words, and every prompt starts with E', () => {
    for (const [key, text] of Object.entries(REDWOODFOG_LINES)) { expect([key, BANNED.test(text)]).toEqual([key, false]); expect(phrase(key)).toBe(text); }
    expect(Object.values(REDWOODFOG_LINES).join(' ').match(/\b[A-Z][a-z]{3,}\b/g)?.filter((n) => !['Follow', 'Look', 'Inside', 'Something', 'Yellow', 'Another', 'All'].includes(n)) ?? []).toEqual([]);
    expect(REDWOODFOG_LINES['redwoodfog.prompt.hang']).toMatch(/^E — /);
    expect(Object.values(REDWOODFOG_LINES).join(' ')).not.toMatch(/\b(clan|warrior|apprentice|leader|medicine|kittypet|starclan|gathering)\b/i);
  });
  it('puts every story spot on ground she can reach on foot, off every collider and out of the water', () => {
    const { near } = flood();
    for (const [name, p] of Object.entries(SB.SPOTS)) {
      expect([name, !hit(p.x, p.z) && !wet(p.x, p.z)]).toEqual([name, true]);
      expect([name, near(p.x, p.z, 0.5)]).toEqual([name, true]);
    }
    // the hook and the door are on a wall: she is asked to stand within reach, and the spot she stands at is free and reached
    expect(Math.hypot(SB.HOOK_STAND.x - SB.HOOK_AT.x, SB.HOOK_STAND.z - SB.HOOK_AT.z)).toBeLessThanOrEqual(SB.REACH.hook);
    expect(Math.hypot(SB.DOOR_STAND.x - SB.DOOR_AT.x, SB.DOOR_STAND.z - SB.DOOR_AT.z)).toBeLessThanOrEqual(SB.REACH.door);
    for (const s of SB.SLUGS) expect(Math.hypot(s.x - P.SLUG_MEADOW.x, s.z - P.SLUG_MEADOW.z)).toBeLessThanOrEqual(P.SLUG_MEADOW.r);
  });
  it('lets the jay lead no faster than she can walk, in legs she can follow, from the landing to the meadow', () => {
    expect(SB.JAY_SPEED).toBeLessThan(4);
    expect(Math.hypot(SB.JAY_ROUTE[0].x - S.x, SB.JAY_ROUTE[0].z - S.z)).toBeLessThanOrEqual(SB.JAY_WAIT_R);
    for (let i = 1; i < SB.JAY_ROUTE.length; i++) expect(Math.hypot(SB.JAY_ROUTE[i].x - SB.JAY_ROUTE[i - 1].x, SB.JAY_ROUTE[i].z - SB.JAY_ROUTE[i - 1].z), `leg ${i}`).toBeLessThan(2 * SB.JAY_WAIT_R);
  });
  it('flies the jay back to a cat that has wandered off, calls, and leads again; the second cat counts equally', async () => {
    const { coop } = await import('../src/coopseam.js');
    const r0 = SB.JAY_ROUTE[0], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const farA = { x: r0.x + SB.JAY_FAR + 10, z: r0.z }, farB = { x: r0.x, z: r0.z + SB.JAY_FAR + 6 };
    const rig = storyRig();
    rig.at(farA);
    expect(gap(rig.story.state.jay, farA)).toBeLessThanOrEqual(SB.JAY_BACK + 0.01); // (it came back to her)
    expect(rig.said).toContain(phrase('redwoodfog.story.jaycall'));
    const wp = rig.story.state.wp;
    rig.frame(); rig.frame();
    expect(rig.story.state.wp).toBeGreaterThan(wp); // (and leads again from there)
    const rig2 = storyRig(), before = coop.secondPos;
    try {
      coop.secondPos = () => ({ x: farB.x, y: 0, z: farB.z });
      rig2.at(farA); // cat one is further off than cat two: the jay goes to cat two
      expect(gap(rig2.story.state.jay, farB)).toBeLessThanOrEqual(SB.JAY_BACK + 0.01);
    } finally { coop.secondPos = before; }
  });
  it('names the cabin and the true side of the creek it is on (the lantern\'s own side: no footbridge), and says what to press', () => {
    // which side of the creek a spot is on: the sign of the cross product with the creek's nearest leg (play-fix 17: the words sent her over the footbridge, away from the hook)
    const side = (q) => { let best = Infinity, s = 0; for (let i = 1; i < P.CREEK.pts.length; i++) { const [ax, az] = P.CREEK.pts[i - 1], [bx, bz] = P.CREEK.pts[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + t * dx - q.x, az + t * dz - q.z); if (d < best) { best = d; s = Math.sign(dx * (q.z - az) - dz * (q.x - ax)); } } return s; };
    expect(side(SB.LANTERN_AT)).toBe(side(SB.HOOK_STAND));
    expect(side(SB.JAY_ROUTE[0])).not.toBe(side(SB.LANTERN_AT)); // (the jay's trail is the one that crosses, at the ford)
    expect(REDWOODFOG_LINES['redwoodfog.story.carry']).toMatch(/this side of the creek.*cabin/);
    expect(REDWOODFOG_LINES['redwoodfog.story.carry']).not.toMatch(/footbridge|far side/);
    const rig = storyRig();
    toCarry(rig);
    expect(rig.story.cue().cueText).toMatch(/^Carry the lantern .*this side of the creek.*hook by the cabin/);
    expect(rig.story.cue().cueText).not.toMatch(/footbridge|far side/);
    expect(REDWOODFOG_LINES['redwoodfog.prompt.hang']).toMatch(/^E — /);
  });
  it('plays the five beats in order, any pace, with every press answered and nothing saved', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(REDWOODFOG_LINES['redwoodfog.story.look']);
    expect(rig.story.beat).toBe(SB.BEAT.JAY);
    expect(rig.story.cue()).toMatchObject({ key: expect.stringMatching(/^1\.jay/) });
    expect(rig.press()).toBeNull(); // (nothing to press yet)
    for (const p of SB.JAY_ROUTE) { rig.at(p); rig.at(p); } // she follows the jay stop by stop
    expect(rig.story.beat).toBe(SB.BEAT.SLUGS);
    SB.SLUGS.forEach((s, i) => { expect(rig.story.beat).toBe(SB.BEAT.SLUGS); expect(rig.story.cue()).toMatchObject({ key: `2.slug.${i}` }); rig.at(s); });
    expect(rig.story.beat).toBe(SB.BEAT.LANTERN);
    expect(rig.story.cue()).toMatchObject({ key: '3.lantern', take: [expect.objectContaining({ id: 'lantern' })] });
    rig.pick('lantern');
    expect(rig.story.beat).toBe(SB.BEAT.CARRY);
    expect(rig.story.cue()).toMatchObject({ key: '4.hook' });
    rig.at({ x: SB.LANTERN_AT.x, z: SB.LANTERN_AT.z });
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not at the hook)
    rig.at(SB.HOOK_STAND);
    expect(rig.press()).toBe(REDWOODFOG_LINES['redwoodfog.prompt.hang']);
    expect(rig.story.beat).toBe(SB.BEAT.DOOR);
    expect(rig.story.state.hung).toBe(true);
    expect(rig.story.cue()).toMatchObject({ key: '5.door' });
    rig.at(SB.DOOR_STAND);
    expect(rig.story.beat).toBe(SB.BEAT.TOLD);
    expect(rig.story.state.opened).toBe(true);
    expect(rig.story.cue()).toBeNull();
    expect(rig.said).toEqual(expect.arrayContaining(['meadow', 'slugs', 'carry', 'hung', 'door', 'told'].map((k) => REDWOODFOG_LINES[`redwoodfog.story.${k}`])));
    expect(rig.writes).toEqual([]);
  });
  it('points back to the lantern where she set it down', () => {
    const rig = storyRig();
    toCarry(rig);
    rig.at({ x: -20, z: -15 }); // she walks off with it, then lets go
    rig.held.id = null;
    rig.frame();
    expect(rig.story.beat).toBe(SB.BEAT.CARRY);
    expect(rig.story.cue()).toMatchObject({ key: '4.again', take: [expect.objectContaining({ id: 'lantern' })] });
  });
  it('cannot stall: ninety seconds with nothing done takes the next step, from any beat, and the story ends told', () => {
    const rig = storyRig();
    rig.at({ x: -30, z: 20 });
    const seen = new Set();
    for (let i = 0; i < 12 && rig.story.beat !== SB.BEAT.TOLD; i++) { seen.add(rig.story.beat); rig.frames(SB.NUDGE_S + 1); }
    expect(rig.story.beat).toBe(SB.BEAT.TOLD);
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(rig.writes).toEqual([]);
  });
  it('turns the fog golden for a minute once the lantern hangs, never dark, and gives the colour back', () => {
    const rig = storyRig({ reducedMotion: false });
    const was = rig.sc.fog.color.getHex();
    rig.at(SB.JAY_ROUTE[0]);
    for (let i = 0; i < 12 && rig.story.beat < SB.BEAT.CARRY; i++) rig.frames(SB.NUDGE_S + 1);
    rig.at(SB.HOOK_STAND);
    expect(rig.press()).toBe(REDWOODFOG_LINES['redwoodfog.prompt.hang']);
    rig.frames(SB.GOLD_S / 2);
    const mid = rig.sc.fog.color;
    expect(mid.getHex()).not.toBe(was);
    expect(mid.r + mid.g + mid.b).toBeGreaterThan(1.5); // (still bright)
    rig.frames(SB.GOLD_S);
    expect(rig.sc.fog.color.getHex()).toBe(was);
    rig.story.dispose();
  });
  it('shows each beat in the world: a glow on the next goal, a bubble picture, a door that opens, and a cue with a caller', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.frames(1);
    const glows = () => rig.sc.children.filter((c) => c.name === 'redwoodfog-story:halo' && c.visible).length;
    const bubble = () => rig.sc.children.find((c) => c.name === 'redwoodfog-story:bubble');
    const door = () => rig.sc.children.find((c) => c.name === 'redwoodfog-story:door');
    expect(bubble().visible).toBe(true);
    expect(door().visible).toBe(false);
    rig.at(SB.JAY_ROUTE[0]);
    for (let i = 0; i < 400 && rig.story.beat === SB.BEAT.JAY; i++) { rig.at(rig.story.state.jay); rig.frames(1); } // she follows where the jay is
    expect(rig.story.beat).toBe(SB.BEAT.SLUGS);
    expect(glows()).toBe(1);
    for (const s of SB.SLUGS) rig.at(s);
    expect(glows()).toBe(1); // the lantern's
    rig.pick('lantern'); rig.frames(1);
    expect(glows()).toBe(1); // the hook's
    rig.at(SB.HOOK_STAND); rig.press(); rig.frames(1);
    expect(door().visible).toBe(true);
    rig.at(SB.DOOR_STAND); rig.frames(2);
    expect(door().children.some((c) => c.isGroup && c.visible)).toBe(true); // the tiny lit room shows
    for (const n of [{ beat: 1 }, { beat: 2, slugs: 2 }, { beat: 3 }, { beat: 4, holding: 'lantern' }, { beat: 4, holding: null }, { beat: 5 }]) {
      const c = redwoodfogCue({ holding: null, jay: { x: 0, z: 0 }, wp: 1, slugs: 0, lastHeld: { x: 1, z: 1 }, ...n });
      expect(c, JSON.stringify(n)).toMatchObject({ goal: expect.any(Object), caller: expect.any(Object), cueText: expect.any(String) });
    }
  });
  it('draws the jay clear of the camera (6 m or more), without moving where it waits in the story', () => {
    const camera = { position: new THREE.Vector3() };
    const rig = storyRig({ camera });
    for (const p of SB.JAY_ROUTE) { rig.at(p); rig.at(p); } // she follows it to the meadow, where it waits (a cat far off would call it back: its own test above)
    const spot = { ...rig.story.state.jay };
    rig.at(spot);
    camera.position.set(spot.x + 0.4, 2, spot.z - 0.3); // the follow camera swings right past the bird
    rig.frame();
    const jay = rig.sc.children.find((c) => c.name === 'redwoodfog-story:jay');
    expect(Math.hypot(jay.position.x - camera.position.x, jay.position.z - camera.position.z)).toBeGreaterThanOrEqual(5.99);
    expect(rig.story.state.jay).toMatchObject({ x: spot.x, z: spot.z });
    camera.position.set(spot.x + 20, 2, spot.z); rig.frame(); // far off: drawn at its own spot
    expect(jay.position.x).toBeCloseTo(spot.x, 5);
  });
});

// The look (a beauty pass): ridged, buttressed redwoods in family rings; a painted litter floor; clear creek water; the floor's life apart from the jay's.
describe('Redwood Fog: the look', async () => {
  const T = await import('../src/world/redwoodfogtrees.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const { AREA_LOADERS } = await import('../src/world/areas.js');
  const pack = await AREA_LOADERS.redwoodfog();
  it('gives a trunk deep furrows and a flared, buttressed foot', () => {
    const g = T.trunkGeometry(0, 0, 2, 1, { sides: 24, rings: [-0.2, 0.25, 4, 36] });
    const p = g.attributes.position, radii = (y) => { const out = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < 1e-3) out.push(Math.hypot(p.getX(i), p.getZ(i))); return out; };
    const mid = radii(4), foot = radii(0.25), mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    expect(Math.max(...mid) / Math.min(...mid)).toBeGreaterThan(1.05); // ridges and furrows
    expect(mean(foot)).toBeGreaterThan(mean(mid) * 1.1); // the flare
  });
  it('keeps a near trunk inside its collider, and swells the door tree\'s bark out to the door', () => {
    const t = P.DOOR_TREE, rad = (g, y) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < 1e-3) out.push([Math.atan2(p.getZ(i) - t.z, p.getX(i) - t.x), Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z)]); return out; };
    const spec = { sides: 24, rings: [0, 0.6, 4] };
    const plain = T.trunkGeometry(t.x, t.z, t.s * 0.76, 1, spec), door = T.trunkGeometry(t.x, t.z, t.s * 0.76, 1, spec, { door: { a: Math.PI / 4, k: 1 / 0.76 } });
    expect(Math.max(...rad(plain, 0).map((v) => v[1]))).toBeLessThan(t.s * 1.15); // the buttressed foot reaches the collider (radius s), hardly past it
    const toward = rad(door, 0.6).filter(([a]) => Math.abs(a - Math.PI / 4) < 0.2).map((v) => v[1]);
    expect(Math.min(...toward)).toBeGreaterThan(t.s - 0.05); // the door (hung at s + 0.1) sits against bark, not in the air
  });
  it('stands the family rings outside the walk\'s bounds', () => {
    for (const f of T.FAMILY_RINGS) for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, r = f.r * 1.2; expect(inside(f.x + Math.cos(a) * r, f.z + Math.sin(a) * r), JSON.stringify(f)).toBe(false); }
  });
  it('paints the lawn into litter, hides the trail ribbons, lays clear creek water, and paints again after a life is made anew', () => {
    const s = new THREE.Scene();
    const area = pack.world.build(s, {});
    const lawn = s.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    const paintedMat = lawn.material;
    expect(s.children.filter((c) => c.userData.trail && c.isMesh).every((c) => !c.visible)).toBe(true);
    const water = s.getObjectByName('redwoodfog-creek:water');
    expect(water?.material.transparent).toBe(true);
    const life = area.life({});
    expect(s.getObjectByName('redwoodfog-floor:life')).toBeDefined();
    expect(s.getObjectByName('redwoodfog:life').children.every((c) => !c.name.startsWith('redwoodfog-floor'))).toBe(true);
    life.dispose();
    expect(s.getObjectByName('redwoodfog-floor:life')).toBeUndefined();
    const plain = lawn.material;
    expect(plain).not.toBe(paintedMat); // the lawn's own, given back
    const again = area.life({});
    expect(lawn.material).not.toBe(plain);
    expect(lawn.material.constructor).toBe(paintedMat.constructor);
    again.dispose();
  });
  it('reads no clock and draws no random number in the trees or the floor', () => {
    for (const f of ['src/world/redwoodfogtrees.js', 'src/world/redwoodfogfloor.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Redwood Fog play-test 14: the jay waits in sight, slugs glint', async () => {
  const { readSource } = await import('./helpers/readsrc.js');
  it('glints the waiting jay and the next slug, not when motion is reduced', async () => {
    const B = await import('../src/placestory/redwoodfog/beats.js');
    expect(B.GLINT_S).toBeLessThanOrEqual(3);
    expect(B.SLUG_GLINT_R).toBeGreaterThanOrEqual(10);
    const src = readSource('src/placestory/redwoodfog/index.js');
    expect(src).toMatch(/!reduced && glintT >= GLINT_S/);
    expect(src).toMatch(/SLUG_GLINT_R\) sparkle/);
    expect(src).toMatch(/dist\(p, jayAt\) <= JAY_WAIT_R \? JAY_ROUTE\[wp\] : p/);
  });
});
