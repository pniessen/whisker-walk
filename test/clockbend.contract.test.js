// The Clockbend contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the numbers, the spawn on a path, nothing planted in the river, and that the whole place can be walked: with the drawn walls, rails and buildings (clockbendSolids) in the way.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/clockbendplan.js';
import * as L from '../src/world/clockbendlifeplan.js';
import * as LP from '../src/world/clockbendlife.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.clockbendColliders());

const B = P.CLOCKBEND_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;

const CAT = 0.3; // how far from a solid box a cell centre must be (her middle is 0.35 m, the grid is 0.5 m)
const solids = P.clockbendSolids();
/** True where the cat could stand: inside the bounds, out of the water, clear of the drawn solids (boxes grown by her size, the keep's drum) and of the collider circles. */
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  for (const s of solids) {
    if ('r1' in s ? Math.hypot(x - s.x, z - s.z) < s.r1 + CAT : x > s.x0 - CAT && x < s.x1 + CAT && z > s.z0 - CAT && z < s.z1 + CAT) return false;
  }
  for (const c of colliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + CAT) return false;
  return true;
}
/** Flood fill on a 0.5 m grid from the spawn. */
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CLOCKBEND_SPAWN.x / step), Math.round(P.CLOCKBEND_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
}

describe('Clockbend: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.CLOCKBEND_NAME).toBe('Clockbend');
    expect(B).toEqual({ minX: -44, maxX: 44, minZ: -38, maxZ: 38 });
    expect(P.CLOCKBEND_SPAWN).toEqual({ x: 2, z: 12 });
    expect(P.parkTrees()).toHaveLength(13);
    expect(P.parkBenches()).toHaveLength(4);
    expect(P.parkTrees()).toEqual(P.parkTrees()); // seeded: the same every time
  });
  it('puts the arrival on a path, 1 m inside its edge, not in the river', () => {
    expect(P.pathGap(P.CLOCKBEND_SPAWN.x, P.CLOCKBEND_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CLOCKBEND_SPAWN.x, P.CLOCKBEND_SPAWN.z)).toBe(false);
  });
  it('keeps everything dry and inside the bounds, and trees off the paths', () => {
    for (const t of P.parkTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); expect(P.onPath(t.x, t.z)).toBe(false); }
    for (const b of P.parkBenches()) { expect(inside(b.x, b.z)).toBe(true); expect(P.inWater(b.x, b.z)).toBe(false); }
    for (const p of [P.BUS_STOP, ...P.BUS_BOXES, P.TOWER, ...P.CLOCKBEND_POIS]) { expect(inside(p.x, p.z)).toBe(true); expect(P.inWater(p.x, p.z)).toBe(false); }
  });
  it('lets the cat walk to the tower, the bus stop, the north bank, every point of interest and the foreshore', () => {
    const reach = flood();
    expect(reach(P.TOWER.x, P.TOWER.z + P.TOWER.side)).toBe(true);
    expect(reach(P.BUS_STOP.x, P.BUS_STOP.z + 1)).toBe(true);
    expect(reach(26, -12)).toBe(true); // over the east bridge
    expect(reach(-18, -12)).toBe(true); // over the west bridge
    for (const p of P.CLOCKBEND_POIS) expect(reach(p.x, p.z)).toBe(true);
    expect(reach(-20, 6.5)).toBe(true); // the foreshore, by the ramp
  });
  it('has a foreshore ramp under 10 degrees that goes through a gap in the river wall', () => {
    const r = P.FORESHORE.ramp;
    expect(Math.atan2(r.drop, Math.abs(r.fromZ - r.toZ)) * 180 / Math.PI).toBeLessThan(10);
    const wall = P.RIVER_WALL.filter(([, az, , bz]) => az === 8 && bz === 8);
    expect(wall.some(([ax, , bx]) => Math.min(ax, bx) <= r.x && r.x <= Math.max(ax, bx))).toBe(false);
  });

  it('can reach every free cell of the place from the spawn (nothing is walled in) and keeps her out of the river', () => {
    const reach = flood();
    const lost = [];
    let free = 0, reached = 0;
    for (let x = B.minX; x <= B.maxX; x += 1) {
      for (let z = B.minZ; z <= B.maxZ; z += 1) {
        if (!walkable(x, z)) continue;
        free += 1;
        if (reach(x, z)) reached += 1; else if (Math.abs(x) < B.maxX) lost.push([x, z]); // (the river's two end lines at x = bounds are its closed edge, never a place to stand)
      }
    }
    expect(free).toBeGreaterThan(3000);
    expect(lost).toEqual([]);
    expect(reached).toBeGreaterThan(3000);
    // the river: no cell of the water is within her reach
    for (let x = B.minX; x <= B.maxX; x += 0.5) for (let z = -10; z <= 8; z += 0.5) if (P.inWater(x, z)) expect(reach(x, z)).toBe(false);
  });
  it('stands nothing on a path: no solid, tree, lamp or box lies on a path centreline (her width kept clear)', () => {
    const off = [];
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
        if (!walkable(x, z)) off.push([x, z]);
      }
    }
    expect(off).toEqual([]);
    const onWall = (k) => P.RIVER_WALL.some(([ax, az, bx]) => k.z === az && k.x >= Math.min(ax, bx) && k.x <= Math.max(ax, bx)); // (the wall ends flush with a bridge rail at a path edge, on purpose)
    for (const c of colliders().filter((k) => k.r < 1 && !onWall(k))) expect(P.pathGap(c.x, c.z)).toBeGreaterThan(c.r - 0.05); // (the tower's circle is where the east path ends, on purpose)
  });
  it('keeps the foreshore ramp clear and open: the cat walks down it from the embankment to the strip, never dropped (flat ground, slope under 10 degrees)', () => {
    const reach = flood();
    const r = P.FORESHORE.ramp;
    for (let z = r.fromZ; z >= r.toZ; z -= 0.5) expect(reach(r.x, z)).toBe(true);
    expect(reach(r.x, P.FORESHORE.minZ + 1.5)).toBe(true);
    expect(reach(P.LANDING.x, P.LANDING.z + P.LANDING.d / 2 + 0.5)).toBe(true); // the top of the landing steps
  });
  it('closes the north edge with the terrace, gives every bridge a rail on each side, and keeps every drawn piece inside the bounds, dry, and the points of interest standable', () => {
    for (const d of Object.values(P.DECKS)) {
      const rails = P.bridgeRails().filter((s) => s.x0 >= d.minX - 0.01 && s.x1 <= d.maxX + 0.01);
      expect(new Set(rails.map((r) => r.x0)).size).toBe(2); // one rail line on each long side (the westfoot's stops where it crosses the foreshore strip)
      expect(rails.some((r) => r.z0 === d.minZ)).toBe(true);
    }
    expect(solids.some((s) => 'x0' in s && s.x0 <= B.minX && s.x1 >= B.maxX && s.z1 >= P.TERRACE.maxZ)).toBe(true);
    for (const p of [P.KEEP, P.BUS, P.MARKET_HALL, ...P.LAMPS]) {
      const x = p.x ?? (p.minX + p.maxX) / 2, z = p.z ?? (p.minZ + p.maxZ) / 2;
      expect(inside(x, z)).toBe(true);
      expect(P.inWater(x, z)).toBe(false);
    }
    for (const p of P.CLOCKBEND_POIS) expect(walkable(p.x, p.z)).toBe(true);
  });
});

