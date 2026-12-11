import './helpers/jobtools.js';
// Place jobs, Lighthouse Point (area-jobs): lighthouse-glasses, "The keeper lost her glasses, and a crab is carrying them off!".
// The recipe is good; every point is reachable on foot from the spawn; every number the job copies is the world's own; the ledge needs no skill and the glasses are not on its golden mouse;
// the words and the ending hold; the budget holds; the crab, Biscuit and the keeper are the job's, never doubled (the lamp job, the kitten job, the pool's crab moment and the cove's little
// crabs sit out on a job walk and come back through restoreErrand()); nothing glides.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();
const plan = await import('../src/world/lighthouseplan.js');
const { build } = await import('../src/world/lighthouse.js');
const D = await import('../src/jobs/places/lighthousedata.js');
const { RECIPES, NEEDS_PEOPLE } = await import('../src/jobs/places/lighthouse.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { route } = await import('./helpers/lighthousepath.js');
const { perchHops } = await import('./helpers/findreach.js');
const { inWater } = await import('../src/world/water.js');
const { bus } = await import('../src/events.js');
const { createProgression } = await import('../src/progression.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { mem } = await import('./helpers/lighthouselife.js');
const { createTippables } = await import('../src/tippables.js');
const { buildItemMesh } = await import('../src/jobs/itemmeshes.js');

const area = plan.lighthouseArea();
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, FOLLOW, REACH, CARRY] = JOB.steps;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const same = (a, b) => expect(near(a, b)).toBeLessThan(0.01);
const walkable = (p) => route(area, area.spawn, p) !== null;

describe('the Lighthouse job: the recipe', () => {
  it('is one job, at Lighthouse Point, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['lighthouse-glasses']);
    expect(JOB.place).toBe('lighthouse');
    expect(RECIPES_BY_PLACE.lighthouse).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.lighthouse).toBe('function');
    expect(JOB_PLACES).toContain('lighthouse');
    expect(devRecipe('?jobs=1&jobdev=lighthouse-glasses')).toBe(JOB);
    expect(planJob('lighthouse', { search: '' })).toBe(JOB);
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, follow, reach (the ledge), carry (the glasses)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'reach', 'carry']);
    expect(CARRY.itemKind).toBe('glasses');
    expect(CARRY.item).toBe('light-glasses');
    expect(REACH.where.y).toBe(D.LEDGE.y);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar, stair glow or light pool: Biscuit and the crab do the guiding', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'stairglow', 'lightpool']) expect(fx).not.toContain(banned);
    for (const s of JOB.steps) expect(s.beacon.shaft).toBeUndefined();
  });
  it('every step is shown by a character who looks, calls, walks or waves (never by a sparkle alone)', () => {
    for (const s of JOB.steps) expect(s.handoff.actor ?? s.beacon.actor, `step ${s.kind}`).toBeTruthy();
  });
  it('the cast is Biscuit (the keeper\'s own cat, adopted), one crab and the keeper: no second thief, no second Biscuit', () => {
    expect(JOB.cast.map((a) => a.who).sort()).toEqual(['biscuit', 'crab', 'keeper']);
    expect(JOB.cast.find((a) => a.who === 'biscuit').type).toBe('light-biscuit');
    expect(JOB.cast.find((a) => a.who === 'crab').type).toBe('light-crab');
    expect(JOB.cast.find((a) => a.who === 'keeper').dress.glasses).toBe(false);
    expect(JOB.steps.flatMap((s) => s.actors ?? []).filter((a) => a.type === 'cat' || a.type === 'critter')).toEqual([]);
  });
});

describe('the Lighthouse job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/glasses/);
    expect(jobText(JOB, 'finish')).toMatch(/Biscuit/);
  });
  it('the glasses have a name for the E prompt', () => { expect(LINES['job.item.glasses']).toBe('glasses'); });
});

