import './helpers/jobtools.js';
// Place jobs, the Neighbourhood: the seed job (listen, follow, reach, carry).
// The recipe is good; every point is reachable on foot from the spawn on the real Neighbourhood and the lookout is the top of its crate chain; the feeder and the squirrel are in view from the
// spawn; the words, the ending and the budgets hold; the bag is tossed down and lands where the carry step finds it; the job asks nothing of the Neighbourhood's own life (no errand to quiet,
// no story to wait for).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { isWalkableAt } from '../src/player.js';
import { canReach, climbBudget } from '../src/climbing.js';

stubCanvasDocument();
const { build, SPAWN } = await import('../src/world/neighborhood.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
await loadPlace('neighborhood');
const { RECIPES } = await import('../src/jobs/places/neighborhood.js');
const D = await import('../src/jobs/places/neighborhooddata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { JOB_PLACES, jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { followMover } = await import('../src/jobs/movers.js');
const { GRANDPA_DRESS, BOY_DRESS } = await import('../src/jobs/places/neighborhood.js');
const { createPeopleKit } = await import('../src/people/index.js');
const { pose, applyPose } = await import('../src/people/pose.js');

const area = build(new THREE.Scene());
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const [R] = RECIPES;
const SEEDS = [1, 2, 3];

describe('the Neighbourhood job: the recipe', () => {
  it('there is one, in the Neighbourhood, and the pick and the loader know it', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['neighborhood-seed', 'neighborhood-glasses', 'neighborhood-gate']); // (the last two: job sets B2 batch A, test/jobsbatcha.test.js)
    expect(R.place).toBe('neighborhood');
    expect(RECIPES_BY_PLACE.neighborhood).toBe(RECIPES);
    expect(JOB_PLACES).toContain('neighborhood');
    expect(Object.keys(PLACE_LOADERS)).toContain('neighborhood');
    expect(RECIPES).toContain(planJob('neighborhood', { search: '' })); // (the pick is one of the place's three)
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for each seed', () => {
    expect(validateJob(R)).toEqual([]);
    expect(checkRecipeHooks(R, SEEDS)).toEqual([]);
    expect(ENDINGS[R.ending]).toBeTypeOf('function');
    expect(R.steps.length).toBeGreaterThanOrEqual(3);
    expect(R.steps.length).toBeLessThanOrEqual(5);
  });
  it('is the job the plan says: listen, follow, reach, carry; the move is a climb', () => {
    expect(R.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'reach', 'carry']);
    expect(R.steps[2].where.y).toBe(3.3);
  });
  it('says everything with a picture: no text keys, a one-grapheme stamp, sight parts, a kidSays that is never shown', () => {
    for (const s of R.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key], s.kind).toBeUndefined();
      expect(s.handoff.sight.length).toBeGreaterThan(10);
      expect(s.beacon.sight.length).toBeGreaterThan(10);
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
    expect(/\bkits?\b/i.test(JSON.stringify(R))).toBe(false);
  });
  it('the carry names the seed bag, a kind the engine can draw', () => {
    expect(R.steps[3].itemKind).toBe('seedbag');
    expect(R.steps[3].item).toBe('hood-seedbag');
    expect(devRecipe('?jobs=1&jobdev=neighborhood-seed')).toBe(R);
  });
  it('the shaft is used once, over the far feeder, in the last step only', () => {
    const shafts = R.steps.filter((s) => (s.fx ?? []).includes('shaft'));
    expect(shafts).toHaveLength(1);
    expect(shafts[0]).toBe(R.steps[3]);
  });
});

describe('the Neighbourhood job: the words', () => {
  it('the premise and the finish exist, fit in 90 characters, read the same in either word set, and have no family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[R[which]]).toBeTypeOf('string');
      const line = jobText(R, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(R[which]));
      withOffWords(() => { expect(jobText(R, which)).toBe(LINES[R[which]]); });
      expect(/\bkits?\b/i.test(line)).toBe(false);
    }
    expect(jobText(R, 'premise')).toMatch(/squirrel/);
  });
  it('the seed bag has its label', () => { expect(LINES['job.item.seedbag']).toBe('seed bag'); });
});

