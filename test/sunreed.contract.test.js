// The Sunreed contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world's names are the plan's, the built place is what the plan says, every open spot is reached from the arrival by a cat-sized walk, the river and the far side of the wall are never reached,
// the ground never drops her, nothing solid stands on a path, and the place is a handful of meshes under its budget row.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/sunreedplan.js';
import * as PP from '../src/world/pyramidsplan.js';

stubCanvasDocument();
const { loadSunreedStages } = await import('../src/world/sunreedstages.js');
await loadSunreedStages();
const { build } = await import('../src/world/sunreed.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { isWalkableAt } = await import('../src/player.js');

const B = P.SUNREED_BOUNDS;
const STEP = 0.25;

describe('Sunreed: the plan under its own names', () => {
  it('is the plan\'s place: the name, the bounds, the spawn and the points of interest', () => {
    expect(P.SUNREED_NAME).toBe('Sunreed');
    expect(P.SUNREED_BOUNDS).toBe(PP.PYRAMIDS_BOUNDS);
    expect(P.SUNREED_SPAWN).toBe(PP.PYRAMIDS_SPAWN);
    expect(P.SUNREED_POIS).toHaveLength(8);
    expect(P.SUNREED_POIS).toBe(PP.PYRAMIDS_POIS);
  });
  it('keeps the plan plain data: no THREE, no clock, no Math.random', () => {
    for (const f of ['src/world/pyramidsplan.js', 'src/world/sunreedplan.js']) expect(readSource(f), f).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Sunreed: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is reached by ?sunreed=1 only, as a lazy stage, with no walk count of its own beyond the reserved key', () => {
    expect(typeof AREA_LOADERS.sunreed).toBe('function');
    expect(AREA_ENTRY_MODULES.sunreed).toEqual(['src/world/sunreed.js']);
    const search = (/** @type {string} */ q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?sunreed=1')).toBe('sunreed');
      expect(search('')).toBe(null);
      expect(search('?sunreed=0')).toBe(null);
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('is the plan\'s place: bounds, spawn, colliders, the dawn light, nothing alive', () => {
    expect(area.name).toBe('Sunreed');
    expect(area.bounds).toEqual(P.SUNREED_BOUNDS);
    expect(area.spawn).toEqual(P.SUNREED_SPAWN);
    expect(area.colliders).toEqual(P.pyramidsColliders());
    expect(area.pois).toHaveLength(P.SUNREED_POIS.length);
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
    expect(area.waters).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.duskLight.sunColor).toBeGreaterThan(0xf00000); // warm gold, not a night
  });
  it('draws the ground, the village and the monuments in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['sunreed:solid', 'sunreed:flat', 'sunreedb:solid', 'sunreedb:flat', 'sunreedb:far']) expect(names, k).toContain(k);
    let tris = 0, meshes = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
    expect(meshes).toBeLessThan(20);
    expect(tris).toBeLessThan(34000);
  });
  it('draws the monuments out of bounds and never as a collider: the Sphinx and the pyramids are scenery', () => {
    for (const m of [PP.SPHINX, ...PP.PYRAMID_SHAPES]) {
      expect(m.x, 'beyond the wall').toBeLessThan(PP.WALL.x - 20);
      expect(area.colliders.some((c) => Math.hypot(c.x - m.x, c.z - m.z) < 12), `${m.x},${m.z}`).toBe(false);
    }
  });
});

describe('Sunreed: the walk (a cat-sized flood from the arrival, as the walk judges it)', () => {
  const area = build(new THREE.Scene());
  const reach = new Set();
  const open = (/** @type {number} */ i, /** @type {number} */ j) => isWalkableAt(area, B.minX + i * STEP, B.minZ + j * STEP);
  const nx = Math.round((B.maxX - B.minX) / STEP), nz = Math.round((B.maxZ - B.minZ) / STEP);
  const stack = [[Math.round((P.SUNREED_SPAWN.x - B.minX) / STEP), Math.round((P.SUNREED_SPAWN.z - B.minZ) / STEP)]];
  while (stack.length) {
    const [i, j] = stack.pop() ?? [0, 0];
    const k = i * 10000 + j;
    if (reach.has(k) || i < 0 || j < 0 || i > nx || j > nz || !open(i, j)) continue;
    reach.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) stack.push([i + a, j + b]);
  }
  const reached = (/** @type {number} */ x, /** @type {number} */ z) => reach.has(Math.round((x - B.minX) / STEP) * 10000 + Math.round((z - B.minZ) / STEP));
  it('reaches every point of interest, over each jetty to its end, and along the whole bank path', () => {
    expect(reach.size).toBeGreaterThan(60000);
    for (const p of P.SUNREED_POIS) expect(reached(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const j of P.JETTIES) for (const x of [21.5, 24.5, 26.5]) expect(reached(x, j.z), `jetty ${j.id} at ${x}`).toBe(true);
    for (let z = -28; z <= 28; z += 2) expect(reached(20, z), `bank path ${z}`).toBe(true);
    for (const s of P.STALLS) expect(reached(s.x, s.z), 'a stall is solid').toBe(false);
  });
  it('never leaves a pocket: every open spot on dry ground is joined to the arrival', () => {
    const stranded = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const x = B.minX + i * STEP, z = B.minZ + j * STEP;
      const behindRail = x > P.RAIL.x; // the reeds and the river: held by the rail and the jetty edges, and never walked
      if (open(i, j) && !reach.has(i * 10000 + j) && !P.inWater(x, z) && !behindRail) stranded.push([x, z]);
    }
    expect(stranded).toEqual([]);
  });
  it('keeps the river out of reach: no reachable spot in the water, and the rail has a way through only at the three jetties', () => {
    let wet = 0, east = -Infinity, west = Infinity;
    for (const k of reach) {
      const x = B.minX + Math.floor(k / 10000) * STEP, z = B.minZ + (k % 10000) * STEP;
      if (P.inWater(x, z)) wet++;
      east = Math.max(east, x); west = Math.min(west, x);
    }
    expect(wet).toBe(0);
    expect(east).toBeLessThan(P.JETTIES[0].deck.maxX + 0.1); // the end of a jetty and no further
    expect(west).toBeGreaterThan(P.WALL.x); // nothing reached on or west of the wall (the wall's circles hold, and no perch or hop clears a 3 m collider)
    for (let z = P.RAIL.minZ; z <= P.RAIL.maxZ; z += STEP) {
      const gap = P.RAIL.gaps.some(([a, b]) => z > a - 0.3 && z < b + 0.3);
      if (!gap) expect(reached(P.RAIL.x, z), `rail at ${z}`).toBe(false);
    }
  });
  it('lays the ground so it never drops her: along every path the height changes by under 2 cm a step, under 10 degrees, and lands on the lookout', () => {
    const g = area.ground;
    for (const grp of P.PATHS) for (const [ax, az, bx, bz] of grp.segs) {
      const len = Math.hypot(bx - ax, bz - az);
      let last = g.y(ax, az);
      for (let t = STEP; t <= len; t += STEP) {
        const y = g.y(ax + ((bx - ax) * t) / len, az + ((bz - az) * t) / len);
        expect(Math.abs(y - last), `${ax},${az} at ${t}`).toBeLessThan(0.02);
        expect(Math.atan2(Math.abs(y - last), STEP)).toBeLessThan((10 * Math.PI) / 180);
        last = y;
      }
    }
    expect(g.y(P.LOOKOUT.x, P.LOOKOUT.z)).toBeCloseTo(P.sandY(P.LOOKOUT.x), 2);
    expect(g.y(P.LOOKOUT.x, P.LOOKOUT.z)).toBeGreaterThan(1.6);
    expect(g.y(P.SUNREED_SPAWN.x, P.SUNREED_SPAWN.z)).toBe(0);
    for (const j of P.JETTIES) expect(g.y(24.5, j.z)).toBeCloseTo(P.DECK_Y, 3); // the decks are walked on, a step above the water
  });
  it('keeps every solid thing off the paths (the plan put a clay store 0.85 m onto the main path; it is moved) and the three stores in the yard', () => {
    for (const c of area.colliders) {
      if (c.x === P.WALL.x || c.x === P.RAIL.x || (c.x > P.RAIL.x && c.x < 28 && P.JETTIES.some((j) => c.z > j.deck.minZ - 0.5 && c.z < j.deck.maxZ + 0.5))) continue; // the wall, the rail and the jetty edges
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x},${c.z}`).toBeGreaterThan(0.1);
    }
    for (const s of P.STORES) expect(Math.hypot(s.x - P.GRAIN_YARD.x, s.z - P.GRAIN_YARD.z) + s.r).toBeLessThan(P.GRAIN_YARD.r + 0.5);
  });
});

// Slice 2 (the life): Mishmish, the mice, the hoopoe, the ducks, the two village cats and the sound spots, from pyramidslifeplan.js.
describe('Sunreed: the life (slice 2)', async () => {
  const LP = await import('../src/world/pyramidslifeplan.js');
  const LM = await import('../src/world/sunreedlifemove.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => createSunreedLife({ scene: new THREE.Scene(), ...o });
  const cats = [LP.MISHMISH, ...LP.MICE, LP.HOOPOE, ...LP.DUCKS, ...LP.VILLAGE_CATS];

  it('is the world\'s own lazy life: nine animals, none a person, built from the plan', () => {
    const life = mk();
    expect(life.state().creatures).toBe(cats.length);
    expect(life.group.children.length).toBe(9);
    const area = build(new THREE.Scene());
    expect(typeof area.life).toBe('function');
    expect(area.strayCap).toBe(0);
    expect(readSource('src/world/sunreedstageb.js')).toMatch(/life: createSunreedLife/);
    life.dispose();
  });
  it('walks every route along the plan\'s own points, a pure function of the clock', () => {
    const p = { x: 0, z: 0, yaw: 0 };
    for (const c of cats.filter((k) => k.route[0].length > 1)) {
      const xs = c.route[0].map((q) => q.x), zs = c.route[0].map((q) => q.z);
      for (let T = 0; T < 200; T += 7.3) {
        LM.routePose(c.route, 0.4, T, p);
        expect(p.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9); expect(p.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
        expect(p.z).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9); expect(p.z).toBeLessThanOrEqual(Math.max(...zs) + 1e-9);
      }
    }
    const a = LM.routePose(LP.MISHMISH.route, 0.35, 41, { x: 0, z: 0, yaw: 0 }), b = LM.routePose(LP.MISHMISH.route, 0.35, 41, { x: 0, z: 0, yaw: 0 });
    expect(a).toEqual(b);
  });
  it('holds every creature still under reduced motion, and moves them otherwise', () => {
    const calm = mk({ reducedMotion: true }), live = mk();
    const at = (/** @type {ReturnType<typeof mk>} */ l) => l.group.children.map((c) => `${c.position.x.toFixed(4)},${c.position.z.toFixed(4)}`).join('|');
    const before = at(calm), start = at(live);
    for (let i = 0; i < 100; i++) { calm.update(0.1, 0, undefined); live.update(0.1, 0, undefined); }
    expect(at(calm)).toBe(before);
    expect(at(live)).not.toBe(start);
    calm.dispose(); live.dispose();
  });
  it('notices the cat gently: turns or sits up near, nothing when far, nobody leaves its route or runs', () => {
    const life = mk({ reducedMotion: true });
    life.update(0, 0, { x: -200, z: -200 });
    expect(Object.values(life.state().noticed).every((w) => w === 0)).toBe(true);
    const m = LP.MICE[0].spot;
    life.update(0, 0, { x: m.x + 1, z: m.z });
    expect(life.state().noticed.mouse).toBeGreaterThan(0.5);
    const mice = life.group.children.slice(1, 4);
    expect(Math.min(...mice.map((c) => c.rotation.x))).toBeLessThan(0); // a mouse sits up
    for (const c of mice) expect(Math.hypot(c.position.x - m.x, c.position.z - m.z)).toBeLessThan(6); // and none of them runs off
    life.dispose();
  });
  it('plays existing sounds only, near a spot, at most once a period, and never the lookout\'s wind', () => {
    const calls = /** @type {string[]} */ ([]);
    const names = ['peep', 'tick', 'trill', 'creak', 'cluck', 'bleat', 'moo', 'meow'];
    const audio = Object.fromEntries(names.map((n) => [n, () => calls.push(n)]));
    const life = mk({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, 0, { x: -200, z: 0 });
    expect(calls).toEqual([]); // out of earshot
    const yard = /** @type {{ x: number, z: number }} */ (LP.SOUND_SPOTS.find((s) => s.kind === 'yard'));
    for (let i = 0; i < 300; i++) life.update(0.1, 0, { x: yard.x, z: yard.z });
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.length).toBeLessThan((5 * 30) / LM.PERIOD + 2);
    expect(LM.SOUND_OF.lookout).toBeUndefined();
    for (const pick of Object.values(LM.SOUND_OF)) expect(names).toContain(pick?.[0]);
    life.dispose();
  });
  it('is gentle, quiet and lazy: no random number or clock, no hunting, no new sound files, no start-up import', () => {
    for (const f of ['sunreedlifemove.js', 'sunreedlife.js']) expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/sunreedlife.js')).not.toMatch(/\bhunt\w*\(|\bchase\w*\(|\.wav|\.mp3|\.ogg/i);
    expect(readSource('src/world/sunreed.js')).not.toMatch(/from '\.\/sunreedlife/);
  });
});
