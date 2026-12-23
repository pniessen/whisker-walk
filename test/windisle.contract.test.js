// The Gull Crater Isle contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the world builds from the plan file (easterislandplan.js), the island is walkable from the spawn, the hill's steps never drop her, nothing stands on a path.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as P from '../src/world/windisleplan.js';
import { STEP_MAX } from '../src/ground.js';
import { waterGap, deckDistance } from '../src/world/water.js';

const B = P.WINDISLE_BOUNDS;
const G = P.WINDISLE_GROUND;
const rocks = P.islandColliders();
const { PLAN: LIVELY } = await import('../src/world/lively/plans/windisle.js');
const { stackPerch, clusterColliders } = await import('../src/world/lively/plan.js');
const COLL = [...rocks, ...LIVELY.stacks.map((s) => stackPerch(s).collider), ...clusterColliders(LIVELY)]; // the island's, then the lively plan's stacks and cluster pieces

/** A built world, once (the lazy stage is loaded the way areas.js loads it). */
let built;
async function world() {
  if (!built) {
    const { loadWindisleStages } = await import('../src/world/windislestages.js');
    await loadWindisleStages();
    const { build } = await import('../src/world/windisle.js');
    built = build(new THREE.Scene());
  }
  return built;
}
const wet = (waters, x, z) => waters.some((w) => waterGap(w, x, z) < 0 && deckDistance([w], x, z) > 0);

/** Every free spot on a 0.5 m grid, and which of them the cat reaches from the spawn on foot (colliders, water, the ground's own edges). */
let cachedFlood;
async function flood() {
  if (cachedFlood) return cachedFlood;
  const w = await world();
  const step = 0.5, solid = w.colliders, key = (i, j) => `${i},${j}`;
  const free = (x, z) => !P.inSea(x, z) && x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && !wet(w.waters, x, z) && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
  const seen = new Set(), q = [[Math.round(w.spawn.x / step), Math.round(w.spawn.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    if (seen.has(key(i, j)) || !free(i * step, j * step)) continue;
    seen.add(key(i, j));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.canStep(i * step, j * step, (i + a) * step, (j + b) * step)) q.push([i + a, j + b]);
  }
  const unreached = [];
  let total = 0;
  for (let i = Math.ceil(B.minX / step); i * step < B.maxX; i++) {
    for (let j = Math.ceil(B.minZ / step); j * step < B.maxZ; j++) {
      const x = i * step, z = j * step;
      const rimD = Math.hypot(x - P.LAKE.x, z - P.LAKE.z);
      if (!free(x, z) || G.y(x, z) >= P.LAKE.rimH - 0.01 || (rimD > P.LAKE.rimR - P.RIM_WIDTH / 2 - 0.1 && rimD < P.LAKE.rimR + P.RIM_WIDTH / 2 + 0.3 && !seen.has(key(i, j)))) continue; // the rim's own footprint (its crest and the little wedges where its chords meet) is a wall: nobody stands there
      total++;
      if (!seen.has(key(i, j))) unreached.push([x, z]);
    }
  }
  return (cachedFlood = { reach: (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step))), size: seen.size, total, unreached });
}

