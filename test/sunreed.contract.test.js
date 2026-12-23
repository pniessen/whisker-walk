// The Sunreed contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world's names are the plan's, the built place is what the plan says, every open spot is reached from the arrival by a cat-sized walk, the river and the far side of the wall are never reached,
// the ground never drops her, nothing solid stands on a path, and the place is a handful of meshes under its budget row.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/sunreedplan.js';
import * as PP from '../src/world/pyramidsplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/sunreed.js';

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
    expect(area.colliders.slice(0, P.pyramidsColliders().length)).toEqual(P.pyramidsColliders()); // the lively plan's small things follow
    expect(area.pois).toHaveLength(P.SUNREED_POIS.length);
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap);
    expect(area.waters).toEqual([]);
    expect(area.collectibles.length).toBe(LIVELY.finds.length); // only the lively plan's finds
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
    expect(area.strayCap).toBe(LIVELY.strayCap);
    expect(readSource('src/world/sunreedstageb.js')).toMatch(/life: .*createSunreedLife/);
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

// Slice 3 (the story): The Grain Watch, four stages on the place-story host (src/placestory/sunreed/), with no save key.
describe('Sunreed: the story (slice 3)', async () => {
  const SL = await import('../src/placestory/sunreed/layout.js');
  const SR = await import('../src/placestory/sunreed/rules.js');
  const { sunreedCue } = await import('../src/placestory/sunreed/cue.js');
  const { POSTCARD, POSTCARD_LINES } = await import('../src/placestory/sunreed/postcard.js');
  const story = await import('../src/placestory/sunreed/index.js');
  const { STORY_CARDS } = await import('../src/placestory/cards.js');
  const { PLACE_STORIES } = await import('../src/placestory/list.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const { bannedLeaks, bannedIn, withOffWords } = await import('./helpers/offwords.js');
  const storySrc = (/** @type {string} */ f) => readSource(`src/placestory/sunreed/${f}.js`);
  const storyFiles = ['index', 'rules', 'cue', 'layout', 'props'];

  const area = build(new THREE.Scene());
  const reach = new Set();
  const stack = [[Math.round((P.SUNREED_SPAWN.x - B.minX) / STEP), Math.round((P.SUNREED_SPAWN.z - B.minZ) / STEP)]];
  const nx = Math.round((B.maxX - B.minX) / STEP), nz = Math.round((B.maxZ - B.minZ) / STEP);
  while (stack.length) {
    const [i, j] = stack.pop() ?? [0, 0];
    const k = i * 10000 + j;
    if (reach.has(k) || i < 0 || j < 0 || i > nx || j > nz || !isWalkableAt(area, B.minX + i * STEP, B.minZ + j * STEP)) continue;
    reach.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) stack.push([i + a, j + b]);
  }
  const reached = (/** @type {{ x: number, z: number }} */ p, r = 0) => { for (let a = -r; a <= r + 1e-9; a += STEP) for (let c = -r; c <= r + 1e-9; c += STEP) if (reach.has(Math.round((p.x + a - B.minX) / STEP) * 10000 + Math.round((p.z + c - B.minZ) / STEP))) return true; return false; };

  it('has every story point on open ground a cat walks to (the mat, the trail, the nest, the reeds on jetty C, the dry corner, the lamps, the lookout)', () => {
    const pts = { mat: SL.MAT, nest: SL.NEST, reeds: SL.REEDS_AT, home: SL.HOME, basket: SL.BASKET, lookout: SL.LOOKOUT, ...Object.fromEntries(SL.TRAIL.map((p, i) => [`trail${i}`, p])), ...Object.fromEntries(SL.NEST_MICE.map((p, i) => [`nestMouse${i}`, p])), ...Object.fromEntries(SL.HOME_MICE.map((p, i) => [`homeMouse${i}`, p])), ...Object.fromEntries(SL.LAMPS.map((p, i) => [`lamp${i}`, p])) };
    for (const [name, p] of Object.entries(pts)) {
      expect(p.x > B.minX + 1 && p.x < B.maxX - 1 && p.z > B.minZ + 1 && p.z < B.maxZ - 1, name).toBe(true);
      expect(P.inWater(p.x, p.z), name).toBe(false);
      expect(reached(p, 0.5), `${name} ${p.x},${p.z} is reached`).toBe(true);
    }
    for (const n of ['mat', 'reeds', 'home', 'lookout']) { expect(isWalkableAt(area, pts[n].x, pts[n].z), n).toBe(true); expect(reached(pts[n]), n).toBe(true); }
    expect(SL.REEDS_AT.x).toBeGreaterThan(P.JETTIES[2].deck.minX);
    expect(SL.REEDS_AT.x).toBeLessThan(P.JETTIES[2].deck.maxX);
    expect(SL.REEDS_AT.z).toBeGreaterThan(P.JETTIES[2].deck.minZ);
    expect(SL.REEDS_AT.z).toBeLessThan(P.JETTIES[2].deck.maxZ); // on jetty C's deck
    expect(Math.hypot(SL.HOME.x - P.GRAIN_YARD.x, SL.HOME.z - P.GRAIN_YARD.z)).toBeLessThan(P.GRAIN_YARD.r); // the dry corner is in the grain yard
    for (const p of SL.LAMPS) expect(p.x, 'every lamp is clear of the wall').toBeGreaterThan(PP.WALL.x + 3);
  });
  it('leads along the bank: the trail runs from the yard to the nest, never in the water', () => {
    expect(Math.hypot(SL.TRAIL[0].x - SL.MAT.x, SL.TRAIL[0].z - SL.MAT.z)).toBeLessThan(P.GRAIN_YARD.r);
    expect(Math.hypot(SL.TRAIL.at(-1).x - SL.NEST.x, SL.TRAIL.at(-1).z - SL.NEST.z)).toBeLessThan(SL.NEST_REACH + 1);
    for (const p of SL.TRAIL) expect(P.inWater(p.x, p.z)).toBe(false);
  });

  const rec0 = () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] });
  function fakeHost({ rec = rec0(), life = null } = {}) {
    const scene = new THREE.Scene();
    const cat = new THREE.Object3D();
    cat.position.set(P.SUNREED_SPAWN.x, 0, P.SUNREED_SPAWN.z);
    const out = { toasts: /** @type {string[]} */ ([]), items: new Map(), held: /** @type {string | null} */ (null), finished: 0 };
    const host = {
      scene, cat, ground: area.ground, areaData: {}, reducedMotion: false, resumed: false,
      session: { cat, areaLife: life, carry: null },
      walk: { audio: { chime() {}, trill() {} } },
      record: () => rec, step: () => rec.step, isDone: () => !!rec.done,
      advance: (/** @type {number} */ n) => { rec.step = Math.max(rec.step, n); return true; },
      finish: () => { rec.done = 1; out.finished += 1; return true; },
      setFlags: (/** @type {number} */ f) => { rec.flags |= f; return true; }, hasFlags: (/** @type {number} */ f) => (rec.flags & f) === f,
      setSlot: (/** @type {number} */ i, /** @type {number} */ v) => { rec.slot[i] = v; return true; }, slot: (/** @type {number} */ i) => rec.slot[i] ?? 0,
      keep: () => true, say: (/** @type {string} */ t) => { out.toasts.push(t); },
      add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; },
      addItem: ({ id, x, z }) => { out.items.set(id, { x, z }); return true; },
      removeItem: (/** @type {string} */ id) => { out.items.delete(id); if (out.held === id) out.held = null; },
      holding: () => out.held, hold: (/** @type {string} */ id) => { out.held = id; return true; },
      addPerch() {}, addCollider() {},
    };
    return { host, out, rec, cat, scene };
  }
  const standAt = (t, p) => t.cat.position.set(p.x, area.ground.y(p.x, p.z), p.z);
  const press = (t, live, p) => { standAt(t, p); const line = live.prompt(t.cat.position); if (line) live.interact(); return line; };
  const FPS = 1 / 30;

  it('finishes The Grain Watch: sit, follow the grain, reeds, the mice home and the lamps; saved only as step, flags and one slot, paid once', () => {
    const life = createSunreedLife({ scene: new THREE.Scene() });
    const t = fakeHost({ life });
    const live = story.story.start(t.host);
    const tick = (/** @type {number} */ secs) => { for (let i = 0; i < Math.round(secs / FPS); i++) { life.update(FPS, i * FPS, t.cat.position); live.update(FPS, i * FPS, t.cat.position); } };
    const grain = () => t.scene.children.filter((c) => c.name === 'sunreed-story:grain');
    // stage 1: she sits by Mishmish (the press is answered); the grain shows after
    expect(live.cue().key).toBe('1.sit');
    expect(grain().every((g) => !g.visible)).toBe(true);
    standAt(t, P.SUNREED_SPAWN);
    expect(live.prompt(t.cat.position)).toBeNull(); // nothing to press at the landing
    expect(press(t, live, SL.MAT)).toBe('E — sit beside Mishmish');
    expect(t.rec.step).toBe(1);
    expect(grain().every((g) => g.visible)).toBe(true);
    // stage 2: the trail ends at the nest, which she only has to reach
    expect(live.cue().key).toBe('2.grain');
    standAt(t, SL.NEST);
    tick(0.2);
    expect(t.rec.step).toBe(2);
    expect([...t.out.items.keys()]).toEqual(['reeds']);
    // stage 3: the bundle on jetty C goes to the dry corner (it only works with the bundle in her mouth)
    expect(live.cue().key).toBe('3.reeds');
    expect(live.cue().take[0].id).toBe('reeds');
    standAt(t, SL.HOME);
    expect(live.prompt(t.cat.position)).toBeNull();
    t.out.held = 'reeds';
    tick(0.2);
    expect(live.cue().key).toBe('3.corner');
    expect(press(t, live, SL.HOME)).toBe('E — lay the reeds in the dry corner');
    expect(t.rec.step).toBe(3);
    expect(t.out.items.size).toBe(0);
    // stage 4: back to the nest; the three mice follow her (they trail, they wait), and arrive after her
    expect(live.cue().key).toBe('4.call');
    standAt(t, SL.NEST);
    tick(0.2);
    expect(live.cue().key).toBe('4.home');
    const way = [SL.NEST, ...SL.TRAIL.slice().reverse(), SL.TRAIL[0], { x: 14, z: 18 }, SL.HOME];
    for (let w = 0; w < way.length - 1; w++) {
      const a = way[w], b = way[w + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
      for (let i = 0; i < n; i++) { standAt(t, { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }); live.update(FPS / 3, 0, t.cat.position); }
    }
    expect(live.state.home).toBe(false); // she ran ahead: they were not there yet
    tick(20); // she waits at the dry corner and they come
    expect(live.state.home).toBe(true);
    expect(t.rec.slot[0]).toBe(1);
    expect(t.rec.step).toBe(3); // not told yet: the lookout is left
    expect(t.out.toasts.at(-1)).toBe(story.LINES.home);
    expect(live.cue().key).toBe('4.lookout');
    expect(press(t, live, SL.LOOKOUT)).toBe('E — sit with Mishmish and look');
    expect(t.rec.step).toBe(4);
    expect(t.rec.done).toBe(1);
    expect(t.out.finished).toBe(1);
    expect(t.rec.flags).toBe(SR.FLAG.SIT | SR.FLAG.NEST | SR.FLAG.REEDS | SR.FLAG.LAMPS);
    expect(t.out.toasts.slice(-2)).toEqual([...POSTCARD_LINES]);
    expect(live.cue()).toBeNull();
    live.dispose();
    life.dispose();
  });
  it('lets the mice wait: they trail her at a walk, stop when she stops, and are never ahead of her', () => {
    const life = createSunreedLife({ scene: new THREE.Scene(), reducedMotion: true });
    const t = fakeHost({ life, rec: { ...rec0(), step: 3 } });
    const live = story.story.start(t.host);
    standAt(t, SL.NEST);
    const step = () => { live.update(FPS, 0, t.cat.position); life.update(0, 0, t.cat.position); };
    step();
    const mice = () => life.group.children.slice(1, 4).map((c) => ({ x: c.position.x, z: c.position.z }));
    for (let i = 0; i < 60; i++) { standAt(t, { x: SL.NEST.x, z: SL.NEST.z + i * 0.1 }); step(); }
    standAt(t, { x: SL.NEST.x, z: SL.NEST.z + 6 });
    for (let i = 0; i < 90; i++) step();
    const still = mice();
    for (let i = 0; i < 90; i++) step(); // she stands still: they do not move on
    expect(mice()).toEqual(still);
    for (const m of still) { expect(m.z, 'behind her').toBeLessThanOrEqual(SL.NEST.z + 6.01); expect(P.inWater(m.x, m.z)).toBe(false); }
    live.dispose();
    life.dispose();
  });
  it('picks a half-told story up where it stood: the reeds are laid again, the family is home, the lamps stand', () => {
    const a = fakeHost({ rec: { ...rec0(), step: 2, flags: 3 } });
    story.story.start(a.host);
    expect([...a.out.items.keys()]).toEqual(['reeds']);
    const life = createSunreedLife({ scene: new THREE.Scene(), reducedMotion: true });
    const b = fakeHost({ life, rec: { ...rec0(), step: 3, flags: 7, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    const live = story.story.start(b.host);
    expect(live.state.home).toBe(true);
    life.update(0, 0, { x: 0, z: 0 });
    life.group.children.slice(1, 4).forEach((m, i) => { expect(Math.hypot(m.position.x - SL.HOME_MICE[i].x, m.position.z - SL.HOME_MICE[i].z)).toBeLessThan(0.01); });
    expect(live.cue().key).toBe('4.lookout');
    expect(b.scene.children.filter((c) => c.name === 'sunreed-story:lamp').every((l) => l.visible)).toBe(true);
    live.dispose();
    life.dispose();
  });
  it('words the first two stages with the action and the place (play-test 2026-12-22: sit, then follow the grain, not eat it)', () => {
    const base = { holding: null, leading: false };
    const st = (step) => ({ step, flags: 0, home: false });
    expect(sunreedCue(st(0), base).cueText).toMatch(/^Walk onto the mat .* sit down beside Mishmish/);
    expect(sunreedCue(st(1), base).cueText).toMatch(/^Follow the spilled grain .* wet reed nest/);
  });
  it('gives each stage a cue from the shared marks only (a place to reach, a caller, a Twinkle on the reeds) and none once told', () => {
    const base = { holding: null, leading: false };
    const st = (step, extra = {}) => ({ step, flags: 0, home: false, ...extra });
    expect(sunreedCue(st(0), base).goal).toEqual(SL.MAT);
    expect(sunreedCue(st(1), base).goal).toEqual(SL.NEST);
    expect(sunreedCue(st(2), base).take).toHaveLength(1);
    expect(sunreedCue(st(2), { ...base, holding: 'reeds' }).goal).toEqual(SL.HOME);
    expect(sunreedCue(st(3), base).goal).toEqual(SL.NEST);
    expect(sunreedCue(st(3), { ...base, leading: true }).goal).toEqual(SL.HOME);
    expect(sunreedCue(st(3, { home: true }), base).goal).toEqual(SL.LOOKOUT);
    expect(sunreedCue(st(4), base)).toBeNull();
    expect(storySrc('cue')).not.toMatch(/pillar\(|twinkle\(|callRings\(/);
  });
  it('is gentle and plain: no chase, hunt, danger or loss; no writing, tomb, god or curse; no clock or random number; the monuments are never a goal', () => {
    const code = (/** @type {string} */ s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    for (const f of storyFiles) {
      expect(code(storySrc(f)), f).not.toMatch(/\bchas(e|es|ed|ing)\b|\bhunt|\bflee|\bcurse|\btomb|\bmumm|\bpharaoh|\bgod\b|\bhieroglyph|\bscorpion|\bsnake|\bcrocodile|Math\.random\(|Date\.now\(|performance\.now\(/i);
      expect(storySrc(f), f).not.toMatch(/localStorage|saveState|\.walks\b|STORY_PLACE/);
    }
    const goals = [SL.MAT, SL.NEST, SL.REEDS_AT, SL.HOME, SL.LOOKOUT, ...SL.TRAIL, ...SL.LAMPS];
    for (const m of [PP.SPHINX, ...PP.PYRAMID_SHAPES]) for (const g of goals) expect(Math.hypot(g.x - m.x, g.z - m.z)).toBeGreaterThan(25);
    expect(storySrc('rules')).not.toMatch(/from 'three'/);
  });
  it('has plain words, the same in both word sets, none of the series\'; the postcard names the real place and its sources, and leaves the tomb out', () => {
    const texts = { lines: story.LINES, card: [STORY_CARDS.sunreed.title, STORY_CARDS.sunreed.preview], soFar: STORY_CARDS.sunreed.soFar({ step: 3, flags: 0, slot: [] }), done: STORY_CARDS.sunreed.done, postcard: POSTCARD_LINES };
    expect(bannedLeaks(texts)).toEqual([]);
    expect(withOffWords(() => JSON.stringify(texts))).toBe(JSON.stringify(texts));
    for (const f of storyFiles) for (const m of storySrc(f).matchAll(/'(E — [^']+)'|cueText: '([^']+)'/g)) expect(bannedIn(m[1] ?? m[2]), m[0]).toBeNull();
    expect(POSTCARD.fact).toMatch(/Nile/);
    expect(POSTCARD.title).toMatch(/Giza/);
    expect(POSTCARD_LINES.join(' ')).not.toMatch(/tomb|mumm|pharaoh|god\b|curse/i);
    expect(JSON.stringify(story.LINES)).not.toMatch(/Giza|Egypt|tomb|pyramid|sphinx/i); // the real name lives on the postcard only
    expect(POSTCARD.sources.every((u) => /^https:\/\//.test(u))).toBe(true);
  });
  it('is in the story register with no wear item and no new save key, with a card with a title, a hook and an end; the record is the reserved id\'s', async () => {
    expect(PLACE_STORIES.sunreed.wear).toBeUndefined();
    expect(PLACE_STORIES.sunreed.module).toBe('src/placestory/sunreed/index.js');
    const c = STORY_CARDS.sunreed;
    expect(c.title).toBe('The Grain Watch');
    expect(c.preview.length).toBeGreaterThan(20);
    expect(c.soFar({ step: 3, flags: 0, slot: [] }).length).toBeLessThanOrEqual(3);
    expect(c.done.length).toBeGreaterThanOrEqual(2);
    expect(SR.readState({ step: 9, flags: 99, slot: [255] })).toEqual({ step: 4, flags: 99, home: false });
    expect(SR.readState({ step: 1, flags: 0, slot: [1] }).home).toBe(true);
    expect(SR.slotsOf({ home: true })).toEqual([1]);
    const row = JSON.parse(readSource('features/worlds/sunreed.json')).row;
    expect(row).toMatchObject({ storyPlace: true, storyRecord: 'sunreed', walksKey: 'sunreed', map: null });
    const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');
    expect(STORY_PLACE_IDS).toContain('sunreed');
  });
});

// The birds and insects (a beauty pass): two little egrets at the south bean field and three butterflies at its rows, from the nature kit (src/world/sunreedwing.js).
describe('Sunreed: the birds and insects (beauty pass)', async () => {
  const W = await import('../src/world/sunreedwing.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => W.createSunreedWing({ scene: new THREE.Scene(), ...o });
  const solids = PP.pyramidsColliders();

  it('is seeded: the same seed gives the same plan, another seed another one', () => {
    expect(W.wingPlan(1)).toEqual(W.wingPlan(1));
    expect(W.wingPlan(2).egrets[0]).not.toEqual(W.wingPlan(1).egrets[0]);
  });
  it('keeps every bird and butterfly in the south bean field\'s zone, off every path, collider and the water, and the egrets off the bean mounds', () => {
    const f = PP.BEAN_FIELDS[0];
    for (const seed of [1, 2, 3]) for (const s of [...W.wingPlan(seed).egrets, ...W.wingPlan(seed).homes]) {
      expect(s.x, 'x').toBeGreaterThan(f.minX - 2); expect(s.x, 'x').toBeLessThan(f.maxX + 3);
      expect(s.z, 'z').toBeGreaterThan(f.minZ - 2); expect(s.z, 'z').toBeLessThan(f.maxZ);
      expect(PP.pathGap(s.x, s.z), 'off the paths').toBeGreaterThan(0.5);
      expect(PP.inWater(s.x, s.z)).toBe(false);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z), 'off the colliders').toBeGreaterThan(c.r);
    }
    for (const e of W.wingPlan(1).egrets) expect(W.feedOk(e.x, e.z)).toBe(true);
  });
  it('is capped: 2 egrets and 3 butterflies, in 2 draw calls and at most 2,500 triangles', () => {
    const w = mk();
    expect(w.birds.birds).toHaveLength(2);
    expect(w.insects.insects).toHaveLength(3);
    expect(w.info().drawCalls).toBe(2);
    expect(w.info().triangles).toBeLessThanOrEqual(2500);
    w.dispose();
  });
  it('draws about half on LOW and nothing on LITE (or on a bare device)', () => {
    const high = mk().info(), low = mk({ tier: { rung: 4 } }).info(), lite = mk({ tier: { rung: 7 } }), bare = mk({ tier: { bare: true } });
    expect(low.triangles).toBeLessThanOrEqual(high.triangles / 2);
    expect(lite.info()).toEqual({ triangles: 0, drawCalls: 0 });
    expect(bare.info().triangles).toBe(0);
  });
  it('holds one still frame under reduced motion, and moves on the clock otherwise (never past its field)', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const at = () => JSON.stringify([...live.birds.birds, ...live.insects.insects].map((b) => [Math.round(b.x * 100), Math.round(b.z * 100)]));
    const before = JSON.stringify(still.birds.birds.map((b) => [b.x, b.z]));
    for (let t = 0; t < 40; t += 0.1) still.update(t, { x: 14, z: 25 });
    expect(JSON.stringify(still.birds.birds.map((b) => [b.x, b.z]))).toBe(before);
    const start = at();
    for (let t = 0; t < 40; t += 0.1) live.update(t, { x: 20, z: 27 });
    expect(at()).not.toBe(start);
    for (const b of live.birds.birds) { expect(b.x).toBeGreaterThan(5); expect(b.x).toBeLessThan(30); expect(b.z).toBeGreaterThan(15); expect(b.z).toBeLessThan(38); }
    still.dispose(); live.dispose();
  });
  it('is part of the life: its own two meshes beside the nine animals, no Math.random or clock, and nothing imported at start-up', () => {
    const scene = new THREE.Scene(), life = createSunreedLife({ scene });
    expect(life.group.children.length).toBe(9);
    expect(life.wings.info().drawCalls).toBe(2);
    expect(scene.children.map((c) => c.name)).toEqual(expect.arrayContaining(['sunreed:birds', 'sunreed:butterflies']));
    life.dispose();
    expect(scene.children.map((c) => c.name)).not.toContain('sunreed:birds');
    expect(readSource('src/world/sunreedwing.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/sunreed.js')).not.toMatch(/sunreedwing|naturebirds|natureinsects/);
  });
});

// The river's water and weather (a beauty pass): the bank's damp and foam from the nature kit, and the wind's streaks on the water (src/world/sunreedwater.js).
describe('Sunreed: the water and weather (beauty pass)', async () => {
  const WA = await import('../src/world/sunreedwater.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => WA.createSunreedWater({ scene: new THREE.Scene(), ...o });
  const solids = PP.pyramidsColliders();
  const ripple = (/** @type {ReturnType<typeof mk>} */ w) => /** @type {THREE.Mesh} */ (w.object);

  it('is seeded: the same seed gives the same streaks, another seed another set', () => {
    expect(WA.streakPlan(1)).toEqual(WA.streakPlan(1));
    expect(WA.streakPlan(2)).not.toEqual(WA.streakPlan(1));
  });
  it('lays every streak on the river, clear of the three jetties, and never on a path or a collider', () => {
    for (const seed of [1, 2, 3]) for (const s of WA.streakPlan(seed)) {
      expect(s.x, 'on the drawn river').toBeLessThan(PP.FAR_BANK.minX); expect(s.z).toBeGreaterThan(PP.RIVER.minZ); expect(s.z).toBeLessThan(PP.RIVER.maxZ);
      expect(s.x).toBeGreaterThan(PP.RIVER.minX + 0.5);
      expect(WA.streakOk(s.x, s.z), 'off the jetties').toBe(true);
      expect(PP.pathGap(s.x, s.z)).toBeGreaterThan(0);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is capped: at most 150 streaks and the kit\'s bank, in 2 draw calls and at most 2,500 triangles', () => {
    const w = mk();
    expect(WA.streakPlan(1).length).toBeLessThanOrEqual(150);
    expect(w.info().drawCalls).toBe(2);
    expect(w.info().triangles).toBeGreaterThan(1200);
    expect(w.info().triangles).toBeLessThanOrEqual(2500);
    w.dispose();
  });
  it('draws about half on LOW and nothing on LITE (or on a bare device)', () => {
    const high = mk().info(), low = mk({ tier: { rung: 4 } }).info(), lite = mk({ tier: { rung: 7 } }), bare = mk({ tier: { bare: true } });
    expect(low.triangles).toBeLessThanOrEqual(high.triangles / 2 + 8);
    expect(lite.info()).toEqual({ triangles: 0, drawCalls: 0 });
    expect(bare.info().triangles).toBe(0);
  });
  it('holds one still frame under reduced motion, and slides on the clock otherwise (every vertex over the river)', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const snap = (/** @type {ReturnType<typeof mk>} */ w) => Array.from(ripple(w).geometry.attributes.position.array).map((v) => Math.round(v * 1000));
    const before = snap(still), start = snap(live);
    for (let t = 0; t < 30; t += 0.5) { still.update(t, { x: 20, z: 27 }); live.update(t, { x: 20, z: 27 }); }
    expect(snap(still)).toEqual(before);
    expect(snap(live)).not.toEqual(start);
    const pos = ripple(live).geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) { expect(pos[i]).toBeGreaterThan(PP.RIVER.minX); expect(pos[i]).toBeLessThan(PP.FAR_BANK.minX); expect(pos[i + 2]).toBeGreaterThan(PP.RIVER.minZ - 2); expect(pos[i + 2]).toBeLessThan(PP.RIVER.maxZ + 2); }
    still.dispose(); live.dispose();
  });
  it('is part of the life: its own two draws beside the nine animals, no Math.random or clock, and nothing imported at start-up', () => {
    const scene = new THREE.Scene(), life = createSunreedLife({ scene });
    expect(life.group.children.length).toBe(9);
    expect(life.water.info().drawCalls).toBe(2);
    expect(scene.children.map((c) => c.name)).toContain('sunreed:ripples');
    life.dispose();
    expect(scene.children.map((c) => c.name)).not.toContain('sunreed:ripples');
    expect(readSource('src/world/sunreedwater.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/sunreed.js')).not.toMatch(/sunreedwater|naturewater/);
  });
});

describe('Sunreed: beauty pass, the far view and the air', async () => {
  const F = await import('../src/world/sunreedfar.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const scene = new THREE.Scene(); return { scene, far: F.createFarView({ scene, ...o }) }; };
  const tris = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; };
  const hash = (/** @type {THREE.Object3D} */ g) => { const out = /** @type {number[]} */ ([]); g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 97) out.push(p[i]); } }); return out.join(','); };

  it('draws the same far view for the same seed, in two draw calls and under the triangle cap', () => {
    const a = mk(), b = mk();
    expect(hash(a.far.group)).toBe(hash(b.far.group));
    expect(a.far.group.children.length).toBe(2); // two draw calls
    expect(tris(a.far.group)).toBeLessThanOrEqual(F.FAR_RULE.triCap);
    expect(tris(a.far.group)).toBeLessThanOrEqual(2500);
    for (const m of a.far.group.children) { expect(m.userData.noCast).toBe(true); expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); }
    a.far.dispose(); b.far.dispose();
  });
  it('keeps the ridges and clouds beyond the walkable place and the shadows inside the camera range, with every number finite', () => {
    const { far } = mk();
    const [solid, shade] = far.group.children.map((c) => /** @type {THREE.Mesh} */ (c).geometry.attributes.position.array);
    expect(Array.from(solid).every(Number.isFinite)).toBe(true);
    expect(Array.from(shade).every(Number.isFinite)).toBe(true);
    for (let i = 0; i < solid.length; i += 3) expect(Math.hypot(solid[i], solid[i + 2]), 'ridges and clouds beyond the monuments, inside the camera range').toBeGreaterThan(110);
    for (let i = 0; i < solid.length; i += 3) expect(Math.hypot(solid[i], solid[i + 2])).toBeLessThan(300);
    for (const p of F.shadowPlan()) expect(Math.abs(p.x) + p.rx).toBeLessThan(80);
    far.dispose();
  });
  it('adds no collider, no light and no new walkable thing: the far view is meshes only', () => {
    const { scene, far } = mk();
    let lights = 0;
    scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders.length).toBeGreaterThanOrEqual(PP.pyramidsColliders().length) // the lively plan adds its small things after;
    expect(readSource('src/world/sunreedfar.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|colliders/);
    far.dispose();
  });
  it('draws about half on LOW and nothing on LITE or the bare rung', () => {
    const full = mk(), low = mk({ tier: { rung: 3 } });
    expect(tris(low.far.group)).toBeLessThanOrEqual(tris(full.far.group) * 0.55);
    expect(tris(low.far.group)).toBeGreaterThan(0);
    expect(mk({ tier: { rung: 6 } }).far).toBeNull();
    expect(mk({ tier: { rung: 7 } }).far).toBeNull();
    expect(mk({ tier: { bare: true } }).far).toBeNull();
    expect(F.farTriangles(0.5).solid).toBeLessThanOrEqual(F.farTriangles(1).solid * 0.55);
    full.far.dispose(); low.far.dispose();
  });
  it('lets the cloud shadows drift with the clock, and holds one steady frame under reduced motion', () => {
    const moving = mk(), still = mk({ reducedMotion: true });
    const z0 = moving.far.group.children[1].position.z, s0 = still.far.group.children[1].position.z;
    for (let i = 0; i < 100; i++) { moving.far.update(0.1); still.far.update(0.1); }
    expect(moving.far.group.children[1].position.z).not.toBe(z0);
    expect(moving.far.group.children[1].position.z).toBeLessThan(F.FAR_RULE.shade.period);
    expect(still.far.group.children[1].position.z).toBe(s0);
    moving.far.dispose(); still.far.dispose();
  });
  it('is hooked into the village life, goes with it, and leaves the area\'s own meshes alone', () => {
    expect(readSource('src/world/sunreedstageb.js')).toMatch(/withFarView\(createSunreedLife\(ctx\), ctx\)/);
    const scene = new THREE.Scene();
    const a = build(scene);
    const rest = () => scene.children.filter((c) => c.name !== 'sunreedb:palms').length; // (the life takes the stage's cone palms out for good: sunreedpalms.js)
    const before = rest();
    const life = a.life({ reducedMotion: true, tier: null });
    expect(scene.children.some((c) => c.name === 'sunreed:farview-group')).toBe(true);
    life.update(0.1, 0, undefined);
    life.dispose();
    expect(scene.children.some((c) => c.name === 'sunreed:farview-group')).toBe(false);
    expect(rest()).toBe(before);
    const lite = a.life({ tier: { rung: 7 } });
    expect(scene.children.some((c) => c.name === 'sunreed:farview-group')).toBe(false);
    lite.dispose();
  });
});

// Big plants (beauty pass): the date palms of src/world/sunreedpalms.js, two instanced shapes in place of the old stacked cones.
describe('Sunreed: the date palms (big-plants pass)', async () => {
  const { makeSunreedPalms } = await import('../src/world/sunreedpalms.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const tris = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const drawn = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh) n += (m.geometry.attributes.position.count / 3) * m.count; }); return n; };
  const spots = (/** @type {THREE.Object3D} */ root) => { /** @type {string[]} */ const out = []; root.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) out.push(`${m.instanceMatrix.array[i * 16 + 12].toFixed(2)},${m.instanceMatrix.array[i * 16 + 14].toFixed(2)}`); }); return out.sort(); };

  it('draws the same palms for the same seed, on the plan\'s own places only (so off the paths, the water and every collider)', () => {
    const a = makeSunreedPalms(), b = makeSunreedPalms();
    expect(spots(a.object)).toEqual(spots(b.object));
    expect(a.stats.trianglesHigh).toBe(b.stats.trianglesHigh);
    expect(spots(a.object)).toEqual(PP.palms().map((t) => `${t.x.toFixed(2)},${t.z.toFixed(2)}`).sort());
    for (const t of PP.palms()) {
      expect(PP.pathGap(t.x, t.z), 'off the paths').toBeGreaterThan(0.5);
      expect(PP.inWater(t.x, t.z)).toBe(false);
      expect(PP.pyramidsColliders().some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.01), 'its trunk collider is still there').toBe(true);
    }
    a.dispose(); b.dispose();
  });
  it('is two draw calls, at most 7,500 triangles for all of them (5,000 net of the cones they replace), and LOW draws under half', () => {
    const hi = makeSunreedPalms(), lo = makeSunreedPalms({ tier: 'low' }), lite = makeSunreedPalms({ tier: 'lite' });
    expect(hi.stats.draws).toBe(2);
    expect(hi.stats.palms).toBe(PP.palms().length);
    expect(drawn(hi.object)).toBeLessThanOrEqual(7500);
    expect(drawn(hi.object)).toBeGreaterThan(3000); // real palms, not dots
    expect(drawn(lo.object)).toBeLessThanOrEqual(drawn(hi.object) / 2);
    expect(lo.stats.palms).toBe(hi.stats.palms); // LOW keeps every palm, with fewer leaves
    expect(lite.stats.draws).toBe(0);
    expect(tris(lite.object)).toBe(0);
    for (const p of [hi, lo, lite]) p.dispose();
  });
  it('holds one still frame under reduced motion, and moves otherwise', () => {
    const uTime = (/** @type {ReturnType<typeof makeSunreedPalms>} */ p) => { /** @type {number[]} */ const v = []; p.object.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) v.push((/** @type {any} */ (m.material)).userData.plantUniforms.uTime.value); }); return v; };
    const still = makeSunreedPalms({ reducedMotion: true }), live = makeSunreedPalms();
    const before = uTime(still);
    still.update(3, { x: 10, z: 0 }); still.update(9.5, { x: 12, z: 3 });
    expect(uTime(still)).toEqual(before);
    live.update(3.25);
    expect(uTime(live)).toEqual([3.25, 3.25]);
    still.dispose(); live.dispose();
  });
  it('swaps for the stage\'s cones in HIGH and LOW, and leaves the cones in LITE', () => {
    for (const [tier, cones, palmsOn] of /** @type {const} */ ([[undefined, false, true], [{ rung: 3 }, false, true], [{ rung: 5 }, true, false]])) {
      const scene = new THREE.Scene();
      build(scene);
      expect(scene.getObjectByName('sunreedb:palms'), 'the stage draws the cones first').toBeTruthy();
      const life = createSunreedLife({ scene, tier });
      expect(!!scene.getObjectByName('sunreedb:palms')).toBe(cones);
      expect(!!scene.getObjectByName('sunreed:palms')).toBe(palmsOn);
      life.dispose();
      expect(scene.getObjectByName('sunreed:palms')).toBeFalsy();
    }
  });
});

