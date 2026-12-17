// Hop course (job sets B3.3; spec 4.2): the chalk mark, the five hoops in order, heights, walking off, the pay; and in every place, that each hoop sits
// on one of its own climbs or leaps and every hop is one an ordinary cat can make (at most 1.4 m up).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { describeRows } from './helpers/table.js';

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
const { floodTraversal } = await import('./helpers/traversalflood.js');
const { BASE_ABILITIES } = await import('../src/traversal.js');
const { memStorage } = await import('./helpers/walkharness.js');
const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
const { troubleAnchor, NOTICE_R } = await import('../src/jobs/notice.js');
const ANS = await import('../src/answers/index.js');
await import('./helpers/jobtools.js');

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

// The courses of the three places the spec hopes are among the best: really up and down, on the places' own perches, climbs and leaps.
describe.each(['woods', 'roofs', 'gorge'])('the climbing course of %s', (place) => {
  let area, ground, anchors;
  const spot = ERRAND_SPOTS[place].hop;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ground = groundOf(area);
    await loadPlace(place);
    anchors = (RECIPES_BY_PLACE[place] ?? []).map((r) => ({ id: r.id, at: r.noticeAt ?? troubleAnchor(r), r: r.noticeR ?? NOTICE_R, y: r.noticeY })).filter((a) => a.at);
  }, 120_000);
  const height = (h) => (ground.flat ? 0 : ground.y(h.x, h.z)) + h.y;

  it('goes up: at least three hoops above the mark, by 0.5 m or more', () => {
    const base = height({ ...spot, y: 0 });
    expect(spot.course.filter((h) => height(h) - base >= 0.5).length).toBeGreaterThanOrEqual(3);
    expect(new Set(spot.course.map((h) => height(h).toFixed(1))).size).toBeGreaterThanOrEqual(3);
  });
  // The tabby is born with Spring Paws, and the jump takes the highest perch in reach: a low rock close beside a tall one cannot be landed on.
  it('a cat with Spring Paws lands on each perched hoop, coming from the one before', () => {
    const budget = placeBudget({ skills: ['spring-paws'] }, place);
    expect(budget.climb).toBeGreaterThan(placeBudget({}, place).climb);
    const bad = spot.course.flatMap((h, i) => {
      if (!(h.y > 0)) return [];
      const want = area.perches.find((p) => Math.hypot(p.x - h.x, p.z - h.z) < 0.1 && Math.abs(p.y - h.y) < 0.05);
      const prev = i ? spot.course[i - 1] : spot;
      const d = Math.hypot(prev.x - h.x, prev.z - h.z);
      const on = i && prev.y > 0 && d < 2.6 ? area.perches.find((p) => Math.hypot(p.x - prev.x, p.z - prev.z) < 0.1 && Math.abs(p.y - prev.y) < 0.05) : null;
      const back = h.y > 1 ? 1.7 : 0.9;
      const at = on ?? { x: h.x + ((prev.x - h.x) / d) * back, z: h.z + ((prev.z - h.z) / d) * back };
      return bestPerch(area.perches, at, on ? on.y : 0, on, budget, { ground, state: null }) === want ? [] : [`hoop ${i + 1}`];
    });
    expect(bad).toEqual([]);
  });
  it('no hoop, and no straight run to one, is where a job\'s trouble would be noticed, which would take the course down', () => {
    expect(anchors.length).toBeGreaterThan(0);
    const off = (c, a, b) => { const dx = b.x - a.x, dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(c.x - a.x - dx * t, c.z - a.z - dz * t); };
    const pts = [spot, ...spot.course];
    // (a trouble seen only from higher up, noticeY, cannot be noticed from a run below it)
    const bad = spot.course.flatMap((h, i) => anchors.filter((a) => !(a.y > Math.max(height(h), height(pts[i]))) && off(a.at, pts[i], h) <= a.r).map((a) => `the run to hoop ${i + 1} by ${a.id}`));
    expect(bad).toEqual([]);
  });
});

describe('the Gorge\'s course', () => {
  it('is four stone hops down the floor, each a metre up or more', () => {
    expect(ERRAND_SPOTS.gorge.hop.course.filter((h) => h.y >= 1)).toHaveLength(4);
  });
});