describe('Gull Crater Isle: the plan', () => {
  it('names the place, takes every number from the plan file and keeps the spawn inside the bounds', () => {
    expect(P.WINDISLE_NAME).toBe(P.EASTERISLAND_NAME);
    expect(P.WINDISLE_BOUNDS).toBe(P.EASTERISLAND_BOUNDS);
    expect(P.WINDISLE_SPAWN).toBe(P.EASTERISLAND_SPAWN);
    expect(P.WINDISLE_POIS).toBe(P.EASTERISLAND_POIS);
    expect(P.WINDISLE_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.WINDISLE_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.WINDISLE_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.WINDISLE_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Gull Crater Isle: the layout (slice 1)', () => {
  it('builds the area from the plan: its bounds, spawn, points of interest, colliders, ground, water and sea', async () => {
    const w = await world();
    expect(w.name).toBe('Gull Crater Isle');
    expect(w.bounds).toEqual(B);
    expect(w.spawn).toEqual(P.WINDISLE_SPAWN);
    expect(w.pois).toEqual(P.WINDISLE_POIS.map((p) => ({ ...p })));
    expect(w.colliders).toEqual(COLL);
    expect(w.ground).toBe(G);
    expect(w.waters.map((x) => x.id)).toEqual(['lake', 'cove']);
    expect(w.waters[0]).toMatchObject({ x: P.LAKE.x, z: P.LAKE.z, r: P.LAKE.r, shallow: P.LAKE.shallow });
    expect(w.waters[1].decks).toEqual([P.JETTY.deck]);
    expect(w.waterFx).toHaveLength(2);
  });

  it('is nothing alive: no life, no jobs, no collectibles, no story', async () => {
    const w = await world();
    expect(w.collectibles.map((c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id)); // the lively plan's finds (test/lively.contract.test.js)
    expect(w.critterSpawns).toHaveLength(LIVELY.animals.length); // (the lively plan's animals)
    expect(w.life({})).toMatchObject({ update: expect.any(Function) });
    expect(P.EASTERISLAND_POIS.length).toBeGreaterThan(0);
  });

  it('lets her walk everywhere that is free: every free point is reachable from the spawn, and every point of interest, the lake shore and the hill top with them', async () => {
    const f = await flood();
    expect(f.size).toBeGreaterThan(9000);
    expect(f.unreached).toEqual([]);
    for (const p of P.WINDISLE_POIS) expect(f.reach(p.x, p.z)).toBe(true);
    expect(f.reach(P.LAKE.x, P.LAKE.z - P.LAKE.r - 1)).toBe(true);
    expect(f.reach(P.PENNANT.x - 0.6, P.PENNANT.z + 0.6)).toBe(true);
    expect(G.y(P.PENNANT.x, P.PENNANT.z)).toBe(P.HILL.h);
  });

  it('keeps the hill\'s stairs a legal step apart, so they never drop her or stop her', () => {
    const ys = [0, ...P.hillDiscs().map((d) => d.y)];
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeLessThanOrEqual(STEP_MAX + 1e-9);
    expect(ys.at(-1)).toBe(P.HILL.h);
    for (const a of [0, 1, 2, 3, 4, 5]) { // up the hill's slope along six bearings, then back down: every stride is allowed
      let prev = [P.HILL.x + Math.cos(a) * (P.HILL.r + 1), P.HILL.z + Math.sin(a) * (P.HILL.r + 1)];
      for (let d = P.HILL.r + 1; d >= 0; d -= 0.1) {
        const at = [P.HILL.x + Math.cos(a) * d, P.HILL.z + Math.sin(a) * d];
        expect(G.canStep(prev[0], prev[1], at[0], at[1])).toBe(true);
        expect(G.canStep(at[0], at[1], prev[0], prev[1])).toBe(true);
        prev = at;
      }
    }
  });

  it('walks every path end to end without a wall: the loop over the hill, the spur through the rim and the jetty', () => {
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1);
        for (let i = 0; i < n; i++) expect(G.canStep(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, ax + ((bx - ax) * (i + 1)) / n, az + ((bz - az) * (i + 1)) / n)).toBe(true);
      }
    }
  });

  it('closes the crater: a 3 m rim she cannot cross, opened only where a path comes through, with the spur\'s gap wide enough for it', () => {
    const L = P.LAKE;
    for (const a of [0, 0.8, 1.6, 2.4, 3.2, 4.0]) { // from outside the rim to inside it, away from any path
      const out = [L.x + Math.cos(a) * (L.rimR + 2.5), L.z + Math.sin(a) * (L.rimR + 2.5)], inn = [L.x + Math.cos(a) * (L.rimR - 2.5), L.z + Math.sin(a) * (L.rimR - 2.5)];
      if (P.pathGap(...out) < 3 || P.pathGap(...inn) < 3) continue;
      let crossed = true;
      for (let k = 0; k < 50; k++) crossed &&= G.canStep(out[0] + ((inn[0] - out[0]) * k) / 50, out[1] + ((inn[1] - out[1]) * k) / 50, out[0] + ((inn[0] - out[0]) * (k + 1)) / 50, out[1] + ((inn[1] - out[1]) * (k + 1)) / 50);
      expect(crossed).toBe(false);
    }
    expect(P.rimChords().length).toBeGreaterThan(P.RIM_CHORDS * 0.7); // most of the ring stands
    expect(P.pathGap(L.gap.x, L.gap.z)).toBeLessThan(-0.5); // the spur runs through the plan's gap (the plan had it 1.9 m off the spur's line)
    expect(P.rimChords().every((c) => P.pathGap((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) > P.RIM_WIDTH / 2)).toBe(true); // no standing rim lies on a path
  });

  it('puts nothing solid and nothing wet on a path: no tree, hut, pole or coast rock touches one, and the lake and the cove stay off the loop', () => {
    for (const t of P.trees()) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(1);
    for (const g of P.PATHS.slice(0, 2)) for (const [ax, az, bx, bz] of g.segs) for (let k = 1; k < 10; k++) expect(P.inWater(ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10)).toBe(false); // the loop and the spur stay dry
    for (const c of rocks.slice(P.COAST_ROCKS.count)) expect(P.onPath(c.x, c.z)).toBe(false);
    const pole = rocks.find((c) => c.x === P.PENNANT.x && c.z === P.PENNANT.z);
    expect(pole).toBeTruthy();
    expect(P.pathGap(pole.x, pole.z)).toBeGreaterThan(0.5); // the pole stands beside the way over the hill
  });

  it('keeps the boat in the cove beyond the jetty\'s end, not across its deck (the plan had it 1.5 m onto the planks)', () => {
    expect(P.BOAT.z - 1.5).toBeGreaterThanOrEqual(P.JETTY.deck.maxZ);
    expect(P.inWater(P.BOAT.x, P.BOAT.z)).toBe(true);
  });

  it('puts the trees, the hut and the pennant pole on flat or hill ground at the height the stage draws them', () => {
    for (const t of P.trees()) expect(G.y(t.x, t.z)).toBe(0);
    expect(G.y(P.HUT.x, P.HUT.z)).toBe(0);
  });
});

// ---- slice 2: the life (Pumice, two tropicbirds, three gulls, a crab; animals only, no people) ----
describe('Gull Crater Isle: the life (slice 2)', () => {
  it('walks every walker on its plan route, off the colliders and out of the water; the crab sidesteps along its own route', async () => {
    const L = await import('../src/world/easterislandlifeplan.js');
    const M = await import('../src/world/windislelifemove.js');
    const w = await world();
    const pose = { x: 0, z: 0, yaw: 0 };
    for (const [name, route, speed] of [['pumice', M.PUMICE_ROUTE, M.SPEED.pumice], ...L.GULLS.map((g, i) => ['gull' + i, g.route, M.SPEED.gull])]) {
      for (let T = 0; T < 300; T += 1.7) {
        M.routePose(route, speed, T, pose);
        expect([name, wet(w.waters, pose.x, pose.z)]).toEqual([name, false]);
        expect([name, rocks.some((c) => Math.hypot(pose.x - c.x, pose.z - c.z) < c.r)]).toEqual([name, false]);
      }
    }
    const cp = { x: 0, z: 0, yaw: 0, k: 0 };
    expect(M.crabPose(undefined, cp).k).toBe(0);
    expect(M.crabPose({ x: L.CRAB.spot.x, z: L.CRAB.spot.z }, cp).k).toBe(1);
    expect(wet(w.waters, cp.x, cp.z)).toBe(false);
  });

  it('notices the cat gently within its radius: out of reach nothing changes; close by the birds glide lower but stay up', async () => {
    const m = await import('../src/world/windislelifemove.js');
    expect(m.notice(0, 0, undefined, 5)).toBe(0);
    expect(m.notice(0, 0, { x: 20, z: 0 }, 5)).toBe(0);
    expect(m.notice(0, 0, { x: 0.5, z: 0 }, 5)).toBe(1);
    const far = { x: 0, y: 0, z: 0, yaw: 0, flap: 0, w: 0 }, near = { ...far };
    m.birdPose(0, 12, undefined, far);
    m.birdPose(0, 12, { x: far.x, z: far.z }, near);
    expect(near.y).toBeLessThan(far.y);
    expect(near.y).toBeGreaterThan(1);
  });

  it('builds a life of animals only that moves, holds still under reduced motion, and disposes cleanly, twice', async () => {
    await world();
    const { build } = await import('../src/world/windisle.js');
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const cat = { x: 2, z: 20 };
    const snap = (l) => l.group.children.map((c) => c.position.toArray().join() + c.rotation.toArray().join()).join('|');
    const live = a.life({ reducedMotion: false }), held = a.life({ reducedMotion: true });
    expect(live.group.children.map((c) => c.name)).toEqual(['windisle:pumice', 'lively:belonging:cushion', 'windisle:tropicbird:0', 'windisle:tropicbird:1', 'windisle:gull:0', 'windisle:gull:1', 'windisle:gull:2', 'windisle:crab']);
    const f0 = snap(live), h0 = snap(held);
    const away = { x: -40, z: 40 };
    for (let i = 0; i < 60; i++) { live.update(0.1, i * 0.1, away); held.update(0.1, i * 0.1, away); }
    expect(snap(live)).not.toBe(f0);
    expect(snap(held)).toBe(h0);
    for (let i = 0; i < 5; i++) live.update(0.1, i * 0.1, cat);
    expect(live.state().noticed.gull).toBeGreaterThan(0);
    for (const l of [live, held]) expect(() => { l.update(0.016, 0, { x: 0, z: 20 }); l.dispose(); l.dispose(); l.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
    const bare = a.life({ tier: { bare: true } });
    expect(bare.group.children.length).toBe(7);
    bare.dispose();
  });

  it('plays only existing sounds at its sound spots, while she stands near one, and nothing when she is away', async () => {
    const L = await import('../src/world/easterislandlifeplan.js');
    const M = await import('../src/world/windislelifemove.js');
    const calls = [];
    const audio = { creak: () => calls.push('creak'), peep: () => calls.push('peep'), trill: () => calls.push('trill') };
    await world();
    const { build } = await import('../src/world/windisle.js');
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: -30, z: 30 });
    expect(calls).toEqual([]);
    for (const kind of ['jetty', 'cove', 'lookout']) {
      const spot = L.SOUND_SPOTS.find((q) => q.kind === kind);
      for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: spot.x, z: spot.z });
      expect(M.soundsNear({ x: spot.x, z: spot.z }).map((q) => q.kind)).toContain(kind);
    }
    expect(new Set(calls)).toEqual(new Set(['creak', 'peep', 'trill']));
    expect(M.soundsNear({ x: -30, z: 30 })).toEqual([]);
    life.dispose();
  });

  it('is plain and pure: no clock, no random number, no THREE in the movement file; no people; the life is lazy, in the stage', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    for (const f of ['windislelifemove.js', 'windislelife.js']) expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/windislelifemove.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/windislestageb.js')).toMatch(/windislelife\.js/);
    expect(readSource('src/world/windisle.js')).not.toMatch(/windislelife\.js/);
    const L = await import('../src/world/easterislandlifeplan.js');
    expect(Object.keys(L).filter((k) => /PERSON|PEOPLE|FOLK|VILLAGER/i.test(k))).toEqual([]);
  });
});