describe('the Lighthouse job: where things are', () => {
  it('the spawn, the pools, the ledge, the cottage door and Biscuit\'s porch match the world\'s own', () => {
    same(area.spawn, D.SPAWN);
    same(plan.KEEPER_DOOR, D.DOOR);
    const pool1 = plan.POOLS[0];
    same(pool1, D.POOL);
    expect(pool1.r).toBe(D.POOL.r);
    const perch = area.perches.find((p) => p.label === 'the high pool ledge');
    expect(perch).toMatchObject({ x: D.LEDGE.x, z: D.LEDGE.z, y: D.LEDGE.y });
    expect(area.ground.y(D.DOOR.x, D.DOOR.z)).toBe(D.PLATEAU_Y);
  });
  it('every where, retry, item, crab and lead point is dry, clear of walls, and reachable on foot from the spawn (the cliff path included)', () => {
    const pts = [];
    for (const [i, s] of JOB.steps.entries()) { pts.push([`step ${i} where`, s.where]); if (s.retry) pts.push([`step ${i} retry`, s.retry]); if (s.itemAt) pts.push([`step ${i} itemAt`, s.itemAt]); }
    D.CRAB_PATH.forEach((p, i) => pts.push([`crab path ${i}`, p]));
    D.LEAD.forEach((p, i) => pts.push([`lead ${i}`, p]));
    pts.push(['biscuit from', D.BISC_FROM], ['biscuit meet', D.BISC_MEET], ['crab from', D.CRAB_FROM], ['drop', D.DROP], ['pool rim', D.POOL_RIM], ['ledge top', D.LEDGE_TOP], ['biscuit sit', D.BISC_SIT], ['keeper', D.KEEPER_AT]);
    for (const [label, p] of pts) {
      if (label !== 'pool rim') expect(inWater(area.waters, p.x, p.z), `${label} in water`).toBe(false);
      if (!['keeper', 'biscuit sit', 'ledge top', 'pool rim'].includes(label)) expect(walkable(p), `${label} not reachable on foot`).toBe(true);
    }
    expect(walkable(D.DELIVER)).toBe(true);
    expect(route(area, D.DROP, D.DELIVER)).not.toBeNull();
  });
  it('the crab\'s path and Biscuit\'s lead path run on open ground, leg by leg (a cat can walk each straight line: no wall, no water, no step too high)', () => {
    const ok = (a, b) => {
      const n = Math.max(1, Math.ceil(near(a, b) / 0.4));
      let prev = a;
      for (let i = 1; i <= n; i++) {
        const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
        if (inWater(area.waters, x, z) || !area.ground.canStep(prev.x, prev.z, x, z) || area.colliders.some((c) => near({ x, z }, c) < c.r + 0.3)) return false;
        prev = { x, z };
      }
      return true;
    };
    for (const path of [D.CRAB_PATH, D.LEAD]) for (let i = 1; i < path.length; i++) expect(ok(path[i - 1], path[i]), `leg ${i}`).toBe(true);
    expect(ok(D.LEAD.at(-1), D.DOOR)).toBe(true);
    expect(ok(D.BISC_FROM, D.BISC_MEET)).toBe(true);
    expect(ok(D.CRAB_FROM, D.CRAB_PATH[0])).toBe(true);
    for (let i = 1; i < D.LEAD.length; i++) expect(near(D.LEAD[i - 1], D.LEAD[i]), `lead leg ${i} is short enough to stay in sight`).toBeLessThan(13);
  });
  it('Biscuit and the crab are in plain view from the spawn (under 16 m)', () => {
    for (const p of [D.BISC_MEET, D.CRAB_PATH[0], D.CRAB_FROM]) expect(near(p, D.SPAWN)).toBeLessThan(16);
    expect(near(D.CRAB_FROM, D.CRAB_PATH[0])).toBeLessThan(5);
  });
  it('the ledge is climbed with no skill (a perch inside the base climb budget, one hop), and the cat on it counts as high enough for the reach step', () => {
    const perch = area.perches.find((p) => p.label === 'the high pool ledge');
    expect(perch.requires).toBeUndefined();
    expect(perchHops(area.perches, { x: D.LEDGE.x, z: D.LEDGE.z, y: D.LEDGE.y })).toBe(1);
    expect(D.LEDGE.y).toBeLessThanOrEqual(1.6);
    expect(REACH.where.r).toBeGreaterThanOrEqual(1);
    expect(near(REACH.where, perch)).toBeLessThan(0.01);
  });
  it('the glasses do not lie on the ledge\'s golden mouse, nor by any golden mouse, find zone, collectible or scenic (1.5 m); the crab waits clear of the mouse too', () => {
    const mouse = plan.LIGHTHOUSE_GOLD.find((m) => m.id === 'gm-light-3');
    expect(near(mouse, D.LEDGE)).toBeLessThan(0.01);
    expect(near(D.DROP, mouse)).toBeGreaterThan(2);
    expect(near(D.LEDGE_TOP, mouse)).toBeGreaterThan(0.3);
    for (const o of [...plan.LIGHTHOUSE_GOLD, ...plan.LIGHTHOUSE_COLLECTIBLES, ...plan.LIGHTHOUSE_SCENICS]) expect(near(D.DROP, o), `drop / ${o.id}`).toBeGreaterThan(1.5);
    for (const zs of Object.values(plan.LIGHTHOUSE_FIND_ZONES)) for (const z of zs) if (!z.meow && !z.belled) expect(near(D.DROP, z) > z.r + 0.5 || Math.abs(z.y - area.ground.y(D.DROP.x, D.DROP.z)) > z.dy, 'drop in a find zone').toBe(true);
    expect(near(D.DROP, D.LEDGE)).toBeGreaterThan(D.LEDGE.r + 1); // in the sand, not in the rock
    expect(inWater(area.waters, D.DROP.x, D.DROP.z)).toBe(false); // dry sand, not in the pool
    expect(near(D.DROP, D.POOL)).toBeGreaterThan(D.POOL.r + 1.2);
  });
  it('the crab slips into the first pool, a few metres from the drop, at a point inside the pool\'s edge', () => {
    expect(near(D.POOL_RIM, D.POOL)).toBeLessThan(D.POOL.r);
    expect(inWater(area.waters, D.POOL_RIM.x, D.POOL_RIM.z)).toBe(true);
    expect(near(D.POOL_RIM, D.DROP)).toBeLessThan(4);
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    for (let i = 1; i < JOB.steps.length; i++) expect(near(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
it('the place asks for the people kit (its area pack has none)', () => { expect(NEEDS_PEOPLE).toBe(true); });
let dom, scene, keeper;
beforeAll(async () => { const { loadPlace } = await import('../src/jobs/places/registry.js'); expect(await loadPlace('lighthouse')).toBe(true); }); // the walk's own pack has no people kit: the place asks for it (NEEDS_PEOPLE)
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  keeper = new THREE.Group(); keeper.name = 'lighthouse:keeper'; keeper.position.set(-27, 6, -7); scene.add(keeper); // the world's own Biscuit (a plain group stands in for the cat model)
});
afterEach(() => dom.restore());
function rig(extra = {}) {
  const r = makeRig((c) => startJob(c), { dom, recipe: JOB, scene, people: undefined, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const crabOf = () => scene.children.find((o) => o.name === 'critter-crab');
const peopleOf = () => scene.children.filter((o) => o.name === 'person-actor');

describe('the Lighthouse job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing but the world\'s own Biscuit is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(scene.children.filter((o) => o.name === 'critter-crab').length).toBeLessThanOrEqual(3);
      expect(peopleOf().length).toBeLessThanOrEqual(1);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children).toEqual([keeper]);
  });
  it('there is exactly one crab, one keeper and one Biscuit in every step; the crab is big enough to read (about half a metre across)', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(3);
      expect(scene.children.filter((o) => o.name === 'critter-crab'), `step ${i}`).toHaveLength(1);
      expect(peopleOf(), `step ${i}`).toHaveLength(1);
      expect(scene.children.filter((o) => o.name === 'lighthouse:keeper'), `step ${i}`).toHaveLength(1);
      expect(crabOf().scale.x).toBeGreaterThanOrEqual(2);
      r.job.credit({ job: JOB.id, step: i });
    }
    r.job.dispose();
  });
});

describe('the Lighthouse job: the keeper', () => {
  it('stands at her cottage door from the first frame to the last step (squinting, no glasses), and is a person the people kit made', () => {
    const r = rig();
    r.frames(2);
    for (let i = 0; i < JOB.steps.length; i++) { expect(peopleOf(), `step ${i}`).toHaveLength(1); same(peopleOf()[0].position, D.KEEPER_AT); expect(peopleOf()[0].visible).toBe(true); if (i < JOB.steps.length - 1) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); } }
    r.job.dispose();
  });
});