// Slice 2 (the life): the animals are drawn from the life plan, stroll as a pure function of one clock, notice the cat, ring only existing sounds, and hold still under reduced motion.
describe('Clockbend: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  const mk = async () => {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    return build;
  };
  it('draws Tuppence, five ravens, two swans, two ducks and the two passengers, in a handful of meshes, and disposes twice cleanly', async () => {
    const build = await mk();
    const s = new THREE.Scene(), area = build(s), before = s.children.length, life = area.life({});
    expect(s.children.length).toBe(before + 3); // the life's group, the kit birds' one mesh beside it (clockbendbirds.js), and the ground dressing's one mesh (clockbendground.js)
    expect(life.group.children).toHaveLength(1 + L.RAVENS.length + L.SWANS.length + L.DUCKS.length + L.PASSENGERS.length + 1); // (+1: the terrace smoke's one mesh)
    let meshes = 0;
    life.group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(120);
    expect(() => { life.update(0.016, 0, at(2, 14)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('strolls along the plan routes only, the same way for the same clock, inside the bounds and out of the water', () => {
    const o = { x: 0, z: 0, yaw: 0 }, o2 = { x: 9, z: 9, yaw: 9 };
    for (const r of [L.TUPPENCE, ...L.RAVENS, ...L.SWANS, ...L.DUCKS]) for (let T = 0; T < 120; T += 1.7) {
      expect(LP.routePose(r.route, 0.3, T, 2, o)).toEqual(LP.routePose(r.route, 0.3, T, 2, o2));
      const xs = r.route[0].map((p) => p.x), zs = r.route[0].map((p) => p.z);
      expect(o.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9);
      expect(o.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
      expect(o.z).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9);
      expect(o.z).toBeLessThanOrEqual(Math.max(...zs) + 1e-9);
      expect(inside(o.x, o.z) && !P.inWater(o.x, o.z)).toBe(true);
    }
  });
  it('turns each animal toward the cat inside its radius and not outside it', async () => {
    const build = await mk();
    const life = build(new THREE.Scene()).life({});
    life.update(0.1, 0, at(-40, -35));
    expect(life.state().animals.every((a) => a.noticed === 0)).toBe(true);
    life.update(0.1, 0, at(L.TUPPENCE.spot.x, L.TUPPENCE.spot.z + 2));
    const t = life.state().animals.find((a) => a.name === 'tuppence');
    expect(t.noticed).toBe(1);
    expect(Math.abs(t.yaw)).toBeLessThan(1.6); // she faces the cat, who is to her south-east of her spot (+z)
    life.dispose();
  });
  it('holds still under reduced motion and moves with the clock otherwise', async () => {
    const build = await mk();
    const run = (reducedMotion) => {
      const life = build(new THREE.Scene()).life({ reducedMotion });
      const first = JSON.stringify(life.state().animals);
      for (let i = 0; i < 100; i++) life.update(0.1, i * 0.1, at(40, 30));
      const last = JSON.stringify(life.state().animals);
      life.dispose();
      return first === last;
    };
    expect(run(true)).toBe(true);
    expect(run(false)).toBe(false);
  });
  it('rings only existing sounds at the plan sound spots, while the cat is near, and nothing when she is away', async () => {
    const src = readSource('src/audiosounds.js');
    for (const spot of L.SOUND_SPOTS) expect(src, spot.kind).toMatch(new RegExp('\\b' + LP.SOUND_OF[spot.kind][0] + '\\(volume'));
    const build = await mk();
    const calls = [];
    const audioStub = new Proxy({}, { get: (_, k) => () => calls.push(k) });
    const life = build(new THREE.Scene()).life({ audio: audioStub });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(40, 30));
    expect(calls).toEqual([]);
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(2, 14.3));
    expect(calls.length).toBeGreaterThan(0);
    life.dispose();
  });
  it('keeps the life plain: no clock, no random number, and the plan imports no THREE', () => {
    for (const f of ['src/world/clockbendlifeplan.js', 'src/world/clockbendlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/clockbendlifeplan.js')).not.toMatch(/from 'three'/);
  });
});

// Slice 3 (the story, "The Quiet Clock"): four beats, walk-scoped (nothing saved), every line the same in both word sets, every spot on open ground she can reach, and a full play-through with presses.
describe('Clockbend: the story (The Quiet Clock, slice 3)', () => {
  const dir = 'src/placestory/clockbend';
  const files = ['index', 'beats', 'props', 'cue', 'spots', 'words'];
  const near = (p, d = 1.2) => ({ x: p.x, z: p.z + d });
  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  async function rig({ reducedMotion = true } = {}) {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const SR = await import('../src/placestory/clockbend/beats.js');
    const SP = await import('../src/placestory/clockbend/spots.js');
    const { start } = await import('../src/placestory/clockbend/index.js');
    const { phrase } = await import('../src/clanphrases.js');
    const scene = new THREE.Scene(), area = build(scene), life = area.life({ reducedMotion });
    const cat = new THREE.Object3D();
    const writes = [], said = [], colliders = [], items = new Map(), held = { id: null }, chimes = [];
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'clockbend', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime: () => chimes.push('chime'), trill() {}, findChime() {} } },
      ground: { y: () => 0 },
      add: (o) => { scene.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider: (c) => { colliders.push(c); },
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      hold: (id) => { if (!items.has(id)) return false; held.id = id; return true; },
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = start(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    return {
      SR, SP, phrase, scene, life, cat, writes, said, colliders, items, held, chimes, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => cat.position.set(p.x, 0, p.z),
      pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    };
  }

  it('is registered, needs no new saved key (the reserved id already holds the record) and writes nothing, no clock and no random number', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
    expect(PLACE_STORIES.clockbend.module).toBe(dir + '/index.js');
    expect(STORY_PLACE_IDS).toContain('clockbend');
    expect(Object.keys(cleanPlaceStories({ clockbend: { step: 2, flags: 1 } }))).toEqual(['clockbend']);
    const src = files.map((f) => readSource(dir + '/' + f + '.js')).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource(dir + '/beats.js')).not.toMatch(/from 'three'/);
  });
  it('puts every story spot on open ground, reached from the arrival, with the key hook clear of everything solid; the finds are on the foreshore', async () => {
    const SP = await import('../src/placestory/clockbend/spots.js');
    const reach = flood();
    const spots = { tuppence: near(SP.TUPPENCE_AT, 0.5), raven: near(SP.RAVEN_AT, 1), hook: near(SP.HOOK, 1.4), chip: SP.FINDS.chip, button: SP.FINDS.button, key: SP.FINDS.key, perch: SP.PERCH };
    for (const [name, p] of Object.entries(spots)) { expect(walkable(p.x, p.z), name + ' is open').toBe(true); expect(reach(p.x, p.z), name + ' is reached').toBe(true); }
    const F = P.FORESHORE;
    for (const p of [SP.FINDS.chip, SP.FINDS.button, SP.FINDS.key, SP.PERCH]) expect(p.x >= F.minX && p.x <= F.maxX && p.z >= F.minZ && p.z <= F.maxZ).toBe(true);
    for (const c of colliders()) expect(Math.hypot(SP.HOOK.x - c.x, SP.HOOK.z - c.z) - c.r, 'the hook post stands clear of a solid at ' + c.x + ',' + c.z).toBeGreaterThan(SP.HOOK_POST_R + 0.3);
    expect(P.pathGap(SP.HOOK.x, SP.HOOK.z)).toBeGreaterThan(0.3); // (off the path: the post never shuts a path)
  });
  it('says its lines in plain words that are the same in both word sets, with nothing from the series, short and without danger', async () => {
    const { CLOCKBEND_LINES } = await import('../src/placestory/clockbend/words.js');
    const { phrase } = await import('../src/clanphrases.js');
    const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
    const ids = Object.keys(CLOCKBEND_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    for (const text of family) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(CLOCKBEND_LINES)) expect(text, id).toMatch(/^(E — )?[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|drown|lost|stole|thief|london/);
    for (const id of ids.filter((k) => k.startsWith('clockbend.story.'))) expect(phrase(id).length, id).toBeLessThanOrEqual(130);
  });
  it('moves the hands from five to four to four and the raven along a smooth arc that starts and ends on the ground (pure)', async () => {
    const SR = await import('../src/placestory/clockbend/beats.js');
    const a = SR.handAngles(0), b = SR.handAngles(1);
    expect(a.minute).toBeCloseTo((55 / 60) * Math.PI * 2, 6);
    expect(b.minute).toBeCloseTo(Math.PI * 2, 6);
    expect(a.hour).toBeCloseTo(((3 + 55 / 60) / 12) * Math.PI * 2, 6);
    expect(b.hour).toBeCloseTo((4 / 12) * Math.PI * 2, 6);
    const A = { x: 0, z: 0 }, Z = { x: 10, z: -4 };
    expect(SR.flightAt(A, Z, 0)).toEqual({ x: 0, z: 0, lift: 0 });
    expect(SR.flightAt(A, Z, 1).lift).toBeCloseTo(0, 9);
    expect(SR.flightAt(A, Z, 0.5).lift).toBeGreaterThan(1);
    expect(SR.beatAfter(SR.BEAT.HELLO, { greeted: false, flown: true, keyTaken: true, hung: true })).toBe(SR.BEAT.HELLO); // (never skips a beat)
  });
  it('says what to press by the lying brass key, from a step away, and E takes it (play-test 15)', async () => {
    const r = await rig();
    const { story, SR, SP, phrase } = r;
    r.at(near(SP.TUPPENCE_AT, 1.5)); r.press(); r.frame();
    r.at(near(SP.RAVEN_AT, 1.5)); r.press(); r.frames(SR.FLY_S + 1);
    expect(story.beat).toBe(SR.BEAT.KEY);
    r.at(near(SP.FINDS.key, 3.5));
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.FINDS.key, 2.4));
    expect(r.press()).toBe(phrase('clockbend.prompt.key'));
    r.frame();
    expect(r.held.id).toBe('key');
    expect(story.beat).toBe(SR.BEAT.HOOK);
  });
  it('plays from the start to the end with presses: hello, the raven, the shiny things, the key on the hook, the clock moves and chimes, a rainbow; nothing is saved', async () => {
    const r = await rig();
    const { story, SR, SP, phrase } = r;
    r.at(SP.TUPPENCE_AT); r.frame();
    expect(story.beat).toBe(SR.BEAT.HELLO);
    expect(r.said[0]).toBe(phrase('clockbend.story.look'));
    expect(r.colliders).toHaveLength(1); // the hook's post
    r.at({ x: 30, z: 30 });
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.TUPPENCE_AT, 1.5));
    expect(r.press()).toBe(phrase('clockbend.prompt.hello'));
    r.frame();
    expect(story.beat).toBe(SR.BEAT.RAVEN);
    r.at(near(SP.TUPPENCE_AT, 1.5));
    expect(story.prompt(r.cat.position)).toBeNull(); // (hello is said once)
    r.at(near(SP.RAVEN_AT, 1.5));
    expect(r.press()).toBe(phrase('clockbend.prompt.raven'));
    expect(story.state.ravenOut).toBe(true);
    expect(r.scene.getObjectByName('clockbend:raven0').visible).toBe(false); // (the life's oldest raven is out on its flight: not two of it)
    r.frames(SR.FLY_S + 1);
    expect(story.beat).toBe(SR.BEAT.KEY);
    expect([...r.items.keys()].sort()).toEqual(['button', 'chip', 'key']);
    expect(r.said).toContain(phrase('clockbend.story.landed'));
    // a small find is simply kept; the key stays in her mouth
    r.pick('chip');
    expect(r.items.has('chip')).toBe(false);
    expect(r.held.id).toBeNull();
    expect(r.said).toContain(phrase('clockbend.story.chip'));
    r.pick('button');
    expect(r.said).toContain(phrase('clockbend.story.button'));
    expect(story.beat).toBe(SR.BEAT.KEY);
    r.pick('key');
    expect(story.beat).toBe(SR.BEAT.HOOK);
    expect(r.said).toContain(phrase('clockbend.story.key'));
    // the hook says what to press, only by the hook and only with the key
    r.at(near(SP.HOOK, 5));
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.HOOK, 1.4));
    expect(r.press()).toBe(phrase('clockbend.prompt.hook'));
    expect(story.state.hung).toBe(true);
    r.frames(SR.SWEEP_S + 0.5);
    expect(r.said).toContain(phrase('clockbend.story.chime'));
    r.frames(3);
    expect(r.chimes).toHaveLength(3); // (the three notes of the clock's tune)
    r.frames(SR.RAINBOW_S + 1);
    expect(story.beat).toBe(SR.BEAT.TOLD);
    expect(r.said.at(-1)).toBe(phrase('clockbend.story.told'));
    expect(r.scene.getObjectByName('clockbend-story:rainbow').children[0].material.opacity).toBeGreaterThan(0.3);
    r.frames(5);
    expect(r.chimes).toHaveLength(3);
    expect(r.writes).toEqual([]);
    story.dispose();
    expect(r.scene.getObjectByName('clockbend:raven0').visible).toBe(true); // (the life is its own again)
    r.life.dispose();
  });
  it('cannot stall: ninety seconds of nothing and the story takes the next step itself, all the way to the end, and nothing is saved', async () => {
    const r = await rig();
    r.at(r.SP.TUPPENCE_AT);
    for (let i = 0; i < 12 && r.story.beat !== r.SR.BEAT.TOLD; i++) r.frames(r.SR.NUDGE_S + 12);
    expect(r.story.beat).toBe(r.SR.BEAT.TOLD);
    expect(r.writes).toEqual([]);
    r.story.dispose();
    r.life.dispose();
  });
  it('moves the raven under motion, and draws the hands at five to four from the first frame', async () => {
    const r = await rig({ reducedMotion: false });
    const hands = r.scene.getObjectByName('clockbend-story:hands');
    expect(hands.children).toHaveLength(4);
    expect(hands.children[0].children[3].rotation.z).toBeCloseTo(-r.SR.handAngles(0).minute, 6);
    r.at(r.SP.TUPPENCE_AT); r.press();
    r.at(near(r.SP.RAVEN_AT, 1.5));
    r.frame();
    r.press();
    const raven = r.scene.getObjectByName('clockbend-story:raven');
    r.frames(r.SR.FLY_S / 2);
    expect(raven.position.y).toBeGreaterThan(1);
    expect(r.items.size).toBe(0); // (still flying: nothing lies on the pebbles yet)
    r.frames(r.SR.FLY_S);
    expect(r.items.size).toBe(3);
    expect(raven.position.y).toBeCloseTo(0, 6);
    r.story.dispose();
    r.life.dispose();
  });
  it('asks for the shared cue marks only: a goal, a caller, and the key to take', async () => {
    const r = await rig();
    const { story, SR, SP } = r;
    r.at(SP.TUPPENCE_AT); r.frame();
    expect(story.cue()).toMatchObject({ key: '1.hello', goal: SP.TUPPENCE_AT });
    r.at(near(SP.TUPPENCE_AT, 1.5)); r.press(); r.frame();
    expect(story.cue()).toMatchObject({ key: '2.raven', goal: SP.RAVEN_AT });
    r.at(near(SP.RAVEN_AT, 1.5)); r.press(); r.frames(SR.FLY_S + 1);
    expect(story.beat).toBe(SR.BEAT.KEY);
    expect(story.cue()).toMatchObject({ key: '3.finds', goal: SP.FINDS.key, take: [{ id: 'key' }] });
    r.pick('key');
    expect(story.cue()).toMatchObject({ key: '4.hook', goal: SP.HOOK });
    r.story.dispose();
    r.life.dispose();
  });
  it('says what to do with the raven and the brass key (play-test 2026-12-22): an action, the thing, and where', async () => {
    const r = await rig();
    const { story, SR, SP } = r;
    const say = () => story.cue().cueText;
    r.at(SP.TUPPENCE_AT); r.frame();
    expect(say()).toMatch(/^Say hello to Tuppence/);
    r.at(near(SP.TUPPENCE_AT, 1.5)); r.press(); r.frame();
    expect(say()).toMatch(/^Ask the oldest raven/);
    r.at(near(SP.RAVEN_AT, 1.5)); r.press(); r.frames(SR.FLY_S + 1);
    expect(say()).toMatch(/^Pick up the brass key, on the pebbles/);
    r.pick('key');
    expect(say()).toMatch(/^(Carry|Hang) the key\b.*\bhook\b/);
    r.story.dispose();
    r.life.dispose();
  });
  it('smokes from five terrace pots: placed on the drawn pots, deterministic, capped, half on low, none on lite, still under reduced motion, no light or collider, one draw', async () => {
    const S = await import('../src/world/clockbendsmoke.js');
    const T = P.TERRACE, pots = S.smokingPots();
    expect(S.smokingPots()).toEqual(pots); // same every time
    expect(pots).toHaveLength(5);
    for (const p of pots) { // over the terrace's chimney row, above the roof, and in front of the north wall's far side
      expect(p.x).toBeGreaterThan(T.minX); expect(p.x).toBeLessThan(T.maxX);
      expect(p.z).toBeGreaterThan(T.minZ); expect(p.z).toBeLessThan(T.maxZ);
      expect(p.y).toBeGreaterThan(8);
    }
    expect(new Set(pots.map((p) => p.x)).size).toBe(5);
    for (const c of colliders()) for (const p of pots) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r); // no pot is a collider's neighbour: nothing was added
    for (const p of pots) for (let t = 0; t < 40; t += 1.3) for (let i = 0; i < 6; i++) {
      const a = S.terracePuffAt(p, i, 6, t);
      expect(a.y).toBeGreaterThanOrEqual(p.y); expect(a.y).toBeLessThan(p.y + 4.5); // rises from the pot, never far
      expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeLessThan(4); // drifts a few metres only
      expect(a.a).toBeGreaterThanOrEqual(0); expect(a.a).toBeLessThanOrEqual(1);
    }
    expect(S.terraceSmokePerChimney(null) * 5).toBeLessThanOrEqual(30);
    expect(S.terraceSmokePerChimney({ name: 'low' }) * 5).toBeLessThanOrEqual(15);
    expect(S.terraceSmokePerChimney({ rung: 3 })).toBe(S.terraceSmokePerChimney({ name: 'low' }));
    expect(S.terraceSmokePerChimney({ name: 'lite' })).toBe(0);
    expect(S.terraceSmokePerChimney({ bare: true })).toBe(0);
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const count =(life) => life.group.children.find((o) => o.name === 'terraceSmoke')?.count ?? 0;
    const lights = (s) => { let n = 0; s.traverse((o) => { if (o.isLight) n++; }); return n; };
    const make = (ctx) => { const s = new THREE.Scene(), l = build(s).life(ctx); return { s, l }; };
    const full = make({}), low = make({ tier: { name: 'low' } }), lite = make({ tier: { name: 'lite' } });
    expect(count(full.l)).toBe(30); expect(count(low.l)).toBe(15); expect(count(lite.l)).toBe(0);
    expect(lights(full.s)).toBe(0);
    const smoke = full.l.group.getObjectByName('terraceSmoke');
    expect(smoke.castShadow).toBe(false); expect(smoke.userData.noCast).toBe(true);
    let draws = 0; full.l.group.traverse((o) => { if (o.name === 'terraceSmoke') draws++; });
    expect(draws).toBe(1); // one InstancedMesh, one draw
    expect(smoke.geometry.attributes.position.count / 3).toBe(20); // 20 triangles a puff (a detail-0 icosahedron: 60 vertices)
    const a = smoke.instanceMatrix.array.slice(); full.l.update(1, 0, undefined); full.l.update(1, 0, undefined);
    expect(Array.from(smoke.instanceMatrix.array)).not.toEqual(Array.from(a)); // it moves
    for (const x of [full, low, lite]) x.l.dispose();
    for (const reducedMotion of [true]) {
      const still = make({ reducedMotion }), s2 = still.l.group.getObjectByName('terraceSmoke'), first = s2.instanceMatrix.array.slice();
      for (let i = 0; i < 50; i++) still.l.update(0.1, i * 0.1, undefined);
      expect(Array.from(s2.instanceMatrix.array)).toEqual(Array.from(first)); // the same frame every time
      still.l.dispose();
    }
    expect(readSource('src/world/clockbendsmoke.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light/);
  });
  it('is on the editions list as part of the Clockbend line, behind ?clockbend', () => {
    const j = JSON.parse(readSource('features/worlds/clockbend.json'));
    expect(j.row).toMatchObject({ storyPlace: true, storyRecord: 'clockbend', walksKey: 'clockbend' });
    expect(j.edition.switches).toEqual(['?clockbend']);
    expect(j.edition.desc).toMatch(/story/);
  });
});

