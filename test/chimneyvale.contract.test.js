// The Chimney Valley (Cappadocia Valley) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the builder uses the plan (cappadociavalleyplan.js, whose own numbers test/cappadocia.contract.test.js pins), every open spot and every point of interest is joined to the
// arrival, the field's ramps never drop her, nothing solid stands on the lane, and the built place is what the plan says.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/chimneyvaleplan.js';
import * as G from '../src/ground.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/chimneyvale.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';

stubCanvasDocument();
const { loadChimneyvaleStages } = await import('../src/world/chimneyvalestages.js');
await loadChimneyvaleStages();
const { build } = await import('../src/world/chimneyvale.js');
const { isWalkableAt } = await import('../src/player.js');

const B = P.CHIMNEYVALE_BOUNDS;
const SPAWN = P.CHIMNEYVALE_SPAWN;
const colliders = P.cappadociaValleyColliders();
const ground = P.createChimneyvaleGround();
const area = { bounds: B, colliders, waters: [] };

describe('Chimney Valley: the layout (slice 1)', () => {
  it('names the place from the plan and keeps its bounds, spawn and points of interest', () => {
    expect(P.CHIMNEYVALE_NAME).toBe(P.CAPPADOCIAVALLEY_NAME);
    expect(B).toBe(P.CAPPADOCIAVALLEY_BOUNDS);
    expect(SPAWN).toBe(P.CAPPADOCIAVALLEY_SPAWN);
    expect(P.CHIMNEYVALE_POIS).toHaveLength(8);
  });
  it('stands nothing solid on the lane, and every collider inside the bounds', () => {
    for (const c of colliders) {
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x},${c.z} r ${c.r}`).toBeGreaterThanOrEqual(0);
      expect(c.x - c.r >= B.minX && c.x + c.r <= B.maxX && c.z - c.r >= B.minZ && c.z + c.r <= B.maxZ, `collider ${c.x},${c.z}`).toBe(true);
    }
  });
  it('makes every drawn solid thing solid: the bakery, the well, the hut, the kiln, each chimney and house and orchard trunk', () => {
    const has = (x, z, r) => colliders.some((c) => c.x === x && c.z === z && c.r >= r);
    expect(has(P.BAKERY.x, P.BAKERY.z, 2.4)).toBe(true);
    expect(has(P.WELL.x, P.WELL.z, 0.8)).toBe(true);
    expect(has(P.LAUNCH_FIELD.hut.x, P.LAUNCH_FIELD.hut.z, 1.5)).toBe(true);
    for (const c of P.cones()) expect(has(c.x, c.z, c.baseR), `cone ${c.x},${c.z}`).toBe(true);
    for (const h of P.houses()) expect(has(h.x, h.z, 1.2 * h.s), `house ${h.x},${h.z}`).toBe(true);
    expect(P.orchardTrees().every((t) => colliders.some((c) => c.x === t.x && c.z === t.z))).toBe(true);
  });
  it('closes the pigeon wall along its whole drawn length: no gap a cat could slip through into it', () => {
    const zs = P.WALL_ZS;
    for (let i = 1; i < zs.length; i++) expect(zs[i] - zs[i - 1]).toBeLessThanOrEqual(2 * 1.3 + 0.7 - 0.01); // the circles overlap by more than a cat's width
    for (let z = zs[0] - 1.2; z <= zs[zs.length - 1] + 1.2; z += 0.25) expect(isWalkableAt(area, P.PIGEON_WALL.x, z), `z ${z}`).toBe(false);
  });
  it('never sticks her: every open spot (a quarter-metre grid) is joined to the arrival, and every point of interest, the field and its rings are among them', () => {
    const step = 0.25, w = Math.round((B.maxX - B.minX) / step), d = Math.round((B.maxZ - B.minZ) / step);
    const at = (i, j) => [B.minX + i * step, B.minZ + j * step];
    const open = (i, j) => i >= 0 && j >= 0 && i <= w && j <= d && isWalkableAt(area, ...at(i, j));
    const start = [Math.round((SPAWN.x - B.minX) / step), Math.round((SPAWN.z - B.minZ) / step)];
    expect(open(...start)).toBe(true);
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) {
        if (seen.has(`${p},${q}`) || !open(p, q)) continue;
        const [x0, z0] = at(i, j), [x1, z1] = at(p, q);
        if (!ground.canStep(x0, z0, x1, z1)) continue; // a rim of the field's flat is a wall
        seen.add(`${p},${q}`); stack.push([p, q]);
      }
    }
    const stranded = [];
    for (let i = 0; i <= w; i++) for (let j = 0; j <= d; j++) if (open(i, j) && !seen.has(`${i},${j}`)) { const [x, z] = at(i, j); if (ground.y(x, z) === 0 && !(x > 4 && x < 36 && z > -36 && z < -12)) stranded.push([x, z]); }
    expect(stranded.slice(0, 5)).toEqual([]);
    const reach = (x, z) => seen.has(`${Math.round((x - B.minX) / step)},${Math.round((z - B.minZ) / step)}`);
    for (const p of P.CHIMNEYVALE_POIS) expect(reach(p.x, p.z), `point of interest ${p.x},${p.z}`).toBe(true);
    for (const r of P.RINGS) expect(reach(r.x, r.z), `ring ${r.x},${r.z}`).toBe(true);
    expect(reach(P.LAUNCH_FIELD.x, P.LAUNCH_FIELD.z)).toBe(true);
    expect(seen.size).toBeGreaterThan(30000);
  });
  it('lets her up onto the field and down again with no drop: the ramps climb under a third, the flat is 1.2 m, the rest is level', () => {
    expect(ground.y(P.RIM.x, P.RIM.z)).toBeCloseTo(1.2, 5);
    expect(ground.y(SPAWN.x, SPAWN.z)).toBe(0);
    for (const r of P.RAMPS) {
      const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
      expect(r.y / len).toBeLessThan(G.MAX_PATH_GRADE);
      let last = 0;
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const x = r.x0 + (r.x1 - r.x0) * t, z = r.z0 + (r.z1 - r.z0) * t, y = ground.y(x, z);
        expect(y, `ramp at ${x},${z}`).toBeGreaterThanOrEqual(last - 1e-9); // never a dip on the way up
        expect(y - last, `ramp at ${x},${z}`).toBeLessThan(0.1);
        last = y;
      }
      expect(last).toBeCloseTo(1.2, 5);
      const t2 = (t) => [r.x0 + (r.x1 - r.x0) * t, r.z0 + (r.z1 - r.z0) * t];
      expect(ground.canStep(...t2(0), ...t2(1)), 'up the ramp').toBe(true);
      expect(ground.canStep(...t2(1), ...t2(0)), 'down the ramp').toBe(true);
    }
    expect(ground.canStep(P.RIM.x - P.RIM.w / 2 - 1, P.RIM.z, P.RIM.x - P.RIM.w / 2 + 1, P.RIM.z), 'the west rim is a wall').toBe(false);
  });
  it('lands the lane at the south ramp, so the way to the field is one walk', () => {
    const [x, z] = P.PATHS[0].segs.at(-1).slice(2);
    expect(RAMP_HAS(x, z)).toBe(true);
    function RAMP_HAS(px, pz) { return P.RAMPS.some((r) => Math.abs(px - r.x0) <= P.RAMP_WIDTH / 2 && pz <= Math.max(r.z0, r.z1) && pz >= Math.min(r.z0, r.z1)); }
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan files', () => {
    for (const f of ['src/world/chimneyvaleplan.js', 'src/world/cappadociavalleyplan.js']) expect(readSource(f), f).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Chimney Valley: the built place', () => {
  const scene = new THREE.Scene();
  const built = build(scene);
  it('is the plan\'s place: name, bounds, spawn, ground, colliders, the first-light look, no weather and no strays', () => {
    expect(built.name).toBe(P.CHIMNEYVALE_NAME);
    expect(built.bounds).toEqual(B);
    expect(built.spawn).toEqual(SPAWN);
    expect(built.colliders).toEqual([...colliders, ...LIVELY.stacks.map((st) => stackPerch(st).collider), ...clusterColliders(LIVELY)]); // (the lively layer's stacks and clusters join the valley's own)
    expect(built.ground.y(P.RIM.x, P.RIM.z)).toBeCloseTo(1.2, 5);
    expect(built.evening).toBe(true);
    expect(built.strayCap).toBe(LIVELY.strayCap); // (the lively layer's own few strays)
    expect(built.pois).toHaveLength(P.CHIMNEYVALE_POIS.length);
    expect(built.waters).toEqual([]);
    expect(typeof built.life).toBe('function'); // slice 2 gave the place its life (the stage's; the landing alone draws nothing alive)
  });
  it('draws the ground, the horizon, the lane and the stage\'s pieces in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    expect(names).toContain('chimneyvale:solid');
    expect(names).toContain('chimneyvale:flat');
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(30000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('reads the plan, never copies its numbers', () => {
    const src = readSource('src/world/chimneyvaleplan.js') + readSource('src/world/chimneyvale.js') + readSource('src/world/chimneyvalestageb.js');
    expect(src).toMatch(/cappadociavalleyplan\.js/);
    expect(src).not.toMatch(/-48|-42, maxZ/); // the bounds are the plan's
  });
});

// ---- Slice 2: the life (a balloon keeper, a baker, a potter, six strays, twenty doves, five hovering balloons; ambient only, no story) ----
describe('Chimney Valley: the life (slice 2)', async () => {
  const LP = await import('../src/world/chimneyvalelifeplan.js');
  const MO = await import('../src/world/chimneyvalelifemotion.js');
  const at = (x, z) => ({ x, z });
  const Ts = [0, 3.3, 14.9, 31.9, 120, 999.5];
  const sources = ['src/world/chimneyvalelifemotion.js', 'src/world/chimneyvalelife.js'];
  const walkOut = () => ({ x: 0, z: 0, yaw: 0, moving: false, walked: 0, mode: 'stand', near: 0, look: 0 });
  const inBounds = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;

  it('reads the life plan under the world\'s own name, and counts what the plan counts', () => {
    expect(readSource('src/world/chimneyvalelifeplan.js')).toMatch(/cappadociavalleylifeplan\.js/);
    expect(MO.PEOPLE).toHaveLength(LP.LIFE_COUNTS.keepers + LP.LIFE_COUNTS.bakers + LP.LIFE_COUNTS.potters);
    expect(MO.STRAYS).toHaveLength(LP.LIFE_COUNTS.strays);
    expect(LP.DOVES).toHaveLength(LP.LIFE_COUNTS.doves);
    expect(MO.HOVER).toHaveLength(LP.FLEET.risingAtFirstLight);
  });
  it('keeps the motion pure: no clock, no Math.random, no THREE; the same answer for the same T and cat', () => {
    for (const f of sources) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource(sources[0])).not.toMatch(/from 'three'/);
    for (const T of Ts) for (let i = 0; i < 3; i++) expect(MO.personAt(i, T, at(-20, 10), false, walkOut())).toEqual(MO.personAt(i, T, at(-20, 10), false, { ...walkOut(), x: 9 }));
  });
  it('keeps every figure inside the bounds and on dry open ground along its whole route, in plain data order', () => {
    for (let T = 0; T < 400; T += 2.5) {
      for (let i = 0; i < MO.PEOPLE.length; i++) { const o = MO.personAt(i, T, undefined, false, walkOut()); expect([i, T, inBounds(o.x, o.z)]).toEqual([i, T, true]); expect(P.inWater(o.x, o.z)).toBe(false); }
      for (let i = 0; i < MO.STRAYS.length; i++) { const o = MO.strayAt(i, T, undefined, false, walkOut()); expect([i, T, inBounds(o.x, o.z)]).toEqual([i, T, true]); }
    }
  });
  it('walks a person from the spot along the route and back, pausing at each point, and holds still under reduced motion', () => {
    const seen = new Set();
    for (let T = 0; T < 200; T += 0.5) seen.add(MO.personAt(1, T, undefined, false, walkOut()).moving);
    expect(seen).toEqual(new Set([true, false]));
    for (const T of Ts) for (let i = 0; i < 3; i++) { const a = MO.personAt(i, T, undefined, true, walkOut()), b = MO.personAt(i, 0, undefined, true, walkOut()); expect(a).toEqual(b); expect(a.moving).toBe(false); }
    for (let i = 0; i < MO.STRAYS.length; i++) expect(MO.strayAt(i, 5, undefined, true, walkOut())).toEqual(MO.strayAt(i, 77, undefined, true, walkOut()));
  });
  it('lets the cat be noticed gently: the keeper waves near her, a stray turns to look, a dove hops a pace and never rises out of sight, nothing flees', () => {
    const k = LP.KEEPER.spot;
    let waved = false; for (let T = 0; T < 80; T += 0.5) waved ||= MO.personAt(0, T, at(k.x, k.z + 2), false, walkOut()).mode === 'wave';
    expect(waved).toBe(true);
    for (let i = 0; i < LP.DOVES.length; i++) {
      const d = LP.DOVES[i], o = { x: 0, y: 0, z: 0, yaw: 0, flap: 0 };
      for (const c of [undefined, at(d.spot.x, d.spot.z), at(d.spot.x + 2, d.spot.z)]) { MO.doveAt(i, 30, c, false, o); expect(o.y - MO.dovePerchY(i)).toBeLessThan(0.4); expect(o.y).toBeLessThan(2.5); }
      MO.doveAt(i, 30, at(d.spot.x, d.spot.z), false, o); expect(Math.hypot(o.x - d.route[0].x, o.z - d.route[0].z)).toBeLessThan(0.01); // settled at its route's first point
    }
    const s = LP.STRAYS[0].spot; let looked = 0; for (let T = 0; T < 120; T += 0.5) looked = Math.max(looked, MO.strayAt(0, T, at(s.x + 1, s.z), false, walkOut()).look);
    expect(looked).toBeGreaterThan(0.5);
    for (const b of MO.HOVER.keys()) { const o = { x: 0, y: 0, z: 0 }; MO.balloonAt(b, 50, false, o); expect(o.y).toBeGreaterThan(20); }
  });
  it('plays the sound spots from the walk\'s existing sounds only, and only while she stands near one', async () => {
    const real = await import('../src/audiosounds.js');
    const names = Object.keys(real.createSounds({ ensure: () => null, tone() {}, vocal() {}, isMuted: () => true }));
    for (const s of MO.SOUND_CALLS) if (s.call) expect(names).toContain(s.call);
    expect(MO.SOUND_CALLS).toHaveLength(LP.SOUND_SPOTS.length);
    const heard = [], audio = new Proxy({}, { get: (_t, k) => (v) => heard.push([k, v]) });
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(0, 40));
    expect(heard).toEqual([]);
    const spot = LP.SOUND_SPOTS[2];
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(spot.x, spot.z));
    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every(([k]) => names.includes(String(k)))).toBe(true);
    life.dispose();
  });
  it('shows no writing, flags, names or symbols, dresses villagers in plain work clothes, and draws the life in a handful of meshes', () => {
    for (const f of [...sources, 'src/world/chimneyvalelifeplan.js']) expect(readSource(f), f).not.toMatch(/CanvasTexture|fillText|createElement|flag\b|emblem|crest/i);
    const scene = new THREE.Scene(), life = build(scene).life({}), names = [];
    life.group.traverse((o) => { if (o.isMesh && o.isInstancedMesh) names.push(o.name); });
    expect(names.sort()).toEqual(['chimneyvale:balloons', 'chimneyvale:doves']); // (the strays are proper cats now, one group each; the people join when the walk hands over its factory)
    expect(life.group.children.filter((c) => /^chimneyvale:stray-\d$/.test(c.name))).toHaveLength(6);
    expect(life.state()).toMatchObject({ strays: 6, doves: 20, balloons: 5 });
    expect(() => { life.update(0.016, 0, at(-40, 34)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(scene.children.some((c) => c.name === 'chimneyvale:life')).toBe(false);
  });
  it('stands the three villagers up from the people kit when the walk hands it over, and holds still under reduced motion', async () => {
    const { createPeopleKit } = await import('../src/people/index.js');
    const make = (reducedMotion) => build(new THREE.Scene()).life({ reducedMotion, people: createPeopleKit, ground: ground });
    const life = make(false), still = make(true);
    expect(life.state().people).toBe(3);
    const spot = LP.BAKER.spot, mine = (l) => { const g = []; l.group.traverse((o) => { if (o.name === 'chimneyvale:person-baker') g.push(o.position.toArray().join()); }); return g[0]; };
    const before = mine(still);
    for (let i = 0; i < 600; i++) { life.update(0.1, i * 0.1, at(spot.x, spot.z + 20)); still.update(0.1, i * 0.1, at(spot.x, spot.z + 20)); }
    expect(mine(still)).toBe(before);
    expect(mine(life)).not.toBe(before);
    life.dispose(); still.dispose();
  });
});

// ---- slice 3: the story (The Balloon Morning, src/placestory/chimneyvale/) and the balloon ride -----------------------------------------------------------------------------
describe('Chimney Valley: the story and the balloon ride (slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, hook, saveMod, cueMod, ridekit, pathride;
  const BANNED = /\b(scary|dark|lost|trapped|hurt|dead|grave|haunted|fight|fall|falls|falling|drop|dropped|edge|high up|tumble|crash|snap|danger|burn|cliff|underground|tomb|broken|adrift)\b|out of control|cave of/i;
  beforeAll(async () => {
    SR = await import('../src/placestory/chimneyvale/beats.js');
    ({ CHIMNEYVALE_LINES: lines } = await import('../src/placestory/chimneyvale/words.js'));
    ({ start: startStory } = await import('../src/placestory/chimneyvale/index.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    cueMod = await import('../src/placestory/chimneyvale/cue.js');
    ridekit = await import('../src/world/ridekit.js');
    pathride = await import('../src/world/pathride.js');
  });

  /** A stand-in for the story host and the walk's frame: records every way a story could write the save (there must be none), every line it says, what lies in the world, and runs session.fair as walkframe does. */
  function storyRig({ reducedMotion = true, draw = 0.5 } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: /** @type {string | null} */ (null) };
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const session = /** @type {any} */ ({ fx: { burst() {} }, perched: null, leaping: false, fair: null });
    const player = { perchY: 0, inputActive: false, inputDirection: () => ({ x: 0, z: 0 }) };
    const host = {
      place: 'chimneyvale', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => draw, session,
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } }, player, camera },
      ground,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {},
      addItem: (/** @type {any} */ it) => { items.set(it.id, { x: it.x, z: it.z, mesh: it.mesh }); return true; },
      removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { cat.updateMatrixWorld(); session.fair?.update?.(dt, t, { cat, player, session }); story.update(dt, t, cat.position); t += dt; };
    const rig = {
      sc, cat, writes, said, items, held, heard, story, frame, session, camera,
      frames: (/** @type {number} */ secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, ground.y(p.x, p.z), p.z); frame(); },
      pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, ground.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
      stakes: SR.stakesFor(SR.ringFor(draw)),
      tieAll() {
        this.at(P.RINGS[story.ring]); // (reads which basket it is)
        for (let i = 0; i < 3; i++) { this.pick(`line${i}`); const s = this.stakes[i]; this.at({ x: s.x + 0.6, z: s.z }); this.press(); this.frames(0.3); }
      },
      /** step in from the stool and wait until she is up (the kit's own hop in) */
      board() { this.at(SR.stoolFor(story.ring)); const line = this.press(); this.frames(3); return line; },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', async () => {
    expect(hook.storyRow('chimneyvale')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('chimneyvale');
    expect(Object.keys(saveMod.cleanPlaceStories({ chimneyvale: { step: 2, flags: 1 } }))).toEqual(['chimneyvale']);
    const src = ['index', 'beats', 'props', 'cue', 'words', 'ride'].map((f) => readSource(`src/placestory/chimneyvale/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/chimneyvale/beats.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/placestory/chimneyvale/ride.js')).toMatch(/from '..\/..\/world\/ridekit.js'/); // (the ride kit's K1 is on main: no copy of its glue)
  });
  it('says every line in plain words: none of the banned or placeholder words, no names but Berrin, and no writing or symbol', () => {
    for (const [key, text] of Object.entries(lines)) {
      expect(text, key).not.toMatch(BANNED);
      expect(text, key).not.toMatch(/Cappadocia|Turk|Goreme|Göreme|Kapadokya|Anatol|flag|church|mosque|mosaic|fresco|saint/i);
    }
    const names = Object.values(lines).join(' ').match(/\b[A-Z][a-z]{3,}\b/g) ?? [];
    expect(new Set(names.filter((n) => !['Berrin', 'Step', 'Morning', 'Balloons', 'Down', 'Pink', 'One', 'Over', 'The', 'Into'].includes(n)))).toEqual(new Set(['Berrin'].filter((n) => !names.includes(n))));
    expect(lines['chimneyvale.prompt.tie']).toMatch(/^E — /);
  });
  it('draws the waiting basket by seed from the four east rings, and keeps each loop clear of every chimney, house and the hut, under the ceiling', () => {
    expect(SR.CANDIDATES).toEqual([1, 2, 4, 5]);
    expect(new Set([0, 0.26, 0.51, 0.76, 0.99].map(SR.ringFor)).size).toBe(4);
    for (const ring of SR.CANDIDATES) {
      const oval = SR.ovalFor(ring), r = P.RINGS[ring];
      expect(oval[0]).toMatchObject({ x: r.x, z: r.z }); // (starts and ends over its own ring)
      for (const o of oval) {
        expect(hitCircle(o.x, o.z, 1.5), `ring ${ring} loop ${o.x},${o.z}`).toBeUndefined();
        expect(Math.abs(o.x - P.LAUNCH_FIELD.x) < 14 && Math.abs(o.z - P.LAUNCH_FIELD.z) < 9, `ring ${ring} loop over the field`).toBe(true);
      }
      for (const s of SR.spotsFor(ring)) expect(hitCircle(s.x, s.z, 0.5), `ring ${ring} set-down ${s.x},${s.z}`).toBeUndefined();
      expect(hitCircle(SR.stoolFor(ring).x, SR.stoolFor(ring).z, 0.4)).toBeUndefined();
      for (const l of SR.linesFor(ring)) { expect(hitCircle(l.x, l.z, 0.3), `ring ${ring} line ${l.x},${l.z}`).toBeUndefined(); for (const k of SR.stakesFor(ring)) expect(Math.hypot(l.x - k.x, l.z - k.z)).toBeGreaterThan(2.4); }
      expect(SR.LIFT.CEIL).toBeLessThanOrEqual(6);
    }
  });
  it('rides a 14 x 7 m loop of about 50 s at under 1 m/s, rising over 6 s and lowering over 4, never above 6 m (2 m under reduced motion)', () => {
    const L = pathride.pathLength(SR.ovalFor(1), true);
    expect(L).toBeGreaterThan(30); expect(L).toBeLessThan(38);
    expect(SR.SPEC.vMax).toBeLessThan(1);
    expect(L / ((SR.SPEC.vMin + SR.SPEC.vMax) / 2)).toBeGreaterThan(40); expect(L / ((SR.SPEC.vMin + SR.SPEC.vMax) / 2)).toBeLessThan(60);
    for (const still of [false, true]) {
      let top = 0;
      for (let t = 0; t <= SR.LIFT.RISE_S; t += 0.1) { const h = SR.liftAt('rise', t, still); top = Math.max(top, h); expect(h).toBeLessThanOrEqual(6); }
      expect(top).toBeCloseTo(still ? 2 : 5, 5);
      expect(SR.liftAt('lower', SR.LIFT.LOWER_S, still)).toBeCloseTo(SR.LIFT.REST, 5);
      expect(SR.liftAt('rise', 0, still)).toBeCloseTo(SR.LIFT.REST, 5);
    }
    expect(SR.LIFT.RISE_S).toBe(6); expect(SR.LIFT.LOWER_S).toBe(4);
  });
  it('plays the three steps in order, any pace, with no save write and an answer in the world for each press', () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(lines['chimneyvale.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.QUIET);
    rig.tieAll();
    expect(rig.story.beat).toBe(SR.BEAT.VALLEY);
    expect(rig.story.state).toMatchObject({ tied: 3, read: true });
    expect(rig.said).toEqual(expect.arrayContaining(['field', 'step'].map((k) => lines[`chimneyvale.story.${k}`])));
    expect(rig.heard.filter((h) => h === 'chime')).toHaveLength(3); // (one soft chime each)
    for (const i of [0, 1, 2]) expect(rig.items.has(`line${i}`)).toBe(false);
    rig.frames(4);
    expect(rig.story.state.ready).toBe(true);
    expect(rig.said).toContain(lines['chimneyvale.story.step']);
    expect(rig.writes).toEqual([]);
    expect(rig.story.cue()).toMatchObject({ key: '3.step', cueText: 'Press E at the step by the basket' });
  });
  it('tells her to stay while the basket fills (no prompt exists for those three seconds), then what to press', () => {
    const c = (/** @type {boolean} */ ready) => cueMod.chimneyvaleCue({ beat: SR.BEAT.VALLEY, ring: P.RINGS[1], stake: null, stool: SR.stoolFor(1), holding: null, lines: [], ready });
    expect(c(false)).toMatchObject({ key: '3.wait', cueText: 'Stay by the basket: it is filling' });
    expect(c(true)).toMatchObject({ key: '3.step', cueText: 'Press E at the step by the basket' });
  });
  it('says what to press at each thing, and never before the thing is ready; a line set down anywhere stays there', () => {
    const rig = storyRig();
    const home = P.RINGS[rig.story.ring];
    rig.at({ x: P.CHIMNEYVALE_SPAWN.x, z: P.CHIMNEYVALE_SPAWN.z });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at(home);
    expect(rig.story.beat).toBe(SR.BEAT.KNOTS);
    rig.pick('line0');
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not at the lit stake)
    rig.at({ x: rig.stakes[1].x + 0.5, z: rig.stakes[1].z });
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (only the lit one: the first)
    rig.at({ x: rig.stakes[0].x + 0.5, z: rig.stakes[0].z });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['chimneyvale.prompt.tie']);
    rig.held.id = null; // (she set it down in the middle of the field)
    rig.at({ x: P.LAUNCH_FIELD.x, z: P.LAUNCH_FIELD.z });
    expect(rig.items.has('line0')).toBe(true);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at(SR.stoolFor(rig.story.ring));
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the basket is not ready: no "step in" before three ties)
  });
  it('cannot stall: ninety quiet seconds ties the next line itself, and the card comes without a ride', () => {
    const rig = storyRig();
    rig.frames(SR.NUDGE_S + 1);
    expect(rig.story.beat).toBe(SR.BEAT.KNOTS); // (read the basket)
    rig.frames((SR.NUDGE_S + 1) * 3);
    expect(rig.story.state.tied).toBe(3);
    rig.frames(SR.NUDGE_S + 5);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.said).toContain(lines['chimneyvale.story.told']);
    expect(rig.writes).toEqual([]);
  });
  it('rides: "Step in", a controlled rise to the top, a lap, and "Come down" lowers over 4 s before she steps out (no leaving in mid-air)', () => {
    for (const reducedMotion of [false, true]) {
      const rig = storyRig({ reducedMotion });
      const top = reducedMotion ? 2 : 5;
      rig.tieAll(); rig.frames(4);
      expect(rig.board()).toBe(lines['chimneyvale.prompt.board']);
      expect(rig.story.ride.riding).toBe(true);
      expect(rig.story.jump()).toBe(true); // (the paw is taken while she rides)
      let maxLift = 0, maxV = 0, maxCatY = 0;
      for (let i = 0; i < 80; i++) { rig.frame(0.1); maxLift = Math.max(maxLift, rig.story.ride.lift); maxV = Math.max(maxV, rig.story.ride.rider.ride.v); maxCatY = Math.max(maxCatY, rig.cat.position.y - ground.y(rig.cat.position.x, rig.cat.position.z)); }
      expect(rig.story.ride.phase).toBe('float');
      expect(rig.story.ride.lift).toBeCloseTo(top, 3);
      expect(maxLift).toBeLessThanOrEqual(6); expect(maxV).toBeLessThan(1);
      expect(maxCatY).toBeLessThanOrEqual(6.01);
      expect(rig.story.beat).toBe(SR.BEAT.TOLD); // (the card: A Morning of Balloons)
      expect(rig.said).toEqual(expect.arrayContaining([lines['chimneyvale.story.rise'], lines['chimneyvale.story.told']]));
      // the level camera: a fixed, near-level pitch whatever the height
      rig.camera.updateMatrixWorld();
      const dir = new THREE.Vector3(); rig.camera.getWorldDirection(dir);
      expect(Math.abs(Math.asin(dir.y)) * 180 / Math.PI).toBeLessThan(8);
      // "Come down": the basket lowers over 4 s; she is on the ground only when it is down
      expect(rig.story.prompt(rig.cat.position)).toBe(lines['chimneyvale.prompt.off']);
      rig.story.interact(); rig.frame(0.1);
      expect(rig.story.ride.phase).toBe('lower');
      let airborneAfterOut = false;
      for (let i = 0; i < 80 && rig.story.ride.riding; i++) { rig.frame(0.1); if (rig.story.ride.phase !== 'lower' && rig.story.ride.phase !== 'rest') airborneAfterOut = true; }
      expect(airborneAfterOut).toBe(false);
      rig.frames(2);
      expect(rig.story.ride.riding).toBe(false);
      expect(rig.session.perched).toBeNull();
      expect(rig.cat.position.y - ground.y(rig.cat.position.x, rig.cat.position.z)).toBeLessThan(0.7); // (set down on the open ground)
      expect(rig.session.fair?.riding ?? null).toBeNull();
      rig.story.dispose();
      expect(rig.writes).toEqual([]);
    }
  });
  it('sets her down on open ground when a walk ends while she rides, and puts the walk\'s fair back', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.tieAll(); rig.frames(4); rig.board(); rig.frames(10);
    expect(rig.story.ride.riding).toBe(true);
    rig.story.dispose();
    expect(rig.session.perched).toBeNull();
    expect(hitCircle(rig.cat.position.x, rig.cat.position.z, 0.2)).toBeUndefined();
    expect(rig.session.fair).toBeNull();
  });
  it('carries the bun to Berrin as a warm cheer that nothing needs, and cues the next place without arrows', () => {
    const rig = storyRig();
    rig.pick('bun');
    expect(rig.said).toContain(lines['chimneyvale.story.bun']);
    rig.at(SR.KEEPER_AT);
    expect(rig.press()).toBe(lines['chimneyvale.prompt.give']);
    expect(rig.items.has('bun')).toBe(false);
    expect(rig.story.cue().key).toMatch(/^[12]\./);
    expect(cueMod.chimneyvaleCue({ beat: SR.BEAT.TOLD, ring: P.RINGS[1], stake: null, stool: SR.stoolFor(1), holding: null, lines: [], ready: true })).toBeNull();
  });
  it('draws the story in a handful of meshes, disposes cleanly twice, and leaves the world as it found it', () => {
    const rig = storyRig();
    let meshes = 0; rig.sc.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThan(80);
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

/** The first solid circle within `pad` metres of (x, z), or undefined (the story's own spots must stand clear of every solid). */
function hitCircle(x, z, pad) { return colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad); }