describe('the Lighthouse job: Biscuit', () => {
  it('is put at the cove for the job (held), holds still when idle and goes home to her porch when the job is disposed', () => {
    const r = rig();
    expect(keeper.userData.jobHeld).toBe(true);
    same(keeper.position, D.BISC_FROM);
    r.job.dispose();
    expect(keeper.userData.jobHeld).toBeUndefined();
    expect(keeper.position.x).toBeCloseTo(-27, 5);
    expect(keeper.position.z).toBeCloseTo(-7, 5);
  });
  it('on the first step she runs out to meet the cat (it is a walk, with jobSpeed set so the cat model cycles its legs) and sits at the meeting spot', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    r.frames(6);
    expect(keeper.userData.jobSpeed).toBeGreaterThan(0);
    r.frames(120);
    same(keeper.position, D.BISC_MEET);
    expect(keeper.userData.jobSpeed ?? 0).toBe(0);
    r.job.dispose();
  });
  it('while the cat follows the crab she trots after the cat, a few metres behind, never ahead of the crab\'s end', () => {
    const r = rig();
    r.frames(2);
    r.job.credit({ job: JOB.id, step: 0 });
    r.at(10, 0, 18); r.frames(150);
    expect(near(keeper.position, { x: 10, z: 18 })).toBeLessThan(D.BISC_FAR + 0.5);
    r.job.dispose();
  });
  it('at the last step she waits by the glasses until they are in the cat\'s mouth, then leads her along the cliff path to the door, waiting whenever she falls back, and sits at the door', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.DROP.x + 1, 0, D.DROP.z + 1);
    keeper.position.set(D.DROP.x + 2.5, 0, D.DROP.z + 2); // (she has been trotting along beside the cat)
    r.frames(60);
    const start = keeper.position.clone();
    r.frames(30);
    expect(near(keeper.position, start), 'waits until she has the glasses').toBeLessThan(2.5);
    r.session.carry.mouth.held = { id: 'light-glasses' };
    r.frames(40);
    expect(near(keeper.position, start)).toBeGreaterThan(2); // off up the path
    const mid = keeper.position.clone();
    r.at(mid.x + 20, 0, mid.z + 20); // she falls far back
    r.frames(40);
    expect(near(keeper.position, mid)).toBeLessThan(0.6);
    for (let i = 0; i < 1500; i++) { r.at(keeper.position.x + 2, 0, keeper.position.z + 2); r.frame(0.1); }
    expect(near(keeper.position, D.LEAD.at(-1))).toBeLessThan(1);
    r.job.dispose();
  });
});