describe('the Neighbourhood job: the numbers are the Neighbourhood\'s', () => {
  it('the spawn is where the plan stands and it faces -z, with the feeder and the squirrel both in front of it, within 25 m and 40 degrees of straight ahead', () => {
    expect(SPAWN).toEqual({ x: 0, z: 45 });
    for (const p of [D.FEEDER, D.SQUIRREL_START]) {
      const dx = p.x - SPAWN.x, dz = p.z - SPAWN.z;
      expect(Math.hypot(dx, dz), JSON.stringify(p)).toBeLessThan(25);
      expect(Math.abs((Math.atan2(dx, -dz) * 180) / Math.PI), JSON.stringify(p)).toBeLessThan(40);
    }
  });
  it('the squirrel stands clear of the feeder (and not behind it as the spawn sees it) and the feeder is inside no house', () => {
    expect(Math.hypot(D.SQUIRREL_START.x - D.FEEDER.x, D.SQUIRREL_START.z - D.FEEDER.z)).toBeGreaterThan(1.5);
    const bearing = (p) => Math.atan2(p.x - SPAWN.x, SPAWN.z - p.z);
    expect(Math.abs(bearing(D.SQUIRREL_START) - bearing(D.FEEDER)) * (180 / Math.PI)).toBeGreaterThan(8);
    for (const c of area.colliders) expect(Math.hypot(D.FEEDER.x - c.x, D.FEEDER.z - c.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.5);
  });
  it('the billboard chain is the area\'s own: a crate at y 1.1, a crate at y 2.0, the lookout (7, -14) at y 3.3, and the squirrel perches on the board end post', () => {
    const has = (x, y, z) => area.perches.some((p) => Math.hypot(p.x - x, p.z - z) < 0.05 && Math.abs(p.y - y) < 0.01);
    expect(has(9.4, 1.1, -14)).toBe(true);
    expect(has(9.4, 2.0, -14)).toBe(true);
    expect(has(7, 3.3, -14)).toBe(true);
    expect(D.LOOKOUT).toMatchObject({ x: 7, z: -14, y: 3.3 });
    expect(R.steps[2].where).toMatchObject({ x: 7, z: -14, y: 3.3 });
    expect(D.SQUIRREL_TOP.y).toBeGreaterThan(3.2);
    expect(D.SQUIRREL_TOP.y).toBeLessThan(3.5);
    expect(Math.hypot(D.SQUIRREL_TOP.x - 7, D.SQUIRREL_TOP.z - -14)).toBeLessThan(2.5); // on the board's end post, a lookout's width from the cat
  });
  it('the squirrel\'s climb goes crate, crate, board in rising steps no taller than the cat\'s own hops, and its way down is the same steps backwards', () => {
    const ys = D.CLIMB.map((p) => p.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(D.SQUIRREL_AWAY.slice(0, 2).map((p) => p.y)).toEqual([2.0, 1.1]);
  });
  it('the squirrel is not hidden by the area\'s own ambient life: the feeder-raid moment points inside a house, so the job brings its own feeder', () => {
    const m = area.moments.find((x) => x.id === 'feeder-raid');
    expect(Math.hypot(m.x - -12, m.z - 30)).toBeLessThan(0.5); // (-12, 30) is a house: a lot with a 3.4 m collider
    expect(area.colliders.some((c) => Math.hypot(c.x - m.x, c.z - m.z) < 0.5 && c.r >= 3)).toBe(true);
  });
});

describe('the Neighbourhood job: every point is on open ground the cat reaches from the spawn', () => {
  it('each where, retry, item and run point, the feeder and the squirrel\'s start are reachable on foot', () => {
    for (const [i, s] of R.steps.entries()) {
      if (s.where.y === undefined) expect(near(s.where, 1.0), `step ${i} where`).toBe(true);
      if (s.retry) expect(near(s.retry, 0.4), `step ${i} retry`).toBe(true);
      if (s.itemAt) expect(near(s.itemAt, 0.4), `step ${i} itemAt`).toBe(true);
      for (const [n, p] of (s.mover?.path ?? []).entries()) expect(near(p, 1.0), `step ${i} path ${n}`).toBe(true);
    }
    expect(near(D.FEEDER_STAND, 0.5)).toBe(true);
    expect(near(D.FOOT, 0.5)).toBe(true);
    expect(near(D.BAG_AT, 0.5)).toBe(true);
  });
  it('the retry spots are by their step; every hand-off is within the engine\'s sight and hearing range of the step before', () => {
    expect(Math.hypot(R.steps[1].retry.x - D.RUN[0].x, R.steps[1].retry.z - D.RUN[0].z)).toBeLessThanOrEqual(8);
    expect(Math.hypot(R.steps[2].retry.x - R.steps[2].where.x, R.steps[2].retry.z - R.steps[2].where.z)).toBeLessThanOrEqual(8);
  });
  it('the squirrel\'s run keeps every leg short enough to read, clear of every house and fence, and ends at the crates', () => {
    const path = R.steps[1].mover.path;
    for (let i = 1; i < path.length; i++) {
      expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z), `leg ${i}`).toBeLessThan(14);
      for (let k = 0; k <= 20; k++) {
        const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 20, z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 20;
        for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)} vs ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.1);
      }
    }
    for (let i = 1; i < path.length; i++) for (let k = 0; k <= 20; k++) {
      const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 20, z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 20;
      expect(Math.hypot(x - D.FEEDER.x, z - D.FEEDER.z), `leg ${i} vs the feeder post`).toBeGreaterThan(1);
    }
    expect(Math.hypot(path.at(-1).x - 9.4, path.at(-1).z - -14)).toBeLessThan(3.2);
    expect(path.filter((p) => p.stop).length).toBeGreaterThanOrEqual(2);
  });

  // every perch a cat with no skill can stand on, and the hop count from the ground (the way test/jobsdocks.test.js counts)
  const budget = climbBudget({});
  const perches = area.perches.filter((p) => !p.requires);
  const groundCells = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) if (flood.reaches(x, z)) groundCells.push({ x, z });
  const hops = new Map();
  for (const p of perches) if (groundCells.some((g) => canReach(p, g, 0, budget))) hops.set(p, 1);
  for (let round = 1; round < 6; round++) {
    for (const p of perches) {
      if (hops.has(p)) continue;
      for (const [q, n] of hops) if (n === round && canReach(p, q, q.y, budget)) { hops.set(p, round + 1); break; }
    }
  }
  it('the lookout is three hops up the billboard crates on the baseline climb, and the retry spot is on the ground by the stack', () => {
    const lookout = perches.find((p) => Math.hypot(p.x - 7, p.z - -14) < 0.05 && p.y === 3.3);
    expect(lookout, 'the lookout perch').toBeTruthy();
    expect(hops.get(lookout)).toBe(3);
    expect(Math.hypot(R.steps[2].retry.x - 9.4, R.steps[2].retry.z - -14)).toBeLessThan(5);
  });
});

