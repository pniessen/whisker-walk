import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// The keyed rewards and the want moments of the slice-1 trials (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md sections 2.1,
// 4, 5.3): each trial's keyed spot has a find, a golden mouse and a view, reachable only with its skill; and the child sees the thing she wants
// before she can reach it. The three skills are trial skills here (src/trialswitch.js lists them once step 0 is a week old).
vi.mock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['spring-paws', 'tightrope-tail', 'sure-claws'] }));
stubCanvasDocument();

const { roofsArea, LEVELS, ROOFS_REGISTRATION, ROOFS_COLLECTIBLES, ROOFS_SCENICS } = await import('../src/world/roofsplan.js');
const { NOOK_BLOCK, NOOK_LINE, NOOK_FIND, NOOK_SCENIC, NOOK_GOLD } = await import('../src/world/roofsnookplan.js');
const { floodTraversal } = await import('./helpers/traversalflood.js');
const { BASE_ABILITIES, createTraversal, crossingToMount, validateTraversal } = await import('../src/traversal.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { visiblePerches } = await import('../src/climbing.js');
const { startWants, placeWants } = await import('../src/trials/keywants.js');
const { startTrials } = await import('../src/game/trialhook.js');
const { build: buildNeighborhood } = await import('../src/world/neighborhood.js');
const { build: buildPark } = await import('../src/world/park.js');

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
  it('each place has a want for its skill (the Park, a second for Long Zoomies: test/trials.rewards2.test.js)', async () => {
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