describe('the Lighthouse job: the crab', () => {
  it('starts east of the spawn holding the glasses, scuttles SIDEWAYS (its body\'s x axis along the way) to its hole on the first step, and bobs as it goes', () => {
    const r = rig();
    same(crabOf().position, D.CRAB_FROM);
    let ys = 0, side = 0;
    const was = crabOf().position.clone();
    for (let i = 0; i < 18; i++) {
      r.frame(0.1);
      const p = crabOf().position;
      const dx = p.x - was.x, dz = p.z - was.z;
      if (Math.hypot(dx, dz) > 0.01) { const a = crabOf().rotation.y; side = Math.max(side, Math.abs((dx * Math.cos(a) - dz * Math.sin(a)) / Math.hypot(dx, dz))); }
      was.copy(p);
      ys = Math.max(ys, crabOf().children[0].position.y);
    }
    expect(side, 'goes along its own x axis').toBeGreaterThan(0.8);
    expect(ys, 'bob').toBeGreaterThan(0.005);
    r.frames(60);
    same(crabOf().position, D.CRAB_PATH[0]);
    r.job.dispose();
  });
  it('leads the cat along its path, waiting when she is far (the follow mover), and ends by the ledge', () => {
    const r = rig();
    r.frames(2);
    r.job.credit({ job: JOB.id, step: 0 });
    r.at(D.CRAB_PATH[0].x - 2, 0, D.CRAB_PATH[0].z + 2);
    r.frames(10);
    const far = crabOf().position.clone();
    r.at(30, 0, 40); r.frames(60);
    expect(near(crabOf().position, far)).toBeLessThan(1.5);
    for (let i = 0; i < 900; i++) { const c = crabOf().position; r.at(c.x - 1.5, 0, c.z + 1.5); r.frame(0.1); }
    expect(near(crabOf().position, D.CRAB_PATH.at(-1))).toBeLessThan(3); // (the step ends when she is by it, and the crab goes on up the ledge)
    r.job.dispose();
  });
  it('climbs the ledge on the reach step (it stands on the top, 0.72 up), then drops the glasses in the sand, slips into the pool and is gone', () => {
    const r = rig({ ground: { y: () => 0 } });
    r.frames(2);
    for (const i of [0, 1]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(300);
    same(crabOf().position, D.LEDGE_TOP);
    expect(crabOf().position.y).toBeCloseTo(D.LEDGE.y, 1);
    const holds = (c) => { let n = 0; c.traverse((o) => { if (o.name === 'job-item-glasses') n++; }); return n; };
    expect(holds(crabOf())).toBe(1);
    r.job.credit({ job: JOB.id, step: 2 });
    r.frames(2);
    expect(r.items.added.map((c) => c.id)).toContain('light-glasses');
    expect(r.placed.some((p) => p.id === 'light-glasses' && Math.hypot(p.x - D.DROP.x, p.z - D.DROP.z) < 0.01)).toBe(true);
    r.frames(150);
    expect(crabOf().visible).toBe(false);
    expect(holds(crabOf())).toBe(0);
    r.job.dispose();
  });
  it('under reduced motion it does not bob, wave or rock, and it simply vanishes into the pool', () => {
    const r = rig({ reducedMotion: true });
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    r.frames(150);
    expect(crabOf().visible).toBe(false);
    r.job.dispose();
  });
});

describe('the Lighthouse job: the finish', () => {
  it('the finish scene is over inside the ending\'s slot (3 s, 1.5 s reduced), puts the glasses on a new keeper, leaves nothing but the world\'s Biscuit, and takes the glasses off the ground', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
      expect(peopleOf()).toHaveLength(1);
      expect(r.items.take).toHaveBeenCalledWith('light-glasses');
      let secs = 0;
      while (r.job.active !== false && !r.job.done && secs < 6) { r.frame(0.1); secs += 0.1; }
      r.frames(3);
      expect(secs, `reduced ${reducedMotion}`).toBeLessThanOrEqual(reducedMotion ? 1.9 : 3.4);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      expect(scene.children, `reduced ${reducedMotion}`).toEqual([keeper]);
      expect(keeper.userData.jobHeld).toBeUndefined();
    }
  });
});