// Beauty pass "rock and bark" (clockbendrock.js): worn stone, brick and bark laid on the faces the place already draws. One mesh, seeded, no collider, no clock.
describe('Clockbend: rock and bark (beauty pass)', () => {
  const R = () => import('../src/world/clockbendrock.js');
  const verts = (s) => Array.from({ length: s.pos.length / 3 }, (_, i) => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]]);
  it('is seeded: the same sheet every time, and it never changes the plan', async () => {
    const { rockSheet } = await R();
    const a = rockSheet(1), b = rockSheet(1);
    expect(a.pos).toEqual(b.pos);
    expect(a.col).toEqual(b.col);
    expect(P.parkTrees()).toHaveLength(13);
  });
  it('keeps to its triangle budget: at most 2,500 in full, LOW at most half, LITE none', async () => {
    const { rockSheet, rockLevel, rockTriangles } = await R();
    const full = rockTriangles(1), low = rockTriangles(0.5);
    expect(full).toBeGreaterThan(1500);
    expect(full).toBeLessThanOrEqual(2500);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(low).toBeGreaterThan(0);
    expect(rockSheet(0).pos).toHaveLength(0);
    expect([rockLevel('high'), rockLevel('low'), rockLevel('lite'), rockLevel({ name: 'low' }), rockLevel({ name: 'lite' }), rockLevel({ bare: true }), rockLevel({ rung: 4 }), rockLevel({ rung: 7 }), rockLevel(undefined)]).toEqual([1, 0.5, 0, 0.5, 0, 0, 0.5, 0, 1]);
  });
  it('lies inside its zone, hugs a drawn solid or a trunk (no new standing thing), and never rests in the middle of a path', async () => {
    const { rockSheet } = await R();
    const trees = P.parkTrees().map((t) => ({ x: t.x, z: t.z, r: 0.4 * t.s + 0.3 }));
    const near = 0.45;
    for (const [x, y, z] of verts(rockSheet(1))) {
      expect(x).toBeGreaterThanOrEqual(B.minX - 0.5); expect(x).toBeLessThanOrEqual(B.maxX + 0.5);
      expect(z).toBeGreaterThanOrEqual(P.TERRACE.minZ - 0.1); expect(z).toBeLessThanOrEqual(B.maxZ);
      expect(y).toBeGreaterThanOrEqual(-0.001); expect(y).toBeLessThan(15.5);
      const onSolid = solids.some((s) => ('r1' in s ? Math.hypot(x - s.x, z - s.z) <= s.r1 + near : x >= s.x0 - near && x <= s.x1 + near && z >= s.z0 - near && z <= s.z1 + near)) || trees.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r);
      expect(onSolid).toBe(true);
      expect(P.pathGap(x, z)).toBeGreaterThan(-0.7);
    }
  });
  it('is one mesh in the scene (none on LITE), casts no shadow, moves nothing, and reads no clock or random number', async () => {
    const { drawRock } = await R();
    const scene = new THREE.Scene();
    expect(drawRock(scene, 'lite')).toBeNull();
    expect(drawRock(scene, { name: 'lite' })).toBeNull();
    expect(scene.children).toHaveLength(0);
    const m = drawRock(scene, 'high');
    expect(scene.children).toHaveLength(1);
    expect(m.name).toBe('clockbendrock');
    expect(m.castShadow).toBe(false);
    expect(m.geometry.attributes.position.count / 3).toBeLessThanOrEqual(2500);
    expect(m.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender); // nothing animates, so reduced motion holds the same still frame
    expect(readSource('src/world/clockbendrock.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
    const low = drawRock(new THREE.Scene(), 'low');
    expect(low.geometry.attributes.position.count).toBeLessThan(m.geometry.attributes.position.count / 2 + 1);
  });
  it('birds: two swans on the pond water and three ravens off the paths, trees and keep, seeded, capped, half on LOW, none on LITE, steady under reduced motion, one draw, no light or collider', async () => {
    stubCanvasDocument();
    const B = await import('../src/world/clockbendbirds.js');
    const run = (tier, reducedMotion = false, cat = null, seconds = 240) => {
      const scene = new THREE.Scene(), b = B.createClockbendBirds({ scene, tier, reducedMotion });
      const seen = [];
      for (let t = 0; t <= seconds; t += 0.5) { b.update(t, cat); if (t % 10 === 0) for (const k of b.birds) seen.push([k.x, k.z, k.y]); }
      return { scene, b, seen };
    };
    // where they start: inside the bounds, swans in the water (dry-land rules do not apply to them), ravens on the keep lawn off every path, tree and collider
    for (const h of B.HOMES) {
      expect(inside(h.x, h.z)).toBe(true);
      if (h.kind === 'duck') expect(P.inWater(h.x, h.z)).toBe(true);
      else { expect(P.inWater(h.x, h.z)).toBe(false); expect(P.pathGap(h.x, h.z)).toBeGreaterThan(0.6); for (const c of colliders()) expect(Math.hypot(h.x - c.x, h.z - c.z)).toBeGreaterThan(c.r + 0.8); }
      expect(B.birdOk(h.x, h.z)).toBe(true);
    }
    // wherever they wander (alone, and with the cat walking the lawn path among them), they stay where birdOk says
    for (const cat of [null, { x: 3, z: -20 }]) {
      const { seen, b } = run(undefined, false, cat);
      for (const [x, z] of seen) expect([x, z, B.birdOk(x, z)]).toEqual([x, z, true]);
      b.dispose();
    }
    // the same seed gives the same flock
    const a1 = run(), a2 = run();
    expect(a2.seen).toEqual(a1.seen);
    // counts and triangles: five on full (one mesh, one draw, at most 2,500 triangles), a swan and a raven on LOW (at most half), none on LITE
    const hi = a1.b.info, lo = run({ rung: 4 }).b.info, lite = run({ bare: true }).b.info;
    expect(hi).toMatchObject({ count: 5, drawCalls: 1 });
    expect(hi.triangles).toBeLessThanOrEqual(2500);
    expect(lo.count).toBe(2);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2);
    expect(lite).toMatchObject({ count: 0, triangles: 0, drawCalls: 0 });
    expect(a1.scene.children).toHaveLength(1);
    a1.scene.traverse((o) => { expect(o.isLight || o.isPointLight).toBeFalsy(); });
    expect([...a1.b.replaces].sort()).toEqual(['raven2', 'raven3', 'raven4', 'swan0', 'swan1']);
    expect([...run({ rung: 4 }).b.replaces].sort()).toEqual(['raven4', 'swan0']);
    expect(run({ bare: true }).b.replaces.size).toBe(0);
    // reduced motion: one steady frame
    const still = run(undefined, true, { x: 3, z: -20 }, 60);
    expect(new Set(still.seen.map((p) => p.join())).size).toBe(5);
    expect(run(undefined, true, null, 5).seen).toEqual(run(undefined, true, { x: 3, z: -20 }, 5).seen);
    const mesh = a1.scene.children[0].children[0];
    expect(mesh.isMesh).toBe(true);
    for (const r of [a1, a2, still]) r.b.dispose();
    expect(a1.scene.children).toHaveLength(0);
  });
  it('birds: the life hides exactly the plain figures a kit bird stands in for, and nothing else', async () => {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const shown = (ctx) => { const sc = new THREE.Scene(), life = build(sc).life(ctx); const out = life.group.children.filter((c) => c.visible).length; life.dispose(); return out; };
    const all = 1 + L.RAVENS.length + L.SWANS.length + L.DUCKS.length + L.PASSENGERS.length + 1; // (+1: the terrace smoke)
    expect(shown({})).toBe(all - 5); // two swans and three ravens are the kit's
    expect(shown({ tier: { rung: 4 } })).toBe(all - 2);
    expect(shown({ tier: { bare: true } })).toBe(all - 1); // every plain figure shows (LITE has no terrace smoke)
  });
  it('is drawn by the world when its stage loads, and left out by the world on a LITE tier', async () => {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const named = (s) => s.children.filter((o) => o.name === 'clockbendrock').length;
    const full = new THREE.Scene(); build(full);
    const lite = new THREE.Scene(); build(lite, { water: { quality: { name: 'lite' } } });
    expect(named(full)).toBe(1);
    expect(named(lite)).toBe(0);
  });
});

