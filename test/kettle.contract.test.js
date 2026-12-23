// The Geyser Basin contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 2 (the life): the life is built from the life plan's spots, moves as a pure function of one clock, holds still under reduced motion, rings only existing sounds.
// Slice 1 (the place): the build uses the plan's numbers; every free point is reachable from the spawn; the pools and the geyser are walled; nothing stands on a board.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/kettleplan.js';
import { build } from '../src/world/kettle.js';
import { ST } from '../src/world/kettlestages.js';
import { loadKettleStages } from '../src/world/kettlestages.js';
import { devWorldShortcut } from '../src/devworlds.js';
import * as THREE from 'three';
import { readSource } from './helpers/readsrc.js';
import * as LP from '../src/world/geyserbasinlifeplan.js';
import * as Q from '../src/world/kettlelifepose.js';
import { clusterColliders } from '../src/world/lively/plan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/kettle.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.KETTLE_BOUNDS;
const S = P.KETTLE_SPAWN;
const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const cs = P.kettleColliders();
const hit = (/** @type {number} */ x, /** @type {number} */ z, pad = CAT_R) => cs.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const STEP = 0.25;
const flood = (() => {
  const seen = new Set(), q = [[Math.round(S.x / STEP), Math.round(S.z / STEP)]];
  while (q.length) { const [i, j] = /** @type {number[]} */ (q.pop()), key = i + ',' + j; if (seen.has(key) || !inside(i * STEP, j * STEP) || hit(i * STEP, j * STEP)) continue; seen.add(key); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  return seen;
})();
const reached = (/** @type {number} */ x, /** @type {number} */ z, d = 0.5) => { for (let a = -d; a <= d; a += STEP) for (let c = -d; c <= d; c += STEP) if (flood.has(Math.round((x + a) / STEP) + ',' + Math.round((z + c) / STEP))) return true; return false; };

describe('Geyser Basin: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.KETTLE_NAME).toBe('Geyser Basin');
    expect(inside(S.x, S.z)).toBe(true);
  });
});

describe('Geyser Basin: the layout (slice 1)', () => {
  it('is reached only by ?kettle=1: no switch, no shortcut', () => {
    expect(devWorldShortcut()).not.toBe('kettle');
    /** @type {any} */ (globalThis).location = { search: '?kettle=1' };
    try { expect(devWorldShortcut()).toBe('kettle'); } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('builds a bare walkable place from the plan: its bounds, spawn, points, colliders, no life', async () => {
    await loadKettleStages();
    const scene = new (await import('three')).Scene();
    const w = build(scene);
    expect(w.bounds).toEqual(B);
    expect(w.spawn).toEqual(S);
    expect(w.pois).toEqual(P.KETTLE_POIS.map((p) => ({ ...p })));
    expect(w.colliders.length).toBe(cs.length + clusterColliders(LIVELY).length + LIVELY.stacks.length); // the plan's own, then the lively plan's small things and stacks
    expect(w.waters).toEqual([]);
    expect(w.collectibles.length).toBeGreaterThan(0); // the lively plan's finds
    expect(w.critterSpawns).toHaveLength(LIVELY.animals.length);
    expect(ST.b).toBeTruthy();
    expect(scene.children.length).toBeGreaterThan(2);
  });
  it('reaches every free point of interest from the spawn on foot (the hut by its door)', () => {
    expect(flood.size).toBeGreaterThan(4000);
    for (const p of P.KETTLE_POIS) {
      if (P.inWater(p.x, p.z) && !P.onPath(p.x, p.z)) continue;
      const c = hit(p.x, p.z, 0);
      expect(reached(p.x, p.z, c ? c.r + CAT_R + 2 : 0.5), `${p.x},${p.z}`).toBe(true);
    }
  });
  it('reaches the deck, the geyser spot and the far end of the shelf by boards from the spawn', () => {
    for (const [x, z] of [[28, -26], [28, -2], [-20.5, 18], [17.5, -26], [-6, -10], [-38, 34.5]]) expect(reached(x, z), `${x},${z}`).toBe(true);
  });
  it('never lets her stand in a pool, on the geyser or in the mud, even through the shelf gap', () => {
    const wet = (/** @type {number} */ x, /** @type {number} */ z) => {
      const R = P.POOLS[0];
      if (((x - R.x) / ((R.w ?? 0) / 2)) ** 2 + ((z - R.z) / ((R.d ?? 0) / 2)) ** 2 < 1) return !P.onPath(x, z) || x < -18.5; // the rainbow pool: only the ledge is walkable
      if (P.POOLS.slice(1).some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) return true;
      return Math.hypot(x - P.GEYSER.x, z - P.GEYSER.z) < P.GEYSER.fenceR - 0.5;
    };
    const ledge = (/** @type {number} */ x, /** @type {number} */ z) => x >= P.SHELF.x - 2 && x <= P.SHELF.x + 2 && Math.abs(z - P.SHELF.z) <= 1;
    for (const key of flood) { const [i, j] = key.split(',').map(Number); const x = i * STEP, z = j * STEP; if (wet(x, z) && !ledge(x, z)) throw new Error(`reached water at ${x},${z}`); }
  });
  it('lets her stand on the warm shelf and on all three paw plates', () => {
    for (const [x, z] of [...P.PLATES, [P.SHELF.x, P.SHELF.z]]) expect(flood.has(Math.round(x / STEP) + ',' + Math.round(z / STEP)), `${x},${z}`).toBe(true);
  });
  it('stands nothing solid on a board: no post, vent, ledge or shrub is more than 0.12 m inside a path', () => {
    for (const c of cs) expect(P.pathGap(c.x, c.z), JSON.stringify(c)).toBeGreaterThanOrEqual(-0.12);
  });
  it('leaves the boardwalks wide enough to walk: 0.7 m free at every metre of every segment', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az));
      for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; expect(reached(x, z, 1), `${x},${z}`).toBe(true); } // the doorstep's end is 1 m from the hut's circle
    }
  });
  it('keeps the rail posts close enough to be a wall (0.9 m apart at most) round every pool', () => {
    const ps = P.rails();
    for (const p of P.POOLS.slice(1)) {
      const ring = ps.filter(([x, z]) => Math.abs(Math.hypot(x - p.x, z - p.z) - (p.r + 0.9)) < 0.05);
      expect(ring.length, p.colour).toBeGreaterThanOrEqual(Math.floor((2 * Math.PI * (p.r + 0.9)) / 0.9) - 1);
    }
  });
  it('keeps the scatters clear of the boards and the pools', () => {
    for (const c of [...P.crustLedges(), ...P.dryShrubs()]) { expect(P.pathGap(c.x, c.z)).toBeGreaterThan(0.8); expect(P.inWater(c.x, c.z)).toBe(false); }
  });
});

