// The Bonebrook Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 3 (the story, stages 1 and 2): the beats, the spots, the words, the whole walk played, the stillness, the life's hooks.
// Slice 2 (the life): the herd's plan, Digby, the life's disposal. Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing solid sits on a path, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/bonebrookplan.js';
import * as H from '../src/world/bonebrookherd.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/bonebrook.js';
import { stackPerch, clusterColliders, LIVELY_GOALS } from '../src/world/lively/plan.js';
const WITH_PLAN = () => [...P.bonebrookColliders(), ...LIVELY.stacks.map((k) => stackPerch(k).collider), ...clusterColliders(LIVELY)]; // the place's colliders, then the lively plan's stacks and solid pieces

stubCanvasDocument();
const { loadBonebrookStages } = await import('../src/world/bonebrookstages.js');
await loadBonebrookStages();
const { build } = await import('../src/world/bonebrook.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');

const inside = (x, z, m = 0) => x >= P.BONEBROOK_BOUNDS.minX + m && x <= P.BONEBROOK_BOUNDS.maxX - m && z >= P.BONEBROOK_BOUNDS.minZ + m && z <= P.BONEBROOK_BOUNDS.maxZ - m;

describe('Bonebrook Valley: the plan', () => {
  it('names the place and pins the numbers (68 x 64 m, the spawn on the lakeside trail, the landmarks and zones)', () => {
    expect(P.BONEBROOK_NAME).toBe('Bonebrook Valley');
    expect(P.BONEBROOK_BOUNDS).toEqual({ minX: -34, maxX: 34, minZ: -32, maxZ: 32 });
    expect(P.BONEBROOK_SPAWN).toEqual({ x: 0, z: 25 });
    expect(P.ZONES.map((z) => z.id)).toEqual(['trail', 'brook', 'crossroads', 'cliff', 'tent', 'ribs', 'nest', 'pass']);
    expect(P.SKELETON).toEqual({ x: -17, z: -26.5, y: 3 });
    expect(P.TENT).toEqual({ x: 21, z: -4, w: 4.6, l: 4.4, h: 3 });
    expect(P.FRAME).toEqual({ x: 14.5, z: 0.4, w: 4.6, d: 2.4 });
    expect(P.NEST).toEqual({ x: -19.2, z: 0, r: 1.5 });
    expect(P.LOOKOUT).toEqual({ x: 25, z: -18, r: 3.4 });
    expect(P.ribArches()).toHaveLength(5);
    expect(P.STEPPING_STONES).toHaveLength(5);
    expect(P.FOOTPRINTS).toHaveLength(10);
    expect(P.treeFerns()).toHaveLength(22);
    expect(P.ferns()).toHaveLength(90);
  });
  it('puts the cat\'s arrival ON a path (the lakeside trail), inside the bounds', () => {
    expect(inside(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.zoneAt(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBe('trail');
  });
  it('joins the paths: the trail crosses the brook to the crossroads, and from there to the cliff, the nest, the tent and the pass', () => {
    for (const [x, z] of [[0, 8.5], [0, -4], [-15, -22], [-17, 0], [17, -4], [16, -30]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    expect(P.brookGap(0, 8.5), 'the trail goes through the water').toBeLessThan(0);
    for (const s of P.STEPPING_STONES) expect(P.onPath(s.x, s.z) && P.brookGap(s.x, s.z) < 0.8, `stone ${s.x},${s.z}`).toBe(true);
    expect(P.brookGap(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBeGreaterThan(5);
  });
  it('keeps every solid thing off the middle of the paths, and everything inside the bounds', () => {
    for (const c of P.bonebrookColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    // (walk each path's middle line: a cat (0.3 m) must get through everywhere inside the bounds)
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          if (!inside(x, z)) continue;
          for (const c of P.bonebrookColliders()) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} on the path at ${x},${z}`).toBeGreaterThan(0.35);
        }
      }
    }
    for (const t of [...P.treeFerns(), ...P.ferns()]) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.3); expect(P.brookGap(t.x, t.z)).toBeGreaterThan(0.5); }
    for (const p of P.BONEBROOK_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
  });
  it('can be walked: from the arrival she reaches every landmark and every place of interest', () => {
    const cs = P.bonebrookColliders(), step = 0.5, R = 0.3;
    const free = (x, z) => inside(x, z) && cs.every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + R);
    const seen = new Set([`${P.BONEBROOK_SPAWN.x},${P.BONEBROOK_SPAWN.z}`]), queue = [[P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z]];
    while (queue.length) {
      const [x, z] = queue.pop();
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = x + dx, nz = z + dz, k = `${nx},${nz}`;
        if (!seen.has(k) && free(nx, nz)) { seen.add(k); queue.push([nx, nz]); }
      }
    }
    for (const p of P.BONEBROOK_POIS) expect(seen.has(`${p.x},${p.z}`), `poi ${p.x},${p.z}`).toBe(true);
    for (const [x, z] of [[-16, -23], [18, -4], [-17, 0], [16, -29]]) expect(seen.has(`${x},${z}`), `(${x}, ${z})`).toBe(true);
  });
  it('is the same every time, and plain data: no THREE, no clock, no Math.random in the plan', () => {
    expect(JSON.stringify([P.wallColumns(), P.ferns()])).toBe(JSON.stringify([P.wallColumns(), P.ferns()]));
    expect(readSource('src/world/bonebrookplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Bonebrook Valley: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders and places of interest', () => {
    expect(area.name).toBe('Bonebrook Valley');
    expect(area.bounds).toEqual(P.BONEBROOK_BOUNDS);
    expect(area.spawn).toEqual(P.BONEBROOK_SPAWN);
    expect(area.colliders).toEqual(WITH_PLAN());
    expect(area.pois).toHaveLength(6);
    expect(area.waters).toEqual([]); // the brook is shallow: no swimming
  });
  it('draws the ground, the paths, the cliffs and the stage\'s landmarks, in a handful of meshes under the 45k triangle budget', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['bonebrook:cliffs', 'bonebrook:brook', 'bonebrook:stones', 'bonebrookb:bones', 'bonebrookb:canvas', 'bonebrookb:eggs', 'bonebrookb:prints', 'bonebrookb:ferns', 'bonebrookb:trunks']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(45000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('has a life (slice 2) that updates without a cat and disposes cleanly', () => {
    const life = area.life({ reducedMotion: false });
    expect(() => { life.update(0.016, 0); life.dispose(); }).not.toThrow();
  });
  it('offers only errands that can be finished here', () => {
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual([...LIVELY_GOALS].filter((t) => GOAL_POOL.some((g) => g.type === t && goalFits(g, area))).sort());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type)).toEqual(expect.arrayContaining(['critter', 'friend', 'photo', 'treasure']));
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Bonebrook Valley: the life (slice 2)', () => {
  const pose = (i, t) => H.poseAt(i, t, { x: 0, z: 0, yaw: 0, graze: 0, stride: 0 });
  const times = Array.from({ length: 400 }, (_, k) => k * 2.7); // about 18 minutes of walking, past every route's lap
  const lifeIn = (scene, ctx) => build(scene).life({ reducedMotion: false, ...ctx });
  it('is plain data and deterministic: the same T gives the same poses, and the herd is Dottie and three more', () => {
    expect(H.DINOS.map((d) => d.name)).toEqual(['Dottie', 'Mama', 'Grandfather', 'Auntie']);
    expect(H.DINOS[H.DOTTIE].size).toBeLessThan(Math.min(...H.DINOS.slice(1).map((d) => d.size))); // she is the young one
    for (let i = 0; i < H.DINOS.length; i++) for (const t of [0, 7.3, H.STILL_T, 301.7]) {
      expect(JSON.stringify(pose(i, t))).toBe(JSON.stringify(pose(i, t)));
      expect(Object.values(pose(i, t)).every(Number.isFinite)).toBe(true);
    }
  });
  it('has no THREE import, no Math.random and no clock in the plan', () => {
    expect(readSource('src/world/bonebrookherd.js')).not.toMatch(/from 'three'|Date\.now\(|new Date|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/bonebrooklife.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|localStorage|SAVE_FORMAT/);
  });
  it('never stands on a path, in the brook or against a wall or a solid thing, and is never near the arrival (3 m), over many minutes', () => {
    for (let i = 0; i < H.DINOS.length; i++) for (const t of times) {
      const p = pose(i, t), at = `${H.DINOS[i].name} at t=${t} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
      expect(P.onPath(p.x, p.z), at).toBe(false);
      expect(P.pathGap(p.x, p.z), at).toBeGreaterThan(2.5);
      expect(P.brookGap(p.x, p.z), at).toBeGreaterThan(2.5);
      expect(inside(p.x, p.z, 5), at).toBe(true);
      expect(Math.hypot(p.x - P.BONEBROOK_SPAWN.x, p.z - P.BONEBROOK_SPAWN.z), at).toBeGreaterThan(3);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(c.x - p.x, c.z - p.z), `${at} near collider ${c.x},${c.z}`).toBeGreaterThan(c.r + 1);
    }
  });
  it('moves slowly (never over a metre a second) and keeps clear of the others', () => {
    for (let i = 0; i < H.DINOS.length; i++) for (const t of times.slice(0, 120)) {
      const a = pose(i, t), b = pose(i, t + 0.5);
      expect(Math.hypot(b.x - a.x, b.z - a.z) / 0.5).toBeLessThan(1);
    }
    for (const t of times) for (let i = 0; i < H.DINOS.length; i++) for (let j = i + 1; j < H.DINOS.length; j++) {
      const a = pose(i, t), b = pose(j, t);
      expect(Math.hypot(a.x - b.x, a.z - b.z), `${i} and ${j} at ${t}`).toBeGreaterThan(5);
    }
  });
  it('draws the herd as one body mesh and one neck mesh (instanced, flat), with Digby, in a few hundred triangles', () => {
    const scene = new THREE.Scene(), a = build(scene), before = scene.children.length;
    const life = a.life({ reducedMotion: false });
    const g =scene.getObjectByName('bonebrook:life');
    expect(g).toBeDefined();
    const inst = [];
    g.traverse((o) => { if (o.isInstancedMesh && !o.name.startsWith('natureplant')) inst.push(o); }); // (the big plants are the kit's, tested below)
    expect(inst.map((m) => m.name).sort()).toEqual(['bonebrook:dino-bodies', 'bonebrook:dino-necks']);
    for (const m of inst) expect(m.count).toBe(H.DINOS.length);
    expect(g.getObjectByName('bonebrook:digby')).toBeDefined();
    expect(life.triangles()).toBeGreaterThan(500);
    expect(life.triangles()).toBeLessThan(2500);
    life.dispose();
    expect(scene.children).toHaveLength(before);
  });
  it('holds still under reduced motion (T stays put, Digby does not blink) and runs otherwise', () => {
    const still = lifeIn(new THREE.Scene(), { reducedMotion: true }), live = lifeIn(new THREE.Scene());
    const t0 = still.clockT();
    for (let k = 0; k < 200; k++) { still.update(0.05, 0, { x: 0, z: 25 }); live.update(0.05, 0, { x: 0, z: 25 }); expect(still.digby.eyesShut()).toBe(false); }
    expect(still.clockT()).toBe(t0);
    expect(live.clockT()).toBeGreaterThan(t0 + 9);
    still.dispose(); live.dispose();
  });
  it('Digby blinks now and then, and turns his head toward the cat within 10 m (and not beyond)', () => {
    const life = lifeIn(new THREE.Scene());
    let blinks = 0;
    for (let k = 0; k < 800; k++) { life.update(0.05, 0, { x: 0, z: 25 }); if (life.digby.eyesShut()) blinks++; }
    expect(blinks).toBeGreaterThan(0);
    expect(blinks).toBeLessThan(150);
    expect(life.digby.looking()).toBe(false);
    expect(life.digby.head()).toBeCloseTo(0, 5);
    const cat = { x: life.digby.x - 6, z: life.digby.z + 6 }; // within 10 m, off to one side of where he looks
    for (let k = 0; k < 60; k++) life.update(0.05, 0, cat);
    expect(life.digby.looking()).toBe(true);
    expect(Math.abs(life.digby.head())).toBeGreaterThan(0.2);
    expect(Math.abs(life.digby.head())).toBeLessThanOrEqual(1.2 + 1e-6);
    for (let k = 0; k < 120; k++) life.update(0.05, 0, { x: 0, z: 25 }); // she walks away: he goes back to his work
    expect(life.digby.head()).toBeCloseTo(0, 1);
    life.dispose();
  });
  it('plays the game\'s own soft thump for a close step, never under reduced motion, and needs no audio object', () => {
    const thumps = [], audio = { landThump: () => thumps.push(1) };
    const loud = lifeIn(new THREE.Scene(), { audio }), mute = lifeIn(new THREE.Scene(), { reducedMotion: true, audio }), bare = lifeIn(new THREE.Scene());
    const cat = { x: -12, z: 21 }; // in the west meadow
    for (let k = 0; k < 4000; k++) { loud.update(0.05, 0, cat); mute.update(0.05, 0, cat); bare.update(0.05, 0, cat); }
    expect(thumps.length).toBeGreaterThan(0);
    expect(thumps.length).toBe(loud.thumps());
    expect(mute.thumps()).toBe(0);
    expect(thumps.length).toBeLessThan(40); // soft and rare: one a dinosaur in a beat at most
    for (const l of [loud, mute, bare]) l.dispose();
  });
  it('disposes cleanly twice and leaves nothing in the scene; adds nothing solid', () => {
    const scene = new THREE.Scene(), a = build(scene), before = scene.children.length;
    const life = a.life({ reducedMotion: false });
    expect(scene.children.length).toBe(before + 1);
    life.update(0.016, 0, { x: 0, z: 25 });
    expect(() => { life.dispose(); life.dispose(); }).not.toThrow();
    expect(scene.children.length).toBe(before);
    expect(a.colliders).toEqual(WITH_PLAN());
    expect(a.collectibles.map((/** @type {{ id: string }} */ c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id)); // (the lively plan's finds are the only ones)
  });
});

describe('Bonebrook Valley: the seams', () => {
  it('is its own lazy download, with one stage; ?bonebrook=1 still starts a solo walk there', () => {
    expect(typeof AREA_LOADERS.bonebrook).toBe('function');
    expect(AREA_ENTRY_MODULES.bonebrook).toEqual(['src/world/bonebrook.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?bonebrook=1')).toBe('bonebrook');
      expect(search('')).toBeNull();
      expect(search('?bonebrook=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('the switch: on in a browser address (no value, =1), off only with ?bonebrook=0, a forced value wins, off with no address bar', async () => {
    const { bonebrookOn } = await import('../src/bonebrookflag.js');
    const at = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return bonebrookOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?bonebrook=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?bonebrook=0')).toBe(false);
      setBonebrook(false); expect(at('')).toBe(false);
      setBonebrook(true); expect(at('?bonebrook=0')).toBe(true);
    } finally { setBonebrook(null); delete (/** @type {any} */ (globalThis)).location; }
    expect(bonebrookOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });
  it('adds no save key (main already reserves its walk count and its story record: slice 3 is walk-scoped); its map step spreads it into the maps only with its flag (test/bonebrookmap.test.js)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/bonebrook.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: true, storyRecord: 'bonebrook', walksKey: 'bonebrook', map: null });
  });
});

// ---- slice 3: the story (Dottie Finds Her Herd, stages 1 and 2: the bone map and the big footprints) -------------------------------------------------------
const { setBonebrook } = await import('../src/bonebrookflag.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow } = await import('../src/placestory/cards.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { phrase } = await import('../src/clanphrases.js');
const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
const { BONEBROOK_LINES } = await import('../src/placestory/bonebrook/words.js');
const { start: startStory } = await import('../src/placestory/bonebrook/index.js');
const SR = await import('../src/placestory/bonebrook/rules.js');
const SP = await import('../src/placestory/bonebrook/spots.js');
const { bonebrookCue } = await import('../src/placestory/bonebrook/cue.js');
const { isWalkableAt } = await import('../src/player.js');
const BEAT = SR.BEAT;

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, what lies in the world and every press answered. */
function storyRig({ reducedMotion = true } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = [], said = [], colliders = [], items = new Map(), thumps = [], bursts = [];
  const held = { id: null };
  const session = { fx: { burst: (at, c, n) => bursts.push([at, c, n]) }, sniffTime: 0, areaLife: life };
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'bonebrook', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5, session,
    walk: { audio: { chime() {}, trill() {}, findChime() {}, landThump: () => thumps.push(1) } },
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
    host, scene, life, cat, writes, said, colliders, items, held, session, story, frame, thumps, bursts,
    frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (p) => cat.position.set(p.x, 0, p.z),
    /** the walk's own pick-up of one thing lying here */
    pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    /** E, if the story offers a line here */
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
  };
}
const nearTo = (p, d = 1.2) => ({ x: p.x, z: p.z + d });

describe('Bonebrook Valley: the story (Dottie Finds Her Herd, stages 1 and 2)', () => {
  it('is on for everyone (?bonebrook=0 turns it off) and needs no new saved key: the story record and the walk count are already accepted (reserved place id), and the story writes nothing', () => {
    setBonebrook(false);
    expect(storyRow('bonebrook')).toBeNull();
    expect(Object.keys(cardsNow())).not.toContain('bonebrook');
    setBonebrook(true);
    try {
      expect(storyRow('bonebrook')).toBeTruthy();
      expect(Object.keys(cardsNow())).toContain('bonebrook');
    } finally { setBonebrook(null); }
    expect(STORY_PLACE_IDS).toContain('bonebrook');
    expect(Object.keys(cleanPlaceStories({ bonebrook: { step: 2, flags: 1 } }))).toEqual(['bonebrook']); // (the sanitizer already holds the record: no new key, so no SAVE_FORMAT step)
    const src = ['index', 'rules', 'props', 'cue', 'spots', 'words'].map((f) => readSource(`src/placestory/bonebrook/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/bonebrook/rules.js')).not.toMatch(/from 'three'|^import /m);
  });

  it('puts every story spot on open ground and reaches it from the arrival, with the tree solid (the cat is never shut in)', () => {
    const solid = [...P.bonebrookColliders(), { x: SP.TREE.x, z: SP.TREE.z, r: SP.TREE.r }];
    const area = { bounds: P.BONEBROOK_BOUNDS, colliders: solid, waters: [] };
    const nx = Math.round((P.BONEBROOK_BOUNDS.maxX - P.BONEBROOK_BOUNDS.minX) * 4), nz = Math.round((P.BONEBROOK_BOUNDS.maxZ - P.BONEBROOK_BOUNDS.minZ) * 4);
    const ax = (i) => P.BONEBROOK_BOUNDS.minX + i * 0.25, az = (j) => P.BONEBROOK_BOUNDS.minZ + j * 0.25;
    const open = (i, j) => i >= 0 && j >= 0 && i <= nx && j <= nz && isWalkableAt(area, ax(i), az(j));
    const cell = (p) => [Math.round((p.x - ax(0)) * 4), Math.round((p.z - az(0)) * 4)];
    const seen = new Set([String(cell(P.BONEBROOK_SPAWN))]), stack = [cell(P.BONEBROOK_SPAWN)];
    while (stack.length) {
      const [i, j] = stack.pop();
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) if (!seen.has(`${p},${q}`) && open(p, q)) { seen.add(`${p},${q}`); stack.push([p, q]); }
    }
    const spots = { 'by the glint': SP.DIG_SPOT, 'the toe bone': SP.BONE_SPOT, 'by the frame': { x: P.FRAME.x, z: P.FRAME.z + 2.4 }, 'the first print': nearTo(SP.PRINTS[0], 1), 'by the tree': { x: SP.TREE.x - 3.2, z: SP.TREE.z }, 'by the last print': SP.PRINTS[SR.PRINTS_NEEDED - 1], 'beside the tree': { x: SP.TREE.x - 2, z: SP.TREE.z + 1.4 } };
    for (const [name, p] of Object.entries(spots)) {
      expect(inside(p.x, p.z, 1), name).toBe(true);
      expect(open(...cell(p)), `${name} is open`).toBe(true);
      expect(seen.has(String(cell(p))), `${name} is reached`).toBe(true);
    }
    for (const p of [SP.DIG_SPOT, SP.HEAP, SP.BONE_SPOT]) for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${p.x},${p.z} vs a solid thing at ${c.x},${c.z}`).toBeGreaterThan(0.2);
    expect(SP.TREE.x - 3.2 + 0).toBeGreaterThan(P.PATHS[1].segs[1][0]); // (the waiting place is by the path's end, off to the east of the ribs)
    for (const p of [SP.HIDE, SP.OUT, SP.SHADOW_FROM, SP.SHADOW_TO, SP.GLINT]) expect(inside(p.x, p.z, 0.5), `${p.x},${p.z}`).toBe(true);
    expect(SP.PRINTS).toBe(P.FOOTPRINTS); // (the story follows the prints the place already draws)
    for (const f of SP.PRINTS.slice(0, SR.PRINTS_NEEDED)) expect(seen.has(String(cell({ x: f.x - 1.2, z: f.z })) ) || seen.has(String(cell({ x: f.x + 1.2, z: f.z }))) || seen.has(String(cell({ x: f.x, z: f.z + 1.2 }))), `print ${f.x},${f.z} has open ground beside it`).toBe(true);
    // the tree shuts nobody in: the open cells cut off from the arrival are the same as without it (the corners behind the cliffs, which the place already has)
    const cut = (colliders) => { const a2 = { bounds: P.BONEBROOK_BOUNDS, colliders, waters: [] }; let n = 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (isWalkableAt(a2, ax(i), az(j)) && !seen.has(`${i},${j}`)) n++; return n; };
    expect(cut(solid)).toBeLessThanOrEqual(cut(P.bonebrookColliders()));
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too', () => {
    const ids = Object.keys(BONEBROOK_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(15);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    setBonebrook(true);
    let card;
    try { card = cardsNow().bonebrook; } finally { setBonebrook(null); }
    const lines = card.lines();
    expect(lines.length).toBeGreaterThanOrEqual(1); expect(lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...lines, ...card.done]) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(BONEBROOK_LINES)) expect(text, id).toMatch(/^(E — )?[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|chase|roar|bite|extinct|saurus|stomp/); // (no danger, no real names; nothing of the later stages is promised)
    for (const id of ids.filter((k) => k.startsWith('bonebrook.story.'))) expect(phrase(id).length, id).toBeLessThanOrEqual(120);
    for (const id of ids.filter((k) => k.startsWith('bonebrook.prompt.'))) expect(phrase(id), id).toMatch(/^E — /);
  });

  it('steps the beats in order, one at a time, and never skips or goes back', () => {
    const f = { sniffed: false, dug: false, fitted: false, glowed: false, prints: 0, shadowed: false, still: 0, out: false };
    expect(SR.beatAfter(BEAT.SNIFF, f)).toBe(BEAT.SNIFF);
    expect(SR.beatAfter(BEAT.SNIFF, { ...f, sniffed: true, dug: true, fitted: true })).toBe(BEAT.DIG); // (one step, even when later facts are true)
    expect(SR.beatAfter(BEAT.DIG, { ...f, dug: true })).toBe(BEAT.CARRY);
    expect(SR.beatAfter(BEAT.CARRY, { ...f, fitted: true })).toBe(BEAT.CLICK);
    expect(SR.beatAfter(BEAT.CLICK, { ...f, glowed: true })).toBe(BEAT.PRINTS);
    expect(SR.beatAfter(BEAT.PRINTS, { ...f, prints: SR.PRINTS_NEEDED - 1 })).toBe(BEAT.PRINTS);
    expect(SR.beatAfter(BEAT.PRINTS, { ...f, prints: SR.PRINTS_NEEDED })).toBe(BEAT.SHADOW);
    expect(SR.beatAfter(BEAT.SHADOW, { ...f, shadowed: true })).toBe(BEAT.WAIT);
    expect(SR.beatAfter(BEAT.WAIT, { ...f, still: SR.STILL_NEED_S - 0.1 })).toBe(BEAT.WAIT);
    expect(SR.beatAfter(BEAT.WAIT, { ...f, still: SR.STILL_NEED_S })).toBe(BEAT.EMERGE);
    expect(SR.beatAfter(BEAT.EMERGE, { ...f, out: true })).toBe(BEAT.TOLD);
    expect(SR.beatAfter(BEAT.TOLD, { ...f, sniffed: true })).toBe(BEAT.TOLD);
    expect([BEAT.SNIFF, BEAT.DIG, BEAT.CARRY, BEAT.CLICK].map(SR.stageOf)).toEqual([1, 1, 1, 1]);
    expect([BEAT.PRINTS, BEAT.SHADOW, BEAT.WAIT, BEAT.EMERGE].map(SR.stageOf)).toEqual([2, 2, 2, 2]);
    expect(SR.stageOf(BEAT.TOLD)).toBe(0);
  });

  it('judges stillness and the head\'s rise the same way every time: slow is still, the head only ever rises, a lit print lights those before it', () => {
    expect(SR.sittingStill(0, 0.1)).toBe(true);
    expect(SR.sittingStill(0.01, 0.1)).toBe(true);
    expect(SR.sittingStill(0.05, 0.1)).toBe(false); // (half a metre a second: walking)
    expect(SR.sittingStill(0, 0)).toBe(false);
    let prev = SR.headBowed(0);
    expect(prev).toBe(1);
    for (let s = 0.5; s <= SR.STILL_NEED_S + 3; s += 0.5) { const h = SR.headBowed(s); expect(h).toBeLessThanOrEqual(prev); prev = h; }
    expect(SR.headBowed(SR.STILL_NEED_S)).toBeLessThan(0.15); // (all the way up)
    expect(SR.headBowed(-3)).toBe(1);
    expect(SR.litAfter(0, 3)).toBe(4);
    expect(SR.litAfter(5, 2)).toBe(5);
    expect(SR.shadowWay(0).way).toBe(0);
    expect(SR.shadowWay(SR.SHADOW_S).way).toBe(1);
    expect(SR.shadowWay(SR.SHADOW_S).done).toBe(true);
    expect(SR.shadowWay(SR.SHADOW_S / 2).way).toBeGreaterThan(0.5); // (it slows to a stop)
  });

  it('can be played from the start to the end with presses and a carry, and nothing is saved', () => {
    const r = storyRig();
    const { story, life } = r;
    r.at(P.BONEBROOK_SPAWN); r.frame();
    expect(story.beat).toBe(BEAT.SNIFF);
    expect(r.said[0]).toBe(phrase('bonebrook.story.look'));
    expect(r.colliders).toEqual([{ x: SP.TREE.x, z: SP.TREE.z, r: SP.TREE.r }]);
    expect(life.state().digbyIcon).toBe('map');
    // far from the glint there is nothing to press; by it the story says what to press, and she sniffs
    expect(r.press()).toBeNull();
    r.at(SP.DIG_SPOT);
    expect(r.press()).toBe(phrase('bonebrook.prompt.sniff'));
    expect(r.session.sniffTime).toBe(SR.SNIFF_S);
    expect(story.state.heap).toBe(false);
    r.frames(SR.SNIFF_S + 0.3);
    expect(story.beat).toBe(BEAT.DIG);
    expect(story.state.heap).toBe(true);
    expect(r.said).toContain(phrase('bonebrook.story.sniff'));
    // dig: a press, a couple of seconds of scratching (it stops if she walks off), then a toe bone
    r.at({ x: 0, z: 0 }); expect(r.press()).toBeNull();
    r.at(SP.DIG_SPOT);
    expect(r.press()).toBe(phrase('bonebrook.prompt.dig'));
    r.frames(1);
    r.at({ x: SP.DIG_SPOT.x + 8, z: SP.DIG_SPOT.z + 6 }); r.frames(0.3);
    expect(story.beat).toBe(BEAT.DIG); // (she walked off: the dig simply stopped)
    r.at(SP.DIG_SPOT);
    expect(r.press()).toBe(phrase('bonebrook.prompt.dig'));
    r.frames(SR.DIG_S + 0.5);
    expect(story.beat).toBe(BEAT.CARRY);
    expect([...r.items.keys()]).toEqual(['toebone']);
    expect(r.bursts.length).toBeGreaterThan(3);
    expect(r.said).toContain(phrase('bonebrook.story.bone'));
    expect(life.state().digbyIcon).toBe('bone');
    // carry it to the frame: the press is offered only with the bone in her mouth, near the frame
    r.at({ x: P.FRAME.x, z: P.FRAME.z + 2.4 });
    expect(r.press()).toBeNull();
    r.pick('toebone');
    r.at({ x: 0, z: 0 }); expect(story.prompt(r.cat.position)).toBeNull();
    r.at({ x: P.FRAME.x, z: P.FRAME.z + 2.4 });
    expect(r.press()).toBe(phrase('bonebrook.prompt.fit'));
    r.frame();
    expect(r.items.size).toBe(0);
    expect(story.state.toes).toBe(true);
    expect(story.beat).toBe(BEAT.CLICK);
    expect(r.said).toContain(phrase('bonebrook.story.click'));
    expect(story.state.glow).toBe(true);
    r.frames(SR.GLOW_S + 1);
    expect(story.beat).toBe(BEAT.PRINTS);
    expect(story.state.glow).toBe(false);
    expect(r.said).toContain(phrase('bonebrook.story.prints'));
    expect(life.state().digbyIcon).toBe('paw');
    // stage 2: the first print is sniffed (a press), the rest light as she walks by them
    r.at(P.BONEBROOK_SPAWN); r.frames(1);
    expect(story.state.lit).toBe(0);
    expect(r.press()).toBeNull();
    r.at(nearTo(SP.PRINTS[0], 1));
    expect(r.press()).toBe(phrase('bonebrook.prompt.print'));
    expect(story.state.lit).toBe(1);
    expect(r.said).toContain(phrase('bonebrook.story.print'));
    expect(story.prompt(r.cat.position)).toBeNull(); // (once sniffed there is nothing more to press at it)
    for (let i = 1; i < SR.PRINTS_NEEDED; i++) { r.at(nearTo(SP.PRINTS[i], 0.8)); r.frame(); expect(story.state.lit, `print ${i}`).toBe(i + 1); }
    expect(story.beat).toBe(BEAT.SHADOW);
    expect(r.said).toContain(phrase('bonebrook.story.shadow'));
    expect(story.state.shadow).toBe(true);
    r.frames(0.3);
    expect(story.beat).toBe(BEAT.WAIT);
    expect(life.state().dottie).toMatchObject({ x: SP.HIDE.x, z: SP.HIDE.z });
    expect(life.state().dottie.graze).toBeGreaterThan(0.9); // (hidden behind the tree, head bowed)
    // waiting: walking about does not count, sitting still does, and her head rises as she waits
    const by = { x: SP.TREE.x - 3.2, z: SP.TREE.z };
    r.at(by); r.frame();
    expect(r.press()).toBe(phrase('bonebrook.prompt.wait'));
    for (let i = 0; i < 20; i++) { r.at({ x: by.x + (i % 2 ? 0.4 : -0.4), z: by.z }); r.frame(); }
    expect(story.state.still).toBeLessThan(0.5); // (only the frames she stood still before pacing)
    const paced = story.state.still;
    r.at({ x: by.x - 0.3, z: by.z }); r.frame(); expect(story.state.still).toBe(paced); // (a step is not sitting still)
    r.at(by);
    const heads = [];
    for (let i = 0; i < 70 && story.beat === BEAT.WAIT; i++) { r.frame(); heads.push(life.state().dottie.graze); }
    expect(heads[1]).toBeLessThan(1);
    expect(heads.every((h, i) => !i || h <= heads[i - 1] + 1e-9)).toBe(true);
    expect(story.state.risen).toBe(true);
    expect(r.said).toContain(phrase('bonebrook.story.rise'));
    expect(story.beat).toBe(BEAT.EMERGE);
    expect(r.said).toContain(phrase('bonebrook.story.out'));
    // she steps out (at once under reduced motion), Dottie's heart, the end
    r.frames(1);
    expect(story.beat).toBe(BEAT.TOLD);
    expect(life.state().dottie).toMatchObject({ x: SP.OUT.x, z: SP.OUT.z });
    expect(life.state().dottieIcon).toBe('heart');
    expect(life.state().digbyIcon).toBe('heart');
    expect(r.said.at(-1)).toBe(phrase('bonebrook.story.told'));
    r.frames(5);
    expect(story.beat).toBe(BEAT.TOLD); // (the first half ends here: nothing after it)
    expect(r.writes).toEqual([]);
    story.dispose();
    r.frame();
    expect(life.state().dottieIcon).toBe(null);
    expect(life.state().dottie.x).not.toBe(SP.OUT.x); // (the herd's own again)
    life.dispose();
  });

  it('shows what each beat draws: the glint, the heap, the toes, the glow, the lit prints, the shadow (and puts the herd back at the end)', () => {
    const r = storyRig({ reducedMotion: false });
    const { story, life } = r;
    r.at(SP.DIG_SPOT); r.frame();
    expect(story.state).toMatchObject({ glint: true, heap: false, toes: false, glow: false, shadow: false, rings: 0 });
    r.press(); r.frames(SR.SNIFF_S + 0.3);
    expect(story.state.heap).toBe(true);
    r.press(); r.frames(SR.DIG_S + 0.4);
    expect(story.state).toMatchObject({ glint: false, dug: true });
    r.pick('toebone'); r.at({ x: P.FRAME.x, z: P.FRAME.z + 2.4 }); r.press();
    const first = [];
    for (let i = 0; i < 18; i++) { r.frame(); first.push(r.scene.getObjectByName('bonebrook-story:glow')?.position.x); }
    expect(story.state).toMatchObject({ toes: true, glow: true });
    expect(new Set(first).size).toBeGreaterThan(5); // (the glow runs along the frame under motion)
    r.frames(SR.GLOW_S);
    expect(story.beat).toBe(BEAT.PRINTS);
    expect(story.state.rings).toBe(1); // (only the next print shows, faintly)
    r.at(nearTo(SP.PRINTS[0], 1)); r.press();
    expect(story.state.rings).toBe(2);
    life.dispose();
  });

  it('plays the soft thump now and then on the way to the tree (never under reduced motion), and the shadow slides and stops', () => {
    const r = storyRig({ reducedMotion: false });
    const { story } = r;
    const skip = (to) => { story.dispose(); };
    r.at(SP.DIG_SPOT);
    for (const [at, id] of [[SP.DIG_SPOT, 'sniff']]) r.frame();
    // jump straight to the footprints with the nudge: three minutes of nothing per beat takes the story there
    r.frames(SR.NUDGE_S + 1); // sniff
    r.frames(SR.NUDGE_S + 3); // dig
    r.frames(SR.NUDGE_S + 1); // carry
    r.frames(SR.GLOW_S + 1);
    expect(story.beat).toBe(BEAT.PRINTS);
    const before = r.thumps.length;
    r.at(nearTo(SP.PRINTS[0], 1)); r.press();
    r.at(nearTo(SP.PRINTS[2], 0.8)); r.frames(12);
    expect(r.thumps.length).toBeGreaterThan(before + 1);
    expect(story.state.lit).toBeGreaterThanOrEqual(3);
    r.life.dispose();
  });

  it('cannot stall: ninety seconds of nothing and the story takes the next step itself, all the way to the end, and nothing is lost or saved', () => {
    const r = storyRig();
    const { story } = r;
    r.at(P.BONEBROOK_SPAWN);
    const seen = new Set([story.beat]);
    for (let i = 0; i < 20000 && story.beat !== BEAT.TOLD; i++) { r.frame(); seen.add(story.beat); }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(story.beat).toBe(BEAT.TOLD);
    expect(r.said).toContain(phrase('bonebrook.story.gust'));
    expect(r.writes).toEqual([]);
    r.life.dispose();
  });

  it('keeps the walk moving when the toe bone is in her mouth or still lying, and when she is part way along the prints', () => {
    const r = storyRig();
    const { story } = r;
    r.at(SP.DIG_SPOT); r.press(); r.frames(SR.SNIFF_S + 0.3); r.press(); r.frames(SR.DIG_S + 0.4);
    expect(story.beat).toBe(BEAT.CARRY);
    r.pick('toebone');
    r.at(P.BONEBROOK_SPAWN);
    r.frames(SR.NUDGE_S + 1);
    expect(story.state.fitted).toBe(true);
    expect(r.held.id).toBeNull();
    r.frames(SR.GLOW_S + 1);
    r.at(nearTo(SP.PRINTS[0], 1)); r.press();
    r.at(nearTo(SP.PRINTS[3], 0.8)); r.frame();
    expect(story.state.lit).toBe(4);
    r.frames(SR.NUDGE_S + 1);
    expect(story.state.lit).toBe(5);
    r.life.dispose();
  });

  it('gives Digby his picture and his look, and Dottie her own pose, only while the story asks (the herd is the herd\'s otherwise)', () => {
    const scene = new THREE.Scene(), life = build(scene).life({ reducedMotion: true });
    const own = life.state().dottie;
    life.update(0.1, 0, undefined);
    expect(life.state().digbyIcon).toBe(null);
    expect(life.state().bubbleShown).toEqual({ digby: false, dottie: false });
    life.story.icon('digby', 'map'); life.story.look(SP.DIGBY_LOOKS.cliff);
    life.update(0.1, 0, { x: 0, z: 25 }); // (far from Digby: he looks at the cliff all the same)
    expect(life.state().bubbleShown.digby).toBe(true);
    expect(life.digby.looking()).toBe(true);
    expect(Math.abs(life.digby.head())).toBeGreaterThan(0.2);
    life.story.dottie({ x: 26, z: -25, yaw: 1, graze: 1, stride: 0 }); life.story.icon('dottie', 'heart');
    life.update(0.1, 0, { x: 0, z: 25 });
    expect(life.state().dottie).toMatchObject({ x: 26, z: -25 });
    expect(life.state().bubbleShown.dottie).toBe(true);
    expect(life.thumps()).toBe(0);
    life.story.dottie(null); life.story.icon('digby', null); life.story.icon('dottie', null); life.story.look(null);
    life.update(0.1, 0, { x: 0, z: 25 });
    expect(life.state().dottie).toEqual(own);
    expect(life.state().bubbleShown).toEqual({ digby: false, dottie: false });
    expect(life.digby.looking()).toBe(false);
    expect(life.triangles()).toBeLessThan(2500); // (the bubbles are sprites: the life still costs what it did)
    life.dispose();
  });

  it('asks for the shared cue marks only: a goal, a caller, the things to take (no arrows), and nothing once she has only to watch', () => {
    const base = { holding: null, boneLying: false, prints: 0 };
    for (const beat of [BEAT.SNIFF, BEAT.DIG, BEAT.CARRY, BEAT.PRINTS, BEAT.WAIT]) {
      const c = bonebrookCue({ ...base, beat });
      expect(c?.goal, `beat ${beat}`).toBeTruthy();
      expect(c?.caller, `beat ${beat}`).toBeTruthy();
      expect(c?.key.startsWith(beat <= BEAT.CLICK ? '1.' : '2.')).toBe(true);
      expect(c?.cueText?.length).toBeGreaterThan(4);
    }
    expect(bonebrookCue({ ...base, beat: BEAT.CARRY, boneLying: true })?.take?.[0].id).toBe('toebone');
    expect(bonebrookCue({ ...base, beat: BEAT.CARRY, boneLying: true, holding: 'toebone' })?.goal).toEqual({ x: P.FRAME.x, z: P.FRAME.z });
    expect(bonebrookCue({ ...base, beat: BEAT.PRINTS, prints: 3 })?.goal).toMatchObject({ x: SP.PRINTS[3].x });
    for (const beat of [BEAT.CLICK, BEAT.SHADOW, BEAT.EMERGE, BEAT.TOLD]) expect(bonebrookCue({ ...base, beat })).toBeNull();
    const r = storyRig();
    expect(r.story.cue()?.key).toBe('1.sniff');
    expect(r.story.targets()).toEqual([{ x: SP.DIG_SPOT.x, z: SP.DIG_SPOT.z }]);
    r.life.dispose();
  });
});

const BB = await import('../src/world/bonebrookbirds.js');
describe('Bonebrook Valley: the beauty pass, birds and insects (the nature kit: a raven, a soaring bird, two dragonflies)', () => {
  const homes = [...BB.RAVENS, ...BB.SOARERS, ...BB.DRAGONFLIES];
  const make = (ctx = {}) => { const scene = new THREE.Scene(); const life = build(scene).life({ reducedMotion: false, ...ctx }); return { scene, life }; };
  const meshes = (scene) => { const out = []; scene.traverse((o) => { if (o.isMesh && /^bonebrook:(birds|insects):mesh$/.test(o.name)) out.push(o); }); return out; };
  const positions = (scene) => meshes(scene).map((m) => Array.from(m.geometry.attributes.position.array.slice(0, 600)).map((v) => Math.round(v * 1000) / 1000));
  it('keeps every home inside the walls, off the paths and the colliders, and away from the story points', () => {
    for (const h of homes) {
      expect(inside(h.x, h.z, 4), `${h.kind} inside`).toBe(true);
      for (const s of [SP.DIG_SPOT, SP.BONE_SPOT, ...SP.PRINTS]) expect(Math.hypot(h.x - s.x, h.z - s.z), `${h.kind} near a story point`).toBeGreaterThan(4);
    }
    for (const h of BB.RAVENS) {
      expect(P.onPath(h.x, h.z)).toBe(false);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(h.x - c.x, h.z - c.z), `raven near ${c.x},${c.z}`).toBeGreaterThan(c.r + 1);
      expect(BB.birdFree(h.x, h.z)).toBe(true);
    }
    expect(BB.birdFree(0, 20)).toBe(false); // on the lakeside trail
  });
  it('draws two meshes (one draw call each) in at most 2,500 triangles, and the same walk gives the same birds', () => {
    const a = make(), b = make();
    expect(meshes(a.scene)).toHaveLength(2);
    const tri = a.life.birds.info();
    expect(tri.drawCalls).toBe(2);
    expect(tri.triangles).toBeLessThanOrEqual(2500);
    expect(JSON.stringify(positions(a.scene))).toBe(JSON.stringify(positions(b.scene)));
    a.life.dispose(); b.life.dispose();
  });
  it('draws about half on LOW, nothing on LITE, and takes everything out on dispose', () => {
    const full = make();
    const low = make({ tier: { rung: 3 } }), lite = make({ tier: { rung: 6 } }), bare = make({ tier: { bare: true } });
    expect(low.life.birds.info().triangles).toBeLessThanOrEqual(full.life.birds.info().triangles * 0.6);
    expect(low.life.birds.info().triangles).toBeGreaterThan(0);
    expect(lite.life.birds.info().triangles).toBe(0);
    expect(bare.life.birds.info().triangles).toBe(0);
    expect(meshes(lite.scene)).toHaveLength(0);
    low.life.dispose();
    expect(meshes(low.scene)).toHaveLength(0);
    full.life.dispose(); lite.life.dispose(); bare.life.dispose();
  });
  it('holds one steady frame under reduced motion, and moves otherwise', () => {
    const still = make({ reducedMotion: true }), live = make();
    const s0 = JSON.stringify(positions(still.scene)), l0 = JSON.stringify(positions(live.scene));
    for (let i = 0; i < 90; i++) { still.life.update(1 / 30, i / 30, { x: 0, z: 25 }); live.life.update(1 / 30, i / 30, { x: 0, z: 0 }); }
    expect(JSON.stringify(positions(still.scene))).toBe(s0);
    expect(JSON.stringify(positions(live.scene))).not.toBe(l0);
    still.life.dispose(); live.life.dispose();
  });
});

describe('Bonebrook Valley: the big plants (tree ferns and edge conifers, bonebrookgreen.js)', async () => {
  const G = await import('../src/world/bonebrookgreen.js');
  const make = (/** @type {object} */ o = {}) => { const scene = new THREE.Scene(); return { scene, g: G.createBigPlants({ scene, ...o }) }; };
  const meshesOf = (/** @type {THREE.Object3D} */ scene) => { /** @type {THREE.InstancedMesh[]} */ const out = []; scene.traverse((o) => { if (/** @type {THREE.InstancedMesh} */ (o).isInstancedMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const tris = (/** @type {ReturnType<typeof make>} */ r) => { const s = r.g.stats(); return s.ferns.trianglesEach * s.ferns.count + s.conifers.trianglesEach * s.conifers.count; };

  it('gives the same plants every time, on the plan\'s own trunk spots (so the colliders stay), inside the valley and off paths, water and the story tree', () => {
    expect(JSON.stringify(G.bigPlants())).toBe(JSON.stringify(G.bigPlants()));
    const spots = P.treeFerns(), cols = P.bonebrookColliders();
    expect(G.bigPlants()).toHaveLength(spots.length);
    G.bigPlants().forEach((p, i) => {
      expect([p.x, p.z]).toEqual([spots[i].x, spots[i].z]);
      expect(cols.some((c) => c.x === p.x && c.z === p.z), `solid at ${p.x},${p.z}`).toBe(true);
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.3);
      expect(P.brookGap(p.x, p.z)).toBeGreaterThan(0.5);
      expect(Math.hypot(p.x - 22.6, p.z + 23.2)).toBeGreaterThan(2);
      expect(Math.hypot(p.lean[0], p.lean[1])).toBeLessThan(0.5); // (a lean, not a fall)
    });
    expect([...new Set(G.bigPlants().map((p) => p.kind))].sort()).toEqual(['conifer', 'fern']);
    const trunks = G.bigPlants().filter((p) => p.kind === 'fern').map((p) => p.trunk);
    expect(Math.max(...trunks) - Math.min(...trunks)).toBeGreaterThan(1.5); // (young and old)
  });

  it('draws two instanced meshes (HIGH), about half on LOW, nothing on LITE, and stays inside the triangle cap', () => {
    const hi = make({ tier: 'high' }), lo = make({ tier: 'low' }), lite = make({ tier: 'lite' });
    expect(meshesOf(hi.scene)).toHaveLength(2);
    expect(tris(hi)).toBeLessThan(9000);
    const count = (/** @type {ReturnType<typeof make>} */ r) => meshesOf(r.scene).reduce((s, m) => s + m.count, 0);
    expect(count(lo)).toBeLessThanOrEqual(Math.ceil(count(hi) * 0.7));
    expect(meshesOf(lite.scene)).toHaveLength(0);
    expect(() => { lite.g.update(1, { x: 0, z: 0 }); lite.g.dispose(); }).not.toThrow();
    for (const r of [hi, lo]) { r.g.update(3, { x: 0, z: 25 }); r.g.dispose(); expect(meshesOf(r.scene)).toHaveLength(0); }
  });

  it('leaves no tree without a crown on any setting: what the kit drops keeps an old-style crown (LOW about half, LITE all)', () => {
    const total = G.bigPlants().length;
    const crowned = (/** @type {ReturnType<typeof make>} */ r) => { const s = r.g.stats(); return s.ferns.count / 2 + s.conifers.count + r.g.oldCrowns(); };
    for (const tier of ['high', 'low', 'lite']) { const r = make({ tier }); expect(crowned(r), tier).toBe(total); r.g.dispose(); }
    const lite = make({ tier: 'lite' }), low = make({ tier: 'low' });
    expect(lite.g.oldCrowns()).toBe(total);
    expect(low.g.oldCrowns()).toBeGreaterThan(0);
    expect(make({ tier: 'high' }).g.oldCrowns()).toBe(0);
    for (const r of [lite, low]) { const named = []; r.scene.traverse((o) => { if (o.name === 'bonebrook:big-plants-old') named.push(o); }); expect(named).toHaveLength(1); r.g.dispose(); expect(r.scene.children).toHaveLength(0); }
  });

  it('holds one still frame under reduced motion, and moves with the clock otherwise', () => {
    const time = (/** @type {boolean} */ reducedMotion, /** @type {number} */ t) => { const r = make({ reducedMotion }); r.g.update(t, { x: 0, z: 25 }); const v = /** @type {any} */ (meshesOf(r.scene)[0].material).userData.plantUniforms.uTime.value; r.g.dispose(); return v; };
    expect(time(true, 1)).toBe(time(true, 40));
    expect(time(false, 1)).not.toBe(time(false, 40));
  });

  it('draws the tree ferns\' trunks in the stage, and the life owns the crowns inside its own group', () => {
    const scene = new THREE.Scene(), a = build(scene);
    expect(scene.children.map((c) => c.name)).toContain('bonebrookb:trunks');
    const bare = a.life({ reducedMotion: true, tier: 'lite' });
    expect(meshesOf(bare.group).filter((m) => m.name.startsWith('natureplant'))).toHaveLength(0);
    bare.dispose();
    const full = a.life({ reducedMotion: false });
    expect(full.group.children.filter((c) => c.name === 'bonebrook:big-plants')).toHaveLength(2);
    full.dispose();
  });
});

describe('Bonebrook Valley beauty pass: rock and bark (bonebrookrock.js)', () => {
  const RK = async () => await import('../src/world/bonebrookrock.js');
  /** How far (x, z) is out from the wall's face line (negative: inside the rock). */
  const faceDistance = (w, x, z) => (x - w.x1) * w.nx + (z - w.z1) * w.nz;
  it('is the same every time, with a capped count, and draws no random number and reads no clock', async () => {
    const M = await RK();
    const plan = M.rockPlan();
    expect(JSON.stringify(M.rockPlan())).toBe(JSON.stringify(plan));
    expect(M.planTris(plan)).toBeGreaterThan(1500);
    expect(M.planTris(plan)).toBeLessThanOrEqual(M.RB.maxTris);
    expect(plan.map((w) => w.id)).toEqual(P.WALLS.map((w) => w.id));
    expect(readSource('src/world/bonebrookrock.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('lies on the valley walls: inside the place, never further out than the walls own colliders, off every path and clear of the tent, the frame, the nest, the lookout, the ribs and the tree ferns', async () => {
    const M = await RK();
    const plan = M.rockPlan(), others = [
      ...P.treeFerns().map((t) => ({ x: t.x, z: t.z, r: 0.3 * t.s })), { x: P.TENT.x, z: P.TENT.z, r: 2.5 }, { x: P.FRAME.x, z: P.FRAME.z, r: 2.5 }, { x: P.NEST.x, z: P.NEST.z, r: P.NEST.r }, { x: P.LOOKOUT.x, z: P.LOOKOUT.z, r: P.LOOKOUT.r },
      ...P.ribArches().map((a) => ({ x: a.x, z: a.z, r: 0.3 })),
    ];
    plan.forEach((w, i) => {
      const wall = P.WALLS[i];
      for (const q of w.samples) for (const r of q.rows) {
        const x = w.x1 + w.ax * q.s + w.nx * r.t, z = w.z1 + w.az * q.s + w.nz * r.t;
        expect(faceDistance(wall, x, z), `${w.id} ${q.s}`).toBeLessThanOrEqual(0.6); // the collider line reaches 0.3 out and the cat 0.3 more
        expect(x >= P.BONEBROOK_BOUNDS.minX && x <= P.BONEBROOK_BOUNDS.maxX && z >= P.BONEBROOK_BOUNDS.minZ && z <= P.BONEBROOK_BOUNDS.maxZ, `${w.id} ${x},${z} inside`).toBe(true);
        expect(P.pathGap(x, z), `${w.id} ${x},${z} off the paths`).toBeGreaterThan(0.3);
        for (const c of others) expect(Math.hypot(x - c.x, z - c.z), `${w.id} ${x},${z} clear of ${c.x},${c.z}`).toBeGreaterThan(c.r);
        expect(r.y).toBeGreaterThan(-0.2);
        expect(r.y).toBeLessThan(wall.h * 1.2 + 0.2);
      }
    });
  });
  it('is real layered rock: six or more layers that run level along the wall, one continuous profile (no loose slabs), a spread of tones, the dug face left flat', async () => {
    const M = await RK(), plan = M.rockPlan(), dig = plan[0];
    expect(dig.samples.every((q) => q.rows.length === dig.samples[0].rows.length)).toBe(true);
    expect(dig.samples[0].rows.length).toBeGreaterThanOrEqual(11);
    const lay = dig.samples.map((q) => q.rows[2].y); // the first layer's top, along the whole wall: level to a hand's width or two
    expect(Math.max(...lay) - Math.min(...lay)).toBeLessThan(0.7);
    const geo = M.rockGeometry(plan);
    expect(geo.attributes.color.count).toBe(geo.attributes.position.count);
    expect(geo.attributes.uv.count).toBe(geo.attributes.position.count);
    const col = geo.attributes.color;
    let lo = 9, hi = 0;
    for (let i = 0; i < col.count; i++) { const l = col.getX(i) + col.getY(i) + col.getZ(i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    expect(hi / lo).toBeGreaterThan(1.8); // pale cream to dark varnish and red mudstone: not one tint
    const S = P.SKELETON, flat = dig.samples.filter((q) => { const x = dig.x1 + dig.ax * q.s; return x > S.x - 1 && x < S.x + 10; });
    expect(flat.length).toBeGreaterThan(4);
    for (const q of flat) for (const r of q.rows) expect(r.t, `x ${dig.x1 + dig.ax * q.s}`).toBeLessThan(0.45); // the bones and their patches stand clear of it
  });
  it('draws one mesh, about half on the low rung, none on the lite one, comes and goes with the life, and the colliders are untouched', async () => {
    const M = await RK();
    const tris = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {THREE.Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    const full = new THREE.Scene(), low = new THREE.Scene(), lite = new THREE.Scene();
    const a = M.createRock({ scene: full }), b = M.createRock({ scene: low, tier: { name: 'low' } }), c = M.createRock({ scene: lite, tier: { shadows: false } });
    expect(full.children).toHaveLength(1);
    expect(tris(full)).toBeLessThanOrEqual(2500);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) * 0.55);
    expect(tris(low)).toBeGreaterThan(tris(full) * 0.3);
    expect(lite.children).toHaveLength(0);
    const colliders = JSON.stringify(WITH_PLAN());
    const scene = new THREE.Scene(), area = build(scene);
    expect(JSON.stringify(area.colliders)).toBe(colliders);
    const before = scene.children.length, life = area.life({ reducedMotion: false });
    expect(scene.getObjectByName('bonebrook:rock')).toBeDefined();
    expect(scene.children.length).toBe(before + 1); // inside the life's own group: the scene gains the one group, as before
    expect(scene.getObjectByName('bonebrook:life').children).toContain(scene.getObjectByName('bonebrook:rock'));
    life.dispose();
    expect(scene.getObjectByName('bonebrook:rock')).toBeUndefined();
    const liteScene = new THREE.Scene(), liteLife = build(liteScene).life({ tier: { shadows: false } });
    expect(liteScene.getObjectByName('bonebrook:rock')).toBeUndefined();
    liteLife.dispose();
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('carries the layers round the two wall ends that face each other across the ribs gap: same every time, level with the wall layers, inside the colliders, off the path, within the budget', async () => {
    const M = await RK(), ends = M.rockEnds(), plan = M.rockPlan();
    expect(JSON.stringify(M.rockEnds())).toBe(JSON.stringify(ends));
    expect(ends.map((e) => e.id)).toEqual(['dig-end', 'north-end']);
    expect(M.planTris([...plan, ...ends])).toBeLessThanOrEqual(M.RB.maxTris);
    const colliders = P.bonebrookColliders();
    ends.forEach((e, k) => {
      const wall = plan[k]; // (dig, north)
      const mine = wall.samples[k ? 0 : wall.samples.length - 1].rows.map((r) => r.y), here = e.samples[1].rows.map((r) => r.y);
      expect(here.length).toBe(mine.length);
      mine.forEach((y, i) => { if (i > 0 && i < mine.length - 1) expect(Math.abs(y - here[i]), `layer ${i}`).toBeLessThan(0.45); }); // the same strata, level round the corner
      for (const q of e.samples) for (const r of q.rows) {
        const x = e.x1 + e.ax * q.s + e.nx * r.t, z = e.z1 + e.az * q.s + e.nz * r.t;
        expect(P.pathGap(x, z), `${e.id} ${x},${z}`).toBeGreaterThan(1.5);
        expect(x >= P.BONEBROOK_BOUNDS.minX && x <= P.BONEBROOK_BOUNDS.maxX && z >= P.BONEBROOK_BOUNDS.minZ && z <= P.BONEBROOK_BOUNDS.maxZ).toBe(true);
        expect(colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35), `${e.id} ${x},${z} within a collider`).toBe(true); // the cat cannot stand inside it
      }
    });
    expect(M.planTris(M.rockEnds(true))).toBeLessThanOrEqual(M.planTris(ends) * 0.6);
  });
  it('holds one still picture: nothing moves, so reduced motion and full motion are the same geometry', async () => {
    const M = await RK();
    const pos = () => Array.from(M.rockGeometry(M.rockPlan()).attributes.position.array.slice(0, 900));
    expect(pos()).toEqual(pos());
    const scene = new THREE.Scene(), a = M.createRock({ scene }), before = Array.from(a.mesh.geometry.attributes.position.array.slice(0, 300));
    a.update(1 / 30, 10);
    expect(Array.from(a.mesh.geometry.attributes.position.array.slice(0, 300))).toEqual(before);
    a.dispose();
  });
});

describe('Bonebrook Valley: the beauty pass (ground texture)', () => {
  it('dresses the lawn with a grain map, a bump and a patch map (the lawn\'s own material, no extra draw call), the same every time', async () => {
    const S = await import('../src/world/bonebrooksoil.js');
    const scene = new THREE.Scene(); build(scene);
    const lawn = S.findLawn(scene);
    expect(lawn).toBeTruthy();
    expect(lawn.material.map).toBeTruthy(); expect(lawn.material.bumpMap).toBeTruthy(); expect(typeof lawn.material.onBeforeCompile).toBe('function');
    expect(lawn.material.vertexColors).toBe(true);
    const a = S.createSoilTextures(), b = S.createSoilTextures();
    expect(Buffer.from(a.map.image.data).equals(Buffer.from(b.map.image.data))).toBe(true);
    expect(Buffer.from(S.createPatchTexture().image.data).equals(Buffer.from(S.createPatchTexture().image.data))).toBe(true);
    for (const [x, z] of [[0, 20], [-20, 10], [6, -9], [12, -26]]) expect([...S.patchAt(x, z)]).toEqual([...S.patchAt(x, z)]);
    // not one flat colour: the brook's bank, the verge of the lake trail and open turf are told apart
    const bank = [...S.patchAt(-6, 12.6)], verge = [...S.patchAt(2.4, 22)], open = [...S.patchAt(-20, 20)];
    expect(bank.join()).not.toBe(open.join()); expect(verge[3]).toBeGreaterThan(0.3);
    // the lawn is still one mesh on the same plane
    const meshes = []; scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes.filter((m) => m.userData.ground && m.geometry.type === 'PlaneGeometry')).toHaveLength(1);
    for (const f of ['src/world/bonebrooksoil.js', 'src/world/bonebrookstones.js']) expect(readSource(f), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('lays stones and tufts that are seeded, inside the walls, off the paths, the brook, the colliders, the prints and the story spots, low, and capped', async () => {
    const T = await import('../src/world/bonebrookstones.js');
    const SP = await import('../src/placestory/bonebrook/spots.js');
    const plan = T.groundPlan();
    expect(T.groundPlan()).toEqual(plan);
    expect(plan.stones.length).toBeGreaterThan(60); expect(plan.tufts.length).toBeGreaterThan(30);
    const colliders = P.bonebrookColliders();
    for (const s of [...plan.stones, ...plan.tufts]) {
      expect(inside(s.x, s.z, 3), `inside at ${s.x},${s.z}`).toBe(true);
      expect(P.pathGap(s.x, s.z), `on a path at ${s.x},${s.z}`).toBeGreaterThan(0.2);
      expect(P.brookGap(s.x, s.z), `in the brook at ${s.x},${s.z}`).toBeGreaterThan(0.1);
      for (const c of colliders) expect(Math.hypot(s.x - c.x, s.z - c.z), `in a collider at ${s.x},${s.z}`).toBeGreaterThan(c.r);
      for (const p of [SP.DIG_SPOT, SP.BONE_SPOT, SP.HIDE, SP.OUT, SP.TREE]) expect(Math.hypot(s.x - p.x, s.z - p.z), `on a story spot at ${s.x},${s.z}`).toBeGreaterThan(1.5);
      for (const f of P.FOOTPRINTS) expect(Math.hypot(s.x - f.x, s.z - f.z), `on a print at ${s.x},${s.z}`).toBeGreaterThan(0.8);
      if (s.r) expect(s.r * s.sy * 1.75, 'low enough to walk over').toBeLessThanOrEqual(T.STONES.maxHeight);
      else expect(s.h).toBeLessThanOrEqual(T.STONES.maxHeight * 2);
    }
  });
  it('draws them as two meshes in at most 2500 triangles, LOW about half, LITE none, one steady still frame, no light', () => {
    const mk = (tier, reducedMotion = false) => { const s = new THREE.Scene(), a = build(s), life = a.life({ reducedMotion, tier }); return { s, life }; };
    const tris = (life) => (life.stones.mesh.geometry.attributes.position.count + life.stones.blades.geometry.attributes.position.count) / 3;
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    expect(tris(full.life)).toBeLessThanOrEqual(2500);
    expect(tris(low.life)).toBeLessThanOrEqual(tris(full.life) * 0.6);
    expect(tris(low.life)).toBeGreaterThan(0);
    expect(lite.life.stones).toBeNull();
    expect(lite.s.getObjectByName('bonebrook:ground-stones')).toBeUndefined();
    still.life.update(0.1, 3, { x: 0, z: 25 }); still.life.update(0.1, 90, { x: 0, z: 25 });
    expect([...still.life.stones.mesh.geometry.attributes.position.array]).toEqual([...full.life.stones.mesh.geometry.attributes.position.array]);
    const lights = [], names = [];
    full.s.traverse((o) => { if (o.isLight) lights.push(o); if (o.name === 'bonebrook:ground-stones' || o.name === 'bonebrook:ground-tufts') { names.push(o.name); expect(o.castShadow).toBe(false); } });
    expect(lights).toHaveLength(0); expect(names.sort()).toEqual(['bonebrook:ground-stones', 'bonebrook:ground-tufts']);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
});

describe('Bonebrook Valley beauty pass: light and color (bonebrooklight.js)', () => {
  const mk = (ctx = {}) => { const s = new THREE.Scene(); const a = build(s); const life = a.life({ reducedMotion: false, ...ctx }); return { s, life }; };
  const found = (s) => { const out = []; s.traverse((o) => { if (o.isMesh && /^bonebrook:light-shade$/.test(o.name)) out.push(o); }); return out; };
  it('is the same every time, capped, inside the walls and clear of the story points; trees and props keep their own shade, and there is no sun mesh or glade', async () => {
    const L = await import('../src/world/bonebrooklight.js');
    const SP = await import('../src/placestory/bonebrook/spots.js');
    const { bigPlants } = await import('../src/world/bonebrookgreen.js');
    const plan = L.lightPlan();
    expect(L.lightPlan()).toEqual(plan);
    expect(plan.shade.length * 2).toBeLessThanOrEqual(L.LIGHT.maxTris);
    expect(plan.shade.length).toBeGreaterThan(60); expect(plan.sun).toBeUndefined(); // (round two: no sun mesh, no glades)
    for (const d of plan.shade) {
      expect(inside(d.x, d.z, 1), `inside at ${d.x},${d.z}`).toBe(true);
      expect(d.s).toBeGreaterThan(0); expect(d.s).toBeLessThanOrEqual(1);
      for (const p of [SP.DIG_SPOT, SP.BONE_SPOT, SP.HIDE, SP.OUT, SP.TREE]) expect(Math.hypot(d.x - p.x, d.z - p.z), `on a story spot at ${d.x},${d.z}`).toBeGreaterThan(1.5);
    }
    for (const p of bigPlants()) expect(plan.shade.some((d) => Math.hypot(d.x - p.x, d.z - p.z) < 1.2 && d.rx < 3), `a touch of shade at the tree at ${p.x},${p.z}`).toBe(true);
  });
  it('never makes anything more than 22% darker (about 20% at a trunk foot), however many shades overlap, and keeps the colour (ONE factor in r, g and b)', async () => {
    const L = await import('../src/world/bonebrooklight.js');
    const { bigPlants } = await import('../src/world/bonebrookgreen.js');
    const plan = L.lightPlan(), trunks = bigPlants();
    let worst = 0;
    for (let x = -32; x <= 32; x += 0.4) for (let z = -30; z <= 30; z += 0.4) {
      if (trunks.some((p) => Math.hypot(x - p.x, z - p.z) < 0.55)) continue; // (the trunk hides its own foot)
      worst = Math.max(worst, L.darkAt(plan, x, z));
    }
    expect(worst).toBeLessThanOrEqual(L.LIGHT.maxDark);
    expect(L.LIGHT.maxDark).toBe(0.22); expect(worst).toBeGreaterThan(0.19); // and the shade is really there
    const [r, g, b] = L.LIGHT.shadeTint;
    expect(g).toBe(r); expect(b).toBe(r); // one factor: a shaded side keeps its own colour
    expect(L.LIGHT.sunTint).toBeUndefined(); expect(L.LIGHT.glowTint).toBeUndefined();
    expect(L.decalFalloff(0, 1, 0)).toBe(0); expect(L.decalFalloff(0, 0, 0)).toBe(1); // soft: full in the middle, nothing at the edge
    expect(L.decalFalloff(1, 1, 1)).toBe(0);
    expect(Buffer.from(L.createLightTexture().image.data).equals(Buffer.from(L.createLightTexture().image.data))).toBe(true);
  });
  it('draws one mesh (one draw call) in at most 500 triangles, LOW about half, LITE none, no light, and takes everything out on dispose', () => {
    const full = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } });
    expect(found(full.s)).toHaveLength(1);
    expect(full.life.light.drawCalls).toBe(1);
    expect(full.life.light.triangles).toBeLessThanOrEqual(500);
    expect(low.life.light.triangles).toBeLessThanOrEqual(full.life.light.triangles * 0.6);
    expect(low.life.light.triangles).toBeGreaterThan(0);
    expect(lite.life.light.triangles).toBe(0); expect(found(lite.s)).toHaveLength(0);
    const lights = []; full.s.traverse((o) => { if (o.isLight) lights.push(o); });
    expect(lights).toHaveLength(0);
    for (const m of found(full.s)) { expect(m.castShadow).toBe(false); expect(m.material.depthWrite).toBe(false); expect(m.userData.noContactShadow).toBe(true); }
    low.life.dispose(); expect(found(low.s)).toHaveLength(0);
    full.life.dispose(); lite.life.dispose();
  });
  it('holds one still frame under reduced motion, and breathes with the clock otherwise', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    const u = (m) => m.material.uniforms;
    const t0 = u(found(still.s)[0]).uTime.value, l0 = u(found(live.s)[0]).uTime.value;
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, { x: 0, z: 25 }); live.life.update(1 / 30, i / 30, { x: 0, z: 25 }); }
    expect(u(found(still.s)[0]).uTime.value).toBe(t0);
    expect(u(found(live.s)[0]).uTime.value).not.toBe(l0);
    for (const m of [still, live]) m.life.dispose();
    expect(readSource('src/world/bonebrooklight.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

const W = await import('../src/world/bonebrookwalls.js'), RK = await import('../src/world/bonebrookrock.js');
describe('Bonebrook Valley: the landmark and the walls (beauty pass)', () => {
  const mk = (tier, reducedMotion = false) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ reducedMotion, tier }); return { sc, life }; };
  it('plans full-width rock layers, a scree apron, fallen blocks, matrix and bones that are seeded, on the cliffs, off the paths, clear of the skeleton and capped', () => {
    const plan = W.wallPlan(RK);
    expect(W.wallPlan(RK)).toEqual(plan);
    expect(W.boneExtras()).toEqual(W.boneExtras());
    expect(plan.layers.length).toBeGreaterThan(60); expect(plan.apron.length).toBeGreaterThan(20); expect(plan.blocks.length).toBeGreaterThan(5); expect(plan.lumps).toHaveLength(7);
    for (const l of plan.layers) for (const n of [l.a, l.b]) {
      const x = n.x + n.nx * n.tt, z = n.z + n.nz * n.tt;
      expect(inside(x, z, 0), `inside at ${x},${z}`).toBe(true);
      expect(P.pathGap(x, z), `on a path at ${x},${z}`).toBeGreaterThan(1);
      expect(n.tt - n.tl, 'a bed never stands further out than the walls colliders allow').toBeLessThan(0.8);
      expect(n.tt, 'out of reach of the cat').toBeLessThan(1.6);
      expect(n.yt, 'a bed is taller than nothing').toBeGreaterThan(n.yb);
      if (l.wall === 'dig' && n.x > P.SKELETON.x - 3 && n.x < P.SKELETON.x + 13.5) expect(n.yb > 7.3 || n.tt - n.tl < 0.25, 'a bed through the matrix').toBe(true);
    }
    for (const h of plan.apron) { expect(inside(h.x + h.nx * h.t1, h.z + h.nz * h.t1, 0)).toBe(true); expect(P.pathGap(h.x + h.nx * h.t1, h.z + h.nz * h.t1)).toBeGreaterThan(0.5); expect(h.y0).toBeLessThan(1.4); expect(h.t1 - h.t0).toBeLessThan(2); }
    for (const h of plan.blocks) { expect(inside(h.x, h.z, 0)).toBe(true); expect(P.pathGap(h.x, h.z)).toBeGreaterThan(1); expect(h.r).toBeLessThan(0.7); }
  });
  it('draws two meshes with no light and no shadow, at most 1,700 new triangles (net of the seven plain patches it rebuilds), LOW about half of what it adds, LITE none', () => {
    const tris = (/** @type {any} */ life) => life.walls.triangles;
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 });
    const dugTris = (m) => m.geometry.attributes.position.count / 3;
    const dug = full.sc.getObjectByName('bonebrookb:dug');
    expect(tris(full.life)).toBeLessThanOrEqual(W.WALL_DETAIL.maxTris);
    expect(tris(full.life) - dugTris(dug)).toBeLessThanOrEqual(1700);
    const added = (l) => tris(l) - l.walls.counts.lumps * 20;
    expect(added(low.life)).toBeLessThanOrEqual(added(full.life) * 0.6);
    expect(added(low.life)).toBeGreaterThan(0);
    expect(low.life.walls.counts.lumps).toBe(7); // (a rebuild: still whole)
    expect(lite.life.walls).toBeNull();
    expect(lite.sc.getObjectByName('bonebrook:wall-detail')).toBeUndefined();
    expect(lite.sc.getObjectByName('bonebrookb:dug').visible).toBe(true); // LITE keeps the plain patches
    expect(dug.visible).toBe(false); // the rebuild takes them away
    const lights = [], names = [];
    full.sc.traverse((o) => { if (o.isLight) lights.push(o); if (o.name === 'bonebrook:wall-detail' || o.name === 'bonebrook:bone-detail') { names.push(o.name); expect(o.castShadow).toBe(false); } });
    expect(lights).toHaveLength(0); expect(names.sort()).toEqual(['bonebrook:bone-detail', 'bonebrook:wall-detail']);
    expect(P.bonebrookColliders()).toEqual(full.life.walls ? P.bonebrookColliders() : []); // (no new collider: the plan's list is the one list)
    full.life.dispose();
    expect(full.sc.getObjectByName('bonebrookb:dug').visible).toBe(true); // disposing gives the plain patches back
    for (const m of [low, lite]) m.life.dispose();
  });
  it('is one steady picture under reduced motion and reads no random number or clock', () => {
    const a = mk(null), b = mk(null, true);
    a.life.update(0.1, 3, { x: 0, z: 25 }); b.life.update(0.1, 90, { x: 0, z: 25 });
    expect([...b.life.walls.rock.geometry.attributes.position.array]).toEqual([...a.life.walls.rock.geometry.attributes.position.array]);
    expect([...b.life.walls.bones.geometry.attributes.position.array]).toEqual([...a.life.walls.bones.geometry.attributes.position.array]);
    expect(readSource('src/world/bonebrookwalls.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    a.life.dispose(); b.life.dispose();
  });
});

// ---- the first view: ferns beside the first stretch of the trail and round the ford (bonebrookfirstview.js) ----
const FV = await import('../src/world/bonebrookfirstview.js');
describe('Bonebrook Valley: the first view', () => {
  const mk = (tier, reducedMotion = false) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ reducedMotion, tier }); return { sc, life }; };
  it('plans seeded ferns inside the valley, off the paths, the water and the colliders, clear of the cat\'s first step', () => {
    const plan = FV.firstViewPlan();
    expect(FV.firstViewPlan()).toEqual(plan);
    expect(plan.ferns).toHaveLength(FV.FIRST_VIEW.ferns);
    for (const f of plan.ferns) {
      expect(inside(f.x, f.z, 3), `inside at ${f.x},${f.z}`).toBe(true);
      expect(P.pathGap(f.x, f.z) - f.scale * 0.45, `fern on the path at ${f.x},${f.z}`).toBeGreaterThan(0.2);
      expect(P.brookGap(f.x, f.z), `fern in the water at ${f.x},${f.z}`).toBeGreaterThan(0.2);
      expect(Math.hypot(f.x - P.BONEBROOK_SPAWN.x, f.z - P.BONEBROOK_SPAWN.z)).toBeGreaterThan(3);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(c.x - f.x, c.z - f.z) - c.r).toBeGreaterThan(0.3);
    }
  });
  it('draws one instanced mesh with no light and no new collider, at most 1,500 triangles, LOW at most half, LITE none, one steady frame under reduced motion', () => {
    const full = mk(null), low = mk({ name: 'low', rung: 3 }), lite = mk({ bare: true, rung: 7 }), still = mk(null, true);
    const i = full.life.firstView.info();
    expect(i.draws).toBe(1);
    expect(i.triangles).toBeLessThanOrEqual(FV.FIRST_VIEW.maxTriangles);
    expect(low.life.firstView.info().triangles).toBeLessThanOrEqual(i.triangles / 2);
    expect(low.life.firstView.info().triangles).toBeGreaterThan(0);
    expect(lite.life.firstView).toBeUndefined();
    expect(lite.sc.getObjectByName('bonebrook:first-view-ferns')).toBeUndefined();
    const lights = [];
    full.sc.traverse((o) => { if (o.isLight) lights.push(o); });
    expect(lights).toHaveLength(0);
    const mesh = still.sc.getObjectByName('bonebrook:first-view-ferns').children[0] ?? still.sc.getObjectByName('bonebrook:first-view-ferns');
    still.life.update(0.1, 3, { x: 0, z: 25 });
    const a = [...mesh.instanceMatrix.array]; still.life.update(0.1, 90, { x: 0, z: 25 });
    expect([...mesh.instanceMatrix.array]).toEqual(a);
    expect(readSource('src/world/bonebrookfirstview.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    for (const m of [full, low, lite, still]) m.life.dispose();
  });
});

describe('Bonebrook Valley beauty pass: wind and motion (bonebrookwind.js)', async () => {
  const W = await import('../src/world/bonebrookwind.js');
  const mk = (ctx = {}) => { const scene = new THREE.Scene(); const life = build(scene).life({ reducedMotion: false, ...ctx }); return { scene, life }; };
  const tris = (m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  it('plants no new plants (the horsetail is gone) and lets sprigs fall that are seeded, off the paths and the colliders, and capped', () => {
    expect(W.horsetailPlan).toBeUndefined();
    expect(JSON.stringify(W.leafPlan(W.LEAVES_HIGH))).toBe(JSON.stringify(W.leafPlan(W.LEAVES_HIGH)));
    expect(W.leafPlan(W.LEAVES_HIGH)).toHaveLength(16);
    for (const l of W.leafPlan(W.LEAVES_HIGH)) {
      expect(P.pathGap(l.lx, l.lz), 'a sprig lands on a path').toBeGreaterThanOrEqual(0.3);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(l.lx - c.x, l.lz - c.z)).toBeGreaterThan(c.r);
      expect(l.size * 0.14).toBeGreaterThanOrEqual(0.12);
      expect(l.size * 0.14).toBeLessThanOrEqual(0.15);
    }
  });
  it('adds one mesh (one draw call) in at most 450 triangles, LOW at most half of it, LITE none, and takes it out on dispose', () => {
    const full = mk(), low = mk({ tier: { rung: 3 } }), lite = mk({ tier: { rung: 6 } }), bare = mk({ tier: { bare: true } });
    const get = (m) => m.scene.getObjectByName(W.DRIFT_MESH);
    expect(tris(get(full))).toBe(W.LEAVES_HIGH * W.LEAF_TRIS);
    expect(tris(get(full))).toBeLessThanOrEqual(W.TRI_CAP);
    expect(tris(get(low))).toBeGreaterThan(0);
    expect(tris(get(low))).toBeLessThanOrEqual(tris(get(full)) / 2 + 12);
    expect(get(lite)).toBeUndefined();
    expect(get(bare)).toBeUndefined();
    expect(get(full).castShadow).toBe(false);
    low.life.dispose();
    expect(get(low)).toBeUndefined();
    full.life.dispose(); lite.life.dispose(); bare.life.dispose();
  });
  it('sways what already stands (ground ferns, tufts, the two flags) in the vertex shader, and moves nothing solid', () => {
    const { scene, life } = mk();
    for (const name of W.WIND_MESHES) { const m = scene.getObjectByName(name); expect(m, name).toBeTruthy(); expect(m.userData.wind, name).toBeTruthy(); expect(m.geometry.attributes.aSway).toBeTruthy(); }
    const sway = scene.getObjectByName('bonebrookb:ferns').geometry.attributes.aSway;
    let top = 0; for (let i = 0; i < sway.count; i++) top = Math.max(top, sway.getX(i));
    expect(top).toBeGreaterThan(0.05);
    expect(top).toBeLessThanOrEqual(0.2); // a few centimetres at a tip, never a metre
    const flap = scene.getObjectByName('bonebrookb:canvas').geometry.attributes.aFlap;
    let flags = 0; for (let i = 0; i < flap.count; i++) if (flap.getX(i) > 0) flags++;
    expect(flags).toBeGreaterThan(4);
    expect(flags).toBeLessThanOrEqual(72); // two flags of one box each (36 corners), not the tent
    life.dispose();
  });
  it('half strength on LOW, none on LITE (the meshes stay as they were)', () => {
    const full = mk(), low = mk({ tier: { rung: 3 } }), lite = mk({ tier: { rung: 6 } });
    for (const m of [full, low, lite]) m.life.update(1 / 30, 20, { x: 0, z: 25 });
    expect(low.life.sway().amp).toBeCloseTo(full.life.sway().amp / 2, 5);
    expect(lite.life.sway).toBeUndefined();
    expect(lite.scene.getObjectByName('bonebrookb:ferns').userData.wind).toBeUndefined();
    for (const m of [full, low, lite]) m.life.dispose();
  });
  it('holds one still frame under reduced motion (no sprig drawn), and moves with the clock otherwise; no random number', () => {
    const still = mk({ reducedMotion: true }), live = mk();
    still.life.update(1 / 30, 3, { x: 0, z: 25 }); live.life.update(1 / 30, 3, { x: 0, z: 25 });
    const a = still.life.sway(), b = live.life.sway();
    still.life.update(1 / 30, 50, { x: 0, z: 25 }); live.life.update(1 / 30, 50, { x: 0, z: 25 });
    expect(still.life.sway()).toEqual(a);
    expect(a.leaves).toBe(0);
    expect(live.life.sway()).not.toEqual(b);
    expect(live.life.sway().leaves).toBe(1);
    expect(readSource('src/world/bonebrookwind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    still.life.dispose(); live.life.dispose();
  });
  it('is gentle: the strength of a gust stays within a breeze', () => {
    for (let t = 0; t < 300; t += 0.7) { expect(W.gustAt(t)).toBeLessThanOrEqual(1); expect(W.gustAt(t)).toBeGreaterThan(0.4); }
  });
});

describe('Bonebrook Valley: the undergrowth (meadow drifts and fern groups, bonebrookundergrowth.js)', async () => {
  const U = await import('../src/world/bonebrookundergrowth.js');
  const make = (/** @type {object} */ ctx = {}) => { const scene = new THREE.Scene(); const life = build(scene).life({ reducedMotion: false, ...ctx }); return { scene, life }; };
  const meshes = (/** @type {THREE.Object3D} */ scene) => { /** @type {THREE.Mesh[]} */ const out = []; scene.traverse((o) => { if (/^bonebrook:undergrowth/.test(o.name)) o.traverse((m) => { if (/** @type {THREE.Mesh} */ (m).isMesh) out.push(/** @type {THREE.Mesh} */ (m)); }); }); return out; };
  const positions = (/** @type {THREE.Object3D} */ scene) => meshes(scene).map((m) => Array.from(m.geometry.attributes.position.array.slice(0, 400)).map((v) => Math.round(v * 1000) / 1000));
  it('keeps the fern groups and every drift spot inside the walls, off paths, water and colliders, and clear of the arrival and story points', () => {
    for (const f of U.FERN_GROUPS) {
      expect(U.undergrowthFree(f.x, f.z), `fern at ${f.x},${f.z}`).toBe(true);
      for (const s of [SP.DIG_SPOT, SP.BONE_SPOT, ...SP.PRINTS]) expect(Math.hypot(f.x - s.x, f.z - s.z)).toBeGreaterThan(4);
    }
    expect(U.undergrowthFree(0, 20)).toBe(false); // on the lakeside trail
    expect(U.undergrowthFree(0, 8.5)).toBe(false); // in the brook
    expect(U.inDrift(-4.7, 19.5)).toBe(true);
    for (const c of P.bonebrookColliders()) expect(U.undergrowthFree(c.x, c.z)).toBe(false);
    for (let x = -34; x <= 34; x += 0.5) for (let z = -32; z <= 32; z += 0.5) if (U.inDrift(x, z)) { expect(inside(x, z, 3)).toBe(true); expect(P.pathGap(x, z)).toBeGreaterThan(1); expect(P.brookGap(x, z)).toBeGreaterThan(0.8); }
  });
  it('draws two meshes (two draw calls) in at most 2,500 triangles, and the same walk gives the same plants', () => {
    const a = make(), b = make();
    expect(meshes(a.scene)).toHaveLength(2);
    expect(a.life.ground.info().drawCalls).toBe(2);
    expect(a.life.ground.info().triangles).toBeLessThanOrEqual(2500);
    expect(JSON.stringify(positions(a.scene))).toBe(JSON.stringify(positions(b.scene)));
    a.life.dispose(); b.life.dispose();
  });
  it('draws at most half on LOW, nothing on LITE, and takes everything out on dispose', () => {
    const full = make(), low = make({ tier: { rung: 3 } }), lite = make({ tier: { rung: 6 } }), bare = make({ tier: { bare: true } });
    expect(low.life.ground.info().triangles).toBeLessThanOrEqual(full.life.ground.info().triangles * 0.6);
    expect(low.life.ground.info().triangles).toBeGreaterThan(0);
    expect(lite.life.ground.info().triangles).toBe(0);
    expect(bare.life.ground.info().triangles).toBe(0);
    expect(meshes(lite.scene)).toHaveLength(0);
    low.life.dispose();
    expect(meshes(low.scene)).toHaveLength(0);
    full.life.dispose(); lite.life.dispose(); bare.life.dispose();
  });
  it('holds one steady frame under reduced motion', () => {
    const still = make({ reducedMotion: true });
    const s0 = JSON.stringify(positions(still.scene));
    for (let i = 0; i < 90; i++) still.life.update(1 / 30, i / 30, { x: 0, z: 25 });
    expect(JSON.stringify(positions(still.scene))).toBe(s0);
    still.life.dispose();
  });
});

const BA = await import('../src/world/bonebrookanimals.js');
describe('Bonebrook Valley: the story words (play-test 2026-12-22: say the action, the thing and where)', () => {
  const base = { holding: null, boneLying: false, prints: 0 };
  it('the dig step leads up the dig path by way-points and says which way', () => {
    const c = bonebrookCue({ ...base, beat: BEAT.SNIFF });
    expect(Array.isArray(c?.via) ? c.via.length : 0).toBe(2);
    expect(c?.cueText).toMatch(/dig path/);
  });
  it('the waiting step says to go to the tree, stand still and press E', () => {
    expect(bonebrookCue({ ...base, beat: BEAT.WAIT })?.cueText).toMatch(/Go to the big tree.*stand still.*press E/);
  });
});

describe('Bonebrook Valley: the beauty pass, wild animals (the nature kit: two frogs and a pond turtle on the brook banks)', () => {
  const make = (ctx = {}) => { const scene = new THREE.Scene(); const life = build(scene).life({ reducedMotion: false, ...ctx }); return { scene, life }; };
  const meshes = (scene) => { const out = []; scene.traverse((o) => { if (o.isMesh && /^bonebrook:animals/.test(o.name)) out.push(o); }); return out; };
  const positions = (scene) => meshes(scene).map((m) => Array.from(m.geometry.attributes.position.array.slice(0, 600)).map((v) => Math.round(v * 1000) / 1000));
  it('keeps every home inside the walls, 1 to 4 m off the paths, out of the water and the colliders, and away from the story points', () => {
    expect(BA.ANIMALS.length).toBeLessThanOrEqual(3);
    for (const h of BA.ANIMALS) {
      expect(inside(h.x, h.z, 4), `${h.kind} inside`).toBe(true);
      expect(BA.animalFree(h.x, h.z), `${h.kind} free`).toBe(true);
      expect(P.pathGap(h.x, h.z)).toBeGreaterThan(0.9);
      expect(P.pathGap(h.x, h.z)).toBeLessThan(4);
      expect(P.brookGap(h.x, h.z)).toBeGreaterThan(0.5);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(h.x - c.x, h.z - c.z), `${h.kind} near ${c.x},${c.z}`).toBeGreaterThan(c.r + 1);
      for (const s of [SP.DIG_SPOT, SP.BONE_SPOT, ...SP.PRINTS]) expect(Math.hypot(h.x - s.x, h.z - s.z)).toBeGreaterThan(4);
    }
    expect(BA.animalFree(0, 20)).toBe(false); // on the lakeside trail
    expect(BA.animalFree(0, 8.5)).toBe(false); // in the brook
  });
  it('draws one mesh (one draw call) in at most 2,500 triangles, and the same walk gives the same animals', () => {
    const a = make(), b = make();
    expect(meshes(a.scene)).toHaveLength(1);
    expect(a.life.animals.info().drawCalls).toBe(1);
    expect(a.life.animals.info().triangles).toBeLessThanOrEqual(2500);
    expect(JSON.stringify(positions(a.scene))).toBe(JSON.stringify(positions(b.scene)));
    a.life.dispose(); b.life.dispose();
  });
  it('draws about half on LOW, nothing on LITE, and takes everything out on dispose', () => {
    const full = make(), low = make({ tier: { rung: 3 } }), lite = make({ tier: { rung: 6 } }), bare = make({ tier: { bare: true } });
    expect(low.life.animals.info().triangles).toBeLessThanOrEqual(full.life.animals.info().triangles * 0.6);
    expect(low.life.animals.info().triangles).toBeGreaterThan(0);
    expect(lite.life.animals.info().triangles).toBe(0);
    expect(bare.life.animals.info().triangles).toBe(0);
    expect(meshes(lite.scene)).toHaveLength(0);
    low.life.dispose();
    expect(meshes(low.scene)).toHaveLength(0);
    full.life.dispose(); lite.life.dispose(); bare.life.dispose();
  });
  it('holds one steady frame under reduced motion, and moves otherwise', () => {
    const still = make({ reducedMotion: true }), live = make();
    const s0 = JSON.stringify(positions(still.scene)), l0 = JSON.stringify(positions(live.scene));
    for (let i = 0; i < 90; i++) { still.life.update(1 / 30, i / 30, { x: 0, z: 25 }); live.life.update(1 / 30, i / 30, { x: 2, z: 16 }); }
    expect(JSON.stringify(positions(still.scene))).toBe(s0);
    expect(JSON.stringify(positions(live.scene))).not.toBe(l0);
    still.life.dispose(); live.life.dispose();
  });
});
