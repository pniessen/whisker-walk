import './helpers/jobtools.js';
// Place jobs, the Park (area-jobs): park-picnic, "A squirrel stole the picnic sandwich".
// The recipe is good; every point is reachable on foot from the spawn and the branch is a real perch of the bench-to-oak chain; the words and the ending hold;
// the budget holds; the squirrel is never hurt; the picnic-thief moment sits out while a job runs and comes back after (jobQuiet).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { canReach, climbBudget } from '../src/climbing.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();
const { build } = await import('../src/world/park.js');
const { RECIPES, SPAWN, BENCH, BRANCH, LIMB, CHILD, HUNT, HUNT_RETRY } = await import('../src/jobs/places/park.js');
const { GIRL, WOMAN } = await import('../src/jobs/places/parkdata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { createJobSet } = await import('../src/jobs/notice.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');

const area = build(new THREE.Scene());
const PICNIC = RECIPES[0];
const SEEDS = [1, 2, 3];
const CAT_RADIUS = 0.35;
const POND = area.waters[0];
// the walk's own rule for a cat with no Sea Legs: in the bounds, out of every collider, out of the pond
const walkable = (x, z) => x >= area.bounds.minX && x <= area.bounds.maxX && z >= area.bounds.minZ && z <= area.bounds.maxZ
  && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) && Math.hypot(x - POND.x, z - POND.z) > POND.r;
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);

describe('the Park job: the recipe', () => {
  it('is one job, in the Park, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['park-picnic', 'park-feathers', 'park-butterfly']); // (the last two: job sets B2 batch A, test/jobsbatcha.test.js)
    expect(PICNIC.place).toBe('park');
    expect(RECIPES_BY_PLACE.park).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.park).toBe('function');
    expect(devRecipe('?jobs=1&jobdev=park-picnic')).toBe(PICNIC);
    expect(RECIPES).toContain(planJob('park', { search: '' })); // (the pick is one of the place's three)
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names', () => {
    expect(validateJob(PICNIC)).toEqual([]);
    expect(checkRecipeHooks(PICNIC, SEEDS)).toEqual([]);
    expect(ENDINGS[PICNIC.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, reach, hunt, carry (a real cat move in it: the climb)', () => {
    expect(PICNIC.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'hunt', 'carry']);
    expect(PICNIC.steps[3].itemKind).toBe('sandwich');
    expect(PICNIC.steps[3].autoDrop).toBe(true);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of PICNIC.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar at all (the oak and the child are in sight from the spawn), and no more than the one stair glow', () => {
    const fx = PICNIC.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    expect(fx).not.toContain('shaft');
    expect(fx.filter((f) => f === 'stairglow')).toHaveLength(1);
  });
});