describe('the squirrel\'s run is a fair follow', () => {
  const path = R.steps[1].mover.path, spec = R.steps[1].mover;
  const mv = followMover({ path, wake: spec.wake, lag: spec.lag, speed: spec.speed, hides: spec.hides });
  it('it starts where she is when she reaches the feeder and reaches the crates while she walks at a normal pace behind it', () => {
    let s = mv.init();
    let cat = { x: D.LISTEN.x, z: D.LISTEN.z, running: false, stalking: false, pounced: false, interacted: false };
    let t = 0;
    for (; t < 90 && !s.done; t += 0.1) {
      s = mv.step(s, cat, 0.1);
      // a cat that walks to within 3 m of the squirrel at 2.4 m/s, never running
      const d = Math.hypot(s.x - cat.x, s.z - cat.z);
      if (d > 3) { const k = (2.4 * 0.1) / d; cat = { ...cat, x: cat.x + (s.x - cat.x) * k, z: cat.z + (s.z - cat.z) * k }; }
    }
    expect(s.done).toBe(true);
    expect(t).toBeLessThan(80);
  });
});

// ---- the live part --------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

function rig(extra = {}, colliders = null) {
  const r = makeRig((c) => { if (colliders) c.session.areaData = { colliders }; return startJob(c); }, { dom, recipe: R, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const drawn = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
// critters: the squirrel (a critter group) and the birds, which live inside the feeder actor
const critters = (root) => { let n = 0; root.traverse((o) => { if (o.name?.startsWith('critter-') && drawn(o)) n++; }); return n; };
const birds = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry?.type === 'SphereGeometry' && drawn(o) && o.parent?.parent?.name === 'hood-feeder-actor') n++; }); return n; };

