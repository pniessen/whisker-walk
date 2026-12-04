// Hop course (job sets B3.3; spec 4.2): the chalk mark, the five hoops in order, heights, walking off, the pay; and in every place, that each hoop sits
// on one of its own climbs or leaps and every hop is one an ordinary cat can make (at most 1.4 m up).
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const { createHopErrand, LEASH, HOOP_R } = await import('../src/errands/hop.js');
const { TOUCH_R, REST_S } = await import('../src/errands/markerrand.js');
const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
const { FLAT_GROUND, groundOf } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { bestPerch } = await import('../src/climbing.js');
const { placeBudget } = await import('../src/placephysics.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { flood, reachablePerches, HOP_MAX } = await import('./helpers/errandflood.js');
const { memStorage } = await import('./helpers/walkharness.js');

const COURSE = [{ x: 5, z: 0, y: 0 }, { x: 9, z: 0, y: 0.6 }, { x: 10, z: 0, y: 1.9 }, { x: 14, z: 0, y: 0 }, { x: 18, z: 0, y: 0 }];
const SPOT = { x: 0, z: 0, look: 'chalk', course: COURSE };

function rig(extra = {}) {
  const scene = new THREE.Scene();
  const progression = createProgression(memStorage());
  const log = createDiscoveryLog(progression);
  const cat = new THREE.Object3D();
  cat.position.set(-20, 0, 0);
  const bursts = [];
  const e = createHopErrand({ scene, spot: SPOT, ground: FLAT_GROUND, cat, log, fx: () => ({ popup() {}, burst: () => bursts.push(1) }), ...extra });
  const step = (x, z, y = 0, dt = 0.1) => { cat.position.set(x, y, z); e.update(dt); };
  const run = () => { step(0, 0); for (const h of COURSE) step(h.x, h.z, h.y); };
  const hoops = () => e.group.children;
  return { scene, progression, e, step, run, hoops, bursts };
}

describe('the course', () => {
  it('waits as a chalk mark with no hoops out; touching it brings out five, the first one glowing', () => {
    const r = rig();
    expect(r.scene.getObjectByName('errand:mark:hop').visible).toBe(true);
    expect(r.e.group.visible).toBe(false);
    r.step(TOUCH_R + 0.4, 0);
    expect(r.e.state).toBe('idle');
    r.step(0.3, 0);
    expect(r.e.state).toBe('running');
    expect(r.e.group.visible).toBe(true);
    expect(r.hoops().length).toBe(5);
    const [first, second] = r.hoops();
    expect(first.material.opacity).toBe(1);
    expect(second.material.opacity).toBeLessThan(1);
    expect(first.position.y).toBeCloseTo(HOOP_R);
    expect(r.hoops()[2].position.y).toBeCloseTo(1.9 + HOOP_R);
  });
  it('counts them only in order, and a hoop up high only when she is up there', () => {
    const r = rig();
    r.step(0, 0);
    r.step(9, 0, 0.6); // the second one first
    expect(r.e.at()).toBe(0);
    r.step(5, 0);
    expect(r.e.at()).toBe(1);
    r.step(9, 0, 0); // under the bench's hoop, on the ground
    expect(r.e.at()).toBe(1);
    r.step(9, 0, 0.6);
    expect(r.e.at()).toBe(2);
    r.step(10, 0, 0.6);
    expect(r.e.at()).toBe(2);
    r.step(10, 0, 1.9);
    expect(r.e.at()).toBe(3);
  });
  it('ends at the fifth with a sparkle and 15 paws, then the mark is back; a repeat pays 3', () => {
    const r = rig();
    r.run();
    expect(r.e.state).toBe('done');
    expect(r.bursts.length).toBe(1);
    expect(r.progression.state.points).toBe(15);
    r.step(18, 0, 0, REST_S + 0.1);
    expect(r.e.state).toBe('idle');
    expect(r.e.group.visible).toBe(false);
    expect(r.scene.getObjectByName('errand:mark:hop').visible).toBe(true);
    r.step(18, 0);
    r.run();
    expect(r.progression.state.points).toBe(18);
  });
  it('walking off ends it with nothing lost, and she must step away before it starts again', () => {
    const r = rig();
    r.step(0, 0);
    r.step(0.5, 0);
    r.step(5 - (4.5 + LEASH + 2), 0);
    expect(r.e.state).toBe('idle');
    expect(r.e.group.visible).toBe(false);
    expect(r.progression.state.points).toBe(0);
  });
  it('does not start while blocked, and gives way when a job hides the hoops', () => {
    const blocked = rig({ blocked: () => true });
    blocked.step(0, 0);
    expect(blocked.e.state).toBe('idle');
    let hide = false;
    const r = rig({ hidden: () => hide });
    r.step(0, 0);
    hide = true;
    r.step(1, 0);
    expect(r.e.state).toBe('idle');
    expect(r.e.group.visible).toBe(false);
  });
  it('dispose takes everything out of the scene', () => {
    const r = rig();
    r.e.dispose();
    expect(r.scene.children).toEqual([]);
  });
});

describe('the Park\'s course', () => {
  it('starts by the bench, as the spec says (a story may later extend it)', () => {
    const { course } = ERRAND_SPOTS.park.hop;
    expect(course[0]).toMatchObject({ x: 3, z: 26 }); // the bench
    expect(course.length).toBe(5);
  });
});

describe.each(JOB_PLACES)('the hoops of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {any} */ let ground;
  /** @type {any} */ let walk;
  /** @type {any[]} */ let perches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ground = groundOf(area);
    walk = flood(area);
    perches = reachablePerches(area, walk.cells(), place);
  }, 120_000);
  const gy = (p) => (ground.flat ? 0 : ground.y(p.x, p.z));
  const perchOf = (h) => perches.find((p) => Math.hypot(p.x - h.x, p.z - h.z) < 0.1 && Math.abs(p.y - h.y) < 0.05);

  it('five, each on a perch an ordinary cat reaches or on ground she can walk to', () => {
    const { course } = ERRAND_SPOTS[place].hop;
    expect(course.length).toBe(5);
    const bad = course.filter((h) => (h.y > 0 ? !perchOf(h) : !walk.reaches(h.x, h.z))).map((h) => `(${h.x}, ${h.z}, ${h.y})`);
    expect(bad).toEqual([]);
  });
  it('each hoop on a perch can be jumped to: from the ground, or from the hoop before, never more than 1.4 m up', () => {
    const { course } = ERRAND_SPOTS[place].hop;
    const budget = placeBudget({}, place);
    const bad = course.filter((h, i) => {
      if (!(h.y > 0)) return false;
      const want = perchOf(h);
      // standing positions: any ground she walks to near it, or the perch under the hoop before
      const stands = walk.cells().filter((c) => Math.hypot(c.x - h.x, c.z - h.z) < 4).map((c) => ({ at: c, y: 0, on: null }));
      const prev = i > 0 && course[i - 1].y > 0 ? perchOf(course[i - 1]) : null;
      if (prev) stands.push({ at: prev, y: prev.y, on: prev });
      return !stands.some((s) => {
        const next = bestPerch(area.perches, s.at, s.y, s.on, budget, { ground, state: null });
        return next === want && want.y + gy(want) - (s.y + gy(s.at)) <= HOP_MAX + 1e-9;
      });
    }).map((h) => `(${h.x}, ${h.z}, ${h.y})`);
    expect(bad).toEqual([]);
  });
  it('are a course: apart from each other and none too far on', () => {
    const { course } = ERRAND_SPOTS[place].hop;
    const from = [ERRAND_SPOTS[place].hop, ...course];
    for (let i = 1; i < from.length; i++) {
      const d = Math.hypot(from[i].x - from[i - 1].x, from[i].z - from[i - 1].z);
      expect(d, `hoop ${i}`).toBeGreaterThan(1);
      expect(d, `hoop ${i}`).toBeLessThan(16);
    }
  });
});