describe('the Rooftops\' course, move by move', () => {
  it('is the bin, the shed, the plank and the two leaps: no climb of more than 1.4 m, no Long Leap', async () => {
    const { ROOFS_TRAVERSAL, ROOFS_GROUND } = await import('../src/world/roofsplan.js');
    const ground = (await import('../src/ground.js')).createGround(ROOFS_GROUND);
    const { course } = ERRAND_SPOTS.roofs.hop;
    expect(course.map((h) => ground.y(h.x, h.z))).toEqual([0.9, 2, 3.6, 3.6, 3.6].map((y) => expect.closeTo(y, 6)));
    for (const id of ['bin-up', 'shed-up']) {
      const c = ROOFS_TRAVERSAL.climbs.find((x) => x.id === id);
      expect(ground.y(c.to.x, c.to.z) - ground.y(c.from.x, c.from.z), id).toBeLessThanOrEqual(HOP_MAX);
    }
    expect(ROOFS_TRAVERSAL.crossings.find((c) => c.id === 'plank-3')).toBeTruthy();
    // the last two hoops are each just past a leap over a side return
    for (const [id, hoop] of [['return-9-west', course[3]], ['return-8-west', course[4]]]) {
      const leap = ROOFS_TRAVERSAL.gaps.find((g) => g.id === id);
      expect(leap.requires, id).toBeUndefined();
      expect(Math.hypot(leap.to.x - hoop.x, leap.to.z - hoop.z), id).toBeLessThan(0.9);
    }
  });
});

describeRows('the hoops of every place', JOB_PLACES, ({ it, beforeAll }, place) => {
  /** @type {any} */ let area;
  /** @type {any} */ let ground;
  /** @type {any} */ let walk;
  /** @type {any[]} */ let perches;
  beforeAll(() => setCuesForced(false));
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ground = groundOf(area);
    walk = flood(area);
    perches = reachablePerches(area, walk.cells(), place);
  }, 120_000);
  const gy = (p) => (ground.flat ? 0 : ground.y(p.x, p.z));
  const perchOf = (h) => perches.find((p) => Math.hypot(p.x - h.x, p.z - h.z) < 0.1 && Math.abs(p.y - h.y) < 0.05);
  // a place with moves of its own (the Rooftops' climbs, planks and leaps): a spot reached by walking and those, no skill, no climb over HOP_MAX
  let moves = null;
  const byMoves = (p) => {
    if (!area.traversal) return false;
    moves ??= floodTraversal(area, { abilities: { ...BASE_ABILITIES, climb: HOP_MAX } });
    const there = moves.regionAt(p.x, p.z, gy(p));
    return there >= 0 && moves.reachable(moves.regionAt(area.spawn.x, area.spawn.z)).has(there);
  };

  it('five, each on a perch an ordinary cat reaches or on ground she can get to on foot (and by the place\'s own moves)', () => {
    const { course } = ERRAND_SPOTS[place].hop;
    expect(course.length).toBe(5);
    const bad = course.filter((h) => (h.y > 0 ? !perchOf(h) : !walk.reaches(h.x, h.z) && !byMoves(h))).map((h) => `(${h.x}, ${h.z}, ${h.y})`);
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

// Every press answers (slice 4): the mark is a touch press. A course that starts answers accept at the mark (a still ring and the line, the
// trill is its own start's sound, so the count moves once and no burst is added); one that cannot start answers not yet, with the errand's words.
describe('every press answers: the course, a touch start', () => {
  it('touching the mark answers accept once, with its line, and no burst is added to the start', () => {
    const r = rig();
    const before = ANS.getLedger()?.count ?? 0;
    const bursts = r.bursts.length;
    r.step(0.3, 0);
    expect(r.e.state).toBe('running');
    expect(ANS.getLedger()?.count).toBe(before + 1);
    expect(ANS.getLedger()?.lastKind).toBe('accept');
    expect(ANS.getLedger()?.lastLine).toBe('Off we go!');
    expect(r.bursts.length).toBe(bursts);
  });

  it('a touch while another errand or a job blocks it answers not yet, with the errand\'s own words, and starts nothing', () => {
    const r = rig({ blocked: () => true });
    const before = ANS.getLedger()?.count ?? 0;
    r.step(0.3, 0);
    expect(r.e.state).toBe('idle');
    expect(ANS.getLedger()?.count).toBe(before + 1);
    expect(ANS.getLedger()?.lastKind).toBe('notyet');
    expect(ANS.getLedger()?.lastLine).toBe('Finish your job first, then come back for this');
  });
});