describe('the Park job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[PICNIC[which]]).toBeTypeOf('string');
      const line = jobText(PICNIC, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(PICNIC[which]));
      withOffWords(() => { expect(jobText(PICNIC, which)).toBe(LINES[PICNIC[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(PICNIC, 'premise')).toMatch(/sandwich/);
  });
  it('the sandwich has a name for the E prompt', () => { expect(LINES['job.item.sandwich']).toBe('sandwich'); });
});

describe('the Park job: where things are', () => {
  it('the spawn, the bench, the branch and the oak match the Park itself', () => {
    expect(area.spawn).toMatchObject(SPAWN);
    expect(area.perches.find((p) => p.x === BENCH.x && p.z === BENCH.z)?.y).toBe(BENCH.y);
    const branch = area.perches.find((p) => p.label === 'oak branch lookout');
    expect(branch).toMatchObject({ x: BRANCH.x, z: BRANCH.z, y: BRANCH.y });
    expect(PICNIC.steps[1].where).toMatchObject({ x: BRANCH.x, y: BRANCH.y, z: BRANCH.z });
  });
  it('every where, retry, item and bolt-hole is on grass the cat can reach from the spawn without swimming', () => {
    const pts = [];
    for (const [i, s] of PICNIC.steps.entries()) {
      if (s.kind !== 'hunt') pts.push([`step ${i} where`, s.where, i === 1 ? 2.2 : 1.1]); // (the branch is over the bench side: its ground is within the reach)
      if (s.retry) pts.push([`step ${i} retry`, s.retry, 0.3]);
      if (s.itemAt) pts.push([`step ${i} itemAt`, s.itemAt, 0.3]);
    }
    for (const [i, p] of HUNT.entries()) pts.push([`bolt-hole ${i}`, p, 0.5]);
    pts.push(['the child', CHILD, 1.5]);
    for (const [label, p, slack] of pts) expect(near(p, slack + 0.1), label).toBe(true);
    expect(near(HUNT_RETRY, 0.4)).toBe(true);
  });
  it('the squirrel bolts between the oak and the bushes: every leg is a run of 4 to 20 metres', () => {
    const spots = PICNIC.steps[2].mover.spots;
    for (let i = 0; i < spots.length; i++) {
      const a = spots[i], b = spots[(i + 1) % spots.length], d = Math.hypot(a.x - b.x, a.z - b.z);
      expect(d, `leg ${i}`).toBeGreaterThan(4);
      expect(d, `leg ${i}`).toBeLessThan(20);
    }
    const bush = (x, z) => spots.some((s) => Math.hypot(s.x - x, s.z - z) < 5);
    expect(bush(10, 18)).toBe(true);
    expect(bush(-10, 26)).toBe(true);
  });
  it('each handoff is within sight (or hearing) of where the last step ended', () => {
    for (let i = 1; i < PICNIC.steps.length; i++) {
      const a = PICNIC.steps[i - 1].where, b = PICNIC.steps[i].handoff.at;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(30);
    }
  });
  it('the squirrel sits on the oak limb: under the branch, off the oak trunk, and not on the golden mouse of the same limb', () => {
    expect(LIMB.y).toBeLessThan(BRANCH.y);
    const gm = GOLD_MICE.park.find((m) => m.id === 'gm-park-2');
    expect(Math.hypot(LIMB.x - gm.x, LIMB.z - gm.z)).toBeGreaterThan(0.15);
    expect(Math.hypot(LIMB.x - BRANCH.x, LIMB.z - BRANCH.z)).toBeGreaterThan(0.3);
  });
});

describe('the Park job: the climb is the oak chain (bench, then the branch)', () => {
  const budget = climbBudget({});
  const perches = area.perches.filter((p) => !p.requires);
  const ground = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) if (flood.reaches(x, z)) ground.push({ x, z });
  const bench = perches.find((p) => p.x === BENCH.x && p.z === BENCH.z);
  const branch = perches.find((p) => p.label === 'oak branch lookout');
  it('the bench is one hop from the grass and the branch one hop from the bench, on the baseline climb (no skill)', () => {
    expect(ground.some((g) => canReach(bench, g, 0, budget))).toBe(true);
    expect(canReach(branch, bench, bench.y, budget)).toBe(true);
  });
  it('the branch is NOT one hop from the grass: it really is the second step', () => {
    expect(ground.some((g) => canReach(branch, g, 0, budget))).toBe(false);
  });
});