// Beauty pass "big plants" (clockbendtrees.js): the park's crowns are the nature kit's own, planes and poplars, on the trunks the place already draws.
describe('Clockbend: big plants (beauty pass)', () => {
  const T = () => import('../src/world/clockbendtrees.js');
  const OLD_LUMPS = 5 * 80; // what a tree's old crown drew: five detail-1 icosahedra
  const meshesOf = (scene) => scene.children.flatMap((g) => g.children);
  it('is seeded and keeps to the plan: every crown stands on a planted trunk (so on its collider), off the paths, inside its lawn', async () => {
    const { crownPlan } = await T();
    const a = crownPlan(), b = crownPlan();
    expect(a).toEqual(b);
    const all = [...a.plane, ...a.poplar];
    expect(a.plane).toHaveLength(6);
    expect(all.length).toBeLessThanOrEqual(P.parkTrees().length);
    expect(all.length).toBeGreaterThanOrEqual(P.parkTrees().length - 1); // only a twin trunk shares one crown
    for (const c of all) {
      expect(P.parkTrees().some((t) => Math.hypot(t.x - c.x, t.z - c.z) < 0.6)).toBe(true);
      expect(P.pathGap(c.x, c.z)).toBeGreaterThan(1);
      expect(P.LAWNS.some((l) => c.x >= l.minX && c.x <= l.maxX && c.z >= l.minZ && c.z <= l.maxZ)).toBe(true);
      expect(inside(c.x, c.z)).toBe(true);
    }
    expect(P.parkTrees()).toHaveLength(13); // the plan, the colliders and the walk are untouched
  });
  it('keeps to its budget: two draws, at most 2,500 triangles more than the lumps it replaces, LOW at most half, LITE none', async () => {
    const { drawCrowns, crownTriangles } = await T();
    const tri = (tier) => { const scene = new THREE.Scene(), done = drawCrowns(scene, tier); return { done, tris: crownTriangles(), meshes: meshesOf(scene).length }; };
    const full = tri('high'), low = tri('low'), lite = tri('lite');
    expect(full.meshes).toBe(2);
    expect(full.done.size).toBe(12);
    expect(full.tris).toBeGreaterThan(5000);
    expect(full.tris - OLD_LUMPS * P.parkTrees().length).toBeLessThanOrEqual(2500);
    expect(low.tris).toBeLessThanOrEqual(full.tris / 2);
    expect(low.tris).toBeGreaterThan(0);
    expect(low.done.size).toBeLessThan(full.done.size); // the trees LOW drops keep their old crowns: the stage reads this set
    expect(lite.done.size).toBe(0); expect(lite.tris).toBe(0); expect(lite.meshes).toBe(0);
  });
  it('is the nature kit, with no light, no collider, no random number and no clock of its own, and casts no shadow', async () => {
    const { drawCrowns } = await T();
    const scene = new THREE.Scene();
    drawCrowns(scene, 'high');
    for (const m of meshesOf(scene)) { expect(m.isInstancedMesh).toBe(true); expect(m.castShadow).toBe(false); }
    scene.traverse((o) => expect(o.isLight).toBeFalsy());
    const src = readSource('src/world/clockbendtrees.js');
    expect(src).toMatch(/from '\.\/natureplantwoody\.js'/);
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders/);
  });
  it('sways with the walk clock, and holds one still frame under reduced motion', async () => {
    const { drawCrowns, tickCrowns } = await T();
    const uTime = (scene) => meshesOf(scene).map((m) => m.material.userData.plantUniforms.uTime.value);
    const moving = new THREE.Scene(); drawCrowns(moving, 'high', false);
    tickCrowns(3, undefined); tickCrowns(9.5, undefined);
    expect(uTime(moving).every((v) => v === 9.5)).toBe(true);
    const still = new THREE.Scene(); drawCrowns(still, 'high', true);
    const held = uTime(still);
    tickCrowns(3, undefined); tickCrowns(9.5, { x: 0, z: 0 });
    expect(uTime(still)).toEqual(held);
  });
  it('leaves the old crown on exactly the trunks that have no kit crown, and the stage draws its trunk either way', async () => {
    const { drawCrowns, crowned } = await T();
    const done = drawCrowns(new THREE.Scene(), 'low');
    const bare = P.parkTrees().filter((t) => !crowned(done, t));
    expect(bare.length).toBeGreaterThan(0);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/leafy: crowned\(done, t\) \? -1 : 4/);
  });
});