describe('Geyser Basin: the life (slice 2)', () => {
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const lifeOf = async (/** @type {Record<string, unknown>} */ ctx = {}) => { await loadKettleStages(); const s = new THREE.Scene(); return { s, life: /** @type {any} */ (build(s)).life(ctx) }; };
  const everyone = () => [...LP.BASIN_CATS.flatMap((c) => [c.spot, ...c.route]), LP.RANGER_HUT_SPOT, LP.RANGER_DECK_SPOT, ...LP.RAVENS, ...LP.SMALL_BIRDS, ...LP.GROUND_BIRDS, ...LP.SOUND_SPOTS];
  it('keeps the life plan inside the bounds, off every solid thing, reachable on foot, with the counts the spec names', () => {
    expect(LP.LIFE_COUNTS).toEqual({ basinCats: 2, rangers: 2, ravens: 2, smallBirds: 2, groundBirds: 2 });
    for (const p of everyone()) { expect(inside(p.x, p.z), `${p.x},${p.z}`).toBe(true); expect(P.inWater(p.x, p.z) && !P.onPath(p.x, p.z), `${p.x},${p.z}`).toBe(false); }
    for (const p of [...LP.BASIN_CATS.map((c) => c.spot), LP.RANGER_HUT_SPOT, LP.RANGER_DECK_SPOT, ...LP.SMALL_BIRDS]) expect(reached(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
  });
  it('keeps the plans plain: no clock, no Math.random, no THREE in the pose file, no words in the life files', () => {
    for (const f of ['src/world/kettlelifepose.js', 'src/world/kettlelife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/kettlelifepose.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/kettlelife.js')).not.toMatch(/\.(textContent|innerHTML)|new SpriteMaterial|CanvasTexture/); // nothing is written or labelled: no words
  });
  it('walks a basin cat along her route and back as a pure function of T: same T, same pose; always on or between her route points', () => {
    for (let i = 0; i < 2; i++) {
      const route = Q.catRoute(i), xs = route.map((p) => p.x), zs = route.map((p) => p.z), moved = new Set();
      for (let T = 0; T < 200; T += 1.3) {
        const a = Q.routePose(route, Q.SPEED.cat, T, i, { x: 0, z: 0, yaw: 0, go: false }), b = Q.routePose(route, Q.SPEED.cat, T, i, { x: 9, z: 9, yaw: 9, go: true });
        expect(a).toEqual(b);
        expect(a.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9); expect(a.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
        expect(a.z).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9); expect(a.z).toBeLessThanOrEqual(Math.max(...zs) + 1e-9);
        moved.add(a.x.toFixed(2));
      }
      expect(moved.size).toBeGreaterThan(3);
    }
  });
  it('keeps the small birds on their rail and the ravens on their perch, lifting only a little and settling', () => {
    const o = { x: 0, y: 0, z: 0, yaw: 0 }, r = { y: 0, lift: 0, yaw: 0 };
    for (let T = 0; T < 120; T += 0.7) LP.SMALL_BIRDS.forEach((s, i) => { Q.smallBirdPose(i, T, o); expect(Math.abs(o.x - s.x)).toBeLessThanOrEqual(1.11); expect(o.z).toBe(s.z); expect(o.y).toBeLessThan(0.1); });
    let lifted = false, settled = false;
    for (let T = 0; T < 30; T += 0.1) { Q.ravenPose(0, T, 1, r); expect(r.y).toBeLessThan(Q.RAIL_Y + 0.3); if (r.lift > 0.5) lifted = true; if (r.lift === 0) settled = true; }
    expect(lifted && settled).toBe(true);
    Q.ravenPose(0, 5, 0, r);
    expect(r.y).toBe(Q.RAIL_Y);
  });
  it('notices the cat only within the radius, and gently: nothing is noticed from far away', () => {
    expect(Q.notice(0, 0, at(40, 0), Q.NOTICE.cat)).toBe(0);
    expect(Q.notice(0, 0, at(0, 0), Q.NOTICE.cat)).toBe(1);
    expect(Q.notice(0, 0, undefined, Q.NOTICE.cat)).toBe(0);
  });
  it('rings only existing sounds, at the two sound spots, and only while the cat is near and a beat comes round', async () => {
    const rung = /** @type {string[]} */ ([]);
    const names = ['tick', 'trill', 'chime'];
    const audio = Object.fromEntries(names.map((n) => [n, () => rung.push(n)]));
    expect(readSource('src/audiosounds.js')).toMatch(/\btick\(/);
    expect(readSource('src/audiosounds.js')).toMatch(/\btrill\(/);
    for (const pick of Q.SOUND_OF) if (pick) expect(['tick', 'trill']).toContain(pick[0]);
    const { life } = await lifeOf({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(60, 60)); // far: silence
    expect(rung).toEqual([]);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(LP.SOUND_SPOTS[0].x, LP.SOUND_SPOTS[0].z));
    expect(rung).toContain('tick');
    expect(rung).not.toContain('trill');
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(LP.SOUND_SPOTS[1].x, LP.SOUND_SPOTS[1].z));
    expect(rung).toContain('trill');
    life.dispose();
  });
  it('draws the cast, moves with the clock and holds still under reduced motion (the cat in view or not)', async () => {
    const run = async (/** @type {boolean} */ reducedMotion) => {
      const { life } = await lifeOf({ reducedMotion });
      const pic = () => JSON.stringify({ ...life.state(), frames: 0 });
      const first = pic();
      for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, undefined);
      const out = { first, last: pic(), names: life.group.children.map((c) => c.name) };
      life.dispose();
      return out;
    };
    const live = await run(false), held = await run(true);
    for (const k of ['kettle:cat0', 'kettle:cat1', 'kettle:ranger-hut', 'kettle:ranger-deck', 'kettle:raven0', 'kettle:raven1', 'kettle:small0', 'kettle:small1', 'kettle:ground0', 'kettle:ground1']) expect(live.names, k).toContain(k);
    expect(live.last).not.toBe(live.first);
    expect(held.last).toBe(held.first);
  });
  it('has the rangers turn to the cat within their radius and the ground birds stay put (they never come at her)', async () => {
    const { life } = await lifeOf({});
    life.update(0.1, 0, at(LP.RANGER_HUT_SPOT.x + 3, LP.RANGER_HUT_SPOT.z));
    expect(life.state().noticed['kettle:ranger-hut']).toBe(1);
    expect(life.state().rangers[0].yaw).toBeCloseTo(Math.PI / 2, 1);
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(LP.GROUND_BIRDS[0].x + 1, LP.GROUND_BIRDS[0].z + 1));
    expect(life.state().groundBirds.map((b) => [b.x, b.z])).toEqual(LP.GROUND_BIRDS.map((b) => [b.x, b.z]));
    for (const r of life.state().rangers) expect(Math.hypot(r.x, r.z)).toBeGreaterThan(0);
    life.dispose();
  });
  it('disposes cleanly, twice, and leaves the scene as it found it; the cast is a handful of cheap draws', async () => {
    await loadKettleStages();
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = /** @type {any} */ (a).life({});
    expect(s.children.length).toBe(before + 1);
    let draws = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh) draws++; });
    expect(draws).toBeLessThan(200);
    expect(() => { life.update(0.016, 0, at(0, 20)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('words: no string in the life files names heat or harm (both word sets)', () => {
    const banned = /\b(scary|dark|lost|trapped|hurt|dead|grave|haunted|fight|burn|scald|drown|sting|thirst|hot|boiling|danger|warning|keep out)\b/i;
    for (const f of ['src/world/kettlelifepose.js', 'src/world/kettlelife.js']) for (const m of readSource(f).matchAll(/'([^']{3,})'/g)) expect(m[1], `${f}: ${m[1]}`).not.toMatch(banned);
  });
});

// ---- slice 3: the story (Three Hellos, src/placestory/kettle/) ----------------------------------------------------------------------------------------------------------------------------
describe('Geyser Basin: the story (Three Hellos, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod;
  const rngOf = (/** @type {number} */ seed) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; };
  const free = (/** @type {{ x: number, z: number }} */ q) => !hit(q.x, q.z, 0.1);
  it('loads the story modules', async () => {
    SR = await import('../src/placestory/kettle/beats.js');
    ({ KETTLE_LINES: lines } = await import('../src/placestory/kettle/words.js'));
    ({ start: startStory } = await import('../src/placestory/kettle/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
  });
  /** A stand-in for the story host (nothing it could write to the save is allowed to happen). */
  function storyRig({ reducedMotion = true, seed = 5 } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [], bursts = [];
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const session = { fx: { burst(/** @type {any} */ p, /** @type {number} */ c, /** @type {number} */ n) { bursts.push({ p, c, n }); } } };
    const host = {
      place: 'kettle', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: rngOf(seed), session,
      walk: { audio: { trill() { heard.push('trill'); }, chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: { y: () => 0 },
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {}, addItem: () => true, removeItem: () => {}, holding: () => null,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    return {
      sc, cat, writes, said, heard, bursts, story, frame,
      frames(/** @type {number} */ secs, dt = 0.1) { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at(/** @type {{ x: number, z: number }} */ p) { cat.position.set(p.x, 0, p.z); frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
      /** the whole story, by the player's own steps */
      play() {
        this.at({ x: SR.IVY_AT.x + 1, z: SR.IVY_AT.z - 1 }); this.press();
        for (const s of SR.HELLO_SPOTS) { this.at(s.plate); this.frames(SR.PUFF_S + 0.5); }
        this.at(SR.DECK_AT); this.frames(SR.GEYSER_TOTAL + 1);
        this.at({ x: SR.DECK_RANGER_AT.x - 1, z: SR.DECK_RANGER_AT.z + 1 }); this.press(); this.frames(1);
      },
    };
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('kettle')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('kettle');
    expect(Object.keys(saveMod.cleanPlaceStories({ kettle: { step: 2, flags: 1 } }))).toEqual(['kettle']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/kettle/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/kettle/beats.js')).not.toMatch(/from 'three'/);
    expect(src).not.toMatch(/new THREE\.Points|new Points|createWeatherFx/); // the steam is the walk's own burst: no new Points, no extra draw
  });
  it('keeps every spot on ground she can reach and clear of every collider: Ivy, the plates, the deck, the deck ranger, the map sign', () => {
    const spots = [SR.IVY_AT, SR.DECK_RANGER_AT, SR.SIGN_AT, SR.DECK_AT, ...SR.HELLO_SPOTS.map((s) => s.plate)];
    for (const q of spots) { expect(free(q), `${q.x}, ${q.z} is clear`).toBe(true); expect(reached(q.x, q.z, 1), `${q.x}, ${q.z} is reached`).toBe(true); }
    for (let x = P.DECK.x0 + 1; x <= P.DECK.x1 - 1; x += 1) for (let z = P.DECK.z0 + 1; z <= P.DECK.z1 - 1; z += 1) if (SR.onDeck({ x, z }) && free({ x, z })) expect(reached(x, z, 0.5), `deck ${x}, ${z}`).toBe(true);
    for (const s of SR.HELLO_SPOTS) expect(SR.plateAt(s.plate)).toBe(SR.HELLO_SPOTS.indexOf(s));
    expect(SR.plateAt(SR.IVY_AT)).toBe(-1);
  });
  it('gives the vents beats of 6 to 9 s and the plume a rise, a hang and a settle, as pure functions: the same stream, the same beats', () => {
    for (let seed = 1; seed < 30; seed++) for (const b of SR.ventBeats(rngOf(seed))) { expect(b).toBeGreaterThanOrEqual(6); expect(b).toBeLessThanOrEqual(9); }
    expect(SR.ventBeats(rngOf(7))).toEqual(SR.ventBeats(rngOf(7)));
    expect(new Set(Array.from({ length: 30 }, (_, i) => SR.ventBeats(rngOf(i + 1))[0].toFixed(3))).size).toBeGreaterThan(10); // a different walk, a different timetable
    for (let seed = 1; seed < 30; seed++) expect([...SR.helloOrder(rngOf(seed))].sort()).toEqual([0, 1, 2]);
    expect(SR.plumeAt(0)).toBe(0);
    expect(SR.plumeAt(SR.GEYSER_S.up)).toBeCloseTo(1, 5);
    expect(SR.plumeAt(SR.GEYSER_S.up + SR.GEYSER_S.hang / 2)).toBe(1);
    expect(SR.plumeAt(SR.GEYSER_TOTAL)).toBe(0);
    expect(SR.plumeAt(SR.GEYSER_S.up / 2)).toBeLessThan(SR.plumeAt(SR.GEYSER_S.up * 0.9));
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each press', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(lines['kettle.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.HUT);
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ greeted: true, hellos: 3, geyserDone: true, stamped: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'greeted', 'plate', 'hello1', 'hello2', 'hello3', 'horn', 'deck', 'cheer', 'told'].map((k) => lines[`kettle.story.${k}`])));
    expect(rig.heard).toContain('findChime');
    expect(rig.bursts.length).toBeGreaterThan(10);
    expect(rig.story.cue()).toBeNull();
    for (let i = 0; i < 3; i++) expect(/** @type {any} */ (rig.sc.getObjectByName(`kettle-story:plate${i}`)).visible).toBe(true);
    rig.story.dispose();
  });
  it('has Ivy\'s press, the map sign\'s press and the stamp\'s press each say what to press, and nothing else is offered on the way', () => {
    const rig = storyRig();
    rig.at({ x: 0, z: 20 });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SR.IVY_AT.x + 1, z: SR.IVY_AT.z - 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['kettle.prompt.greet']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.HELLOS);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SR.SIGN_AT.x + 1, z: SR.SIGN_AT.z });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['kettle.prompt.sign']);
    const before = rig.said.length;
    rig.press();
    expect(rig.said.length).toBe(before + 1);
    expect(rig.said.at(-1)).toBe(lines['kettle.story.sign']);
  });
  it('lets a plate wait: stepping off pauses the puff and nothing resets; any order works', () => {
    const rig = storyRig();
    rig.at({ x: SR.IVY_AT.x + 1, z: SR.IVY_AT.z - 1 }); rig.press();
    const [a, b] = [SR.HELLO_SPOTS[2], SR.HELLO_SPOTS[0]];
    rig.at(a.plate); rig.frames(4);
    expect(rig.story.state.held[2]).toBeGreaterThan(3.5);
    rig.at(SR.IVY_AT); rig.frames(30);
    expect(rig.story.state.held[2]).toBeGreaterThan(3.5); // (it waits, undiminished)
    expect(rig.said).toContain(lines['kettle.story.pause']);
    rig.at(b.plate); rig.frames(SR.PUFF_S + 0.5);
    expect(rig.story.state.lit).toEqual([true, false, false]);
    rig.at(a.plate); rig.frames(3);
    expect(rig.story.state.lit).toEqual([true, false, true]);
    expect(rig.story.state.hellos).toBe(2);
    expect(rig.story.beat).toBe(SR.BEAT.HELLOS);
  });
  it('keeps the big one waiting for her: it does not go before three hellos, goes when she stands on the deck, and runs again whenever she likes', () => {
    const rig = storyRig();
    rig.at(SR.DECK_AT); rig.frames(5);
    expect(rig.story.state.geyserT).toBe(-1); // (the big one waits until the three small ones have said hello)
    rig.at({ x: SR.IVY_AT.x + 1, z: SR.IVY_AT.z - 1 }); rig.press();
    for (const s of SR.HELLO_SPOTS) { rig.at(s.plate); rig.frames(SR.PUFF_S + 0.5); }
    expect(rig.story.beat).toBe(SR.BEAT.BIG);
    expect(rig.story.cue().key).toBe('3.deck');
    expect(rig.story.cue().cueText).toMatch(/viewing deck.*wait/); // (play-test batch 4: say to wait for the geyser)
    rig.at(SR.DECK_AT); rig.frame();
    expect(rig.story.state.geyserT).toBeGreaterThanOrEqual(0);
    rig.frames(SR.GEYSER_TOTAL + 1);
    expect(rig.story.state.geyserDone).toBe(true);
    expect(rig.story.cue().key).toBe('3.stamp');
    expect(rig.story.cue().cueText).toMatch(/geyser has gone.*press E/);
    rig.at({ x: SR.DECK_RANGER_AT.x - 1, z: SR.DECK_RANGER_AT.z + 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['kettle.prompt.stamp']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    rig.at({ x: 0, z: 0 }); rig.at(SR.DECK_AT); rig.frame();
    expect(rig.story.state.geyserT).toBeGreaterThanOrEqual(0); // (again, when she likes)
  });
  it('cannot stall: 90 s of doing nothing and the story takes each step itself, to the end', () => {
    const rig = storyRig();
    rig.at({ x: 0, z: 20 });
    for (let i = 0; i < 12 && rig.story.beat !== SR.BEAT.TOLD; i++) rig.frames(SR.NUDGE_S + 2 + SR.GEYSER_TOTAL);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('plays the same under full motion, and a fake-clock walk makes the same beats twice (the same seed) and different beats for another', () => {
    const run = (/** @type {number} */ seed) => { const r = storyRig({ reducedMotion: false, seed }); r.play(); return { beat: r.story.beat, periods: r.story.state.periods, order: r.story.state.order, n: r.bursts.length }; };
    const a = run(3), b = run(3), c = run(9);
    expect(a.beat).toBe(SR.BEAT.TOLD);
    expect(a).toEqual(b);
    expect(c.periods).not.toEqual(a.periods);
  });
  it('keeps every line in plain words in both word sets: no foreign word, no real name, no heat or harm, a prompt that says what to press', () => {
    const banned = /\b(scary|dark|lost|trapped|hurt|dead|grave|haunted|fight|burn|scald|drown|sting|thirst|hot|boiling|danger|warning|keep out|chase|australia|yellowstone|old faithful)\b/i;
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/);
      expect(line, id).not.toMatch(banned);
    }
    for (const id of Object.keys(lines).filter((k) => k.includes('.prompt.'))) expect(lines[id]).toMatch(/^E — /);
    expect(readSource('src/placestory/kettle/index.js')).not.toMatch(/host\.say\(\s*['`"]/); // (every line the story says comes from words.js)
  });
});

describe('Geyser Basin: the big geyser beauty pass (the eruption and the mound)', () => {
  const make = async (/** @type {Record<string, unknown>} */ o = {}) => { const m = await import('../src/world/kettleplume.js'); const g = new THREE.Group(); return { m, g, p: m.createPlume(g, /** @type {any} */ (o)) }; };
  const E = async () => (await import('../src/world/kettleerupt.js')).erupt;
  const tris = (/** @type {THREE.InstancedMesh | null} */ mesh) => (mesh ? mesh.count * (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3 : 0);
  const run = (/** @type {any} */ p, /** @type {number} */ n, dt = 0.1) => { for (let i = 0; i < n; i++) p.update(dt); return JSON.stringify(p.pose()); };
  const atVent = (/** @type {number} */ px, /** @type {number} */ pz) => P.VENTS.some((v) => Math.hypot(px - v.x, pz - v.z) < 3.5);
  it('draws the mound the same every walk, and tops it at the crater', async () => {
    await loadKettleStages();
    const pick = () => { const s = new THREE.Scene(); build(s); return s.children.filter((c) => c.name === 'kettle:solid').map((c) => /** @type {any} */ (c).geometry.attributes.position.array.slice()); };
    const a = pick(), b = pick();
    expect(a.length).toBe(1);
    expect(b[0]).toEqual(a[0]);
    const G = P.GEYSER, M = await import('../src/world/kettlemound.js'), pos = a[0];
    let top = 0;
    for (let i = 0; i < pos.length; i += 3) if (Math.hypot((pos[i] - G.x) / (G.w / 2), (pos[i + 2] - G.z) / (G.d / 2)) < 0.5) top = Math.max(top, pos[i + 1]);
    expect(top).toBeGreaterThan(M.CRATER_Y - 0.01);
    expect(top).toBeLessThan(M.CRATER_Y + 0.2);
  });
  it('draws the plume as two instanced meshes, the water and the steam: same clock, same puffs; every puff inside the geyser zone, above the ground and clear of the boards', async () => {
    const e = await E();
    let seen = 0;
    for (const level of [0, 0.5, 1]) {
      e.level = level;
      const x = await make(), y = await make();
      expect(run(x.p, 60)).toBe(run(y.p, 60));
      expect(x.g.children.length).toBe(2);
      for (const [px, py, pz, size] of x.p.pose()) {
        if (size < 0.05) continue; // (a puff that is hidden: scale about nothing)
        seen++;
        expect(py, `${px},${py},${pz}`).toBeGreaterThan(0);
        expect(py).toBeLessThan(x.m.TOP * 2.5 + 3);
        expect(Math.hypot(px - P.GEYSER.x, pz - P.GEYSER.z) < 14 || atVent(px, pz), `${px},${pz}`).toBe(true);
        if (py < 2.5 && !atVent(px, pz)) expect(P.onPath(px, pz), `low puff on a board ${px},${pz}`).toBe(false);
      }
      x.p.dispose(); y.p.dispose();
    }
    e.level = 0;
    expect(seen).toBeGreaterThan(30);
  });
  it('keeps the counts capped: two draws, 1,600 triangles at the most, LOW about half, LITE none', async () => {
    const hi = await make({}), low = await make({ tier: { rung: 3 } }), lite = await make({ tier: { bare: true } });
    expect(hi.p.mesh?.isInstancedMesh).toBe(true);
    expect(hi.g.children.length).toBe(2);
    expect(tris(hi.p.mesh) + tris(hi.p.jet)).toBeLessThanOrEqual(1600);
    expect(low.p.count).toBeLessThanOrEqual(Math.ceil(hi.p.count / 2));
    expect(low.p.count).toBeGreaterThanOrEqual(Math.floor(hi.p.count / 2) - 1);
    expect(lite.p.mesh).toBeNull();
    expect(lite.g.children.length).toBe(0);
    expect(() => { lite.p.update(0.1); lite.p.dispose(); }).not.toThrow();
    for (const x of [hi, low]) x.p.dispose();
  });
  it('follows the story\'s eruption: a column over the cone while it goes, a low wisp otherwise, the cloud lingering after it falls', async () => {
    const e = await E(), { m, p } = await make(), CY = (await import('../src/world/kettlemound.js')).CRATER_Y;
    const topOf = () => Math.max(...p.pose().filter((q) => q[3] > 0.2).map((q) => q[1]));
    run(p, 30); const idle = topOf();
    e.level = 1; run(p, 60); const full = topOf(), fume = p.state().fume;
    e.level = 0; run(p, 10); const after = p.state().fume;
    run(p, 200); const gone = p.state().fume;
    expect(idle).toBeLessThan(CY + m.TOP * 0.5);
    expect(full).toBeGreaterThan(CY + m.TOP * 0.75);
    expect(fume).toBeGreaterThan(0.5);
    expect(after).toBeGreaterThan(0.05); expect(after).toBeLessThan(fume);
    expect(gone).toBeLessThan(0.05);
    p.dispose();
  });
  it('holds one still frame under reduced motion, whatever the clock; and moves when it may', async () => {
    const e = await E(); e.level = 1;
    const still = await make({ still: true }), live = await make();
    const first = JSON.stringify(still.p.pose()), firstLive = JSON.stringify(live.p.pose());
    expect(run(still.p, 80)).toBe(first);
    expect(run(live.p, 15)).not.toBe(firstLive);
    e.level = 0; still.p.dispose(); live.p.dispose();
  });
  it('keeps the story\'s timing: the plume is the story\'s own curve, no taller than its 12 m, and reads no clock or random number', async () => {
    const SRB = await import('../src/placestory/kettle/beats.js'), pl = await import('../src/world/kettleplume.js');
    expect(pl.TOP).toBeLessThanOrEqual(SRB.GEYSER_TOP);
    expect(readSource('src/placestory/kettle/index.js')).toMatch(/erupt\.level = plumeAt\(geyserT\)/);
    for (const f of ['src/world/kettleplume.js', 'src/world/kettlemound.js', 'src/world/kettleerupt.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|new THREE\.Points|new Points/);
  });
  it('draws the plume inside the life group (LITE leaves it out) and leaves the scene as it found it', async () => {
    await loadKettleStages();
    const s = new THREE.Scene(), a = build(s), before = s.children.length, lite = /** @type {any} */ (a).life({ tier: { bare: true } }), hi = /** @type {any} */ (a).life({});
    expect(lite.group.children.some((/** @type {any} */ c) => c.name === 'kettle:plume')).toBe(false);
    expect(hi.group.children.filter((/** @type {any} */ c) => c.name === 'kettle:plume').length).toBe(1);
    lite.dispose(); hi.dispose();
    expect(s.children.length).toBe(before);
  });
});

describe('Geyser Basin: the colour pass (the land round the basin, the pools\' rings, the drifting steam)', () => {
  const record = async () => {
    const L = await import('../src/world/kettleland.js'), K = await import('../src/world/hollowkit.js');
    /** @type {{ part: string, box: THREE.Box3, pos: THREE.BufferAttribute }[]} */
    const puts = [];
    const kit = { put: (/** @type {string} */ part, /** @type {any} */ _m, /** @type {THREE.BufferGeometry} */ geo) => { geo.computeBoundingBox(); puts.push({ part, box: /** @type {THREE.Box3} */ (geo.boundingBox).clone(), pos: /** @type {THREE.BufferAttribute} */ (geo.getAttribute('position')) }); } };
    L.drawLand(kit, K.hollowMaterials());
    return puts;
  };
  it('stands every new piece outside the bounds (pines, dead trunks, hills, terraces), or lays it flat inside (runoff, grass): nothing new to walk into', async () => {
    const puts = await record(), B = P.KETTLE_BOUNDS;
    expect(puts.length).toBeGreaterThan(200);
    let inside = 0;
    for (const { pos } of puts) {
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) continue;
        inside++;
        expect(y, `a point of the land stands up inside the bounds at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThanOrEqual(0.06);
      }
    }
    expect(inside).toBeGreaterThan(100); // the runoff channels lie inside
  });
  it("draws the same land every walk (no clock, no random) from the nature kit's single modules only", async () => {
    const a = await record(), b = await record();
    expect(b.map((p) => p.box.min.toArray().concat(p.box.max.toArray()))).toEqual(a.map((p) => p.box.min.toArray().concat(p.box.max.toArray())));
    const src = readSource('src/world/kettleland.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(src).not.toMatch(/from '\.\/(natureplant|natureground|naturewater|grass)\.js'/);
  });
  it('lets the steam drift over the pools at full detail, none at LITE, and leaves the scene as it found it', async () => {
    await loadKettleStages();
    const s = new THREE.Scene(), a = build(s), before = s.children.length, lite = /** @type {any} */ (a).life({ tier: { bare: true } }), hi = /** @type {any} */ (a).life({});
    const steam = (/** @type {any} */ l) => { let n = 0; l.group.traverse((/** @type {any} */ o) => { if (o.name === 'kettle:poolsteam' && o.visible !== false) n += o.isMesh || o.isInstancedMesh ? 1 : o.children.length; }); return n; };
    expect(steam(hi)).toBeGreaterThan(0);
    expect(steam(lite)).toBe(0);
    expect(() => { hi.update(0.016, 1, { x: 0, z: 20 }); }).not.toThrow();
    lite.dispose(); hi.dispose();
    expect(s.children.length).toBe(before);
  });
  it('grows real grass tufts at the rims (one draw, kept off the boards and the pools, the kit single module)', async () => {
    await loadKettleStages();
    const { rimGrassOk } = await import('../src/world/kettleland.js');
    const P = await import('../src/world/kettleplan.js');
    const s = new THREE.Scene(), a = build(s), hi = /** @type {any} */ (a).life({});
    /** @type {any[]} */ const meshes = []; hi.group.traverse((/** @type {any} */ o) => { if (o.name === 'kettle:meadow') o.traverse((/** @type {any} */ m) => { if (m.isInstancedMesh) meshes.push(m); }); });
    expect(meshes.length).toBe(1);
    expect(meshes[0].count).toBeGreaterThan(150);
    for (const [x, z] of [[0, 0], [P.KETTLE_SPAWN.x, P.KETTLE_SPAWN.z], ...P.POOLS.map((p) => [p.x, p.z])]) expect(rimGrassOk(x, z)).toBe(false);
    expect(readSource('src/world/kettlelife.js')).toMatch(/from '\.\/natureplantmeadow\.js'/);
    hi.dispose();
  });
  it('dots little coloured hot puddles over the open floor (flat, off the boards, merged into the flat bucket)', async () => {
    const { drawPuddles } = await import('../src/world/kettleland.js');
    /** @type {{ bucket: string, geo: any }[]} */ const put = [];
    const kit = /** @type {any} */ ({ put: (/** @type {string} */ bucket, /** @type {any} */ _m, /** @type {any} */ geo) => put.push({ bucket, geo }) });
    const made = drawPuddles(kit, /** @type {any} */ ({ paint: null }));
    expect(made).toBeGreaterThanOrEqual(10);
    expect(put.length).toBe(made * 4);
    for (const p of put) { p.geo.computeBoundingBox(); expect(p.bucket).toBe('f'); expect(p.geo.boundingBox.max.y).toBeLessThan(0.05); }
  });
});