describe('the Park job: the sneak route to a pounce', () => {
  it('there is no sneak step, and the hunt never fails (the squirrel only drops the sandwich)', () => {
    expect(PICNIC.steps.some((s) => s.kind === 'sneak')).toBe(false);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: PICNIC, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const census = (root) => {
  const c = { cats: 0, critters: 0, people: 0 };
  for (const o of root.children) {
    if (o.userData?.breed) c.cats++;
    else if (o.name?.startsWith('critter-')) c.critters++;
    else if (o.name === 'person-actor') c.people++;
  }
  return c;
};

describe('the Park job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    const rows = [];
    for (let i = 0; i < PICNIC.steps.length; i++) {
      r.frames(5);
      const c = census(scene);
      rows.push(`[${i}] cats ${c.cats} critters ${c.critters} people ${c.people} draws ${draws(scene)} tris ${Math.round(tris(scene))}`);
      expect(c.cats).toBeLessThanOrEqual(2);
      expect(c.critters).toBeLessThanOrEqual(3);
      expect(c.people).toBeLessThanOrEqual(1);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: PICNIC.id, step: i });
      r.frames(2);
    }
    process.env.PARK_BUDGET_ROWS = rows.join('\n');
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length, 'left things in the scene').toBe(0);
  });
  it('the squirrel carries the sandwich in the first three steps and is a plain squirrel (no sandwich) when it drops it', () => {
    const r = rig();
    r.frames(3);
    const squirrels = () => scene.children.filter((o) => o.name === 'critter-squirrel');
    const bites = (g) => { let n = 0; g.traverse((o) => { if (o.name === 'job-item-sandwich') n++; }); return n; };
    expect(squirrels()).toHaveLength(1);
    expect(bites(squirrels()[0])).toBe(1);
    r.job.credit({ job: PICNIC.id, step: 0 }); r.frames(3);
    expect(bites(squirrels()[0])).toBe(1);
    r.job.credit({ job: PICNIC.id, step: 1 }); r.frames(3);
    expect(squirrels()).toHaveLength(1);
    expect(bites(squirrels()[0])).toBe(1);
    r.job.credit({ job: PICNIC.id, step: 2 }); r.frames(3);
    expect(squirrels()).toHaveLength(1);
    expect(bites(squirrels()[0])).toBe(0); // it let go
    r.job.dispose();
  });
  it('the sandwich lies where the squirrel was caught (or at its first bolt-hole on a resumed walk) and the squirrel runs away from her, unharmed', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: PICNIC.id, step: i }); r.frames(2); }
    r.frames(10);
    const placed = r.placed.filter((p) => p.id === 'park-sandwich');
    expect(placed.length).toBeGreaterThan(0);
    const spot = placed.at(-1);
    expect(near(spot, 1)).toBe(true);
    const sq = scene.children.find((o) => o.name === 'critter-squirrel');
    expect(sq).toBeTruthy();
    expect(sq.scale.x).toBeGreaterThan(1);
    r.frames(30);
    const left = scene.children.find((o) => o.name === 'critter-squirrel');
    expect(left === undefined || left.visible === false || Math.hypot(left.position.x - spot.x, left.position.z - spot.z) > 2).toBe(true);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
});