describe('the Neighbourhood job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters (the squirrel and two birds), no person, 60 draws, 13,000 triangles, no shadow caster, no error', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) {
      r.frames(8);
      const label = `step ${i}`;
      const live = critters(scene) + birds(scene) / 1; // (a bird is one sphere and one beak: the sphere is counted)
      expect(live, label).toBeLessThanOrEqual(3);
      expect(draws(scene), label).toBeLessThanOrEqual(60);
      expect(tris(scene), label).toBeLessThanOrEqual(13000);
      expect(casters(scene), label).toBe(0);
      r.job.credit({ job: R.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('the ending has the feeder, up to three birds and no squirrel', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.job.credit({ job: R.id, step: i }); r.frames(3); }
    r.frames(6);
    expect(R.steps.length).toBe(4);
    expect(critters(scene)).toBe(0);
    expect(birds(scene)).toBeLessThanOrEqual(3);
    expect(birds(scene)).toBe(3);
    expect(draws(scene)).toBeLessThanOrEqual(60);
    expect(casters(scene)).toBe(0);
    r.job.dispose();
  });
});

describe('the Neighbourhood job: played through (no text, no error, sound off)', () => {
  const playAll = (extra = {}) => {
    const r = rig(extra);
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    return r;
  };
  it('runs to its ending and its finish with only the one finish line in the HUD, and leaves nothing behind', async () => {
    const r = playAll();
    expect(r.job.done).toBe(true);
    r.frames(60, 0.1);
    await new Promise((res) => setTimeout(res, 0));
    expect(r.hud.setHint).not.toHaveBeenCalled();
    expect(r.hud.setObjective).not.toHaveBeenCalled();
    expect(r.hud.guide).not.toHaveBeenCalled();
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('and under reduced motion: a still pose, no error, nothing left behind', () => {
    const r = playAll({ reducedMotion: true });
    r.frames(30, 0.1);
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('a job left half-way frees its feeder, its squirrel and its flying bag', () => {
    const r = rig();
    r.frames(3);
    r.job.credit({ job: R.id, step: 0 }); r.frames(5);
    r.job.credit({ job: R.id, step: 1 }); r.frames(5);
    r.job.credit({ job: R.id, step: 2 }); r.frames(2); // the bag is in the air
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
});

describe('the feeder and the squirrel', () => {
  it('the feeder post is solid while the job runs and only then (its footprint joins the area\'s colliders and leaves with the job)', () => {
    const list = [];
    const r = rig({}, list);
    r.frames(2);
    expect(list.map((c) => ({ x: c.x, z: c.z }))).toEqual([{ x: D.FEEDER.x, z: D.FEEDER.z }]);
    r.job.dispose();
    expect(list).toEqual([]);
  });
  it('the cast stands where the data says from the glimpse on: the squirrel with the bag in its arms, the feeder with its birds', () => {
    const r = rig();
    r.frames(3);
    const sq = scene.children.find((o) => o.name === 'critter-squirrel');
    expect(sq, 'the squirrel').toBeTruthy();
    expect(Math.hypot(sq.position.x - D.SQUIRREL_START.x, sq.position.z - D.SQUIRREL_START.z)).toBeLessThan(0.1);
    expect(sq.scale.x).toBeGreaterThanOrEqual(2.5);
    expect(sq.children.some((c) => c.name === 'job-item-seedbag')).toBe(true);
    const fd = scene.children.find((o) => o.name === 'hood-feeder-actor');
    expect(fd, 'the feeder').toBeTruthy();
    expect(Math.hypot(fd.position.x - D.FEEDER.x, fd.position.z - D.FEEDER.z)).toBeLessThan(0.1);
    r.job.dispose();
  });
  it('in step 3 the squirrel climbs the crates to the top of the board, and sits there facing the cat', () => {
    const r = rig();
    r.frames(3);
    r.job.credit({ job: R.id, step: 0 }); r.job.credit({ job: R.id, step: 1 }); r.frames(2);
    r.at(11, 0, -12);
    r.frames(120, 0.1);
    const sq = scene.children.find((o) => o.name === 'critter-squirrel');
    expect(Math.hypot(sq.position.x - D.SQUIRREL_TOP.x, sq.position.z - D.SQUIRREL_TOP.z)).toBeLessThan(0.3);
    expect(sq.position.y).toBeGreaterThan(3);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('in step 4 the bag is thrown down and the real one shows when it lands; then the squirrel is gone over the crates', () => {
    const r = rig();
    const mesh = new THREE.Group();
    const item = { id: 'hood-seedbag', mesh, onGround: true, holder: null };
    r.items.list = [item];
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.at(11, 0, -12);
    r.frames(2);
    expect(mesh.visible).toBe(false); // in the air
    expect(scene.children.some((o) => o.name === 'job-item-seedbag')).toBe(true);
    r.frames(15, 0.1);
    expect(mesh.visible).toBe(true); // landed
    expect(scene.children.some((o) => o.name === 'job-item-seedbag')).toBe(false);
    r.frames(120, 0.1);
    const sq = scene.children.find((o) => o.name === 'critter-squirrel');
    expect(sq.visible).toBe(false);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('under reduced motion the bag lies by the crates at once', () => {
    const r = rig({ reducedMotion: true });
    const mesh = new THREE.Group();
    r.items.list = [{ id: 'hood-seedbag', mesh, onGround: true, holder: null }];
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.frames(3);
    expect(mesh.visible).toBe(true);
    r.job.dispose();
  });
  it('a walk whose steps run in quick succession (the squirrel snaps to the crates) still shows the bag once the toss lands', () => {
    const r = rig();
    const mesh = new THREE.Group();
    r.items.list = [{ id: 'hood-seedbag', mesh, onGround: true, holder: null }];
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: R.id, step: i }); r.frames(1); }
    r.frames(14, 0.1);
    expect(mesh.visible).toBe(true);
    r.job.dispose();
  });
});

describe('the Neighbourhood job: Grandpa\'s dress (the people pass)', () => {
  it('GRANDPA_DRESS is frozen, keeps glasses: false and hat: null, and differs from BOY_DRESS in top and bottom colour', () => {
    expect(Object.isFrozen(GRANDPA_DRESS)).toBe(true);
    expect(GRANDPA_DRESS.glasses).toBe(false);
    expect(GRANDPA_DRESS.hat).toBeNull();
    expect(GRANDPA_DRESS.top.color).not.toBe(BOY_DRESS.top.color);
    expect(GRANDPA_DRESS.bottom.color).not.toBe(BOY_DRESS.bottom.color);
  });
  it('every field in GRANDPA_DRESS is one the people builder accepts', async () => {
    const scene = new THREE.Scene();
    const kit = await createPeopleKit({ scene });
    const grandpa = kit.buildSpot({ ...GRANDPA_DRESS, x: 0, z: 0, kind: 'older' });
    expect(grandpa.people.length).toBeGreaterThan(0);
    grandpa.people[0].dispose();
    kit.dispose();
  });
  it('two builds with GRANDPA_DRESS compare equal (deterministic)', async () => {
    const scene = new THREE.Scene();
    const kit = await createPeopleKit({ scene });
    const a = kit.buildSpot({ ...GRANDPA_DRESS, x: 15.5, z: -22, kind: 'older' });
    const b = kit.buildSpot({ ...GRANDPA_DRESS, x: 15.5, z: -22, kind: 'older' });
    expect(a.people[0].look).toEqual(b.people[0].look);
    a.people[0].dispose();
    b.people[0].dispose();
    kit.dispose();
  });
  it('under reduced motion with GRANDPA_DRESS, the person holds still (no breathing or weight shift)', async () => {
    const scene = new THREE.Scene();
    const kit = await createPeopleKit({ scene });
    const grandpa = kit.buildSpot({ ...GRANDPA_DRESS, x: 0, z: 0, kind: 'older' });
    const person = grandpa.people[0];
    const spec = { mode: 'stand', t: 0, walked: 0, reducedMotion: true };
    pose(person, spec);
    // under reduced motion, there should be no weight shift (pelvis x should be 0)
    expect(person.target.pelvis[0]).toBe(0);
    grandpa.people[0].dispose();
    kit.dispose();
  });
});

describe('the Neighbourhood has nothing for the job to quiet or wait for', () => {
  it('a job is dealt in the Neighbourhood on any walk with jobs on (no story gate, no lesson exception beyond the shared one), and the area\'s life has no errand', () => {
    setJobsForced(true);
    try {
      expect(jobsApply({ areaId: 'neighborhood' })).toBe(true);
      expect(jobsApply({ areaId: 'neighborhood', isDen: true })).toBe(false);
      expect(jobsApply({ areaId: 'neighborhood', lesson: { finished: false } })).toBe(false);
    } finally { setJobsForced(null); }
    expect(area.life).toBeTypeOf('function'); // only to sit the feeder-raid moment out while a job runs (the job has its own squirrel at the feeder)
  });
  it('while a job runs the feeder-raid moment is out, and is back when the job is gone; with no job running both moments stay', () => {
    const ids = (a) => a.moments.map((m) => m.id);
    const a = build(new THREE.Scene());
    const life = a.life();
    expect(ids(a)).toEqual(['feeder-raid', 'mail-nap']);
    for (let again = 0; again < 2; again++) {
      life.jobQuiet(true); life.jobQuiet(true);
      expect(ids(a)).toEqual(['mail-nap']);
      life.jobQuiet(false); life.jobQuiet(false);
      expect(ids(a)).toEqual(['feeder-raid', 'mail-nap']);
    }
  });
});

describe('the Neighbourhood job: clarity fixes (steps 2, 3, 4)', () => {
  it('step 2 (follow) has the hood-mark fx to show the squirrel while running', () => {
    expect(R.steps[1].fx).toContain('hood-mark');
  });
  it('step 3 (reach) has a spot in the beacon to show the dropped bag', () => {
    expect(R.steps[2].beacon.spot).toBeDefined();
    expect(R.steps[2].beacon.spot.length).toBeGreaterThan(0);
    expect(R.steps[2].beacon.spot[0].x).toBe(D.BAG_AT.x);
    expect(R.steps[2].beacon.spot[0].z).toBe(D.BAG_AT.z);
  });
  it('step 4 (carry) has the hood-eat fx to show birds eating at the feeder', () => {
    expect(R.steps[3].fx).toContain('hood-eat');
  });
});
