// The skill trials' keyed rewards: the one contract for them (the test diet, step 20; docs/test-diet.md). Folded from trials.rewards.test.js
// (slice 1: Spring Paws, Tightrope Tail, Sure Claws) and trials.rewards2.test.js (slice 2: Sea Legs, Fence Runner, Long Zoomies).
// Each trial's keyed spot has a find, a golden mouse and a view, reachable only with its skill; and the child sees the thing she wants before
// she can reach it (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md sections 2.1, 4, 5.3).
// New keyed rewards add rows or a describe block here, not a new test file.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// All six skills are trial skills here (src/trialswitch.js lists them once step 0 is a week old). skills.js reads the list once at import
// to mark them; the walk's hook (game/trialhook.js) reads it live, so its two tests narrow it to their own slice's three, as their files had.
const SLICE1 = ['spring-paws', 'tightrope-tail', 'sure-claws'];
const SLICE2 = ['sea-legs', 'fence-runner', 'long-zoomies'];
const LIVE = vi.hoisted(() => /** @type {string[]} */ (['spring-paws', 'tightrope-tail', 'sure-claws', 'sea-legs', 'fence-runner', 'long-zoomies']));
vi.mock('../src/trialswitch.js', () => ({ TRIAL_LIVE: LIVE }));
const liveOnly = (ids) => { LIVE.splice(0, LIVE.length, ...ids); };
afterEach(() => liveOnly([...SLICE1, ...SLICE2]));
stubCanvasDocument();