// Beauty pass "landmark and walls" (clockbendlandmark.js, clockbendroof.js): the clock tower built like a real one, pitched slate roofs on the terrace. One mesh, seeded, no collider, no clock.
describe('Clockbend: landmark and walls (beauty pass)', () => {
  const L = () => import('../src/world/clockbendlandmark.js');
  const verts = (s) => Array.from({ length: s.pos.length / 3 }, (_, i) => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]]);
  it('is seeded: the same sheet every time', async () => {
    const { landmarkSheet } = await L();
    const a = landmarkSheet(1), b = landmarkSheet(1);
    expect(a.pos).toEqual(b.pos);
    expect(a.col).toEqual(b.col);
  });
  it('keeps to its budget: under 1,500 triangles more than the slabs it replaces, LOW at most half, LITE none', async () => {
    const { landmarkSheet, landmarkLevel, landmarkTriangles } = await L();
    const full = landmarkTriangles(1), low = landmarkTriangles(0.5), saved = 12 * 12 - 12 * 8;
    expect(full).toBeGreaterThan(1000);
    expect(full - saved).toBeLessThanOrEqual(1500);
    expect(low - saved).toBeLessThanOrEqual((full - saved) / 2 + 1);
    expect(low).toBeGreaterThan(0);
    expect(landmarkSheet(0).pos).toHaveLength(0);
    expect([landmarkLevel('high'), landmarkLevel('low'), landmarkLevel('lite'), landmarkLevel({ bare: true })]).toEqual([1, 0.5, 0, 0]);
  });
  it('lies on the tower and the terrace roofs only, above the cat\'s reach, so it is off every path and collider', async () => {
    const { landmarkSheet } = await L();
    const { x, z, side } = P.TOWER, reach = side / 2 + 0.7;
    for (const [vx, vy, vz] of verts(landmarkSheet(1))) {
      const onTower = Math.abs(vx - x) <= reach && Math.abs(vz - z) <= reach;
      const onRoof = vz >= P.TERRACE.minZ - 0.1 && vz <= P.TERRACE.maxZ + 0.5 && vx >= P.TERRACE.minX - 0.2 && vx <= P.TERRACE.maxX + 0.2;
      expect(onTower || onRoof).toBe(true);
      if (onTower) expect(vy).toBeGreaterThanOrEqual(0.9 - 0.001);
      else expect(vy).toBeGreaterThan(6);
    }
  });
  it('is one mesh (none on LITE), casts no shadow, moves nothing, and reads no clock or random number', async () => {
    const { drawLandmark } = await L();
    const scene = new THREE.Scene();
    expect(drawLandmark(scene, 'lite')).toBeNull();
    expect(scene.children).toHaveLength(0);
    const m = drawLandmark(scene, 'high');
    expect(m.name).toBe('clockbendlandmark');
    expect(m.castShadow).toBe(false);
    expect(m.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender); // nothing animates, so reduced motion holds the same still frame
    for (const f of ['clockbendlandmark', 'clockbendroof']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
    const low = drawLandmark(new THREE.Scene(), 'low');
    expect(low.geometry.attributes.position.count).toBeLessThan(m.geometry.attributes.position.count / 2 + 1);
  });
  it('gives every terrace house a pitched roof on every tier (a rebuilt thing is never a hole)', async () => {
    const { roofShape } = await import('../src/world/clockbendroof.js');
    for (let i = 0; i < P.TERRACE.houses; i++) { const g = roofShape(i); expect(g.rise).toBeGreaterThan(1); expect(g.zm).toBeGreaterThan(P.TERRACE.minZ); expect(g.zm).toBeLessThan(g.zf); }
    expect(readSource('src/world/clockbendtown.js')).toMatch(/terraceRoof\(ink, i,/);
  });
});