describe('the Lighthouse job: the lamp job, the kitten job, the pool\'s crab and the cove\'s crabs sit out on a job walk', () => {
  beforeEach(() => { stubCanvasDocument(); });
  const lightLife = (jobActive) => {
    const sc = new THREE.Scene();
    const placed = build(sc);
    const progression = createProgression(mem());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const tippables = createTippables(sc, placed.tippables, { ground: placed.ground });
    const life = placed.life({ scene: sc, ground: placed.ground, log, progression, reducedMotion: false, tier: { name: 'high' }, visits: 0, wx: 'off', jobActive });
    const events = [];
    const off = bus.on('discovery', (e) => events.push(e));
    const at = { x: 14, y: 0, z: 36 };
    const step = (secs, cat) => { if (cat) Object.assign(at, cat); for (let i = 0; i < Math.round(secs * 30); i++) life.update(1 / 30, 0, at, new THREE.PerspectiveCamera(), { tippables }); };
    return { sc, life, log, progression, tippables, step, events, at, dispose() { off(); life.dispose(); } };
  };
  it('without a job nothing changes: the kitten job is on, the lamp pays, the life has no restoreErrand', () => {
    const w = lightLife(false);
    expect(w.life.restoreErrand).toBeUndefined();
    expect(w.life.cats.state).toBe('hidden');
    const k = w.life.cats.spot;
    w.step(0.5, { x: k.x, y: 0, z: k.z + 1.2 });
    expect(w.life.promptAt({ x: k.x, y: 0, z: k.z + 1 })).toBeTypeOf('string');
    w.dispose();
  });
  it('on a job walk the kitten and its trail are out of sight, no prompt, no mew line, no offer; restoreErrand() brings the kitten job back (once, safely twice)', () => {
    const w = lightLife(true);
    const cats = w.life.cats;
    expect(cats.state).toBe('quiet');
    const k = cats.spot;
    w.step(1, { x: k.x, y: 0, z: k.z + 1 });
    expect(cats.meshes.kitten.visible).toBe(false);
    expect(cats.meshes.trail?.visible ?? false).toBe(false);
    expect(w.life.promptAt({ x: k.x, y: 0, z: k.z + 0.5 })).toBeNull();
    expect(w.life.interact()).toBeNull();
    expect(w.events.filter((e) => /kitten/.test(e.key ?? ''))).toEqual([]);
    w.life.restoreErrand();
    w.life.restoreErrand();
    expect(cats.state).toBe('hidden');
    w.step(0.5, { x: k.x, y: 0, z: k.z + 1 });
    expect(cats.meshes.kitten.visible).toBe(true);
    expect(w.life.promptAt({ x: k.x, y: 0, z: k.z + 0.5 })).toBeTypeOf('string');
    w.dispose();
  });
  it('on a job walk the lever still lights the lamp, but the lamp pays nothing and the ship stays out; after restoreErrand() it pays again', () => {
    for (const quiet of [true, false]) {
      const w = lightLife(quiet);
      const lever = w.tippables.list.find((e) => e.kind === plan.LEVER_KIND);
      w.step(0.2, { x: plan.LEVER.x, y: plan.GALLERY_Y, z: plan.LEVER.z });
      lever.tipped = true;
      w.step(8);
      expect(w.life.lit).toBe(true);
      const shipLine = w.events.some((e) => e.type === 'lighthouseship');
      if (quiet) { expect(w.log.count('lighthouse-job-lamp')).toBe(0); expect(shipLine).toBe(false); }
      else { expect(w.log.count('lighthouse-job-lamp')).toBeGreaterThan(0); expect(shipLine).toBe(true); }
      w.dispose();
    }
  });
  it('a lever pulled on a job walk that then ends early: restoreErrand() revives the lamp pay and the ship', () => {
    const w = lightLife(true);
    const lever = w.tippables.list.find((e) => e.kind === plan.LEVER_KIND);
    w.step(0.2, { x: plan.LEVER.x, y: plan.GALLERY_Y, z: plan.LEVER.z });
    lever.tipped = true;
    w.step(8);
    expect(w.life.lit).toBe(true);
    expect(w.log.count('lighthouse-job-lamp')).toBe(0);
    expect(w.events.some((e) => e.type === 'lighthouseship')).toBe(false);
    w.life.restoreErrand();
    w.step(12, { x: plan.LEVER.x, y: plan.GALLERY_Y, z: plan.LEVER.z });
    expect(w.log.count('lighthouse-job-lamp')).toBeGreaterThan(0);
    expect(w.events.some((e) => e.type === 'lighthouseship')).toBe(true);
    w.dispose();
  });
  it('while a job runs the pool\'s find plays no crab and the cove\'s little crabs are out of sight; both are back when the job is gone', () => {
    const w = lightLife(false);
    let crabs = 0;
    const was = w.life.looks.crab;
    w.life.looks.crab = (...a) => { crabs++; return was(...a); };
    const pool = plan.POOLS[0];
    w.life.jobQuiet(true);
    w.step(2.5, { x: pool.x + 2.4, y: 0, z: pool.z });
    expect(crabs).toBe(0);
    w.life.jobQuiet(false);
    w.step(0.2, { x: pool.x + 12, y: 0, z: pool.z });
    w.step(2.5, { x: pool.x + 2.4, y: 0, z: pool.z });
    expect(crabs).toBeGreaterThan(0);
    w.dispose();
  });
  it('the cove\'s little crabs are drawn without a job and not while one runs, and come back (setCrabs)', async () => {
    const { createCritters } = await import('../src/world/lighthousecritters.js');
    const count = (c) => { let n = 0; c.update(0, 0, { set: true, x: 17, z: 30 }, [1, 0], () => { n++; return true; }); return n; };
    const on = count(createCritters({}));
    const off = createCritters({ crabsOff: true });
    const offN = count(off);
    expect(offN).toBeLessThan(on);
    off.setCrabs(true);
    expect(count(off)).toBe(on);
  });
});