const { roofsArea, LEVELS, ROOFS_REGISTRATION, ROOFS_COLLECTIBLES, ROOFS_SCENICS } = await import('../src/world/roofsplan.js');
const { NOOK_BLOCK, NOOK_LINE, NOOK_FIND, NOOK_SCENIC, NOOK_GOLD } = await import('../src/world/roofsnookplan.js');
const { floodTraversal } = await import('./helpers/traversalflood.js');
const { BASE_ABILITIES, createTraversal, crossingToMount, validateTraversal } = await import('../src/traversal.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { canReach, canFenceRun, climbBudget, visiblePerches, BASE_CLIMB_BUDGET } = await import('../src/climbing.js');
const { isWadeableAt } = await import('../src/player.js');
const { SEAL_ROCK, SWIM_GOAL, LONG_ZOOMIES_FINALE } = { ...(await import('../src/trials/courses/seaside.js')), LONG_ZOOMIES_FINALE: (await import('../src/trials/courses/park.js')).LONG_ZOOMIES_PARK.finale.run };
const { startWants, placeWants } = await import('../src/trials/keywants.js');
const { startTrials } = await import('../src/game/trialhook.js');
const { build: buildNeighborhood } = await import('../src/world/neighborhood.js');
const { build: buildPark } = await import('../src/world/park.js');
const { build: buildFarm, HAY_DOOR_WEST } = await import('../src/world/farm.js');
const { build: buildSeaside } = await import('../src/world/seaside.js');

// ---------- slice 1: Spring Paws, Tightrope Tail, Sure Claws ----------
describe('the Spring Paws and Sure Claws keyed spots', () => {
  const nb = buildNeighborhood(new THREE.Scene());
  const park = buildPark(new THREE.Scene());
  const spring = { skills: ['spring-paws'] };
  const claws = { skills: ['sure-claws'] };
  const keyed = (area, skill) => area.perches.filter((p) => p.requires === skill && p.vantage);

  it('each keyed perch is a view: a label and a vantage flag, in sight and needing the skill', () => {
    const n = keyed(nb, 'spring-paws');
    const p = keyed(park, 'sure-claws');
    expect([n.length, p.length]).toEqual([1, 1]);
    expect([n[0].label, p[0].label]).toEqual(['the nest post', 'the drey seat']);
    expect(visiblePerches(nb.perches, {}).includes(n[0])).toBe(false);
    expect(visiblePerches(nb.perches, spring).includes(n[0])).toBe(true);
    expect(visiblePerches(park.perches, {}).includes(p[0])).toBe(false);
    expect(visiblePerches(park.perches, claws).includes(p[0])).toBe(true);
  });
  it('each has a find standing on it and a golden mouse, both at the perch', () => {
    for (const [area, perch, find, mouse] of [[nb, keyed(nb, 'spring-paws')[0], 'nest-find', 'gm-neigh-4'], [park, keyed(park, 'sure-claws')[0], 'drey-find', 'gm-park-4']]) {
      const c = area.collectibles.find((x) => x.id === find);
      const m = Object.values(GOLD_MICE).flat().find((x) => x.id === mouse);
      for (const t of [c, m]) { expect(Math.hypot(t.x - perch.x, t.z - perch.z)).toBeLessThan(1); expect(Math.abs(t.y - perch.y)).toBeLessThan(0.9); } // inside the pickup window
      expect(typeof c.label).toBe('string');
    }
  });
});

describe('the Tightrope Tail line to the chimney nook', () => {
  const area = roofsArea();
  const flood = (abilities) => floodTraversal(area, { abilities });
  const reach = (f, x, z) => f.reachable(f.regionAt(4, 41)).has(f.regionAt(x, z, area.ground.y(x, z)));

  it('is a crossing that requires Tightrope Tail, 12 m or less, and passes the plan checks', () => {
    const c = area.traversal.crossings.find((x) => x.id === 'line-3');
    expect(c.requires).toBe('tightrope-tail');
    expect(c.length).toBeLessThanOrEqual(12);
    expect(validateTraversal({ crossings: [NOOK_LINE] }, { ground: area.ground, bounds: area.bounds, colliders: area.colliders })).toEqual([]);
    expect(validateTraversal({ crossings: [{ ...NOOK_LINE, requires: 'long-leap' }] }, { ground: area.ground, bounds: area.bounds, colliders: area.colliders })[0]).toMatch(/unknown requirement/);
    expect(area.ground.y(NOOK_BLOCK.x0 + 1, NOOK_BLOCK.z0 + 1)).toBe(LEVELS.FLAT);
  });
  it('the nook is out of reach with every base move and Long Leap, and reached with Tightrope Tail', () => {
    for (const [x, z] of [[NOOK_FIND.x, NOOK_FIND.z], [NOOK_SCENIC.x, NOOK_SCENIC.z], [NOOK_GOLD.x, NOOK_GOLD.z]]) {
      expect(reach(flood(BASE_ABILITIES), x, z)).toBe(false);
      expect(reach(flood({ ...BASE_ABILITIES, longLeap: true, climb: 2.2 }), x, z)).toBe(false);
      expect(reach(flood({ ...BASE_ABILITIES, steady: true }), x, z)).toBe(true);
    }
  });
  it('the cat cannot step onto it without the skill, and can with it', () => {
    const t = createTraversal({ crossings: [{ id: 'k', kind: 'line', requires: 'tightrope-tail', points: [{ x: 0, z: 0, y: 3 }, { x: 5, z: 0, y: 3 }] }] }, { y: () => 3 });
    const out = { crossing: null, end: 0, u: 0 };
    expect(crossingToMount(t, -0.1, 0, 3, 1, 0, out, null, -1, false)).toBeNull();
    expect(crossingToMount(t, -0.1, 0, 3, 1, 0, out, null, -1, true)).toBe(out);
    expect(crossingToMount(t, -0.1, 0, 3, 1, 0, out)).toBe(out); // the default is the old behaviour
  });
  it('the find, the view and the mouse are the plan\'s, on the nook, and the registration and goldmice.js agree', () => {
    expect(ROOFS_COLLECTIBLES).toContain(NOOK_FIND);
    expect(ROOFS_SCENICS).toContain(NOOK_SCENIC);
    expect(GOLD_MICE.roofs[3]).toEqual(NOOK_GOLD);
    expect(ROOFS_REGISTRATION.goldMice[3]).toEqual(NOOK_GOLD);
    for (const t of [NOOK_FIND, NOOK_SCENIC, NOOK_GOLD]) {
      expect(t.x).toBeGreaterThan(NOOK_BLOCK.x0 + 0.3); expect(t.x).toBeLessThan(NOOK_BLOCK.x1 - 0.3);
      expect(t.z).toBeGreaterThan(NOOK_BLOCK.z0 + 0.3); expect(t.z).toBeLessThan(NOOK_BLOCK.z1 - 0.3);
    }
    expect(Math.hypot(NOOK_FIND.x - NOOK_GOLD.x, NOOK_FIND.z - NOOK_GOLD.z)).toBeGreaterThanOrEqual(1.5);
  });
});

// A cat and a scene as the walk hands them; the state holds no skill unless a test says so.
function rig(areaId, over = {}) {
  const scene = new THREE.Scene();
  const cat = new THREE.Group();
  const state = { version: 4, equipped: { cat: 'tabby' }, catStatsSince: '2126-12-03', skills: [], catStats: { tabby: { grow: {}, skills: [] } }, ...over };
  const session = { scene, cat, reducedMotion: false };
  return { scene, cat, state, session, ctx: { progression: { state }, areaId } };
}
const run = (w, secs, dt = 0.05) => { for (let t = 0; t < secs; t += dt) w.update(dt); };

describe('the want moments', () => {
  const PLACES = [
    ['neighborhood', 'spring-paws', { x: 26, z: 2.8, y: 2.6 }],
    ['park', 'sure-claws', { x: 6.5, z: 27.9, y: 2.3 }],
    ['roofs', 'tightrope-tail', { x: NOOK_LINE.points[0].x, z: NOOK_LINE.points[0].z, y: LEVELS.FLAT }],
  ];
  it('each place has a want for its skill (the Park, a second for Long Zoomies: the slice 2 rows below)', async () => {
    for (const [area, skill] of PLACES) {
      const specs = await placeWants(area);
      expect(specs.map((s) => s.skill)).toContain(skill);
      expect(await placeWants('docks')).toEqual([]);
    }
  });
  for (const [area, skill, spot] of PLACES) {
    it(`${area}: the badge floats, the cat does her "can't" at the edge and carries on, and the moment plays once`, async () => {
      const r = rig(area);
      const w = await startWants(r.session, r.ctx);
      expect(r.scene.children.length).toBe(1); // the badge
      r.cat.position.set(spot.x, spot.y, spot.z);
      const before = [r.cat.scale.y, r.cat.rotation.x, r.cat.rotation.z];
      let seen = false;
      for (let t = 0; t < 3; t += 0.05) { w.update(0.05); if (r.cat.scale.y !== before[0] || r.cat.rotation.x !== before[1] || r.cat.rotation.z !== before[2]) seen = true; }
      expect(seen).toBe(true);
      run(w, 2);
      expect([r.cat.scale.y, r.cat.rotation.x, r.cat.rotation.z]).toEqual(before); // back to herself
      expect(r.cat.position.x).toBe(spot.x); // never moved or stopped
      run(w, 8);
      expect(r.scene.children.length).toBe(1); // the moment's bits are gone again
      w.dispose();
      expect(r.scene.children.length).toBe(0);
    });
    it(`${area}: nothing for a cat that holds ${skill}, and nothing far from the edge`, async () => {
      const held = rig(area, { catStats: { tabby: { grow: {}, skills: [skill] } } });
      const w = await startWants(held.session, held.ctx);
      expect(held.scene.children.length).toBe(0);
      w.dispose();
      const far = rig(area);
      const w2 = await startWants(far.session, far.ctx);
      far.cat.position.set(-50, 0, -50);
      run(w2, 4);
      expect([far.cat.scale.y, far.cat.rotation.x, far.cat.rotation.z]).toEqual([1, 0, 0]);
      w2.dispose();
    });
  }
  it('the moment shows something moving, once, then clears (the Park\'s squirrels)', async () => {
    const r = rig('park');
    const w = await startWants(r.session, r.ctx);
    r.cat.position.set(6.5, 0, 24);
    w.update(0.05);
    expect(r.scene.children.length).toBe(1 + 2);
    run(w, 6);
    expect(r.scene.children.length).toBe(1);
    run(w, 6); // never again this walk
    expect(r.scene.children.length).toBe(1);
  });
  it('reduced motion shortens the motion and keeps it', async () => {
    const r = rig('neighborhood');
    r.session.reducedMotion = true;
    const w = await startWants(r.session, r.ctx);
    r.cat.position.set(26, 2.6, 2.8);
    let peak = 0;
    for (let t = 0; t < 3; t += 0.02) { w.update(0.02); peak = Math.max(peak, 1 - r.cat.scale.y); }
    expect(peak).toBeGreaterThan(0.1);
  });
  it('a walk loads the wants only for a live trial skill she lacks, solo, in a place that has one', async () => {
    liveOnly(SLICE1);
    const make = (areaId, solo, over = {}) => {
      const r = rig(areaId, over);
      const note = vi.fn();
      const session = { ...r.session, traversal: {} };
      const sessionStore = { isCurrent: (s) => s === session };
      startTrials(session, { sessionStore, progression: r.ctx.progression, areaId, roomSeed: solo ? undefined : 'room', note, load: () => Promise.reject(new Error('no trial chunk here')) });
      return { session, note };
    };
    const a = make('neighborhood', true);
    await vi.waitFor(() => expect(a.session.wants).toBeTruthy());
    a.session.wants.dispose();
    expect(make('neighborhood', false).session.wants).toBeUndefined(); // not solo
    expect(make('docks', true).session.wants).toBeUndefined(); // no trial skill here
    const held = make('park', true, { catStats: { tabby: { grow: {}, skills: ['sure-claws'] } } });
    expect(held.session.wants).toBeUndefined();
  });
});

// ---------- slice 2: Sea Legs, Fence Runner, Long Zoomies ----------
const mouse = (id) => Object.values(GOLD_MICE).flat().find((m) => m.id === id);

describe('the hayloft door: the end of the Fence Runner run', () => {
  const farm = buildFarm(new THREE.Scene());
  const fence = { skills: ['fence-runner'] };
  // Every perch the cat can stand on, hop by hop from the grass at the run's start: a plain climb, or (with the skill) a level dash along a line.
  const reachable = (state, dash) => {
    const budget = climbBudget(state);
    const perches = visiblePerches(farm.perches, state);
    const seen = new Set();
    const queue = [{ x: -23.8, z: -17.5, y: 0, from: null }];
    while (queue.length) {
      const a = queue.shift();
      for (const p of perches) {
        if (seen.has(p)) continue;
        if (canReach(p, a, a.y, budget) || (dash && a.from && canFenceRun(p, a, a.y))) { seen.add(p); queue.push({ x: p.x, z: p.z, y: p.y, from: a }); }
      }
    }
    return seen;
  };
  const door = farm.perches.find((p) => p.label === 'the hayloft door');

  it('the door is a view on a perch that names the skill, and the whole run on from the first post names it too', () => {
    expect([door.requires, door.vantage, door.y]).toEqual(['fence-runner', true, HAY_DOOR_WEST.y]);
    const keyed = farm.perches.filter((p) => p.requires === 'fence-runner');
    expect(keyed.length).toBe(6); // the far post (the trial's own), three posts east, the hay stack and the door
    expect(visiblePerches(farm.perches, {}).some((p) => p.requires)).toBe(false);
  });
  it('the chain reaches the door with Fence Runner, and does not without it, nor with every other skill and no dash', () => {
    expect(reachable(fence, true).has(door)).toBe(true);
    expect(reachable({}, false).has(door)).toBe(false);
    expect(reachable(fence, false).has(door)).toBe(false); // the posts are 5.8 m apart: out of every plain hop, the dash is the skill
    expect(reachable({ skills: ['spring-paws', 'sure-claws', 'sea-legs', 'long-zoomies'] }, true).has(door)).toBe(false);
    expect(reachable({ skills: ['spring-paws', 'sure-claws'] }, false).has(door)).toBe(false);
  });
  it('each dash along the line is under the reach and level, and the last two steps are base climbs', () => {
    const first = farm.perches.find((p) => !p.requires && p.x === -25.2 && p.z === -17.5); // the trial's first post, a plain climb
    const keyed = [first, ...farm.perches.filter((p) => p.requires === 'fence-runner' && p.x > -26)]; // then three keyed posts, the hay stack and the door
    expect(keyed.length).toBe(6);
    for (let i = 1; i < 4; i++) { expect(canFenceRun(keyed[i], keyed[i - 1], keyed[i - 1].y)).toBe(true); expect(canReach(keyed[i], keyed[i - 1], keyed[i - 1].y, BASE_CLIMB_BUDGET)).toBe(false); }
    for (let i = 4; i < 6; i++) expect(canReach(keyed[i], keyed[i - 1], keyed[i - 1].y, BASE_CLIMB_BUDGET)).toBe(true);
  });
  it('the find and the golden mouse stand on the door, in the pickup window, and the registration is the world\'s', () => {
    const find = farm.collectibles.find((c) => c.id === 'hayloft-find');
    const gm = mouse('gm-farm-4');
    for (const t of [find, gm]) { expect(Math.hypot(t.x - door.x, t.z - door.z)).toBeLessThan(1); expect(Math.abs(t.y - door.y)).toBeLessThan(0.9); }
    expect(typeof find.label).toBe('string');
  });
});

describe('the seal\'s rock and the acorn stash', () => {
  const sea = buildSeaside(new THREE.Scene());
  const park = buildPark(new THREE.Scene());
  const wadeAway = (x, z) => { // the nearest point a cat that only wades can stand
    let best = Infinity;
    for (let px = 20; px <= 28; px += 0.25) for (let pz = -2; pz <= 12; pz += 0.25) if (isWadeableAt(sea, px, pz)) best = Math.min(best, Math.hypot(px - x, pz - z));
    return best;
  };
  it('the bottle, its mouse and the view are past the shallows: out of every wader\'s pickup and visit, and inside a swimmer\'s', () => {
    const find = sea.collectibles.find((c) => c.id === 'bottle-find');
    const gm = mouse('gm-sea-4');
    const view = sea.scenics.find((s) => s.id === 'seal-rock');
    expect(wadeAway(find.x, find.z)).toBeGreaterThan(1.6);
    expect(wadeAway(gm.x, gm.z)).toBeGreaterThan(1.0);
    expect(wadeAway(view.x, view.z)).toBeGreaterThan(4);
    expect(Math.hypot(find.x - SWIM_GOAL.x, find.z - SWIM_GOAL.z)).toBeLessThan(1.6); // what the trial's swim ends at
    expect(Math.hypot(gm.x - SWIM_GOAL.x, gm.z - SWIM_GOAL.z)).toBeLessThan(1);
    expect(Math.hypot(view.x - SWIM_GOAL.x, view.z - SWIM_GOAL.z)).toBeLessThan(4);
    for (const t of [find, gm, view]) {
      expect(isWadeableAt(sea, t.x, t.z)).toBe(false);
      expect(Math.hypot(t.x - SEAL_ROCK.x, t.z - SEAL_ROCK.z)).toBeGreaterThan(1.2);
      expect(t.x).toBeLessThan(sea.bounds.maxX);
    }
    for (const c of sea.colliders) for (const t of [find, gm]) expect(Math.hypot(t.x - c.x, t.z - c.z)).toBeGreaterThan(c.r);
  });
  it('the acorn stash is the race\'s finish: a find and a mouse there, and the fountain is its view (a weak key: the race is the skill, not a gate)', () => {
    const find = park.collectibles.find((c) => c.id === 'acorn-find');
    const gm = mouse('gm-park-5');
    for (const t of [find, gm]) expect(Math.hypot(t.x - LONG_ZOOMIES_FINALE.x, t.z - LONG_ZOOMIES_FINALE.z)).toBeLessThan(0.5);
    const fountain = park.scenics.find((s) => s.id === 'fountain');
    expect(Math.hypot(fountain.x - find.x, fountain.z - find.z)).toBeLessThan(4);
    for (const c of park.colliders) for (const t of [find, gm]) expect(Math.hypot(t.x - c.x, t.z - c.z)).toBeGreaterThan(c.r);
    expect(typeof find.label).toBe('string');
  });
});

describe('the slice 2 want moments', () => {
  const PLACES = [['seaside', 'sea-legs', { x: 26, z: 6 }], ['farm', 'fence-runner', { x: -18, z: -17.5 }], ['park', 'long-zoomies', { x: 0, z: 36 }]];
  it('each place has a moment for its skill, with no badge and no "can\'t" of its own (the course\'s want has them)', async () => {
    for (const [area, skill] of PLACES) {
      const spec = (await placeWants(area)).find((s) => s.skill === skill);
      expect([area, spec !== undefined, spec?.badge, spec?.edge]).toEqual([area, true, undefined, undefined]);
    }
  });
  for (const [area, skill, near] of PLACES) {
    it(`${area}: a bit moves once when she comes near, the cat is never touched, and everything is gone again`, async () => {
      const r = rig(area);
      const w = await startWants(r.session, r.ctx);
      const before = r.scene.children.length;
      r.cat.position.set(near.x, 0, near.z);
      w.update(0.05);
      expect(r.scene.children.length).toBe(before + 1);
      const at = r.scene.children[r.scene.children.length - 1].position.clone();
      run(w, 1);
      expect(r.scene.children[r.scene.children.length - 1].position.distanceTo(at)).toBeGreaterThan(0.2);
      run(w, 10);
      expect(r.scene.children.length).toBe(before);
      run(w, 10); // never again this walk
      expect(r.scene.children.length).toBe(before);
      expect([r.cat.scale.y, r.cat.rotation.x, r.cat.rotation.z]).toEqual([1, 0, 0]);
      w.dispose();
      expect(r.scene.children.length).toBe(0);
    });
    it(`${area}: nothing for a cat that holds ${skill}`, async () => {
      const held = rig(area, { catStats: { tabby: { grow: {}, skills: [skill] } } });
      const w = await startWants(held.session, held.ctx);
      held.cat.position.set(near.x, 0, near.z);
      run(w, 2);
      const moving = held.scene.children.length;
      w.dispose();
      expect(moving).toBe(area === 'park' ? 1 : 0); // the Park's other want (Sure Claws, a badge) is still hers to see
    });
  }
  it('the lazy hook loads them only for a live trial skill she lacks, solo, in the Seaside and the Farm too', async () => {
    liveOnly(SLICE2);
    const make = (areaId, solo, over = {}) => {
      const r = rig(areaId, over);
      const session = { ...r.session, traversal: {} };
      startTrials(session, { sessionStore: { isCurrent: (s) => s === session }, progression: r.ctx.progression, areaId, roomSeed: solo ? undefined : 'room', note: vi.fn(), load: () => Promise.reject(new Error('no trial chunk here')) });
      return session;
    };
    for (const area of ['seaside', 'farm']) {
      const a = make(area, true);
      await vi.waitFor(() => expect(a.wants).toBeTruthy());
      a.wants.dispose();
      expect(make(area, false).wants).toBeUndefined();
    }
    expect(make('seaside', true, { catStats: { tabby: { grow: {}, skills: ['sea-legs'] } } }).wants).toBeUndefined();
  });
});