describe('Clockbend: the painted ground (beauty pass, second round)', () => {
  const G = () => import('../src/world/clockbendground.js');
  const buildIn = async (tier, reducedMotion = false) => {
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const scene = new THREE.Scene(), area = build(scene, {});
    const life = area.life({ scene, tier, reducedMotion });
    return { scene, life };
  };
  const tris = (scene) => { const d = scene.getObjectByName('natureground:dressing'); return d?.isMesh ? d.geometry.attributes.position.count / 3 : 0; };
  it('paints the lawn mesh itself, edge to edge (no new sheet), and puts the flat floors into it: slabs on the paving, calm tarmac on the street', async () => {
    const { CLOCKBEND_GROUND_RECIPE: R } = await G();
    expect(R.box).toEqual({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
    expect(R.size).toBeLessThanOrEqual(1024);
    const { scene, life } = await buildIn(null);
    const lawn = scene.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    expect(lawn.material.isPaintedGround).toBe(true);
    expect(scene.children.filter((c) => c.name.startsWith('natureground') && c.name !== 'natureground:dressing')).toEqual([]);
    const { paintBytes } = await import('../src/world/natureground.js');
    const b = paintBytes(R), at = (x, z) => b.data[(Math.floor(((z - R.box.minZ) / 120) * b.h) * b.w + Math.floor(((x - R.box.minX) / 120) * b.w)) * 4 + 3] / 255;
    expect(at(-30, 10.5)).toBeGreaterThan(0.4); // paving: the flagstone pattern
    expect(at(-30, 17.3)).toBeLessThan(0.25); // the street: calm
    expect(at(-10, -25)).toBeLessThan(0.25); // the lawn: calm tone and grain
    life.dispose();
    expect(lawn.material.isPaintedGround).toBeFalsy();
  });
  it('strews the dressing in the park lawns only: same every time, capped, off paths, colliders and water; half or less on LOW, none on LITE; steady under reduced motion', async () => {
    const { clockbendDressingPlacements: plan } = await G();
    const a = plan();
    expect(plan()).toEqual(a);
    expect(a.length).toBeLessThanOrEqual(80);
    for (const p of a) {
      expect(P.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0);
      expect(P.inWater(p.x, p.z)).toBe(false);
      expect(p.z).toBeLessThan(-10);
      expect(colliders().every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r), `${p.kind} ${p.x},${p.z}`).toBe(true);
    }
    const hi = await buildIn(null), lo = await buildIn({ name: 'low', rung: 3 }), lite = await buildIn({ name: 'low', label: 'lite', rung: 5 }), still = await buildIn(null, true);
    expect(tris(hi.scene)).toBeGreaterThan(1000);
    expect(tris(hi.scene)).toBeLessThanOrEqual(2500);
    expect(tris(lo.scene)).toBeLessThanOrEqual(tris(hi.scene) * 0.7);
    expect(tris(lo.scene)).toBeGreaterThan(0);
    expect(tris(lite.scene)).toBe(0);
    expect(tris(still.scene)).toBe(tris(hi.scene));
    for (const x of [hi, lo, lite, still]) x.life.dispose();
    expect(hi.scene.getObjectByName('natureground:dressing')).toBeUndefined();
  });
  it('keeps the foreshore beach (and its ramp) drawn above the river, for the Low-Tide Box job', () => {
    const shore = readSource('src/world/clockbendstageb.js').match(/function drawShore[\s\S]*?\n}\n/)[0];
    const sands = [...shore.matchAll(/flat\(ink, 'sand', ([^;]*?)\);/g)].map((m) => m[1]);
    expect(sands.length).toBe(2); // the strip and the ramp
    expect(sands[0]).toContain('F.minX, F.maxX, F.minZ, F.maxZ');
    expect(readSource('src/world/clockbend.js')).toMatch(/y: 0\.03,/); // the river's surface
    for (const a of sands) expect(Number(a.split(',')[4])).toBeGreaterThan(0.03);
  });
  it('reads no clock or random number', () => {
    expect(readSource('src/world/clockbendground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
  });
});

describe('Clockbend: light and color (beauty pass)', () => {
  const Lt = () => import('../src/world/clockbendlight.js');
  const tris = (m) => (m ? m.geometry.index.count / 3 : 0);
  it('is seeded, and every fan stands inside the bounds and off the water', async () => {
    const { lightPlan } = await Lt();
    expect(lightPlan()).toEqual(lightPlan());
    for (const f of lightPlan()) {
      expect(inside(f.x, f.z)).toBe(true);
      expect(P.inWater(f.x, f.z)).toBe(false);
    }
  });
  it('keeps to its budget: one draw, at most 500 triangles, LOW at most half, LITE none', async () => {
    const { fansFor, buildLight, MAX_TRIANGLES } = await Lt();
    const full = buildLight(fansFor(1)), low = buildLight(fansFor(0.5)), lite = buildLight(fansFor(0));
    expect(full.isMesh).toBe(true);
    expect(tris(full)).toBeLessThanOrEqual(MAX_TRIANGLES);
    expect(tris(full)).toBeGreaterThan(300);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) / 2 + 12);
    expect(tris(low)).toBeGreaterThan(0);
    expect(lite).toBeNull();
  });
  it('is one soft, unlit, shadowless mesh: no light, no collider, no random number, no clock, nothing that moves', async () => {
    const { fansFor, buildLight } = await Lt();
    const m = buildLight(fansFor(1));
    expect(m.castShadow).toBe(false); expect(m.receiveShadow).toBe(false);
    expect(m.material.transparent).toBe(true); expect(m.material.depthWrite).toBe(false);
    const a = m.geometry.getAttribute('color');
    expect(a.itemSize).toBe(4);
    for (let i = 0; i < a.count; i++) expect(a.getW(i)).toBeLessThanOrEqual(0.65); // a soft touch, never a solid patch
    const src = readSource('src/world/clockbendlight.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders|requestAnimationFrame/);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/drawLight\(scene, quality\)/);
  });
});

describe('Clockbend: nature corners (beauty pass)', () => {
  const C = () => import('../src/world/clockbendcorners.js');
  const verts = (m) => { const a = m.geometry.getAttribute('position'); return Array.from({ length: a.count }, (_, i) => [a.getX(i), a.getY(i), a.getZ(i)]); };
  const drawn = async (quality) => { const { drawCorners, cornersDrawn } = await C(); const scene = new THREE.Scene(); drawCorners(scene, quality); return { scene, n: cornersDrawn() }; };
  it('is seeded: the same corners twice give the same triangles, and the plan names three', async () => {
    const { cornerTriangles, CORNERS, buildCorners, cornersFor } = await C();
    expect(CORNERS).toHaveLength(3);
    expect(cornerTriangles()).toEqual(cornerTriangles());
    const a = buildCorners(cornersFor(1)).geometry.getAttribute('position').array, b = buildCorners(cornersFor(1)).geometry.getAttribute('position').array;
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(readSource('src/world/clockbendcorners.js') + readSource('src/world/clockbendcornersgeo.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders|requestAnimationFrame/);
  });
  it('stands inside the place, off every path, out of the river and the pond, clear of the trunks, the keep and the drawn solids', async () => {
    const { buildCorners, cornersFor, GRASS_SPOTS } = await C();
    const m = buildCorners(cornersFor(1));
    const circles = P.clockbendColliders().filter((c) => c.r > 0.3); // the trunks, the tower, the keep, the boxes, the bus (the wall's little circles are the solids' boxes below)
    const boxes = P.clockbendSolids().filter((s) => 'x0' in s);
    const onShore = (x, z) => x >= P.FORESHORE.minX && x <= P.FORESHORE.maxX && z >= P.FORESHORE.minZ && z <= P.FORESHORE.maxZ;
    for (const [x, y, z] of [...verts(m), ...GRASS_SPOTS.map((g) => [g.x, 0, g.z])]) {
      expect(inside(x, z)).toBe(true);
      expect(y).toBeGreaterThan(-0.2);
      expect(y).toBeLessThan(0.9); // everything is at a cat's height
      expect(P.pathGap(x, z)).toBeGreaterThan(0.5);
      expect(P.inWater(x, z) && !onShore(x, z)).toBe(false);
      for (const c of circles) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r);
      for (const s of boxes) expect(x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1).toBe(false);
    }
  });
  it('keeps to its budget: two draws, at most 2,500 triangles in all (own and kit grass), LOW at most half of the own shapes, LITE none', async () => {
    const full = await drawn(1), low = await drawn('low'), lite = await drawn('lite');
    expect(full.n.draws).toBe(2);
    expect(full.n.own + full.n.grass).toBeLessThanOrEqual(2500);
    expect(full.n.own).toBeGreaterThan(600); // was 1000 with five corners; HQ took out two (round 2)
    expect(low.n.own).toBeLessThanOrEqual(full.n.own / 2);
    expect(low.n.own).toBeGreaterThan(0);
    expect(low.n.grass).toBeLessThanOrEqual(full.n.grass / 2 + 108); // the kit halves its own tufts (and thins the blades): nothing is halved again here
    expect(lite.n).toMatchObject({ own: 0, grass: 0, draws: 0 });
    expect(lite.scene.children).toHaveLength(0);
  });
  it('is one painted mesh and one kit call: no light, no collider, no clock of its own, the grass held still under reduced motion', async () => {
    const { drawCorners, tickCorners, CORNERS } = await C();
    const scene = new THREE.Scene();
    drawCorners(scene, 1, true);
    const grass = scene.children.find((o) => o.name.startsWith('natureplant'));
    expect(grass).toBeTruthy();
    const mesh = scene.children.find((o) => o.name === 'clockbend-corners');
    expect(mesh.castShadow).toBe(false);
    expect(mesh.geometry.getAttribute('color')).toBeTruthy();
    const before = JSON.stringify(Array.from(grass.children[0].instanceMatrix.array.slice(0, 16)));
    tickCorners(0, { x: 2, z: 12 }); tickCorners(9.7, { x: -13, z: 6 });
    expect(JSON.stringify(Array.from(grass.children[0].instanceMatrix.array.slice(0, 16)))).toBe(before);
    expect(CORNERS.map((c) => c.id)).toEqual(['nest', 'stump', 'wrack']);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/drawCorners\(scene, quality\)/);
    expect(readSource('src/world/clockbendlife.js')).toMatch(/tickCorners\(T, cat\)/);
  });
});

describe('Clockbend: wind and motion (beauty pass)', () => {
  const W = () => import('../src/world/clockbendwind.js');
  const build3 = async (quality, ctx = {}) => {
    stubCanvasDocument();
    await (await import('../src/world/clockbendstages.js')).loadClockbendStages();
    const { build } = await import('../src/world/clockbend.js');
    const s = new THREE.Scene(), a = build(s, { water: { quality } });
    return { s, l: a.life({ scene: s, ...ctx }) };
  };
  it('is seeded: the same reeds and the same leaves every time, inside the bounds, off paths, out of the water and clear of every solid', async () => {
    const { reedPlan, leafPlan, LEAVES } = await W();
    expect(reedPlan()).toEqual(reedPlan()); expect(leafPlan()).toEqual(leafPlan());
    const leaves = leafPlan();
    expect(leaves.length).toBeGreaterThan(LEAVES * 0.8); expect(leaves.length).toBeLessThanOrEqual(LEAVES);
    for (const l of leaves) { // where a leaf lands: open ground
      expect(inside(l.x1, l.z1)).toBe(true); expect(P.pathGap(l.x1, l.z1)).toBeGreaterThan(0.4); expect(P.inWater(l.x1, l.z1)).toBe(false);
      for (const s of solids) expect('r1' in s ? Math.hypot(l.x1 - s.x, l.z1 - s.z) > s.r1 : !(l.x1 > s.x0 && l.x1 < s.x1 && l.z1 > s.z0 && l.z1 < s.z1)).toBe(true);
      expect(l.y0).toBeGreaterThan(1.5); expect(l.y0).toBeLessThan(12); // it lets go inside a crown
    }
    for (const r of reedPlan()) { // reeds stand inside the pond's rim, off every path and every collider
      const pond = P.WATERS[1];
      expect(r.x).toBeGreaterThan(pond.minX); expect(r.x).toBeLessThan(pond.maxX); expect(r.z).toBeGreaterThan(pond.minZ); expect(r.z).toBeLessThan(pond.maxZ);
      expect(P.pathGap(r.x, r.z)).toBeGreaterThan(0);
      for (const c of colliders()) expect(Math.hypot(r.x - c.x, r.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('draws two meshes and at most 500 triangles, half on low, nothing on lite, no light and no collider', async () => {
    const { windTriangles, windParts, MAX_TRIANGLES } = await W();
    const probe = async (q) => {
      const x = await build3(q), n = windTriangles(), parts = windParts();
      let lights = 0; x.s.traverse((o) => { if (o.isLight) lights++; });
      x.l.dispose();
      return { n, parts, lights };
    };
    const hi = await probe('high'), lo = await probe('low'), li = await probe('lite');
    expect(hi.n).toBeGreaterThan(0); expect(hi.n).toBeLessThanOrEqual(MAX_TRIANGLES);
    expect(hi.parts.reeds.stats.draws).toBe(1); expect(hi.parts.leaves.isInstancedMesh).toBe(true); // two draws in all
    expect(hi.lights).toBe(0);
    expect(lo.n).toBeLessThan(hi.n); expect(lo.n).toBeLessThanOrEqual(hi.n / 2 + 96); // the kit keeps about half the reeds by its own rule; the leaves are every second one
    expect(li.n).toBe(0); expect(li.parts.reeds).toBe(null); expect(li.parts.leaves).toBe(null);
  });
  it('moves with the clock, no leaf hangs in the air under reduced motion, and the frame is steady', async () => {
    const { windParts, LEAF_REST_Y } = await W();
    const a = await build3('high'), parts = windParts(), at = () => Array.from(parts.leaves.instanceMatrix.array);
    const m0 = at(); a.l.update(1, 0, undefined); a.l.update(1, 0, undefined);
    expect(at()).not.toEqual(m0); // the leaves tumble down the breeze
    a.l.dispose();
    const b = await build3('high', { reducedMotion: true }), p2 = windParts(), first = Array.from(p2.leaves.instanceMatrix.array);
    for (let i = 0; i < 50; i++) b.l.update(0.1, i * 0.1, undefined);
    expect(Array.from(p2.leaves.instanceMatrix.array)).toEqual(first);
    for (let i = 0; i < first.length; i += 16) expect(first[i + 13]).toBeCloseTo(LEAF_REST_Y, 5); // every leaf lies on the lawn
    b.l.dispose();
  });
  it('keeps the pass plain: no clock, no random number, no light, no collider, and it is drawn from the stage and ticked by the life', () => {
    expect(readSource('src/world/clockbendwind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders|requestAnimationFrame/);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/drawWind\(scene, quality\)/);
    expect(readSource('src/world/clockbendlife.js')).toMatch(/tickWind\(T, cat, still\)/);
  });
});

// Beauty pass "first view" (clockbendfirst.js): the embankment's flagstones, four lamp baskets and a poplar beyond each end hedge. Two draws, no collider, no light.
describe('Clockbend: first view (beauty pass)', () => {
  const F = () => import('../src/world/clockbendfirst.js');
  const tris = (m) => (m ? m.geometry.index.count / 3 : 0);
  const total = async (q) => { const f = await F(), sc = new THREE.Scene(), m = f.drawFirst(sc, q); return { mesh: m, tris: tris(m) + f.poplarTriangles(), draws: sc.children.length, sc }; };
  it('is seeded, and every slab, leaf, basket and poplar lies in its zone, off the water, and clear of the Landing and the ramp', async () => {
    const f = await F();
    expect(f.slabPlan()).toEqual(f.slabPlan());
    expect(f.poplarPlan()).toEqual(f.poplarPlan());
    for (const s of f.slabPlan()) {
      expect(s.x - s.w / 2).toBeGreaterThanOrEqual(f.WALK.minX - 0.01); expect(s.x + s.w / 2).toBeLessThanOrEqual(f.WALK.maxX + 0.01);
      expect(s.z - s.d / 2).toBeGreaterThanOrEqual(f.WALK.minZ - 0.01); expect(s.z + s.d / 2).toBeLessThanOrEqual(f.WALK.maxZ + 0.01);
      expect(P.inWater(s.x, s.z)).toBe(false);
      const L = P.LANDING;
      expect(s.x > L.x - L.w / 2 && s.x < L.x + L.w / 2 && s.z < L.z + L.d / 2).toBe(false);
    }
    expect(f.leafPlan).toBeUndefined(); // no fallen leaves lying about as loose shapes
    for (const b of f.basketPlan()) expect(P.LAMPS.some((l) => l.x === b.x && l.z === b.z)).toBe(true); // hung on a lamp post that has a collider
    for (const p of f.poplarPlan()) { expect(inside(p.x, p.z)).toBe(false); expect(Math.abs(p.x) > B.maxX || p.z > B.maxZ).toBe(true); expect(P.pathGap(p.x, p.z)).toBeGreaterThan(1); } // past the hedges: nobody can reach it
    expect(P.parkTrees()).toHaveLength(13); // the plan and the colliders are untouched
  });
  it('keeps to its budget: two draws, at most 1,500 triangles, LOW at most half, LITE none', async () => {
    const full = await total('high'), low = await total('low'), lite = await total('lite');
    expect(full.draws).toBe(2);
    expect(full.tris).toBeGreaterThan(900);
    expect(full.tris).toBeLessThanOrEqual(1500);
    expect(low.tris).toBeLessThanOrEqual(full.tris / 2);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite).toMatchObject({ mesh: null, tris: 0, draws: 0 });
  });
  it('is lit, casts no shadow, has no light, no random number and no clock of its own, and holds the life\'s still time under reduced motion', async () => {
    const { sc, mesh } = await total('high');
    expect(mesh.castShadow).toBe(false);
    expect(mesh.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    sc.traverse((o) => expect(o.isLight).toBeFalsy());
    const src = readSource('src/world/clockbendfirst.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders|requestAnimationFrame/);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/drawFirst\(scene, quality\)/);
    expect(readSource('src/world/clockbendlife.js')).toMatch(/tickFirst\(T, cat\)/); // T is the still time under reduced motion
  });
  it('leaves the arriving camera a clear view: the bus shelter has no back pane', () => {
    expect(readSource('src/world/clockbendstageb.js')).not.toMatch(/face\(ink, 'glass', x, 1\.5, z \+ 0\.4/);
  });
});

describe('Clockbend: undergrowth (beauty pass)', () => {
  const U = () => import('../src/world/clockbendundergrowth.js');
  const NK = () => import('../src/world/natureplant.js');
  const draw = async (tier, still = false) => { const u = await U(), scene = new THREE.Scene(); u.drawUndergrowth(scene, tier, still); return { u, scene, tris: u.undergrowthTriangles() }; };
  it('is seeded and keeps to its zone: the same spots every time, on the north bank, off paths, kerbs, trunks, lamps, benches and the keep', async () => {
    const u = await U(), { meadowPlacements } = await NK();
    const a = meadowPlacements(u.meadowOptions()), b = meadowPlacements(u.meadowOptions());
    expect(a).toEqual(b);
    expect(u.buttercupPlan()).toEqual(u.buttercupPlan());
    expect(a.length).toBeGreaterThan(30);
    expect(u.buttercupPlan().length).toBeGreaterThanOrEqual(5);
    for (const p of [...a, ...u.buttercupPlan()]) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.5);
      expect(p.z).toBeLessThan(-10.3); // the north bank only, never the arrival's paving or the river
      expect(P.inWater(p.x, p.z)).toBe(false);
      for (const c of colliders()) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z}`).toBeGreaterThan(c.r);
      for (const s of solids) {
        if ('r1' in s) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(s.r1);
        else expect(p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1).toBe(false);
      }
    }
  });
  it('keeps to its budget: two draws, at most 2,500 triangles, LOW at most half, LITE none', async () => {
    const full = await draw('high'), low = await draw('low'), lite = await draw('lite');
    expect(full.scene.children).toHaveLength(2);
    expect(full.tris).toBeLessThanOrEqual(2500);
    expect(full.tris).toBeGreaterThan(1500);
    expect(low.tris).toBeLessThanOrEqual(full.tris / 2);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite.scene.children).toHaveLength(0); expect(lite.tris).toBe(0);
  });
  it('is the nature kit: instanced, no light, no collider, no shadow, no random number and no clock of its own', async () => {
    const { scene } = await draw('high');
    for (const m of scene.children.flatMap((g) => g.children)) { expect(m.isInstancedMesh).toBe(true); expect(m.castShadow).toBe(false); }
    scene.traverse((o) => expect(o.isLight).toBeFalsy());
    const src = readSource('src/world/clockbendundergrowth.js');
    expect(src).toMatch(/from '\.\/natureplantmeadow\.js'/);
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|clockbendColliders/);
    expect(readSource('src/world/clockbendstageb.js')).toMatch(/drawUndergrowth\(scene, /);
    expect(readSource('src/world/clockbendlife.js')).toMatch(/tickUndergrowth\(T, cat\)/);
  });
  it('sways with the walk clock, and holds one still frame under reduced motion', async () => {
    const uTime = (scene) => scene.children.flatMap((g) => g.children).map((m) => m.material.userData.plantUniforms.uTime.value);
    const moving = await draw('high', false);
    moving.u.tickUndergrowth(3, undefined); moving.u.tickUndergrowth(9.5, undefined);
    expect(uTime(moving.scene).every((v) => v === 9.5)).toBe(true);
    const still = await draw('high', true), held = uTime(still.scene);
    still.u.tickUndergrowth(3, undefined); still.u.tickUndergrowth(9.5, { x: 0, z: 0 });
    expect(uTime(still.scene)).toEqual(held);
  });
});