// Light and colour (beauty pass): the soft shade decals of src/world/sunreedlight.js, one mesh, one draw call, seated under what stands there.
describe('Sunreed: light and colour (the soft decals)', async () => {
  const { makeSunreedLight, lightDecals, withSunreedLight, LIGHT_MAX_TRIANGLES, LIGHT_SIDES } = await import('../src/world/sunreedlight.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');

  it('draws the same decals for the same seed, each one under a thing the plan stands there, round (12 sides or more)', () => {
    expect(lightDecals()).toEqual(lightDecals());
    expect(LIGHT_SIDES).toBeGreaterThanOrEqual(12);
    const things = [...PP.palms(), ...PP.STORES, ...PP.STALLS, PP.WELL, PP.SHADE, PP.BENCH];
    for (const d of lightDecals()) {
      expect(things.some((t) => Math.hypot(t.x - d.x, t.z - d.z) < 3.5), `a decal at ${d.x.toFixed(1)},${d.z.toFixed(1)} sits under something`).toBe(true);
      expect(d.x).toBeGreaterThan(P.SUNREED_BOUNDS.minX);
      expect(d.x).toBeLessThan(P.SUNREED_BOUNDS.maxX);
      expect(d.alpha).toBeLessThanOrEqual(0.6); // faint, never a black patch
      expect(PP.inWater(d.x, d.z)).toBe(false);
    }
  });
  it('is one draw call and at most 500 triangles; LOW draws at most half and LITE (or the bare rung) none', () => {
    const hi = makeSunreedLight(), lo = makeSunreedLight({ tier: { rung: 3 } }), lite = makeSunreedLight({ tier: { rung: 5 } }), bare = makeSunreedLight({ tier: { bare: true } });
    expect(hi?.stats.draws).toBe(1);
    expect(hi?.stats.triangles).toBeLessThanOrEqual(LIGHT_MAX_TRIANGLES);
    expect(hi?.stats.triangles).toBeGreaterThan(300); // a real seating, not a dot
    expect(/** @type {number} */ (lo?.stats.triangles)).toBeLessThanOrEqual(/** @type {number} */ (hi?.stats.triangles) / 2);
    expect(lo?.stats.triangles).toBeGreaterThan(0);
    expect(lite).toBeNull();
    expect(bare).toBeNull();
    for (const l of [hi, lo]) l?.dispose();
  });
  it('is a flat unlit transparent layer above the ground: no collider, no light, no shadow, nothing random, no clock', () => {
    const l = /** @type {NonNullable<ReturnType<typeof makeSunreedLight>>} */ (makeSunreedLight());
    const mesh = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (l.object);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.material.depthWrite).toBe(false);
    expect(mesh.material.transparent).toBe(true);
    const y = mesh.geometry.attributes.position;
    for (let i = 0; i < y.count; i++) { expect(y.getY(i)).toBeGreaterThan(PP.sandY(y.getX(i)) + 0.03); expect(y.getY(i)).toBeLessThan(PP.sandY(y.getX(i)) + 0.1); }
    expect(readSource('src/world/sunreedlight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|colliders|new THREE\.\w*Light\(/);
    l.dispose();
  });
  it('goes with the life, holds the same still frame under reduced motion, and leaves the area\'s own meshes alone', () => {
    const scene = new THREE.Scene();
    const a = build(scene);
    const rest = () => scene.children.filter((c) => c.name !== 'sunreedb:palms').length; // (the life takes the stage's cone palms out for good)
    const before = rest();
    const life = a.life({ reducedMotion: true, tier: null });
    expect(scene.getObjectByName('sunreed:light')).toBeTruthy();
    const snap = () => Array.from(/** @type {THREE.Mesh} */ (scene.getObjectByName('sunreed:light')).geometry.attributes.position.array).join();
    const s0 = snap();
    for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, undefined);
    expect(snap()).toBe(s0);
    life.dispose();
    expect(scene.getObjectByName('sunreed:light')).toBeFalsy();
    expect(rest()).toBe(before);
    const lite = createSunreedLife({ scene, tier: { rung: 7 } });
    expect(scene.getObjectByName('sunreed:light')).toBeFalsy();
    expect(typeof withSunreedLight).toBe('function');
    lite.dispose();
  });
});

