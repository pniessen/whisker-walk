import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// The keyed rewards and the want moments of the slice 2 trials (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md sections 2.1, 4,
// 5.3), the sequel to test/trials.rewards.test.js: Sea Legs (the seal's rock), Fence Runner (the hayloft door) and Long Zoomies (the acorn stash).
vi.mock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['sea-legs', 'fence-runner', 'long-zoomies'] }));
stubCanvasDocument();

const { canReach, canFenceRun, climbBudget, visiblePerches, BASE_CLIMB_BUDGET } = await import('../src/climbing.js');
const { isWadeableAt } = await import('../src/player.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { SEAL_ROCK, SWIM_GOAL, LONG_ZOOMIES_FINALE } = { ...(await import('../src/trials/courses/seaside.js')), LONG_ZOOMIES_FINALE: (await import('../src/trials/courses/park.js')).LONG_ZOOMIES_PARK.finale.run };
const { startWants, placeWants } = await import('../src/trials/keywants.js');
const { startTrials } = await import('../src/game/trialhook.js');
const { build: buildFarm, HAY_DOOR_WEST } = await import('../src/world/farm.js');
const { build: buildSeaside } = await import('../src/world/seaside.js');
const { build: buildPark } = await import('../src/world/park.js');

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

function rig(areaId, over = {}) {
  const scene = new THREE.Scene();
  const cat = new THREE.Group();
  const state = { version: 4, equipped: { cat: 'tabby' }, catStatsSince: '2126-12-03', skills: [], catStats: { tabby: { grow: {}, skills: [] } }, ...over };
  return { scene, cat, state, session: { scene, cat, reducedMotion: false }, ctx: { progression: { state }, areaId } };
}
const run = (w, secs, dt = 0.05) => { for (let t = 0; t < secs; t += dt) w.update(dt); };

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