// ---- slice 3: the story (Four floats: walk-scoped, nothing saved) ----
describe('Gull Crater Isle: the story (Four floats, slice 3)', () => {
  const SP = () => import('../src/placestory/windisle/spots.js');
  const SR = () => import('../src/placestory/windisle/rules.js');

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  async function rig() {
    const { start } = await import('../src/placestory/windisle/index.js');
    const { phrase } = await import('../src/clanphrases.js');
    const w = await world();
    const scene = new THREE.Scene();
    const life = w && (await import('../src/world/windisle.js')).build(scene).life({ reducedMotion: true });
    const cat = new THREE.Object3D();
    const writes = [], said = [], colliders = [], items = new Map(), held = { id: null }, bursts = [];
    const session = { fx: { burst: (...a) => bursts.push(a) }, areaLife: life };
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'windisle', resumed: false, marks: false, reducedMotion: true, scene, cat, rng: () => 0.5, session,
      walk: { audio: { chime() {}, trill() {}, findChime() {} } },
      ground: { y: () => 0 },
      add: (o) => { scene.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider: (c) => { colliders.push(c); },
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z, mesh: it.mesh }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = start(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    return {
      cat, writes, said, colliders, items, held, story, frame, bursts, phrase, scene, life,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => cat.position.set(p.x, 0, p.z),
      pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
      pumice: () => life.state().pumice,
    };
  }

  it('is registered like the other place stories, needs no saved key (the record is reserved) and writes nothing', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
    const { readSource } = await import('./helpers/readsrc.js');
    expect(PLACE_STORIES.windisle.module).toBe('src/placestory/windisle/index.js');
    expect(STORY_PLACE_IDS).toContain('windisle');
    expect(Object.keys(cleanPlaceStories({ windisle: { step: 2, flags: 1 } }))).toEqual(['windisle']);
    const src = ['index', 'rules', 'props', 'cue', 'spots'].map((f) => readSource(`src/placestory/windisle/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/windisle/rules.js')).not.toMatch(/from 'three'/);
  });

  it('puts every float, the basket and the net where she can reach them: off every collider, the first two on dry reached ground, the lake float in the wadeable band, the cove float a short lean from the deck', async () => {
    const { FLOATS, FLOAT_EASY, BASKET, NET_AT } = await SP();
    const { shallowExcess } = await import('../src/world/water.js');
    const w = await world();
    const fl = await flood();
    const solid = (p) => w.colliders.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.3);
    for (const p of [...FLOATS, ...FLOAT_EASY, BASKET]) { expect(solid(p), JSON.stringify(p)).toBe(false); expect(P.inSea(p.x, p.z)).toBe(false); }
    for (const p of [FLOATS[0], FLOATS[1], FLOAT_EASY[0], FLOAT_EASY[1], FLOAT_EASY[2], FLOAT_EASY[3], BASKET]) { expect(wet(w.waters, p.x, p.z), JSON.stringify(p)).toBe(false); expect(fl.reach(p.x, p.z), JSON.stringify(p)).toBe(true); }
    expect(wet(w.waters, FLOATS[2].x, FLOATS[2].z)).toBe(true);
    expect(shallowExcess(w.waters, FLOATS[2].x, FLOATS[2].z)).toBeLessThanOrEqual(0); // (every cat wades there)
    expect(Math.hypot(FLOATS[2].x - P.RAFTS[0].x, FLOATS[2].z - P.RAFTS[0].z)).toBeLessThan(2.5); // (beside the near raft)
    expect(P.zoneAt(FLOATS[0].x, FLOATS[0].z)).toBe('hill');
    expect(P.zoneAt(FLOATS[1].x, FLOATS[1].z)).toBe('lookout');
    expect(P.zoneAt(FLOATS[2].x, FLOATS[2].z)).toBe('lake');
    expect(P.inWater(FLOATS[3].x, FLOATS[3].z)).toBe(true);
    const d = P.JETTY.deck; // the cove float lies under 1 m off the deck's side, and the easy spot is on the deck
    expect(FLOATS[3].x - d.maxX).toBeLessThan(1);
    expect(FLOATS[3].z).toBeGreaterThan(d.minZ); expect(FLOATS[3].z).toBeLessThan(d.maxZ);
    expect(NET_AT.x).toBeGreaterThan(d.maxX + 1);
    expect(P.inWater(NET_AT.x, NET_AT.z)).toBe(true);
  });

  it('plays the arc end to end from the arrival: Pumice asks, four floats come one at a time, every press answers and names its key, then the net goes out; nothing is written', async () => {
    const { FLOATS, BASKET } = await SP();
    const { BEAT } = await SR();
    const r = await rig();
    const { story } = r;
    expect(story.beat).toBe(BEAT.ASK);
    expect(r.said[0]).toBe(r.phrase('windisle.story.look'));
    r.at(P.WINDISLE_SPAWN); r.frames(1);
    expect(story.state.lying).toEqual([]); // (no float is out before Pumice has asked)
    r.at(r.pumice()); r.frame();
    expect(story.beat).toBe(BEAT.HILL);
    expect(r.said).toContain(r.phrase('windisle.story.ask'));
    for (let i = 0; i < 4; i++) {
      expect(story.beat).toBe(BEAT.HILL + i);
      expect(story.state.lying).toEqual([`float${i}`]); // (one float at a time)
      r.at(BASKET); expect(r.press()).toBeNull(); // (nothing in her mouth: nothing to say)
      r.pick(`float${i}`);
      r.at({ x: BASKET.x + 5, z: BASKET.z }); expect(r.press()).toBeNull();
      r.at({ x: BASKET.x + 1, z: BASKET.z });
      expect(r.press()).toBe(r.phrase('windisle.prompt.basket')); // (the press names its key)
      expect(r.held.id).toBeNull();
      if (i < 3) expect(r.said.at(-1)).toBe(r.phrase(`windisle.story.basket${i + 1}`)); // (and answers in the world)
      r.frame();
    }
    expect(story.state.floats).toBe(4);
    expect(story.beat).toBe(BEAT.NET);
    expect(story.net.group.visible).toBe(false);
    r.at(P.WINDISLE_SPAWN); r.frames(6);
    expect(story.beat).toBe(BEAT.NET); // (she must sit beside Pumice)
    r.at(r.pumice()); r.frames(5);
    expect(story.beat).toBe(BEAT.TOLD);
    expect(story.net.group.visible).toBe(true);
    r.frames(4);
    expect(r.bursts.length).toBeGreaterThanOrEqual(5);
    expect(new Set(r.bursts.map((b) => b[1])).size).toBeGreaterThanOrEqual(4); // (white and many colours)
    expect(r.bursts.some((b) => b[1] === 0xffd700)).toBe(false); // (never gold stars)
    expect(r.said.at(-1)).toBe(r.phrase('windisle.story.told'));
    expect(r.writes).toEqual([]);
    expect(FLOATS).toHaveLength(4);
    story.dispose();
  });

  it('cannot stall and loses nothing: a float she never takes drifts to an easy spot after 90 s, and one she holds is never taken away', async () => {
    const { FLOAT_EASY } = await SP();
    const { BEAT } = await SR();
    const r = await rig();
    r.at(r.pumice()); r.frame();
    expect(r.story.beat).toBe(BEAT.HILL);
    r.at(P.WINDISLE_SPAWN); r.frames(95);
    expect(r.items.get('float0')).toMatchObject({ x: FLOAT_EASY[0].x, z: FLOAT_EASY[0].z });
    expect(r.said).toContain(r.phrase('windisle.story.drift'));
    r.pick('float0'); r.frames(200);
    expect(r.held.id).toBe('float0'); // (a float in her mouth stays there: a dropped one stays where it fell)
    expect(r.story.beat).toBe(BEAT.HILL);
  });

  it('says the same in both word sets, in plain short words with no danger, and keeps every line tidy', async () => {
    const { WINDISLE_LINES } = await import('../src/placestory/windisle/words.js');
    const { phrase } = await import('../src/clanphrases.js');
    const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
    const ids = Object.keys(WINDISLE_LINES);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    for (const text of family) expect(bannedIn(text), text).toBeNull();
    for (const text of withOffWords(() => ids.map((id) => phrase(id)))) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(WINDISLE_LINES)) { expect(text, id).toMatch(/^(E — )?[A-Z]/); expect(text.length, id).toBeLessThanOrEqual(140); }
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|chase|lost|gold/);
  });

  it('draws its things small and lit, frees them with the walk, and hands the cue marks the open step with Pumice as the caller', async () => {
    const { windisleCue } = await import('../src/placestory/windisle/cue.js');
    const { BEAT } = await SR();
    const { FLOATS, BASKET } = await SP();
    const r = await rig();
    expect(r.colliders).toHaveLength(1);
    expect(r.scene.getObjectByName('windisle-story:basket')).toBeTruthy();
    const pu = { x: 2, z: 30 };
    expect(windisleCue({ beat: BEAT.ASK, pumice: pu, holding: null, lying: [], floats: 0 })).toMatchObject({ caller: pu, goal: pu });
    expect(windisleCue({ beat: BEAT.LAKE, pumice: pu, holding: null, lying: [{ id: 'float2', ...FLOATS[2] }], floats: 2 })).toMatchObject({ goal: FLOATS[2], caller: pu, n: 2 });
    expect(windisleCue({ beat: BEAT.LAKE, pumice: pu, holding: 'float2', lying: [], floats: 2 })).toMatchObject({ goal: { x: BASKET.x, z: BASKET.z } });
    expect(windisleCue({ beat: BEAT.LAKE, pumice: pu, holding: null, lying: [{ id: 'float2', ...FLOATS[2] }], floats: 2 }).cueText).toMatch(/Pick up a cork float \(E\).*basket by the jetty/); // (play-test batch 4: the action, the thing, where)
    expect(windisleCue({ beat: BEAT.TOLD, pumice: pu, holding: null, lying: [], floats: 4 })).toBeNull();
  });
});

// ---- beauty pass: ground texture (grass tussocks, cobbles, the drifts' colours on the lawn and the hill) ----
describe('Gull Crater Isle: the ground texture (beauty pass)', () => {
  const GT = () => import('../src/world/windislegroundtex.js');

  it('lays the same ground every time (a seeded plan), inside the island, off every path, collider, water and story spot', async () => {
    const T = await GT();
    const a = T.groundPlan(), b = T.groundPlan();
    expect(b).toEqual(a);
    expect(a.tussocks.length).toBeGreaterThan(120);
    expect(a.stones.length).toBeGreaterThan(40);
    const { FLOATS, FLOAT_EASY, BASKET, NET_AT } = await import('../src/placestory/windisle/spots.js');
    const o = P.ISLAND.oval, solid = rocks.slice(P.COAST_ROCKS.count);
    for (const p of [...a.tussocks.map((t) => ({ ...t, r: 0.1 })), ...a.stones]) {
      expect(Math.hypot((p.x - o.cx) / o.rx, (p.z - o.cz) / o.rz)).toBeLessThan(0.965);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(p.r * 0.5);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(Math.hypot(p.x - P.LAKE.x, p.z - P.LAKE.z)).toBeGreaterThan(P.LAKE.r);
      expect(Math.abs(Math.hypot(p.x - P.LAKE.x, p.z - P.LAKE.z) - P.LAKE.rimR)).toBeGreaterThan(P.RIM_WIDTH / 2);
      for (const c of solid) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
      for (const q of [...FLOATS, ...FLOAT_EASY, BASKET, NET_AT]) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1);
      expect(wet(await world().then((w) => w.waters), p.x, p.z)).toBe(false);
    }
    for (const s of a.stones) expect(s.h * (1.18 - 0.35)).toBeLessThan(0.3); // paw-high litter (its tallest corner over the ground), never a prop
    for (const t of a.tussocks) expect(t.h * 1.15).toBeLessThan(0.7);
  });

  it('stays within its budget: under 2,500 triangles in two meshes, LOW draws half, LITE nothing', async () => {
    const T = await GT();
    const high = T.planFor('high'), low = T.planFor('low');
    expect(T.planTriangles(high)).toBeLessThanOrEqual(T.LIMITS.tris);
    expect(T.planTriangles(low)).toBeLessThanOrEqual(T.planTriangles(high) / 2 + 20);
    expect(T.planFor('lite')).toEqual({ tussocks: [], stones: [] });
    expect(T.groundLevel(undefined)).toBe('high');
    expect(T.groundLevel({ name: 'low' })).toBe('low');
    expect(T.groundLevel({ shadows: false })).toBe('low');
    expect(T.groundLevel({ bare: true })).toBe('lite');
    expect(T.groundLevel({ rung: 7 })).toBe('lite');
    const s = new THREE.Scene();
    expect(T.addGround(s, { bare: true })).toBeNull();
    expect(s.children).toHaveLength(0);
    const g = T.addGround(s, undefined);
    const meshes = s.children.filter((c) => c.isMesh);
    expect(meshes).toHaveLength(T.LIMITS.draws);
    expect(meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0)).toBe(T.planTriangles(high));
    for (const m of meshes) expect(m.castShadow).toBe(false);
    g.dispose(); g.dispose();
    expect(s.children).toHaveLength(0);
  });

  it('lays itself with the life, paints the lawn and the hill from one map in place, holds the same frame under reduced motion, and gives every material back when the walk ends', async () => {
    const T = await GT();
    await world();
    const { build } = await import('../src/world/windisle.js');
    const scene = new THREE.Scene(), area = build(scene);
    const hill = scene.getObjectByName('windisle:hill'), lawn = scene.children.find((c) => c.userData.ground && c.geometry.attributes.color);
    const m0 = [hill.material, lawn.material], n0 = scene.children.length;
    const live = area.life({ reducedMotion: true });
    expect(scene.getObjectByName('windisle:grass')).toBeTruthy();
    expect(scene.getObjectByName('windisle:stones')).toBeTruthy();
    expect(hill.material).not.toBe(m0[0]);
    expect(lawn.material).not.toBe(m0[1]);
    expect(hill.material.name).toBe('natureground:meadow');
    expect(lawn.material.name).toBe('natureground:meadow');
    const snap = () => scene.getObjectByName('windisle:grass').geometry.attributes.position.array.join() + scene.getObjectByName('windisle:stones').geometry.attributes.position.array.join();
    const before = snap();
    for (let i = 0; i < 60; i++) live.update(0.1, i * 0.1, { x: -40, z: 40 });
    expect(snap()).toBe(before);
    expect(T.surfaceY(P.HILL.x, P.HILL.z)).toBeGreaterThan(P.HILL.h);
    live.dispose();
    expect(hill.material).toBe(m0[0]);
    expect(lawn.material).toBe(m0[1]);
    expect(scene.children.length).toBe(n0);
    const bare = area.life({ tier: { bare: true } });
    expect(scene.getObjectByName('windisle:grass')).toBeUndefined();
    expect(hill.material.name).toBe('natureground:meadow'); // LITE keeps the colours (the kit shows them without the grain)
    bare.dispose();
    expect(hill.material).toBe(m0[0]);
  });

  it('paints the whole floor from one seeded recipe: edge to edge, the hill inside it, the same bytes every time, no new draw', async () => {
    const { WINDISLE_GROUND_RECIPE: R, paintWindisleGround } = await import('../src/world/windislepaint.js');
    expect(R.box).toEqual({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
    expect(R.box.minX).toBeLessThan(P.HILL.x - P.HILL.r);
    expect(R.size).toBeLessThanOrEqual(1024);
    const { paintBytes } = await import('../src/world/naturegroundpaint.js');
    const a = paintBytes({ ...R, size: 64 }), b = paintBytes({ ...R, size: 64 });
    expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislepaint.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    const scene = new THREE.Scene();
    expect(paintWindisleGround(scene, undefined)).toBeNull();
    expect(scene.children).toHaveLength(0);
  });
});

describe('Gull Crater Isle: rock and bark (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const rockOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const lights = (root) => { let n = 0; root.traverse((o) => { if (o.isLight) n++; }); return n; };
  it('is the same every time, and holds the same frame under reduced motion', async () => {
    const R = await import('../src/world/windislerock.js');
    const a = R.rockBarkGeometry('high'), b = R.rockBarkGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    const x = await rockOf(null, true), y = await rockOf(null, false);
    const before = Array.from(x.life.rockbark.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) x.life.update(0.1, i, { x: 0, z: 30 }, null, null);
    expect(Array.from(x.life.rockbark.geometry.attributes.position.array).join()).toBe(before);
    expect(Array.from(y.life.rockbark.geometry.attributes.position.array).join()).toBe(before);
    for (const r of [x, y]) r.life.dispose();
  });
  it('stays inside its zone: the rim mantle within 1.7 m of the crest ring, the rest at the hut and the trees; and off the paths', async () => {
    const R = await import('../src/world/windislerock.js');
    const g = R.rockBarkGeometry('high'), p = g.attributes.position;
    const trees = P.trees();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(y).toBeGreaterThanOrEqual(-0.06);
      const rim = Math.abs(Math.hypot(x - P.LAKE.x, z - P.LAKE.z) - P.LAKE.rimR) <= 1.7;
      const hut = Math.abs(x - P.HUT.x) <= 3.4 && Math.abs(z - P.HUT.z) <= 3.2;
      const tree = trees.some((t) => Math.hypot(x - t.x, z - t.z) <= 0.75 * t.s + 0.1);
      expect(rim || hut || tree, `${x},${z}`).toBe(true);
      if (rim) expect(y).toBeLessThanOrEqual(3.05); // the turf lip reaches 3.02, the wall is 3 m
    }
    for (const t of trees) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0);
  });
  it('is one mesh, capped at 2,500 triangles, LOW at most half, LITE none, with no light and no new collider', async () => {
    const R = await import('../src/world/windislerock.js');
    expect(R.rockBarkLevel(null)).toBe('high');
    expect(R.rockBarkLevel({ name: 'low' })).toBe('low');
    expect(R.rockBarkLevel({ shadows: false })).toBe('low');
    expect(R.rockBarkLevel({ rung: 3 })).toBe('low');
    expect(R.rockBarkLevel({ bare: true })).toBe('lite');
    expect(R.rockBarkLevel({ rung: 7 })).toBe('lite');
    const hi = R.rockBarkGeometry('high'), lo = R.rockBarkGeometry('low');
    expect(tris(hi)).toBeLessThanOrEqual(2500);
    expect(tris(hi)).toBeGreaterThan(1000);
    expect(tris(lo)).toBeGreaterThan(0);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2);
    expect(tris(R.rockBarkGeometry('lite'))).toBe(0);
    const H = await rockOf(null), L = await rockOf({ name: 'low' }), N = await rockOf({ bare: true });
    const named = (root) => { let n = 0; root.traverse((o) => { if (o.name === 'windisle:rockbark') n++; }); return n; };
    expect(named(H.s), 'one new draw').toBe(1);
    expect(named(L.s)).toBe(1);
    expect(named(N.s)).toBe(0);
    expect(N.life.rockbark).toBeUndefined();
    expect(lights(H.s)).toBe(0);
    expect(H.life.rockbark.castShadow).toBe(false);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislerock.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: landmark and walls (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const worksOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  it('is the same every time, and holds the same frame under reduced motion', async () => {
    const W = await import('../src/world/windisleworks.js');
    const a = W.worksGeometry('high'), b = W.worksGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    const x = await worksOf(null, true), y = await worksOf(null, false);
    const before = Array.from(x.life.works.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) x.life.update(0.1, i, { x: 0, z: 30 }, null, null);
    expect(Array.from(x.life.works.geometry.attributes.position.array).join()).toBe(before);
    expect(Array.from(y.life.works.geometry.attributes.position.array).join()).toBe(before);
    for (const r of [x, y]) r.life.dispose();
  });
  it('stays at the hill, the hut, the jetty and the boat; the hill stones keep off every path', async () => {
    const W = await import('../src/world/windisleworks.js');
    const g = W.worksGeometry('high'), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(y).toBeGreaterThanOrEqual(-0.1);
      const hill = Math.hypot(x - P.HILL.x, z - P.HILL.z) <= P.HILL.r;
      const hut = Math.abs(x - P.HUT.x) <= 4.4 && Math.abs(z - P.HUT.z) <= 4.2 && y <= 4.2;
      const D = P.JETTY.deck, jetty = x >= D.minX - 0.2 && x <= D.maxX + 0.2 && z >= D.minZ - 0.2 && z <= D.maxZ + 0.2;
      const boat = Math.hypot(x - P.BOAT.x, z - P.BOAT.z) <= 2;
      expect(hill || hut || jetty || boat, `${x},${z}`).toBe(true);
      if (hill && !hut && !jetty && !boat) expect(P.pathGap(x, z), `${x},${z}`).toBeGreaterThan(0);
    }
  });
  it('is one mesh, capped at 1,550 triangles, LOW at most half, LITE none, with no light and no new collider', async () => {
    const W = await import('../src/world/windisleworks.js');
    const hi = W.worksGeometry('high'), lo = W.worksGeometry('low');
    expect(tris(hi)).toBeLessThanOrEqual(1550);
    expect(tris(hi)).toBeGreaterThan(1000);
    expect(tris(lo)).toBeGreaterThan(0);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2);
    expect(tris(W.worksGeometry('lite'))).toBe(0);
    const H = await worksOf(null), L = await worksOf({ name: 'low' }), N = await worksOf({ bare: true });
    const named = (root) => { let n = 0; root.traverse((o) => { if (o.name === 'windisle:works') n++; }); return n; };
    const lights = (root) => { let n = 0; root.traverse((o) => { if (o.isLight) n++; }); return n; };
    expect(named(H.s), 'one new draw').toBe(1);
    expect(named(L.s)).toBe(1);
    expect(named(N.s)).toBe(0);
    expect(N.life.works).toBeUndefined();
    expect(lights(H.s)).toBe(0);
    expect(H.life.works.castShadow).toBe(false);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windisleworks.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: light and colour (beauty pass)', () => {
  const tris = (g) => g.attributes.position.count / 3;
  const lightOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  it('is the same every time, and holds the same frame under reduced motion', async () => {
    const L = await import('../src/world/windislelight.js');
    const a = L.lightGeometry('high'), b = L.lightGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    const x = await lightOf(null, true), y = await lightOf(null, false);
    const before = Array.from(x.life.lightshade.geometry.attributes.position.array).join();
    for (let i = 0; i < 20; i++) x.life.update(0.1, i, { x: 0, z: 30 }, null, null);
    expect(Array.from(x.life.lightshade.geometry.attributes.position.array).join()).toBe(before);
    expect(Array.from(y.life.lightshade.geometry.attributes.position.array).join()).toBe(before);
    for (const r of [x, y]) r.life.dispose();
  });
  it('keeps its shade inside the island, off every path and out of the water, at most 500 triangles, round and faint', async () => {
    const L = await import('../src/world/windislelight.js');
    const g = L.lightGeometry('high'), p = g.attributes.position, c = g.attributes.color;
    expect(tris(g)).toBeLessThanOrEqual(500);
    expect(tris(g)).toBeGreaterThan(100);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      expect(P.inSea(x, z), `${x},${z}`).toBe(false);
      expect(P.pathGap(x, z), `${x},${z}`).toBeGreaterThan(0);
      expect(P.inWater(x, z)).toBe(false);
      expect(p.getY(i)).toBeLessThan(0.1);
      expect(c.getW(i)).toBeLessThanOrEqual(0.6); // faint
    }
    expect(P.trees().length * 12).toBeLessThanOrEqual(tris(g)); // every pool is a fan of 12 sides or more
  });
  it('keeps the hill as bright as it was (within 2 per cent on average) and only re-lights colours: no light, no new collider', async () => {
    const L = await import('../src/world/windislelight.js');
    const H = await lightOf(null);
    let lit; H.s.traverse((o) => { if (o.name === 'windisle:hill') lit = o; });
    const s2 = new THREE.Scene(); (await import('../src/world/windisle.js')).build(s2); let plain; s2.traverse((o) => { if (o.name === 'windisle:hill') plain = o; });
    const mean = (g) => { let s = 0; const c = g.attributes.color; for (let i = 0; i < c.count; i++) s += 0.299 * c.getX(i) + 0.587 * c.getY(i) + 0.114 * c.getZ(i); return s / c.count; };
    expect(Math.abs(mean(lit.geometry) / mean(plain.geometry) - 1)).toBeLessThan(0.02);
    expect(mean(lit.geometry)).not.toBe(mean(plain.geometry));
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    expect(L.relight(new THREE.BufferGeometry())).toBe(1);
    H.life.dispose();
  });
  it('LOW draws at most half, LITE none; one new draw; the shade neither casts nor takes a shadow', async () => {
    const L = await import('../src/world/windislelight.js');
    expect(tris(L.lightGeometry('low'))).toBeGreaterThan(0);
    expect(tris(L.lightGeometry('low'))).toBeLessThanOrEqual(tris(L.lightGeometry('high')) / 2);
    expect(tris(L.lightGeometry('lite'))).toBe(0);
    const H = await lightOf(null), Lw = await lightOf({ name: 'low' }), N = await lightOf({ bare: true });
    const named = (root) => { let n = 0; root.traverse((o) => { if (o.name === 'windisle:lightshade') n++; }); return n; };
    expect([named(H.s), named(Lw.s), named(N.s)]).toEqual([1, 1, 0]);
    expect(N.life.lightshade).toBeUndefined();
    expect(H.life.lightshade.castShadow).toBe(false);
    expect(H.life.lightshade.receiveShadow).toBe(false);
    for (const r of [H, Lw, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislelight.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: birds and insects (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const named = (root, n) => { let c = 0; root.traverse((o) => { if (o.name === n) c++; }); return c; };
  const birdsOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const snap = (b) => Array.from(b.object.children[0].geometry.attributes.position.array).map((v) => Math.round(v * 1000)).join();
  it('puts every bird, butterfly and flower inside the island, on dry ground, off the loop, the trees and the colliders', async () => {
    const W = await import('../src/world/windislebirds.js');
    const solid = rocks.filter((c) => c.r > 0.3 && Math.abs(Math.hypot(c.x / 42, c.z / 34) - 1) > 0.02);
    for (const s of [...W.GULL_SPOTS, ...W.THRIFT]) { // (the tropicbirds fly over the lookout, which is on the loop)
      expect(P.inSea(s.x, s.z), `${s.x},${s.z} sea`).toBe(false);
      expect(P.inWater(s.x, s.z)).toBe(false);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z} path`).toBeGreaterThan(1.5);
      expect(solid.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + 0.6), `${s.x},${s.z} collider`).toBe(false);
      expect(Math.hypot(s.x - P.HILL.x, s.z - P.HILL.z)).toBeGreaterThan(P.HILL.r);
    }
    for (const s of W.GULL_SPOTS) { expect(P.pathGap(s.x, s.z)).toBeGreaterThanOrEqual(4.5); expect(P.pathGap(s.x, s.z)).toBeLessThanOrEqual(10); }
    for (const s of W.THRIFT) expect(Math.hypot(s.x - P.LAKE.x, s.z - P.LAKE.z)).toBeGreaterThan(P.LAKE.rimR + 2);
  });
  it('is the same every time, and holds one steady frame under reduced motion', async () => {
    const W = await import('../src/world/windislebirds.js');
    const a = W.thriftGeometry(), b = W.thriftGeometry();
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    const run = async () => { const x = await birdsOf(null, false); for (let i = 0; i < 90; i++) x.life.update(0.1, i * 0.1, { x: 0, z: 30 }); const out = snap(x.life.birds) + '|' + snap(x.life.insects); x.life.dispose(); return out; };
    expect(await run()).toBe(await run());
    const h = await birdsOf(null, true), before = snap(h.life.birds) + '|' + snap(h.life.insects);
    for (let i = 0; i < 60; i++) h.life.update(0.1, i * 0.1, { x: -5, z: 22 });
    expect(snap(h.life.birds) + '|' + snap(h.life.insects)).toBe(before);
    h.life.dispose();
  });
  it('replaces the old birds one for one: five kit birds at HIGH, at most half of them on LOW (the rest of the old ones stay), nothing on LITE', async () => {
    const H = await birdsOf(null), L = await birdsOf({ name: 'low' }), N = await birdsOf({ bare: true });
    const old = (r) => ['windisle:gull:0', 'windisle:gull:1', 'windisle:gull:2', 'windisle:tropicbird:0', 'windisle:tropicbird:1'].filter((n) => r.life.group.getObjectByName(n)?.visible).length;
    expect(H.life.birds.info.count).toBe(5);
    expect(old(H)).toBe(0);
    expect(L.life.birds.info.count).toBeLessThanOrEqual(3);
    expect(L.life.birds.info.count).toBeGreaterThan(0);
    expect(L.life.birds.info.count + old(L)).toBe(5); // never fewer birds than main had
    expect(N.life.birds).toBeUndefined();
    expect(old(N)).toBe(4); // LITE keeps main's two gulls and two tropicbirds, as before
    expect(L.life.insects.info.count).toBeLessThanOrEqual(H.life.insects.info.count / 2 + 0.5);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('is three draws (birds, insects, thrift), capped in triangles, LOW at most half, no light, no new collider', async () => {
    const W = await import('../src/world/windislebirds.js');
    const H = await birdsOf(null), L = await birdsOf({ name: 'low' });
    const total = (r) => r.life.birds.info.triangles + r.life.insects.info.triangles + tris(r.life.thrift.geometry);
    expect(H.life.birds.info.drawCalls + H.life.insects.info.drawCalls).toBe(2);
    expect(named(H.s, 'windisle:thrift')).toBe(1);
    expect(total(H)).toBeLessThanOrEqual(5000);
    expect(total(L)).toBeLessThanOrEqual(total(H) / 2 + 400);
    expect(tris(W.thriftGeometry())).toBeLessThanOrEqual(800);
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L]) r.life.dispose();
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislebirds.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: wind and motion (beauty pass: crowns, reeds and tufts sway in travelling gusts, the pennant ripples, the boat rocks, the rope and lantern swing, a few leaves drift)', () => {
  const windOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const W = import('../src/world/windislewind.js');
  const named = (root, n) => { let c = 0; root.traverse((o) => { if (o.name === n) c++; }); return c; };
  it('plans the same leaves every time, and every one lands on flat dry grass off the paths, clear of every trunk and collider', async () => {
    const { leafPlan, leafAt } = await W;
    const a = leafPlan(12), b = leafPlan(12);
    expect(a).toEqual(b);
    expect(a.length).toBe(12);
    const o = [0, 0, 0, 0, 0, 0];
    for (const l of a) {
      expect(l.len).toBeGreaterThanOrEqual(0.12);
      expect(l.len).toBeLessThanOrEqual(0.15);
      for (let t = 0; t < 2 * l.period; t += 0.5) {
        leafAt(l, t, o);
        expect(o[1], 'never under the ground').toBeGreaterThanOrEqual(G.y(o[0], o[2]) - 1e-6);
      }
      const x = l.x + l.dx, z = l.z + l.dz;
      expect(P.inSea(x, z) || P.inWater(x, z)).toBe(false);
      expect(P.pathGap(x, z)).toBeGreaterThan(0.4);
      expect(G.y(x, z)).toBeLessThan(0.01);
      for (const c of rocks) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + 0.3);
      leafAt(l, (0.85 - l.phase) * l.period, o); // lying on the ground
      expect(o[1]).toBeCloseTo(l.ground + 0.012, 3);
    }
  });
  it('gives crowns and trunks one weight by height (so a crown never parts from its trunk), holds the foot, the rocks and the ground, and the boat, rope and lantern are rigid or pinned', async () => {
    const { crownWeight, trunkWeight, heightWeight, ropeWeight, inBoat, inLantern, reedWeight, thriftWeight } = await W;
    const t = P.trees()[0];
    expect(crownWeight(t.x, 0.05, t.z)).toBe(0);
    expect(crownWeight(t.x, 2.9 * t.s, t.z)).toBeCloseTo(1, 5);
    expect(crownWeight(t.x, 1.7 * t.s, t.z)).toBeCloseTo(heightWeight(1.7 * t.s, t.s), 5); // trunk top and the crown round it use the same function
    expect(heightWeight(1.2 * t.s, t.s)).toBeLessThan(heightWeight(2.4 * t.s, t.s));
    expect(crownWeight(P.HUT.x, 2, P.HUT.z)).toBe(0);
    expect(trunkWeight(t.x + 3 * t.s, 1.5, t.z)).toBe(0);
    expect(reedWeight(0.12)).toBe(0);
    expect(thriftWeight(0)).toBe(0);
    const D = P.JETTY.deck, zs = [D.minZ + 0.3, (D.minZ + D.maxZ) / 2, D.maxZ - 0.3];
    for (const z of zs) expect(ropeWeight(D.minX - 0.04, 0.6, z), 'still at a post').toBeCloseTo(0, 5);
    expect(ropeWeight(D.minX - 0.04, 0.6, (zs[0] + zs[1]) / 2)).toBeCloseTo(1, 5);
    expect(ropeWeight(D.minX - 0.04, 0.1, (zs[0] + zs[1]) / 2)).toBe(0);
    expect(inBoat(P.BOAT.x, 0.4, P.BOAT.z)).toBe(true);
    expect(inBoat(D.minX, 0.1, D.maxZ)).toBe(false); // the jetty's end is not the boat
    expect(inBoat(P.BOAT.x, 0.4, P.BOAT.z - 1.45)).toBe(true);
    expect(inLantern(P.HUT.x + 0.95, 1.65, P.HUT.z + P.HUT.d / 2 + 0.26)).toBe(true);
    expect(inLantern(P.HUT.x, 1.65, P.HUT.z + P.HUT.d / 2 + 0.26)).toBe(false);
  });
  it('makes a gentle breeze: the gust stays in range, the boat rocks a few degrees at most, the lantern a little', async () => {
    const { windAt, boatPose, lanternPose } = await W;
    const b = { roll: 0, pitch: 0, heave: 0 }, l = { roll: 0, pitch: 0 };
    let moved = 0;
    for (let s = 0; s < 240; s += 0.37) {
      expect(windAt(s)).toBeGreaterThan(0.05);
      expect(windAt(s)).toBeLessThanOrEqual(1);
      boatPose(s, b); lanternPose(s, l);
      expect(Math.abs(b.roll)).toBeLessThan(0.09);
      expect(Math.abs(b.pitch)).toBeLessThan(0.035);
      expect(Math.abs(b.heave)).toBeLessThan(0.015);
      expect(Math.abs(l.roll)).toBeLessThan(0.2);
      moved = Math.max(moved, Math.abs(b.roll));
    }
    expect(moved).toBeGreaterThan(0.03);
  });
  it('draws the pennant again with the same outline: both faces, ten columns, the hoist edge pinned (weight 0), the fly end free', async () => {
    const { pennantGeometry } = await W;
    const g = pennantGeometry(), p = g.attributes.position, w = g.attributes.aWind, pole = P.PENNANT;
    expect(p.count / 3).toBeLessThanOrEqual(60);
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < p.count; i++) {
      minX = Math.min(minX, p.getX(i)); maxX = Math.max(maxX, p.getX(i));
      if (Math.abs(p.getX(i) - (pole.x + 0.06)) < 1e-6) expect(w.getX(i)).toBe(0);
    }
    expect(minX).toBeCloseTo(pole.x + 0.06, 5);
    expect(maxX).toBeCloseTo(pole.x + 0.06 + 1.7, 5);
    const again = pennantGeometry();
    expect(Array.from(again.attributes.position.array)).toEqual(Array.from(p.array));
  });
  it('moves what is there: crowns, trunks, reeds, tufts, the pennant, the boat, the lantern and the rope get the shader, one new draw (the leaves) and a few tens of triangles, nothing on LITE', async () => {
    const H = await windOf(null), L = await windOf({ name: 'low' }), N = await windOf({ bare: true }), S = await windOf(null, true);
    const moving = (r) => { const out = []; r.s.traverse((o) => { if (o.userData.windy) out.push(o.name); }); return out; };
    // (the drawn crowns and trunks, 'windisleb:leaves' and 'windisleb:bark', are gone: the big-plants pass stands the nature kit's pines and scrub on the same spots, and they sway on their own clock)
    for (const n of ['windisleb:reed', 'windisle:thrift', 'windisleb:hull', 'windisleb:inside', 'windisleb:trim', 'windisleb:seat', 'windisle:works', 'windisle:pennant']) expect(moving(H), n).toContain(n);
    expect(moving(N), 'LITE: nothing moves').toEqual([]);
    expect(N.life.wind).toBeUndefined();
    expect(named(H.s, 'windisle:leaves')).toBe(1);
    expect(named(N.s, 'windisle:leaves')).toBe(0);
    expect(H.life.wind.leaves.count).toBe(12);
    expect(L.life.wind.leaves.count).toBeLessThanOrEqual(6);
    expect(S.life.wind.leaves).toBeNull();
    expect(H.life.wind.flag.visible).toBe(true);
    expect(H.s.getObjectByName('windisleb:cloth').visible, 'the flat cloth stands down').toBe(false);
    expect(H.life.wind.flag.geometry.attributes.position.count / 3 + 12 * 4, 'about 100 triangles at most').toBeLessThanOrEqual(120);
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N, S]) { r.life.dispose(); r.life.dispose(); }
  });
  it('holds one steady frame under reduced motion (no sway, no leaves) and moves by the clock otherwise, the same every run', async () => {
    const run = async (rm) => { const x = await windOf(null, rm), u = x.life.wind?.uniforms; const seen = []; for (let i = 0; i < 40; i++) { x.life.update(0.1, i * 0.7, { x: 0, z: 30 }); seen.push(u ? [u.uWindT.value, u.uWindAmp.value, u.uBoat.value.x].join() : ''); } x.life.dispose(); return seen.join('|'); };
    expect(await run(false)).toBe(await run(false));
    const s = await windOf(null, true);
    for (let i = 0; i < 20; i++) s.life.update(0.1, i * 3, { x: 0, z: 30 });
    expect(s.life.wind.uniforms.uWindAmp.value).toBe(0);
    expect(s.life.wind.uniforms.uFlap.value).toBe(0);
    expect(s.life.wind.uniforms.uBoat.value.toArray()).toEqual([0, 0, 0]);
    s.life.dispose();
    const m = await windOf(null, false);
    m.life.update(0.1, 10, undefined);
    expect(m.life.wind.uniforms.uWindT.value).toBe(10);
    expect(m.life.wind.uniforms.uWindAmp.value).toBeGreaterThan(0.3);
    m.life.dispose();
  });
  it('draws no random number and no clock of its own', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislewind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: the first view (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const viewOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const named = (root, n) => { let c = 0; root.traverse((o) => { if (o.name === n) c++; }); return c; };
  it('is the same every time, and holds the same frame under reduced motion', async () => {
    const F = await import('../src/world/windislefirstview.js');
    const a = F.firstViewGeometry('high'), b = F.firstViewGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    expect(F.tuftSpots()).toEqual(F.tuftSpots());
    const x = await viewOf(null, true);
    const before = Array.from(x.life.firstview.geometry.attributes.position.array).join();
    const tuftBefore = Array.from(x.life.tufts.object.children[0].instanceMatrix.array).join();
    for (let i = 0; i < 20; i++) x.life.update(0.1, i, { x: 0, z: 30 }, null, null);
    expect(Array.from(x.life.firstview.geometry.attributes.position.array).join()).toBe(before);
    expect(Array.from(x.life.tufts.object.children[0].instanceMatrix.array).join()).toBe(tuftBefore);
    x.life.dispose();
  });
  it('stays inside its zone (the strand round the cove, the hut, the loop first legs) and off the paths, the water, the deck and the trunks', async () => {
    const F = await import('../src/world/windislefirstview.js');
    const g = F.firstViewGeometry('high'), p = g.attributes.position, C = P.COVE_WATER, trees = P.trees();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(y, 'a stone is sunk a hand into the ground at most').toBeGreaterThanOrEqual(-0.1);
      expect(y, 'every stone is a prop under 0.3 m').toBeLessThanOrEqual(Math.max(G.y(x, z), P.hillHeight(Math.hypot(x - P.HILL.x, z - P.HILL.z))) + 0.5); // under 0.3 m on flat ground; the slack is the hill's slope across a stone
      const strand = Math.hypot(x - C.cx, z - C.cz) <= 7.2, hut = Math.abs(x - P.HUT.x) <= 4 && Math.abs(z - P.HUT.z) <= 6, loop = P.pathGap(x, z) <= 3.2 && x > 0 && z > -8;
      expect(strand || hut || loop, `${x},${z}`).toBe(true);
    }
    for (const s of [...F.pathStones(), ...F.shoreStones(), ...F.flagstones()]) {
      expect(P.inWater(s.x, s.z), 'on dry land').toBe(false);
      expect(P.pathGap(s.x, s.z), 'off the paths').toBeGreaterThan(0);
      expect(trees.every((t) => Math.hypot(s.x - t.x, s.z - t.z) > 0.4 * t.s + 0.2)).toBe(true);
      expect(Math.abs(s.x - P.HUT.x) < P.HUT.w / 2 && Math.abs(s.z - P.HUT.z) < P.HUT.d / 2, 'not inside the hut').toBe(false);
    }
    for (const t of F.tuftSpots()) {
      expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.5);
      expect(P.inWater(t.x, t.z) || P.inSea(t.x, t.z)).toBe(false);
      expect(rocks.every((r) => Math.hypot(t.x - r.x, t.z - r.z) > r.r)).toBe(true);
    }
  });
  it('is two draws (the stones and strand, the grass), capped in triangles, LOW at most half, LITE none, no light, no new collider', async () => {
    const F = await import('../src/world/windislefirstview.js');
    const hi = F.firstViewGeometry('high'), lo = F.firstViewGeometry('low');
    expect(tris(hi)).toBeLessThanOrEqual(2000);
    expect(tris(hi)).toBeGreaterThan(500);
    expect(tris(lo)).toBeGreaterThan(0);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2);
    expect(tris(F.firstViewGeometry('lite'))).toBe(0);
    expect(F.tuftSpots().length).toBeLessThanOrEqual(12);
    expect(F.tuftSpots().length).toBeGreaterThan(5);
    const H = await viewOf(null), L = await viewOf({ name: 'low' }), N = await viewOf({ bare: true });
    expect(named(H.s, 'windisle:firstview')).toBe(1);
    expect(H.life.tufts.object.children.length, 'one instanced draw').toBe(1);
    expect(named(L.s, 'windisle:firstview')).toBe(1);
    expect(named(N.s, 'windisle:firstview')).toBe(0);
    expect(N.life.firstview).toBeUndefined();
    expect(H.life.tufts.stats.count).toBeLessThanOrEqual(12);
    expect(L.life.tufts.stats.count).toBeLessThanOrEqual(H.life.tufts.stats.count / 2 + 1);
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.life.firstview.castShadow).toBe(false);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('merges the rim into one mesh (two draws fewer than before) and draws no random number and no clock', async () => {
    const H = await viewOf(null);
    expect(named(H.s, 'windisle:rim')).toBe(1);
    expect(named(H.s, 'windisle:rimtop') + named(H.s, 'windisle:rimside') + named(H.s, 'windisle:rimrock')).toBe(0);
    H.life.dispose();
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislefirstview.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: undergrowth (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const grow = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const spots = (g) => { const out = []; g.object.traverse((o) => { if (o.isInstancedMesh) { const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); out.push(Array.from(m.elements).map((v) => Math.round(v * 1000)).join()); } } }); return out; };
  const trisOf = (g) => { let n = 0; g.object.traverse((o) => { if (o.isInstancedMesh) n += tris(o.geometry) * o.count; }); return n; };
  it('is the same every time, and holds the same frame under reduced motion', async () => {
    const U = await import('../src/world/windisleundergrowth.js');
    expect(U.flowerPlacements()).toEqual(U.flowerPlacements());
    const a = await grow(null), b = await grow(null);
    expect(spots(a.life.undergrowth.meadow)).toEqual(spots(b.life.undergrowth.meadow));
    expect(spots(a.life.undergrowth.meadow).length).toBeGreaterThan(10);
    const h = await grow(null, true), before = spots(h.life.undergrowth.meadow).join('|');
    for (let i = 0; i < 40; i++) h.life.update(0.1, i * 0.1, { x: -5, z: 17 });
    expect(spots(h.life.undergrowth.meadow).join('|')).toBe(before);
    for (const r of [a, b, h]) r.life.dispose();
  });
  it('grows only inside its drifts, on dry ground off every path, tree, collider and thrift cushion', async () => {
    const U = await import('../src/world/windisleundergrowth.js');
    const W = await import('../src/world/windislebirds.js');
    const solid = rocks.filter((c) => c.r > 0.3 && Math.abs(Math.hypot(c.x / 42, c.z / 34) - 1) > 0.02);
    const { meadowPlacements } = await import('../src/world/natureplantmeadow.js');
    const area = { minX: -33, maxX: 13, minZ: -2, maxZ: 22.5 };
    const all = [...U.flowerPlacements(), ...meadowPlacements({ area, ok: (x, z) => U.growsAt(x, z) && U.DRIFTS.some((d) => Math.hypot(x - d.x, z - d.z) < d.r), count: U.MEADOW_COUNT, edge: 1.4, seed: 14 })];
    expect(all.length).toBeGreaterThan(U.FLOWER_COUNT);
    for (const p of all) {
      expect(U.DRIFTS.some((d) => Math.hypot(p.x - d.x, p.z - d.z) < d.r), `${p.x},${p.z} drift`).toBe(true);
      expect(P.inSea(p.x, p.z) || P.inWater(p.x, p.z)).toBe(false);
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z} path`).toBeGreaterThan(1);
      expect(solid.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.2), `${p.x},${p.z} collider`).toBe(false);
      expect(W.THRIFT.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < 1), `${p.x},${p.z} thrift`).toBe(false);
      expect(Math.hypot(p.x - P.HILL.x, p.z - P.HILL.z)).toBeGreaterThan(P.HILL.r);
    }
    expect(U.FLOWER_COUNT).toBeLessThanOrEqual(9);
  });
  it('is two draws, at most 2,500 triangles, LOW at most half, LITE none, no light, no new collider', async () => {
    const H = await grow(null), L = await grow({ name: 'low' }), N = await grow({ bare: true });
    expect(H.life.undergrowth.meadow.object.children.length + H.life.undergrowth.flowers.object.children.length).toBe(2);
    const total = (r) => trisOf(r.life.undergrowth.meadow) + trisOf(r.life.undergrowth.flowers);
    expect(total(H)).toBeLessThanOrEqual(2500);
    expect(total(H)).toBeGreaterThan(1000);
    expect(total(L)).toBeLessThanOrEqual(total(H) / 2 + 100);
    expect(N.life.undergrowth).toBeUndefined();
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windisleundergrowth.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: water and weather (beauty pass)', () => {
  const tris = (o) => { let t = 0; o.traverse((m) => { if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return t; };
  const waterOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const snap = (r) => [r.life.water.surf.object].map((o) => Array.from(o.geometry.attributes.position.array).map((v) => Math.round(v * 1000)).join()).join('|');
  it('lays the surf round the sea edge only: outside the island, off the loop, clear of the cove mouth', async () => {
    const W = await import('../src/world/windislewater.js');
    const pts = W.seaEdge();
    expect(pts.length).toBeGreaterThan(40);
    for (const p of pts) {
      expect(Math.hypot(p.x / 42, p.z / 34), `${p.x},${p.z}`).toBeGreaterThan(1.04);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.5); // (the loop comes within a metre of the sea in the north-west corner; the coast rocks keep the cat on the land side of the ribbon)
      if (Math.hypot(p.x - 2, p.z - 31) < 5.5) expect(p.cove).toBe(0); // nothing drawn on the jetty's mouth
    }
    expect(W.seaEdge(3)).toEqual(W.seaEdge(3)); // seeded: the same every time
  });
  it('is the same every time, and holds one steady frame under reduced motion', async () => {
    const run = async () => { const x = await waterOf(null, false); for (let i = 0; i < 90; i++) x.life.update(0.1, i * 0.1, { x: 0, z: 30 }); const out = snap(x); x.life.dispose(); return out; };
    expect(await run()).toBe(await run());
    const h = await waterOf(null, true), before = snap(h);
    for (let i = 0; i < 60; i++) h.life.update(0.1, i * 0.1, { x: -5, z: 22 });
    expect(snap(h)).toBe(before);
    h.life.dispose();
  });
  it('is one draw (the sea), at most 2,500 triangles, LOW at most half, LITE nothing, no light, no new collider', async () => {
    const H = await waterOf(null), L = await waterOf({ name: 'low' }), N = await waterOf({ bare: true });
    const mine = (r) => [r.life.water.surf.object];
    expect(mine(H).every((o) => o.isMesh)).toBe(true);
    const total = (r) => mine(r).reduce((a, o) => a + tris(o), 0);
    expect(total(H)).toBeLessThanOrEqual(2500);
    expect(total(H)).toBeGreaterThan(600);
    expect(total(L)).toBeGreaterThan(0);
    expect(total(L)).toBeLessThanOrEqual(total(H) / 2 + 20);
    expect(N.life.water).toBeUndefined();
    let lights = 0; H.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislewater.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: nature corners (beauty pass)', () => {
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const cornersOf = async (tier, rm = false) => { await world(); const { build } = await import('../src/world/windisle.js'); const s = new THREE.Scene(), a = build(s), life = a.life({ tier, reducedMotion: rm }); return { s, a, life }; };
  const total = (r) => tris(r.life.corners.geometry) + r.life.cornerGrass.stats.count * r.life.cornerGrass.stats.trianglesEach;
  const snap = (r) => Array.from(r.life.corners.geometry.attributes.position.array).map((v) => Math.round(v * 1000)).join();
  it('puts every corner and tuft inside the island, on dry flat ground, beside the path but never on it, and off the colliders and the hill', async () => {
    const W = await import('../src/world/windislecorners.js');
    const solid = rocks.filter((c) => c.r > 0.3 && Math.abs(Math.hypot(c.x / 42, c.z / 34) - 1) > 0.02);
    expect(W.CORNERS.length).toBeLessThanOrEqual(8);
    for (const s of [...W.CORNERS, ...W.CORNER_TUFTS]) {
      expect(P.inSea(s.x, s.z), `${s.x},${s.z} sea`).toBe(false);
      expect(P.inWater(s.x, s.z)).toBe(false);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z} path`).toBeGreaterThan(1.4);
      expect(solid.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + 0.6), `${s.x},${s.z} collider`).toBe(false);
      expect(Math.hypot(s.x - P.HILL.x, s.z - P.HILL.z)).toBeGreaterThan(P.HILL.r);
      expect(Math.hypot(s.x - P.LAKE.x, s.z - P.LAKE.z)).toBeGreaterThan(P.LAKE.rimR + 2);
      expect(Math.max(Math.abs(s.x - P.HUT.x) - P.HUT.w / 2, Math.abs(s.z - P.HUT.z) - P.HUT.d / 2)).toBeGreaterThan(0.8); // clear of the hut's walls
      expect(G.y(s.x, s.z)).toBeLessThan(0.05);
    }
    for (const s of W.CORNERS) expect(P.pathGap(s.x, s.z)).toBeLessThanOrEqual(3.2); // beside the path: a child sees them
    const g = W.cornersGeometry('high'), b = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
    expect(b.max.y).toBeLessThan(0.45); // all of it lies low: a cat steps over, so no collider is needed
    for (let i = 0; i < g.attributes.position.count; i += 7) expect(P.pathGap(g.attributes.position.getX(i), g.attributes.position.getZ(i)), 'a piece on the path').toBeGreaterThan(0.6);
  });
  it('is the same every time, and holds one steady frame under reduced motion', async () => {
    const W = await import('../src/world/windislecorners.js');
    expect(Array.from(W.cornersGeometry().attributes.position.array)).toEqual(Array.from(W.cornersGeometry().attributes.position.array));
    const run = async () => { const x = await cornersOf(null, false); for (let i = 0; i < 60; i++) x.life.update(0.1, i * 0.1, { x: 0, z: 30 }); const out = snap(x); x.life.dispose(); return out; };
    expect(await run()).toBe(await run());
    const h = await cornersOf(null, true), grassBefore = Array.from(h.life.cornerGrass.object.children[0].matrixWorld.elements).join();
    for (let i = 0; i < 40; i++) h.life.update(0.1, i * 0.1, { x: -3, z: 21 });
    expect(Array.from(h.life.cornerGrass.object.children[0].matrixWorld.elements).join()).toBe(grassBefore);
    h.life.dispose();
  });
  it('is one painted mesh and one tuft draw, capped at 2,500 triangles, LOW at most half, LITE none, no light, no new collider', async () => {
    const H = await cornersOf(null), L = await cornersOf({ name: 'low' }), N = await cornersOf({ bare: true });
    expect(total(H)).toBeLessThanOrEqual(2500);
    expect(total(L)).toBeGreaterThan(0);
    expect(total(L)).toBeLessThanOrEqual(total(H) / 2);
    expect(N.life.corners).toBeUndefined();
    let named = 0, lights = 0; H.s.traverse((o) => { if (o.name === 'windisle:corners' || o.name === 'windisle:cornergrass') named++; if (o.isLight) lights++; });
    expect(named).toBe(2); // two new draws
    expect(lights).toBe(0);
    expect(H.a.colliders).toEqual(COLL);
    for (const r of [H, L, N]) { r.life.dispose(); r.life.dispose(); }
  });
  it('draws no random number and no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/windislecorners.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Gull Crater Isle: the big plants (beauty pass)', () => {
  const meshes = (g) => { const out = []; g.object.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
  const plantTris = (g) => meshes(g).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.count ?? 1), 0);

  it('plants the same pines and thorn scrub every time, exactly on the plan trees, off paths, water and colliders of anything else', async () => {
    const { plantPlan } = await import('../src/world/windisleplants.js');
    const a = plantPlan(), b = plantPlan();
    expect(a).toEqual(b);
    const all = [...a.pines, ...a.scrub];
    expect(all.length).toBe(P.trees().length);
    expect(a.pines.length).toBeGreaterThan(8);
    expect(a.scrub.length).toBeGreaterThan(2);
    const spots = new Set(P.trees().map((t) => t.x + ',' + t.z));
    for (const p of all) {
      expect(spots.has(p.x + ',' + p.z), 'on a plan tree').toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(1);
      expect(P.inSea(p.x, p.z)).toBe(false);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(P.zoneAt(p.x, p.z)).not.toBe('lake');
    }
    expect(new Set(a.pines.map((p) => p.scale.toFixed(2))).size).toBeGreaterThan(5); // several sizes, never copies
  });

  it('draws two instanced meshes within the triangle budget, LOW at most half, LITE the old plain trees only', async () => {
    const { createWindislePlants } = await import('../src/world/windisleplants.js');
    const hi = createWindislePlants({ tier: 'high' }), lo = createWindislePlants({ tier: 'low' }), lite = createWindislePlants({ tier: 'lite' });
    expect(meshes(hi).length).toBe(4); // pines, scrub, and the kit's two shade stand-ins (shadow pass only)
    expect(hi.stats.draws).toBe(4);
    expect(hi.stats.triangles).toBeLessThanOrEqual(6500);
    const count = (g) => meshes(g).reduce((n, m) => n + (m.count ?? 0), 0);
    const crowns = (g) => meshes(g).filter((m) => m.isInstancedMesh && m.material.userData.plantUniforms).reduce((n, m) => n + m.count, 0);
    expect(crowns(hi)).toBe(P.trees().length); // LOW still draws every tree (a collider is never left bare), in the kit's cheaper shape
    expect(crowns(lo)).toBe(P.trees().length);
    expect(plantTris(lo)).toBeLessThan(plantTris(hi));
    expect(meshes(lite).length).toBe(1);
    expect(meshes(lite)[0].isInstancedMesh).toBeFalsy();
    for (const g of [hi, lo, lite]) g.dispose();
  });

  it('holds one steady frame under reduced motion, sways otherwise, and the life brings them and takes them away', async () => {
    const { createWindislePlants } = await import('../src/world/windisleplants.js');
    const held = createWindislePlants({ reducedMotion: true }), live = createWindislePlants({});
    const u = (g) => meshes(g).map((m) => m.material.userData.plantUniforms?.uTime.value);
    held.update(3, { x: 0, z: 0 }); const h1 = u(held);
    held.update(9, { x: 0, z: 0 });
    expect(u(held)).toEqual(h1);
    live.update(3); const l1 = u(live); live.update(9);
    expect(u(live)).not.toEqual(l1);
    for (const g of [held, live]) expect(() => { g.dispose(); g.dispose(); }).not.toThrow();
    const { build } = await import('../src/world/windisle.js');
    const sc = new THREE.Scene(), a = build(sc), before = sc.children.length, l = a.life({});
    expect(sc.getObjectByName('windisle:plants')).toBeTruthy();
    l.dispose();
    expect(sc.children.length).toBe(before);
  });
});