// Beauty pass: rock and bark (sunreedrock.js). Palm trunks with leaf-base scars, the wall's courses and capstones, plastered clay stores, more courses on the monuments. Two meshes, still, seeded.
describe('Sunreed: rock and bark (beauty pass)', async () => {
  const { createSunreedRock, rockLevel } = await import('../src/world/sunreedrock.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const scene = new THREE.Scene(); const rock = createSunreedRock({ scene, ...o }); return { scene, rock }; };
  const verts = (/** @type {THREE.Object3D} */ scene) => { /** @type {number[][]} */ const out = []; scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); } }); return out; };
  const sum = (/** @type {number[][]} */ v) => v.reduce((a, [x, y, z]) => a + x * 3 + y * 5 + z * 7, 0);

  it('draws the same stones every time: the same seed gives the same result', () => {
    const a = mk(), b = mk();
    expect(a.rock?.state()).toEqual(b.rock?.state());
    expect(sum(verts(a.scene))).toBe(sum(verts(b.scene)));
  });
  it('stays inside the place and the sand beyond the wall, off the paths and the solid circles, with two meshes and at most 3,125 triangles', () => {
    const { scene, rock } = mk();
    const v = verts(scene);
    expect(rock?.state().meshes).toBe(2);
    expect(rock?.state().triangles).toBeLessThanOrEqual(3125);
    for (const [x, y, z] of v) {
      expect(x).toBeGreaterThan(-140); expect(x).toBeLessThan(28.5); expect(z).toBeGreaterThan(-40); expect(z).toBeLessThan(40);
      if (x < 20.5 && x > -39 && y > 0.3) expect(P.pathGap(x, z), `${x},${z}`).toBeGreaterThan(-0.001); // not over a path
    }
    const area = build(new THREE.Scene());
    for (const c of area.colliders.filter((k) => k.x > -40 && k.x < 20 && !P.STORES.some((s) => s.x === k.x && s.z === k.z))) {
      const inside = v.filter(([x, y, z]) => y > 0.3 && Math.hypot(x - c.x, z - c.z) < c.r * 0.5 && !P.palms().some((t) => t.x === c.x && t.z === c.z)); // a palm's own sleeves are round its trunk by design; nothing else stands in a solid circle's heart
      expect(inside.length, `${c.x},${c.z}`).toBe(0);
    }
  });
  it('gives LOW about half, LITE none, and holds the same still frame under reduced motion', () => {
    const full = mk().rock?.state().triangles ?? 0, low = mk({ tier: { name: 'low' } }).rock?.state().triangles ?? 0;
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full * 0.6);
    for (const tier of [{ bare: true }, { name: 'lite' }, { rung: 7 }]) expect(rockLevel(tier)).toBe(0);
    expect(mk({ tier: { bare: true } }).rock).toBeNull();
    const calm = mk({ reducedMotion: true }), live = mk();
    expect(sum(verts(calm.scene))).toBe(sum(verts(live.scene)));
    expect(readSource('src/world/sunreedrock.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
  });
  it('rides with the life and goes with it; a LITE life has none', () => {
    const scene = new THREE.Scene();
    const life = createSunreedLife({ scene });
    expect(scene.children.some((c) => c.name === 'sunreedrock:solid')).toBe(true);
    life.dispose();
    expect(scene.children.some((c) => c.name.startsWith('sunreedrock'))).toBe(false);
    const lite = new THREE.Scene();
    createSunreedLife({ scene: lite, tier: { bare: true } }).dispose();
    expect(lite.children.some((c) => c.name.startsWith('sunreedrock'))).toBe(false);
  });
});

