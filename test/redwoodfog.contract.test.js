// The Redwood Fog contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, the spawn, the points of interest, the water, and a walk flood over the walk's own ground rules (src/ground.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import * as P from '../src/world/redwoodfogplan.js';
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
    expect(area.colliders.length).toBe(colliders().length);
    expect(area.ground).toBe(G);
    expect(area.pois).toEqual(P.REDWOODFOG_POIS.map((p) => ({ ...p })));
    expect(area.waters).toEqual([]);
  });
  it('is nothing alive: no collectibles, no critters, no moments', () => {
    for (const k of ['collectibles', 'scenics', 'tippables', 'boxes', 'critterSpawns', 'moments', 'perches']) expect(area[k], k).toEqual([]);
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