describe('the Lighthouse job: it is dealt, on the flag only', () => {
  it('jobsApply deals Lighthouse Point with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'lighthouse', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});

// ---- the clarity pass (job-clarity scorecard, 2026-12-10): the glasses are seen, and the keeper puts them on -------------------------------
describe('the Lighthouse job: the clarity pass moved nothing', () => {
  it('the step list, ids, positions, radii and words are the ones the job had', () => {
    const at = (p) => (p ? [p.x, p.z, ...(p.r ? [p.r] : []), ...(p.y !== undefined ? [p.y] : [])] : null);
    expect([JOB.id, JOB.noticeR, JOB.noticeStill, JOB.ending, JOB.premise, JOB.finish]).toEqual(['lighthouse-glasses', 1.5, 1, 'light-purr', 'lighthouse.job.glasses.premise', 'lighthouse.job.glasses.finish']);
    expect(JOB.cast.map((a) => [a.who, a.type, at(a.at)])).toEqual([['biscuit', 'light-biscuit', [9.4, 33.6]], ['crab', 'light-crab', [21.4, 33.4]], ['keeper', 'person', [-28.4, -9]]]);
    expect(JOB.steps.map((s) => [s.kind, at(s.where), at(s.retry), at(s.itemAt), at(s.notice), s.stamp])).toEqual([
      ['listen', [18.3, 29.5, 3.2], null, null, [18.3, 29.5, 0.6], '🦀'],
      ['follow', [7.9, 14.4, 1.6], [15.8, 31.6], null, [7.9, 14.4, 0.5], '🏃'],
      ['reach', [6, 12, 1.4, 0.72], [8.9, 15.2], null, [6.4, 12.3, 1], '🪨'],
      ['carry', [-27.2, -7.1, 3], null, [8.4, 13.6], [-28, -7, 6.6], '👓'],
    ]);
    expect(CARRY.item).toBe('light-glasses');
    expect(LINES[JOB.premise]).toBe('The keeper lost her glasses, and a crab is carrying them off!');
    expect(LINES[JOB.finish]).toBe('The keeper can see again, and Biscuit purrs.');
  });
});

describe('the Lighthouse job: the glasses can be seen', () => {
  const find = (root, name) => { let got = null; root.traverse((o) => { if (o.name === name) got = o; }); return got; };
  // across, in metres, as drawn (whichever way it is turned)
  const width = (o) => {
    const mesh = find(o, 'light-glasses-pair');
    mesh.updateWorldMatrix(true, false);
    mesh.geometry.computeBoundingBox();
    return (mesh.geometry.boundingBox.max.x - mesh.geometry.boundingBox.min.x) * mesh.getWorldScale(new THREE.Vector3()).x;
  };
  const toStep = (r, n) => { r.frames(2); for (let i = 0; i < n; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); } };
  const lying = (r) => { // the job item, as the walk's own carryables would draw it
    const mesh = buildItemMesh('glasses');
    scene.add(mesh);
    r.items.list = [{ id: 'light-glasses', mesh }];
    return mesh;
  };
  it('in the crab\'s claws they are about as wide as the crab (they were 0.28 m), one bold mesh', () => {
    const r = rig();
    r.frames(2);
    const held = find(crabOf(), 'job-item-glasses');
    expect(held.children).toHaveLength(1);
    expect(width(held)).toBeGreaterThan(0.65);
    r.job.dispose();
  });
  it('waiting at its hole and on the ledge the crab turns to face her, and on the ledge it holds the glasses up higher', () => {
    const r = rig();
    const off = (p) => { // how far from facing p (the model faces -z)
      const c = crabOf(), d = c.rotation.y - Math.atan2(p.x - c.position.x, p.z - c.position.z) - Math.PI;
      return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    };
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    r.frames(80);
    expect(off(D.SPAWN)).toBeLessThan(0.1);
    const low = find(crabOf(), 'job-item-glasses').position.y;
    for (const i of [0, 1]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.LEDGE_RETRY.x, 0, D.LEDGE_RETRY.z);
    r.frames(250);
    expect(find(crabOf(), 'job-item-glasses').position.y).toBeGreaterThan(low + 0.1);
    expect(off(D.LEDGE_RETRY)).toBeLessThan(0.1);
    r.job.dispose();
  });
  it('in the sand they lie big, off the ground and still; in her mouth they are their own size again; put down on the way they stay where they are put', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      const mesh = lying(r), own = mesh.scale.x;
      toStep(r, 3);
      r.at(D.DROP.x - 2, 0, D.DROP.z);
      r.frames(40);
      expect(width(mesh)).toBeGreaterThan(0.65); // (they were 0.25 m)
      expect(near(mesh.position, D.DROP)).toBeLessThan(0.01);
      expect(mesh.children[0].getWorldPosition(new THREE.Vector3()).y, 'the rings stand clear of the sand').toBeGreaterThan(0.15);
      const was = [mesh.position.y, mesh.rotation.y];
      r.frames(10);
      expect([mesh.position.y, mesh.rotation.y], `reduced ${reducedMotion}`).toEqual(was);
      r.session.carry.mouth.held = { id: 'light-glasses' };
      r.frames(2);
      expect(mesh.scale.x).toBe(own);
      expect(mesh.children[0].rotation.x).toBeLessThan(-1); // tipped nearly flat, so both rings show from above
      r.session.carry.mouth.held = null;
      mesh.position.set(0, 0, 20);
      r.frames(5);
      expect(near(mesh.position, { x: 0, z: 20 })).toBeLessThan(0.01);
      expect(width(mesh)).toBeGreaterThan(0.65);
      r.job.dispose();
      scene.remove(mesh);
    }
  });
  it('the keeper turns toward her and waves at her door once the glasses are on their way', () => {
    const r = rig();
    toStep(r, 3);
    const k = peopleOf()[0], was = k.rotation.y;
    r.at(D.DOOR.x + 6, 6, D.DOOR.z - 6);
    r.frames(60);
    expect(k.rotation.y).not.toBeCloseTo(was, 2);
    r.job.dispose();
  });
  it('at the finish she is in view without glasses, they fly to her and stay on her head; reduced motion: on at once, still; nothing is left over', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      r.at(D.DELIVER.x, 6, D.DELIVER.z);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(1); }
      const k = peopleOf()[0];
      expect(k.visible).toBe(true);
      same(k.position, D.KEEPER_AT);
      const onHead = () => find(k, 'light-glasses-pair')?.parent.name === 'head';
      expect(onHead(), `reduced ${reducedMotion}`).toBe(reducedMotion);
      const was = find(k, 'light-glasses-pair')?.position.toArray();
      r.frames(12); // (the ending's slot closes at 1.4 s under reduced motion)
      expect(onHead(), `reduced ${reducedMotion}`).toBe(true);
      const pair = find(k, 'light-glasses-pair');
      expect(width(pair)).toBeGreaterThan(0.12);
      if (reducedMotion) expect(pair.position.toArray()).toEqual(was);
      r.job.dispose();
      expect(find(scene, 'light-glasses-pair')).toBeNull();
    }
  });
});