// Beauty pass: wind and motion (sunreedwind.js). Striped, rippling awnings and shade cloth with swinging hems, and tall reeds (blades only) along the bank. Two draws, seeded, clock-driven.
describe('Sunreed: wind and motion (beauty pass)', async () => {
  const { createSunreedWind, reedPlaces, clothGeometry } = await import('../src/world/sunreedwind.js');
  const { createSunreedLife } = await import('../src/world/sunreedlife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const scene = new THREE.Scene(); const w = createSunreedWind({ scene, ...o }); return { scene, w }; };
  const sum = (/** @type {THREE.Object3D} */ root) => { let s = 0; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) s += p.getX(i) * 3 + p.getY(i) * 5 + p.getZ(i) * 7; } }); return s; };

  it('draws the same breeze for the same seed, in two draw calls and at most 1,150 triangles', () => {
    const a = mk(), b = mk();
    expect(a.w.info()).toEqual(b.w.info());
    expect(sum(a.scene)).toBe(sum(b.scene));
    expect(a.w.info().drawCalls).toBeLessThanOrEqual(2);
    expect(a.w.info().triangles).toBeLessThanOrEqual(1150);
    expect(a.w.info().triangles).toBeGreaterThan(150);
    expect(reedPlaces()).toEqual(reedPlaces());
  });
  it('puts the reeds on the bank behind the rail, clear of the jetties, paths and solid circles, and the cloth over the stalls and the shade', () => {
    for (const r of reedPlaces()) {
      expect(r.x).toBeGreaterThan(PP.REED_BANK.minX); expect(r.x).toBeLessThan(PP.REED_BANK.maxX);
      expect(r.z).toBeGreaterThan(PP.REED_BANK.minZ); expect(r.z).toBeLessThan(PP.REED_BANK.maxZ);
      expect(PP.pathGap(r.x, r.z), 'off the paths (the rail stands between)').toBeGreaterThan(0.3);
      expect(PP.pyramidsColliders().some((c) => c.x !== PP.RAIL.x && Math.hypot(c.x - r.x, c.z - r.z) < c.r + 0.3), 'off every solid circle (the rail posts stand on the bank\'s inner edge)').toBe(false);
      expect(PP.inWater(r.x, r.z)).toBe(false);
    }
    const p = clothGeometry(false).attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(y).toBeGreaterThan(1.5); expect(y).toBeLessThan(3.3);
      const near = PP.STALLS.some((s) => Math.abs(x - s.x) < 1.1 && Math.abs(z - s.z) < 1.1) || (Math.abs(x - PP.SHADE.x) < 2 && Math.abs(z - PP.SHADE.z) < 3);
      expect(near, `${x},${y},${z}`).toBe(true);
    }
  });
  it('gives LOW under half the cloth and reeds, LITE nothing, and holds one still frame under reduced motion', () => {
    const hi = mk().w.info(), lo = mk({ tier: { name: 'low' } }).w.info();
    expect(lo.triangles).toBeGreaterThan(0);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2);
    for (const tier of [{ bare: true }, { rung: 5 }, { rung: 7 }]) { const l = mk({ tier }); expect(l.w.info()).toEqual({ triangles: 0, drawCalls: 0, reeds: 0 }); expect(l.scene.getObjectByName('sunreed:wind')?.children.length).toBe(0); }
    const uni = (/** @type {THREE.Object3D} */ root) => { /** @type {number[]} */ const v = []; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { const u = (/** @type {any} */ (m.material)).userData.plantUniforms; if (u) v.push(u.uTime.value); } }); return v; };
    const calm = mk({ reducedMotion: true }), live = mk();
    const before = uni(calm.scene);
    calm.w.update(3, { x: 1, z: 1 }); calm.w.update(9, null);
    expect(uni(calm.scene)).toEqual(before);
    live.w.update(3.5);
    expect(uni(live.scene)).toEqual([3.5]);
    expect(readSource('src/world/sunreedwind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
  });
  it('moves the first view\'s stall cloths instead of drawing a second one; every hem and edge hangs from a still top edge; no plumes', async () => {
    const K = await import('../src/world/hollowkit.js');
    const F = await import('../src/world/sunreedfirst.js');
    const kit = F.swayReady(K.createKit('sunreedb'));
    F.drawStallCloth(kit, K.hollowMaterials(), PP.STALLS[0], 1, 0xc9553c);
    const cloth = kit.meshes().find((m) => m.name === 'sunreedb:solid');
    const mv = cloth?.geometry.attributes.aMove;
    expect(mv, 'the stall cloth carries its wind share').toBeTruthy();
    let still = 0, swing = 0;
    for (let i = 0; i < (mv?.count ?? 0); i++) { if (mv?.getX(i) === 0 && mv?.getY(i) === 0) still++; if ((mv?.getX(i) ?? 0) === 1) swing++; }
    expect(still).toBeGreaterThan(0); expect(swing).toBeGreaterThan(0);
    const scene = new THREE.Scene(); scene.add(...kit.meshes());
    const was = cloth?.material;
    const w = createSunreedWind({ scene });
    const wind = scene.getObjectByName('sunreedb:solid');
    expect(/** @type {THREE.Mesh} */ (wind).material).not.toBe(was);
    expect(w.info().drawCalls).toBeLessThanOrEqual(2);
    w.dispose();
    expect(/** @type {THREE.Mesh} */ (scene.getObjectByName('sunreedb:solid')).material).toBe(was);
    const lite = createSunreedWind({ scene, tier: { bare: true } });
    expect(/** @type {THREE.Mesh} */ (scene.getObjectByName('sunreedb:solid')).material).toBe(was);
    lite.dispose();
    const hem = readSource('src/world/sunreedwind.js');
    expect(hem).toMatch(/mov\.push\(\(y - yy\) \/ len, 0\)/);
    expect(hem, 'the plume loop is gone').not.toMatch(/ribbon\(\[\[top/);
  });
  it('rides with the life and goes with it; a LITE life has none', () => {
    const scene = new THREE.Scene();
    const life = createSunreedLife({ scene });
    expect(scene.getObjectByName('sunreed:wind')).toBeTruthy();
    life.dispose();
    expect(scene.getObjectByName('sunreed:wind')).toBeFalsy();
    const lite = new THREE.Scene();
    const l = createSunreedLife({ scene: lite, tier: { bare: true } });
    expect(lite.getObjectByName('sunreed:wind')?.children.length).toBe(0);
    l.dispose();
  });
});

// The first view (a beauty pass): the bean rows, the reed bank and the stall cloths are drawn again (src/world/sunreedfirst.js), static, merged into the kit's own buckets.
describe('Sunreed: the first view (beauty pass)', async () => {
  const F = await import('../src/world/sunreedfirst.js');
  const K = await import('../src/world/hollowkit.js');
  const M = K.hollowMaterials();
  const tris = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.reduce((n, g) => n + g.attributes.position.count / 3, 0);
  const meshesOf = (/** @type {(kit: import('../src/world/hollowkit.js').Kit) => number} */ draw) => { const kit = K.createKit('t'); const n = draw(kit); return { n, ms: kit.meshes() }; };
  const solids = PP.pyramidsColliders();

  it('is seeded: the same plan twice is the same, and the drawn geometry is byte-for-byte the same', () => {
    expect(F.reedClumps()).toEqual(F.reedClumps());
    const a = meshesOf((k) => F.drawBeanRows(k, M)), b = meshesOf((k) => F.drawBeanRows(k, M));
    expect(a.n).toBe(b.n);
    expect(Array.from(a.ms[0].geometry.attributes.position.array)).toEqual(Array.from(b.ms[0].geometry.attributes.position.array));
  });
  it('keeps the reeds in their old band, off the jetties, the paths and every collider; and the bean rows inside their fields, off the paths and every collider', () => {
    for (const r of F.reedClumps()) {
      expect(r.x).toBeGreaterThan(P.RAIL.x); expect(r.x).toBeLessThan(P.REED_BANK.maxX + 0.4);
      expect(P.RAIL.gaps.some(([a, b]) => r.z > a - 1.4 && r.z < b + 1.4), `${r.z} in a jetty gap`).toBe(false);
      expect(P.pathGap(r.x, r.z)).toBeGreaterThan(0.3); expect(Math.cos(r.yaw)).toBeGreaterThan(0);
    }
    for (const f of P.BEAN_FIELDS) {
      const xs = F.beanStations(f, 0.55);
      expect(xs[0]).toBeGreaterThanOrEqual(f.minX); expect(xs[xs.length - 1]).toBeLessThanOrEqual(f.maxX);
      for (let z = f.minZ + 0.8; z < f.maxZ - 0.4; z += 1.1) {
        expect(PP.pathGap(xs[0], z)).toBeGreaterThan(0.3); expect(PP.pathGap(xs[xs.length - 1], z)).toBeGreaterThan(0.3);
        for (const c of solids) expect(Math.hypot((xs[0] + xs[xs.length - 1]) / 2 - c.x, z - c.z), 'off the colliders').toBeGreaterThan(c.r);
      }
    }
  });
  it('is capped: well under 1,500 more triangles than the cones, slabs and mounds it replaces, and no draw call of its own', () => {
    const beans = meshesOf((k) => F.drawBeanRows(k, M)), reeds = meshesOf((k) => F.drawReedBank(k, M));
    const cloth = meshesOf((k) => PP.STALLS.reduce((n, s) => n + F.drawStallCloth(k, M, s, 1, 0xc9553c), 0));
    const old = 14 * 12 + F.reedClumps().length * 8 + 6 * 12; // the old mounds, cones (four sides, a cap) and slabs
    const now = beans.n + reeds.n + cloth.n;
    expect(now - old).toBeLessThanOrEqual(1500);
    expect(now - old).toBeGreaterThan(300);
    expect(tris(beans.ms.map((m) => m.geometry)) + tris(reeds.ms.map((m) => m.geometry)) + tris(cloth.ms.map((m) => m.geometry))).toBe(now);
    for (const m of [...beans.ms, ...reeds.ms, ...cloth.ms]) expect(['t:solid', 't:flat'], 'only the kit buckets the old pieces were in').toContain(m.name);
  });
  it('draws on every setting (a rebuild, never a hole) and holds one still frame: static, no clock, no random number', () => {
    const src = readSource('src/world/sunreedfirst.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame|update\(/);
    for (const f of ['sunreedparts.js', 'sunreedstageb.js']) expect(readSource(`src/world/${f}`), f).toMatch(/sunreedfirst\.js/);
    const scene = new THREE.Scene(), area = build(scene);
    expect(area.life({ tier: { rung: 7 }, reducedMotion: true })).toBeTruthy();
    const names = new Set(scene.children.map((c) => c.name));
    expect(names.has('sunreed:solid') && names.has('sunreedb:solid')).toBe(true);
  });
});

describe('Sunreed: the painted ground (the shared nature kit, src/world/natureground*.js; sunreedground.js)', async () => {
  const K = await import('../src/world/natureground.js');
  const SG = await import('../src/world/sunreedground.js');
  const isLawn = (/** @type {THREE.Object3D} */ c) => /** @type {THREE.Mesh<THREE.PlaneGeometry>} */ (c).isMesh && c.userData.ground && /** @type {THREE.Mesh<THREE.PlaneGeometry>} */ (c).geometry.parameters?.width === 120;
  const scene = new THREE.Scene();
  build(scene);
  const lawn = /** @type {THREE.Mesh} */ (scene.children.find(isLawn));
  const bytes = K.paintBytes(SG.SUNREED_GROUND_RECIPE);
  const R = SG.SUNREED_GROUND_RECIPE.box;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w), j = Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };
  it('paints the 120 m lawn itself, edge to edge (the kit\'s material, read by world x and z), with no new mesh, no strips laid on the paths and the same ground for the same seed', () => {
    expect(lawn.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(R).toEqual({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
    expect(scene.children.filter((c) => c.name.startsWith('natureground'))).toEqual([]);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    expect(K.paintBytes({ ...SG.SUNREED_GROUND_RECIPE, key: undefined }).data).toEqual(bytes.data);
  });
  it('paints green on the bank, sand in the west and the paths calm (the clearest strip)', () => {
    const g = at(14, -12), s = at(-30, 20);
    expect(g[1]).toBeGreaterThan(g[2] + 20);
    expect(s[0]).toBeGreaterThan(s[2] + 40);
    expect(s[0]).toBeGreaterThan(g[0]);
    for (const g2 of PP.PATHS) for (const [ax, az, bx, bz] of g2.segs) expect(at((ax + bx) / 2, (az + bz) / 2)[3] / 255, `path ${ax},${az}`).toBeLessThan(0.25);
  });
  it('strews stones, pebbles and dry tufts in the life: one mesh within 2,500 triangles, about half on LOW, none on LITE, off the paths, colliders, fields, yard, river and decks, and gives the old lawn back on dispose', () => {
    const counts = /** @type {Record<string, number>} */ ({});
    for (const [name, tier] of /** @type {[string, unknown][]} */ ([['high', null], ['low', { name: 'low', rung: 3 }], ['lite', { name: 'low', label: 'lite', rung: 5 }]])) {
      const s2 = new THREE.Scene();
      const life = /** @type {{ dispose: () => void }} */ (build(s2).life({ tier }));
      const d = /** @type {THREE.Mesh} */ (s2.getObjectByName('natureground:dressing'));
      counts[name] = d?.isMesh ? d.geometry.attributes.position.count / 3 : 0;
      const turf = /** @type {THREE.Mesh} */ (s2.children.find(isLawn));
      expect(turf.material).toBeInstanceOf(K.PaintedGroundMaterial);
      life.dispose();
      expect(s2.getObjectByName('natureground:dressing')).toBeUndefined();
      expect(turf.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
    }
    expect(counts.high).toBeGreaterThan(1200);
    expect(counts.high).toBeLessThanOrEqual(2500);
    expect(counts.low / counts.high).toBeGreaterThan(0.3);
    expect(counts.low / counts.high).toBeLessThan(0.7);
    expect(counts.lite).toBe(0);
    const solid = PP.pyramidsColliders();
    const places = SG.sunreedDressingPlacements();
    expect(SG.sunreedDressingPlacements()).toEqual(places);
    expect(places.length).toBeGreaterThan(50);
    for (const p of places) {
      expect(PP.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r), `${p.kind} ${p.x},${p.z}`).toBe(true);
      expect(PP.inWater(p.x, p.z)).toBe(false);
      expect(PP.BEAN_FIELDS.some((f) => p.x > f.minX && p.x < f.maxX && p.z > f.minZ && p.z < f.maxZ)).toBe(false);
      expect(Math.hypot(p.x - PP.GRAIN_YARD.x, p.z - PP.GRAIN_YARD.z)).toBeGreaterThan(PP.GRAIN_YARD.r);
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(PP.RIVER.minX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
    }
  });
  it('holds still: no clock or random number in the ground, and the stones do not move, under reduced motion or not', () => {
    expect(readSource('src/world/sunreedground.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    const mk = (/** @type {boolean} */ reducedMotion) => {
      const s2 = new THREE.Scene(), life = /** @type {any} */ (build(s2).life({ reducedMotion })), d = /** @type {THREE.Mesh} */ (s2.getObjectByName('natureground:dressing'));
      const a = [...d.geometry.attributes.position.array.slice(0, 90)];
      life.update(0.1, 5, { x: 10, z: 10 }); life.update(0.1, 9, { x: 10, z: 10 });
      return { a, b: [...d.geometry.attributes.position.array.slice(0, 90)], life };
    };
    const still = mk(true), live = mk(false);
    expect(still.b).toEqual(still.a);
    expect(live.b).toEqual(live.a);
    expect(still.a).toEqual(live.a);
    still.life.dispose(); live.life.dispose();
  });
});

// Beauty pass: nature corners (sunreednature.js). Three natural scenes beside the paths (a fallen palm, a sandstone ledge with seed grass, the flood's wrack): ONE mesh, one draw call, still, seeded.
describe('Sunreed: nature corners (beauty pass)', async () => {
  const N = await import('../src/world/sunreednature.js');
  const verts = (/** @type {THREE.Mesh} */ mesh) => { const p = mesh.geometry.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  const mk = (/** @type {Parameters<typeof N.makeSunreedNature>[0]} */ ctx) => /** @type {NonNullable<ReturnType<typeof N.makeSunreedNature>>} */ (N.makeSunreedNature(ctx));

  it('draws the same corners every time: the same seed gives the same result, in a fixed list of three', () => {
    const a = mk(null), b = mk(null);
    expect(N.NATURE_CORNERS).toHaveLength(3);
    expect(verts(/** @type {THREE.Mesh} */ (a.object))).toEqual(verts(/** @type {THREE.Mesh} */ (b.object)));
    expect(a.stats.triangles).toBe(b.stats.triangles);
    a.dispose(); b.dispose();
  });
  it('stays inside the place, off the paths, the solid circles, the water, the bean fields and the yard, and sits on the ground', () => {
    const n = mk(null), solid = PP.pyramidsColliders();
    for (const [x, y, z] of verts(/** @type {THREE.Mesh} */ (n.object))) {
      expect(x > B.minX + 1 && x < PP.RIVER.minX && z > B.minZ + 1 && z < B.maxZ - 1, `${x.toFixed(2)},${z.toFixed(2)} inside`).toBe(true);
      expect(PP.pathGap(x, z), `${x.toFixed(2)},${z.toFixed(2)} off the path`).toBeGreaterThan(0.3);
      expect(solid.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.1), `${x.toFixed(2)},${z.toFixed(2)} off the colliders`).toBe(true);
      expect(PP.inWater(x, z)).toBe(false);
      expect(PP.BEAN_FIELDS.some((f) => x > f.minX - 0.2 && x < f.maxX + 0.2 && z > f.minZ - 0.2 && z < f.maxZ + 0.2)).toBe(false);
      expect(Math.hypot(x - PP.GRAIN_YARD.x, z - PP.GRAIN_YARD.z)).toBeGreaterThan(PP.GRAIN_YARD.r);
      expect(y - PP.sandY(x)).toBeGreaterThan(-0.2); expect(y - PP.sandY(x)).toBeLessThan(1.0);
    }
    for (const c of N.NATURE_CORNERS) { expect(PP.pathGap(c.x, c.z)).toBeGreaterThan(0.8); expect(PP.pathGap(c.x, c.z)).toBeLessThan(6); } // close beside a path, never on it
    expect(PP.pathGap(PP.PYRAMIDS_SPAWN.x, PP.PYRAMIDS_SPAWN.z)).toBeLessThan(0); // (the arrival spot itself is untouched)
    n.dispose();
  });
  it('gives every corner a body of its own (a big thing, middle things, tiny finds): vertices within reach of each centre', () => {
    const n = mk(null), v = verts(/** @type {THREE.Mesh} */ (n.object));
    for (const c of N.NATURE_CORNERS) expect(v.filter(([x, , z]) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3).length / 3, c.id).toBeGreaterThan(150);
    expect(N.NATURE_CORNERS.filter((c) => c.arrival).length).toBeGreaterThanOrEqual(1); // the palm log is in the arrival view (HQ took out the snag and the nest in round two)
    n.dispose();
  });
  it('is one draw call and at most 2,500 triangles; LOW draws at most half; LITE (and the bare rung) none', () => {
    const hi = mk(null), lo = mk({ tier: { rung: 3 } });
    console.log('NATURE triangles high', hi.stats.triangles, hi.stats.each.join(','), 'low', lo.stats.triangles, lo.stats.each.join(','));
    expect(hi.stats.draws).toBe(1);
    expect(hi.stats.triangles).toBeLessThanOrEqual(N.NATURE_MAX_TRIANGLES);
    expect(hi.stats.triangles).toBeGreaterThan(900); // a rich pass, not a dot
    expect(lo.stats.triangles).toBeLessThanOrEqual(hi.stats.triangles / 2);
    expect(lo.stats.triangles).toBeGreaterThan(0);
    expect(N.makeSunreedNature({ tier: { rung: 5 } })).toBeNull();
    expect(N.makeSunreedNature({ tier: { bare: true } })).toBeNull();
    hi.dispose(); lo.dispose();
  });
  it('is one mesh with no collider, no light, no random number and no clock, and holds one still frame under reduced motion', () => {
    expect(readSource('src/world/sunreednature.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|colliders|new THREE\.\w*Light\(/);
    const scene = new THREE.Scene();
    const life = /** @type {any} */ (build(scene).life({ reducedMotion: true, tier: null }));
    const mesh = /** @type {THREE.Mesh} */ (scene.getObjectByName('sunreed:nature'));
    expect(mesh).toBeTruthy();
    expect(mesh.castShadow).toBe(false);
    const snap = () => Array.from(mesh.geometry.attributes.position.array).join();
    const s0 = snap();
    for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, { x: 14, z: 21 });
    expect(snap()).toBe(s0);
    let lights = 0; scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    life.dispose();
    expect(scene.getObjectByName('sunreed:nature')).toBeFalsy();
    const s2 = new THREE.Scene(), l2 = /** @type {any} */ (build(s2).life({ tier: { rung: 7 } }));
    expect(s2.getObjectByName('sunreed:nature')).toBeFalsy(); // LITE draws none of it
    l2.dispose();
  });
});

describe('Sunreed: the landmark and the walls (a beauty pass: courses of stone, ridged granaries, framed stalls, stepped monuments)', () => {
  const builtTris = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; };
  const plainTris = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, m) => n + (/** @type {number[][]} */ (m.userData.oldRanges ?? [])).reduce((t, r) => t + r[1], 0) / 3, 0); // the triangles the stage drew plain, still in its meshes
  const sceneTris = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name !== 'sunreed:builtgroup').reduce((n, c) => n + builtTris(c), 0);
  it('is two draw calls, within its triangle cap, and rebuilds the same for the same place (no clock, no Math.random)', async () => {
    const { makeSunreedBuilt } = await import('../src/world/sunreedbuilt.js');
    const a = makeSunreedBuilt(), b = makeSunreedBuilt();
    expect(a.stats.draws).toBe(2);
    expect(a.stats.triangles).toBeLessThanOrEqual(6500);
    expect(a.stats.triangles).toBeGreaterThan(3000); // real courses, drums and stalls, not a few boxes
    expect(a.stats).toEqual(b.stats);
    const pos = (/** @type {THREE.Object3D} */ g) => { /** @type {number[][]} */ const out = []; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) out.push([...m.geometry.attributes.position.array]); }); return out; };
    expect(pos(a.object)).toEqual(pos(b.object));
    expect(readSource('src/world/sunreedbuilt.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/sunreedmonument.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    a.dispose(); b.dispose();
  });
  it('LOW draws at most half, LITE draws none and leaves the plain pieces standing', async () => {
    const { makeSunreedBuilt, addSunreedBuilt } = await import('../src/world/sunreedbuilt.js');
    const hi = makeSunreedBuilt(), lo = makeSunreedBuilt({ tier: { rung: 3 } }), lite = makeSunreedBuilt({ tier: { bare: true } });

    expect(lo.stats.triangles).toBeLessThanOrEqual(hi.stats.triangles / 2);
    expect(lo.stats.draws).toBe(2); // a plainer shape on LOW, never a hole
    expect(lite.stats).toMatchObject({ draws: 0, triangles: 0 });
    expect(builtTris(lite.object)).toBe(0);
    for (const [tier, plainStays] of /** @type {const} */ ([[undefined, false], [{ rung: 3 }, false], [{ rung: 5 }, true]])) {
      const scene = new THREE.Scene();
      build(scene);
      const plain = plainTris(scene), all = sceneTris(scene);
      expect(plain, 'the stage draws the plain pieces first').toBeGreaterThan(3000);
      const added = addSunreedBuilt(scene, tier);
      expect(plainTris(scene) > 0).toBe(plainStays); // taken out of their meshes (no mesh is added or lost), or left standing on LITE
      expect(Math.round(sceneTris(scene))).toBe(Math.round(plainStays ? all : all - plain));
      expect(!!scene.getObjectByName('sunreed:builtgroup')).toBe(!plainStays);
      added.dispose();
      expect(scene.getObjectByName('sunreed:builtgroup')).toBeFalsy();
    }
    for (const x of [hi, lo, lite]) x.dispose();
  });
  it('adds no more than 1,500 triangles net of the plain pieces it takes away, and no more draw calls than it removes', async () => {
    const { makeSunreedBuilt } = await import('../src/world/sunreedbuilt.js');
    const scene = new THREE.Scene();
    build(scene);
    const gone = plainTris(scene), meshes = scene.children.length;
    const b = makeSunreedBuilt();
    expect(b.stats.triangles - gone).toBeLessThanOrEqual(1500);
    expect(b.stats.draws).toBeLessThanOrEqual(2);
    expect(meshes).toBeLessThanOrEqual(8); // 7 and the lively plan's one mesh of small things; the plain pieces stay inside the meshes they were in: no new mesh in the area's own scene
    b.dispose();
  });
  it('keeps clear of every path and every collider: nothing walkable is raised, no collider is added, the wall stays low', async () => {
    const { makeSunreedBuilt } = await import('../src/world/sunreedbuilt.js');
    const b = makeSunreedBuilt();
    const area = build(new THREE.Scene());
    expect(area.colliders.slice(0, PP.pyramidsColliders().length)).toEqual(PP.pyramidsColliders());
    let wallTop = 0;
    b.object.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || m.name !== 'sunreed:built') return;
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (x < PP.WALL.x + 1) wallTop = Math.max(wallTop, y - PP.sandY(PP.WALL.x));
        if (y > PP.sandY(x) + 0.3 && y < 1.6 && x > -30) expect(PP.pathGap(x, z), `a solid piece on a path at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(-0.05);
      }
    });
    expect(wallTop).toBeGreaterThan(0.9);
    expect(wallTop).toBeLessThan(1.25);
    b.dispose();
  });
  it('is part of the lazy stage: the life takes the plain pieces away, holds still under reduced motion, and takes its own away on dispose', async () => {
    expect(readSource('src/world/sunreedlife.js')).toMatch(/addSunreedBuilt\(scene, ctx\.tier\)/);
    expect(readSource('src/world/sunreed.js')).not.toMatch(/sunreedbuilt/); // nothing at start-up
    const scene = new THREE.Scene();
    build(scene);
    const { createSunreedLife } = await import('../src/world/sunreedlife.js');
    const life = createSunreedLife({ scene, reducedMotion: true });
    expect(scene.getObjectByName('sunreed:builtgroup')).toBeTruthy();
    const before = builtTris(scene.getObjectByName('sunreed:builtgroup') ?? scene);
    life.update(5, 5, { x: 12, z: 20 });
    expect(builtTris(scene.getObjectByName('sunreed:builtgroup') ?? scene)).toBe(before);
    life.dispose();
    expect(scene.getObjectByName('sunreed:builtgroup')).toBeFalsy();
  });
});

// Second round of the landmark pass: the stalls wear the first view's striped cloth and no second one; it rests on the rails.
describe('Sunreed: one cloth for each stall (landmark round two)', () => {
  it('has exactly one cloth over every stall, resting on its rails, on LOW and HIGH', async () => {
    for (const tier of [undefined, { rung: 3 }]) {
      const scene = new THREE.Scene();
      build(scene);
      const { createSunreedLife } = await import('../src/world/sunreedlife.js');
      const life = createSunreedLife({ scene, reducedMotion: true, tier });
      /** @type {THREE.Mesh[]} */ const meshes = [];
      scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.visible) { m.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.updateMatrixWorld(true); meshes.push(m); } });
      const ray = new THREE.Raycaster();
      const ys = (/** @type {number} */ x, /** @type {number} */ z) => { ray.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObjects(meshes, false).map((h) => h.point.y).filter((y) => y > 1.7 && y < 2.5).filter((y, i, a) => a.findIndex((q) => Math.abs(q - y) < 0.02) === i); }; // a cloth is drawn from both sides: the same height twice is one cloth
      for (const s of PP.STALLS) {
        for (const [dx, dz] of [[0, 0], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3]]) {
          const hits = ys(s.x + dx, s.z + dz);
          expect(hits.length, `one cloth at ${s.x},${s.z} +${dx},${dz}: ${hits}`).toBe(1);
        }
        const rail = ys(s.x, s.z + 0.55); // the side rail's top, with the cloth over it
        const [cloth, top] = rail.sort((a, b) => b - a); // the cloth, then the rail's top under it (and its underside)
        expect(rail.length).toBeGreaterThanOrEqual(2);
        expect(cloth - top, 'the cloth rests on its rail: no gap, no rail through it').toBeGreaterThanOrEqual(0);
        expect(cloth - top, 'no gap between the cloth and its rail').toBeLessThan(0.1);
      }
      life.dispose();
    }
  });
  it('has no cloth of its own in the rebuilt stalls', () => {
    expect(readSource('src/world/sunreedbuilt.js')).not.toMatch(/CLOTH|valance/);
    expect(readSource('src/world/sunreedstageb.js')).toMatch(/drawStallCloth\(kit, M, s, face, CLOTH\[i\]\)/);
  });
});

describe('Sunreed beauty pass: undergrowth (two drifts of grass and field flowers from the nature kit)', () => {
  const G = /** @type {Promise<typeof import('../src/world/sunreedgrowth.js')>} */ (import('../src/world/sunreedgrowth.js'));
  const make = async (/** @type {unknown} */ tier, reducedMotion = false) => { const g = await G, scene = new THREE.Scene(); return { g, scene, u: g.createUndergrowth({ scene, tier, reducedMotion }) }; };
  it('is seeded: the same spots every time, inside a drift, off the paths, the beans, the yard, the spawn and every collider', async () => {
    const g = await G, a = g.daisySpots(), b = g.daisySpots();
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(2); expect(a.length).toBeLessThanOrEqual(g.DAISY_CLUMPS);
    const { meadowPlacements } = await import('../src/world/natureplantmeadow.js');
    const spots = meadowPlacements(g.meadowOptions('high'));
    expect(spots.length).toBeGreaterThan(30); expect(spots.length).toBeLessThanOrEqual(g.MEADOW_COUNT);
    expect(meadowPlacements(g.meadowOptions('high'))).toEqual(spots);
    const cs = PP.pyramidsColliders();
    for (const s of [...spots, ...a]) {
      expect(g.DRIFTS.some((d) => ((s.x - d.x) / d.rx) ** 2 + ((s.z - d.z) / d.rz) ** 2 <= 1.3), 'inside a drift').toBe(true);
      expect(PP.pathGap(s.x, s.z), 'off the paths').toBeGreaterThan(0.5);
      expect(PP.inWater(s.x, s.z)).toBe(false);
      expect(Math.hypot(s.x - PP.PYRAMIDS_SPAWN.x, s.z - PP.PYRAMIDS_SPAWN.z)).toBeGreaterThan(3.5);
      expect(PP.BEAN_FIELDS.some((f) => s.x > f.minX && s.x < f.maxX && s.z > f.minZ && s.z < f.maxZ), 'off the bean fields').toBe(false);
      for (const c of cs) expect(Math.hypot(s.x - c.x, s.z - c.z), 'off the colliders').toBeGreaterThan(c.r);
    }
  });
  it('is capped at 2,500 triangles and two draw calls; LOW draws about half; LITE nothing', async () => {
    const hi = await make('high'), lo = await make('low'), lite = await make('lite');
    expect(hi.u).toBeTruthy(); expect(lo.u).toBeTruthy(); expect(lite.u).toBeNull();
    expect(hi.u.triangles()).toBeLessThanOrEqual(2500); expect(hi.u.triangles()).toBeGreaterThan(1200);
    expect(lo.u.triangles()).toBeLessThanOrEqual(hi.u.triangles() * 0.62);
    let meshes = 0; hi.scene.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(2);
    expect(lite.scene.children).toHaveLength(0);
    for (const x of [hi, lo]) x.u.dispose();
  });
  it('holds one still frame under reduced motion, and the same walk gives the same picture', async () => {
    const a = await make('high', true), b = await make('high', true);
    const counts = (/** @type {NonNullable<Awaited<ReturnType<typeof make>>['u']>} */ u) => { /** @type {number[]} */ const v = []; u.group.traverse((o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; if (g) v.push(g.attributes.position.count); }); return v; };
    expect(counts(a.u)).toEqual(counts(b.u));
    a.u.update(1, { x: 15, z: 18 }); a.u.group.updateMatrixWorld(true);
    const before = JSON.stringify(a.u.group.children.map((c) => c.matrixWorld.elements));
    a.u.update(9, { x: 15, z: 18 }); a.u.group.updateMatrixWorld(true);
    expect(JSON.stringify(a.u.group.children.map((c) => c.matrixWorld.elements))).toBe(before);
    a.u.dispose(); b.u.dispose();
  });
  it('rides the village life on every setting but LITE, and goes with it', () => {
    expect(readSource('src/world/sunreedgrowth.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
    expect(readSource('src/world/sunreedstageb.js')).toMatch(/withUndergrowth\(/);
    const scene = new THREE.Scene(), area = build(scene);
    const life = area.life({ tier: { rung: 0 }, reducedMotion: false });
    expect(scene.getObjectByName('sunreed:undergrowth')).toBeTruthy();
    life.dispose();
    expect(scene.getObjectByName('sunreed:undergrowth')).toBeFalsy();
    const s2 = new THREE.Scene(), a2 = build(s2); a2.life({ tier: { rung: 6 } });
    expect(s2.getObjectByName('sunreed:undergrowth')).toBeFalsy();
  });
});