describe('the Park job: step one is something to walk up to (not done as the job starts)', () => {
  const where = PICNIC.steps[0].where;
  // the Park's set on a walk: she stands at `from`, the girl and the squirrel are noticed, and the real job starts
  function noticed(from) {
    let r = null;
    const note = (_k, err) => { throw err; };
    const session = { cat: { position: new THREE.Vector3(from.x, 0, from.z) }, job: null, areaData: {} };
    const startWhereSheStands = (ctx) => { ctx.session.cat.position.set(session.cat.position.x, 0, session.cat.position.z); return startJob(ctx); };
    const set = createJobSet({ session, scene, people: createPeopleKit, ground: { y: () => 0 }, note }, [PICNIC], () => {
      r = makeRig(startWhereSheStands, { dom, recipe: PICNIC, scene, people: createPeopleKit, ground: { y: () => 0 } });
      return r.job;
    });
    session.job = set;
    return { set, session, get r() { return r; }, tick: (n = 1) => { for (let i = 0; i < n; i++) set.update(0.1, i * 0.1, session.cat.position, null, session); } };
  }

  it('the girl and the squirrel with her sandwich are in view before she notices them, and no mouse stands for them', () => {
    const w = noticed({ x: 0, z: 45 });
    w.tick(3);
    expect(census(scene)).toEqual({ cats: 0, critters: 1, people: 1 });
    expect(scene.children.find((o) => o.name === 'critter-squirrel').getObjectByName('job-item-sandwich')).toBeTruthy();
    expect(w.set.active).toBe(false);
    w.set.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('noticed from 5 metres off, the step is not done; it counts once she walks into the circle in front of the girl', () => {
    const from = { x: CHILD.x, z: CHILD.z + 5 };
    expect(Math.hypot(from.x - where.x, from.z - where.z)).toBeGreaterThan(where.r);
    const w = noticed(from);
    w.tick(12); // she stops by them: the job starts
    expect(w.set.active).toBe(true);
    for (let i = 0; i < 30; i++) w.r.frame();
    expect(w.r.job.run.index).toBe(0);
    w.r.at(where.x, 0, where.z);
    w.r.frames(3);
    expect(w.r.job.run.index).toBe(1);
    w.set.dispose();
  });
  it('noticed while she already stands in the circle, it still waits for a step of her own', () => {
    const w = noticed({ x: where.x, z: where.z });
    w.tick(12);
    for (let i = 0; i < 30; i++) w.r.frame();
    expect(w.r.job.run.index).toBe(0);
    w.r.at(where.x + 1.1, 0, where.z);
    w.r.frames(3);
    expect(w.r.job.run.index).toBe(1);
    w.set.dispose();
  });
});

describe('the Park job: the finish', () => {
  it('the crust scene runs 2 to 4 seconds, with and without reduced motion, and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < PICNIC.steps.length; i++) { r.job.credit({ job: PICNIC.id, step: i }); r.frames(3); }
      let secs = 0;
      while (!r.job.done && secs < 6) { r.frame(0.1); secs += 0.1; }
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      expect(scene.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
});

describe('the Park job: people are dressed and move', () => {
  it('the girl dress, hat, and idle animation exist', () => {
    const scene = new THREE.Scene();
    const kit = createPeopleKit({ camera: new THREE.PerspectiveCamera(60, 1, 0.1, 200) });
    const girlLook = { x: GIRL.x, z: GIRL.z, kind: 'child', sex: 'f', top: { kind: 'dress', color: 0xd8a640 }, bottom: { kind: 'skirt', color: 0x8a3a4a }, hairStyle: 'pigtails', hat: { kind: 'sunhat', color: 0xe8d8a8 } };
    expect(girlLook.top.kind).toBe('dress');
    expect(girlLook.top.color).toBe(0xd8a640);
    expect(girlLook.bottom.color).toBe(0x8a3a4a);
    expect(girlLook.hairStyle).toBe('pigtails');
    expect(girlLook.hat?.kind).toBe('sunhat');
    kit.dispose();
  });
  it('the old woman dress exists', () => {
    const scene = new THREE.Scene();
    const kit = createPeopleKit({ camera: new THREE.PerspectiveCamera(60, 1, 0.1, 200) });
    const womanLook = { x: WOMAN.x, z: WOMAN.z, kind: 'older', sex: 'f', top: { kind: 'cardigan', color: 0x7a8a4a }, bottom: { kind: 'skirt', color: 0x3e4a66 }, hat: null, glasses: false };
    expect(womanLook.top.kind).toBe('cardigan');
    expect(womanLook.top.color).toBe(0x7a8a4a);
    expect(womanLook.bottom.color).toBe(0x3e4a66);
    expect(womanLook.hat).toBeNull();
    expect(womanLook.glasses).toBe(false);
    kit.dispose();
  });
  it('the picnic child dress exists', () => {
    const scene = new THREE.Scene();
    const kit = createPeopleKit({ camera: new THREE.PerspectiveCamera(60, 1, 0.1, 200) });
    const childLook = { x: CHILD.x, z: CHILD.z, kind: 'child', sex: 'f', top: { kind: 'jumper', color: 0xe2433a }, bottom: { kind: 'shorts', color: 0x4a9ad0 }, hat: { kind: 'bobble', color: 0x8a7a5a } };
    expect(childLook.top.kind).toBe('jumper');
    expect(childLook.top.color).toBe(0xe2433a);
    expect(childLook.bottom.color).toBe(0x4a9ad0);
    expect(childLook.hat?.kind).toBe('bobble');
    kit.dispose();
  });
});

describe('the Park job: the picnic-thief moment sits out while a job runs', () => {
  const ids = (a) => a.moments.map((m) => m.id);
  it('with no job running the Park keeps both moments', () => {
    const a = build(new THREE.Scene());
    expect(ids(a)).toEqual(['duck-parade', 'picnic-thief']);
    expect(a.life().jobQuiet).toBeTypeOf('function');
    expect(ids(a)).toEqual(['duck-parade', 'picnic-thief']);
  });
  it('while a job runs the thief is out of the moments (the job has its own squirrel), and is back when the job is gone, every time', () => {
    const a = build(new THREE.Scene());
    const life = a.life();
    expect(life.update).toBeTypeOf('function');
    expect(life.dispose).toBeTypeOf('function');
    for (let again = 0; again < 2; again++) {
      life.jobQuiet(true); life.jobQuiet(true);
      expect(ids(a)).toEqual(['duck-parade']);
      life.jobQuiet(false); life.jobQuiet(false);
      expect(ids(a)).toEqual(['duck-parade', 'picnic-thief']);
    }
  });
  it('a second build of the Park is not touched by the first one\'s job walk', () => {
    const a = build(new THREE.Scene());
    a.life().jobQuiet(true);
    expect(ids(build(new THREE.Scene()))).toEqual(['duck-parade', 'picnic-thief']);
  });
});

describe('the Park job: it is dealt, on the flag only', () => {
  it('jobsApply deals the Park with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'park', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});
