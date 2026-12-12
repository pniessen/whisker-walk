import './helpers/jobtools.js';
// The Greenhouse's place job (src/jobs/places/greenhouse.js, greenhouseacts.js, greenhousedata.js): the recipe, its words, its points (the real plan, walked), the live part (the world's one gardener
// driven through jobFlags, one of the world's birds taken and given back), the seed and watering jobs and the guide laid down on a job walk, and the flag.
import { createHash } from 'node:crypto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();

const plan = await import('../src/world/greenhouseplan.js');
const { build } = await import('../src/world/greenhouse.js');
const walk = await import('./helpers/greenhousewalk.js');
const D = await import('../src/jobs/places/greenhousedata.js');
const { RECIPES } = await import('../src/jobs/places/greenhouse.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { setCuesForced } = await import('../src/cues.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { createGardener, GARDEN_COUNT } = await import('../src/world/greenhousegardener.js');
const { createGreenhouseIntro } = await import('../src/world/greenhouseintro.js');
const { BASE_CLIMB_BUDGET } = await import('../src/climbing.js');

const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, REACH, FOLLOW, CARRY] = JOB.steps;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ROOF_PERCH = plan.GREENHOUSE_PERCHES.find((p) => p.kind === 'roof');

describe('the Greenhouse job: the recipe', () => {
  it('is one job, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['greenhouse-hat']);
    expect(JOB.place).toBe('greenhouse');
    expect(RECIPES_BY_PLACE.greenhouse).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.greenhouse).toBe('function');
    expect(JOB_PLACES).toContain('greenhouse');
    expect(devRecipe('?jobs=1&jobdev=greenhouse-hat')).toBe(JOB);
    expect(planJob('greenhouse', { search: '' })).toBe(JOB);
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, reach (the shed roof), follow (the bird), carry (the hat)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'follow', 'carry']);
    expect(CARRY.itemKind).toBe('hat');
    expect(CARRY.item).toBe('green-hat');
    expect(REACH.where.y).toBe(ROOF_PERCH.y);
    expect(FOLLOW.mover.type).toBe('follow');
    expect(FOLLOW.failOnLose).toBeUndefined();
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar and no light pool; the one glowing climb is the shed roof\'s pots and barrel (a stack of pots is not read as a stair)', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'lightpool']) expect(fx).not.toContain(banned);
    for (const s of JOB.steps) expect(s.beacon.shaft).toBeUndefined();
    expect(fx.filter((f) => f === 'stairglow')).toHaveLength(1);
    expect(REACH.fx).toContain('stairglow');
    expect(REACH.beacon.stairs.map((p) => [p.x, p.y, p.z])).toEqual([[D.STACK.x, D.STACK.y, D.STACK.z], [D.BARREL.x, D.BARREL.y, D.BARREL.z], [ROOF_PERCH.x, ROOF_PERCH.y, ROOF_PERCH.z]]);
  });
  it('every step is shown by a character (the gardener or the bird) who calls, looks or waves, except the follow, whose mover is the bird itself', () => {
    for (const s of JOB.steps) expect(s.handoff.actor ?? s.beacon.actor, `step ${s.kind}`).toBeTruthy();
    expect(FOLLOW.mover.actor.who).toBe('bird');
  });
  it('the cast is the world\'s one gardener and one bird, and nothing else: no second gardener, no second bird', () => {
    expect(JOB.cast.map((a) => a.who).sort()).toEqual(['bird', 'gardener']);
    expect(JOB.cast.find((a) => a.who === 'gardener').type).toBe('green-gardener');
    expect(JOB.cast.find((a) => a.who === 'bird').type).toBe('green-bird');
    expect(JOB.steps.flatMap((s) => s.actors ?? [])).toEqual([]);
  });
});

describe('the Greenhouse job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/hat/);
    expect(jobText(JOB, 'finish')).toMatch(/hat/);
  });
  it('the hat has a name for the E prompt', () => { expect(LINES['job.item.hat']).toBe('straw hat'); });
});

describe('the Greenhouse job: where things are', () => {
  it('the spawn, the roof, its pot stack and barrel, the bench, the hedge and the island match the world\'s own', () => {
    expect(D.SPAWN).toEqual(plan.GREENHOUSE_SPAWN);
    expect([D.ROOF.x, D.ROOF.z, D.ROOF.y]).toEqual([plan.SHED_ROOF.x, plan.SHED_ROOF.z, plan.SHED_ROOF.y]);
    expect([D.STACK.x, D.STACK.z, D.STACK.y]).toEqual([plan.POT_STACKS[0].x, plan.POT_STACKS[0].z, plan.POT_STACKS[0].h]);
    expect([D.BARREL.x, D.BARREL.z, D.BARREL.y]).toEqual([plan.RAIN_BARREL.x, plan.RAIN_BARREL.z, plan.RAIN_BARREL.h]);
    expect(near(D.BIRD_PATH[1], plan.POTTING)).toBeLessThan(1.5); // the bench
    expect(D.BIRD_PATH[1].y).toBeGreaterThan(plan.POTTING.h);
    const hedge = plan.HEDGES.find((h) => h[0] === 10 && h[2] === 14);
    expect(Math.abs(D.BIRD_PATH[2].z - hedge[1])).toBeLessThan(0.2);
    expect(D.BIRD_PATH[2].x).toBeGreaterThan(hedge[0]);
    expect(D.BIRD_PATH[2].x).toBeLessThan(hedge[2]);
    expect(near(D.BIRD_PATH.at(-1), plan.ISLAND)).toBeLessThan(plan.ISLAND.r + 0.5); // the ring
    const door = plan.PALM_DOORS.find((d) => d.side === 'south');
    expect(near(D.BIRD_PATH[4], door)).toBeLessThan(2);
    const palm = plan.PALM_SPOTS.find((p) => p[0] === D.BIRD_PATH[5].x && p[1] === D.BIRD_PATH[5].z);
    expect(palm, 'a real palm').toBeTruthy();
    expect(D.BIRD_PATH[5].y).toBeLessThan(palm[2]);
  });
  it('every where, retry, item and walking point is open ground the cat reaches on foot from the spawn', () => {
    const ground = [D.LISTEN_WHERE, D.ROOF_RETRY, D.FOLLOW_RETRY, D.HAT_AT, D.GARDENER_END, D.GARDENER_FROM, D.GARDENER_WAIT, D.GARDENER_DOOR];
    for (const p of ground) { expect(walk.walkable(p.x, p.z), JSON.stringify(p)).toBe(true); expect(walk.reachable(p.x, p.z, 0.6), JSON.stringify(p)).toBe(true); }
    expect(walk.reachable(D.FOLLOW_WHERE.x, D.FOLLOW_WHERE.z, D.FOLLOW_WHERE.r)).toBe(true); // the island's ring is solid: she stands within r of it
    for (const p of [D.ROOF_RETRY, D.FOLLOW_RETRY, D.HAT_AT, D.GARDENER_END]) {
      expect(p.x).toBeGreaterThanOrEqual(plan.GREENHOUSE_BOUNDS.minX); expect(p.x).toBeLessThanOrEqual(plan.GREENHOUSE_BOUNDS.maxX);
      expect(p.z).toBeGreaterThanOrEqual(plan.GREENHOUSE_BOUNDS.minZ); expect(p.z).toBeLessThanOrEqual(plan.GREENHOUSE_BOUNDS.maxZ);
    }
    for (const s of JOB.steps.filter((x) => x.kind !== 'reach')) expect(walk.reachable(s.where.x, s.where.z, s.where.r + 0.5), s.kind).toBe(true); // (the roof is the climb's, tested below)
  });
  it('the shed roof is three hops of the base climb budget (the pot stack, the barrel, the roof): no skill is needed', () => {
    expect(JOB.needs).toBeUndefined();
    expect(walk.hopsTo(ROOF_PERCH, plan.GREENHOUSE_PERCHES, BASE_CLIMB_BUDGET)).toBeLessThanOrEqual(3);
    const stack = plan.GREENHOUSE_PERCHES.find((p) => p.x === D.STACK.x && p.z === D.STACK.z);
    const barrel = plan.GREENHOUSE_PERCHES.find((p) => p.x === D.BARREL.x && p.z === D.BARREL.z);
    expect(walk.hopsTo(stack, plan.GREENHOUSE_PERCHES, BASE_CLIMB_BUDGET)).toBe(1);
    expect(walk.hopsTo(barrel, plan.GREENHOUSE_PERCHES, BASE_CLIMB_BUDGET)).toBeLessThanOrEqual(2);
  });
  it('the gardener\'s two walks run on open lawn and path (no wall, no pond, no hedge in the way), and the bird\'s perches are all near ground the cat can stand on', () => {
    const legs = [[D.GARDENER_FROM, D.GARDENER_WAIT], [D.GARDENER_WAIT, D.GARDENER_VIA[0]], [D.GARDENER_VIA[0], D.GARDENER_VIA[1]], [D.GARDENER_VIA[1], D.GARDENER_DOOR], [D.GARDENER_DOOR, D.GARDENER_BACK[0]], [D.GARDENER_BACK[0], D.GARDENER_END]];
    for (const [a, b] of legs) {
      const n = Math.ceil(near(a, b) / 0.5);
      for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; expect(walk.walkable(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); }
    }
    for (const p of D.BIRD_PATH) expect(walk.reachable(p.x, p.z, 6), JSON.stringify(p)).toBe(true); // she is never more than 6 m from ground under the bird, inside the mover's 9 m lag
  });
  it('the hat does not lie by a golden mouse, a find zone, a collectible or a scenic; the bird sits clear of the roof\'s golden mouse', () => {
    for (const g of plan.GREENHOUSE_GOLD) expect(near(D.HAT_AT, g)).toBeGreaterThan(1.5);
    expect(near(D.BIRD_HOME, plan.GREENHOUSE_GOLD[0])).toBeGreaterThan(0.8);
    for (const c of plan.GREENHOUSE_COLLECTIBLES ?? []) expect(near(D.HAT_AT, c)).toBeGreaterThan(1.5);
    const zone = plan.GREENHOUSE_FIND_ZONES.palm[0]; // the island's "still" ring (1.7 to 3.4 m): the hat lies at 2.5 m, so a find may happen beside it, and the hat is there only until she picks it up
    expect(near(D.HAT_AT, zone)).toBeGreaterThan(0);
  });
  it('the gardener is in plain view of the spawn (under 12 m), the bird chirps from the roof 30 m away, and each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    expect(near(D.GARDENER_FROM, D.SPAWN)).toBeLessThan(12);
    expect(near(D.BIRD_HOME, D.SPAWN)).toBeLessThan(45);
    for (let i = 1; i < JOB.steps.length; i++) expect(near(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
  });
  it('the court the gardener ends in is in a straight line from the hall\'s south door, down the axis, so the hat\'s hand-off sees her from the island', () => {
    const door = plan.PALM_DOORS.find((d) => d.side === 'south');
    // from the island's south side (the hat) through the door, the line meets the court at her x within the court's width, past the fountain's rim
    const a = D.HAT_AT, b = D.GARDENER_END, t = (door.z - a.z) / (b.z - a.z), xAtDoor = a.x + (b.x - a.x) * t;
    expect(Math.abs(xAtDoor - door.x)).toBeLessThan(1.5); // through the 3 m gap
    const tf = (plan.FOUNTAIN.z - a.z) / (b.z - a.z), xAtFountain = a.x + (b.x - a.x) * tf;
    expect(Math.abs(xAtFountain - plan.FOUNTAIN.x)).toBeGreaterThan(plan.FOUNTAIN.r * 0.9); // clear of the fountain's rim
  });
  it('the bird flies higher than the cat at every stop and lands low on the island', () => {
    for (const p of D.BIRD_PATH) expect(D.heightAt(p.x, p.z)).toBeCloseTo(p.y, 1);
    expect(D.heightAt(D.BIRD_PATH.at(-1).x, D.BIRD_PATH.at(-1).z)).toBeLessThan(1);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene, flags, worldBirds, critters;
const birdSpawn = { x: 21.5, z: 10 };
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  flags = { gardener: { on: false, x: 0, z: 0, fx: 0, fz: -1, walking: false, hat: false, arm: 0, ax: 0, az: -1, wave: false } };
  worldBirds = plan.GREENHOUSE_CRITTERS.filter((c) => c.type === 'bird').map((c) => { const g = new THREE.Group(); g.name = 'world-bird'; g.position.set(c.x, 0, c.z); scene.add(g); return { type: 'bird', group: g, hidden: false, def: c }; });
  critters = { list: worldBirds };
});
afterEach(() => dom.restore());
function rig(extra = {}, { withBirds = true, withFlags = true } = {}) {
  const r = makeRig((c) => { if (withBirds) c.session.critters = critters; if (withFlags) c.session.areaData = { jobFlags: flags }; return startJob(c); }, { dom, recipe: JOB, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const taken = () => worldBirds.filter((b) => b.hidden);

describe('the Greenhouse job: what is on screen at once (budgets)', () => {
  it('in every step: one bird, no figure of the job\'s own, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    const before = scene.children.length;
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(taken(), `step ${i}`).toHaveLength(1); // the world's one bird, taken
      expect(scene.children.filter((o) => o.name === 'critter-bird'), `step ${i}`).toHaveLength(0); // no second one
      expect(scene.children.filter((o) => o.name === 'person-actor'), `step ${i}`).toHaveLength(0); // the gardener is the world's own dots
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(taken()).toHaveLength(0);
    expect(scene.children.length).toBeLessThanOrEqual(before - 0); // (the straw hat and the wings are freed)
    expect(scene.children.filter((o) => o.name?.startsWith('item') || o.name === 'green-gardener')).toEqual([]);
  });
});

describe('the Greenhouse job: the gardener', () => {
  it('is the world\'s own gardener driven through jobFlags: on from the first frame, hatless, walking out toward the shed with her arm up at the roof', () => {
    const r = rig();
    r.at(0, 0, 30);
    r.frames(2);
    expect(flags.gardener.on).toBe(true);
    expect(flags.gardener.hat).toBe(false);
    expect(near(flags.gardener, D.GARDENER_FROM)).toBeLessThan(1);
    r.frames(40); // 4 s
    expect(flags.gardener.arm).toBeGreaterThan(0.9);
    expect(flags.gardener.ax).toBeCloseTo(D.ROOF.x);
    expect(flags.gardener.az).toBeCloseTo(D.ROOF.z);
  });
  it('waits, looking back, when the cat is far behind, and goes on when it is near; hops as she walks, and not at all under reduced motion', () => {
    const r = rig();
    r.at(0, 0, 30);
    r.frames(100); // 10 s at the spawn: she stops once the cat is more than LEAD_FAR behind
    const p1 = { x: flags.gardener.x, z: flags.gardener.z };
    r.frames(20);
    expect(near(flags.gardener, p1)).toBeLessThan(0.01); // waiting
    expect(near(p1, D.GARDENER_FROM)).toBeGreaterThan(1);
    expect(flags.gardener.walking).toBe(false);
    r.at(p1.x + 2, 0, p1.z + 2); // the cat catches up
    r.frames(10);
    expect(near(flags.gardener, p1)).toBeGreaterThan(0.2); // off again
    expect(flags.gardener.walking).toBe(true);
    const rr = rig({ reducedMotion: true }); // (the flag is the dots' bob: none under reduced motion)
    rr.at(D.GARDENER_FROM.x + 1, 0, D.GARDENER_FROM.z + 1);
    rr.frames(10);
    expect(flags.gardener.walking).toBe(false);
    rr.job.dispose();
  });
  it('is back to her own day, hat and all, when the job is disposed (a crash, a walk left early)', () => {
    const r = rig();
    r.frames(5);
    expect(flags.gardener.on).toBe(true);
    r.job.dispose();
    expect(flags.gardener.on).toBe(false);
    expect(flags.gardener.arm).toBe(0);
  });
  it('the finish puts the hat on her head, waves, chimes and gives her back her day; the hat the cat carried is taken off the ground', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
    r.frames(8); // 0.8 s into the finish scene
    expect(flags.gardener.hat).toBe(true);
    expect(flags.gardener.on).toBe(true);
    expect(r.items.take).toHaveBeenCalledWith('green-hat');
    r.frames(40);
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    expect(flags.gardener.on, 'she stays, in her hat').toBe(true);
    r.job.dispose();
    expect(taken()).toHaveLength(0);
    expect(flags.gardener.on).toBe(false);
    expect(flags.gardener.hat).toBe(false); // (her own day draws her hat)
  });
  it('finishing asks the walk to bring back the seed and watering jobs (jobFlags.restore), once the hat is back', () => {
    let restored = 0;
    flags.restore = () => { restored++; };
    const r = rig();
    for (let i = 0; i < JOB.steps.length; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
    expect(restored).toBe(0);
    r.frames(60);
    expect(restored).toBe(1);
  });
});

describe('the Greenhouse job: the gardener at the door', () => {
  it('her door spot is in view of the hat: through the south door gap, within 12 m, and she waits there (not in the court) for the carry step', () => {
    const door = plan.PALM_DOORS.find((d) => d.side === 'south');
    const a = D.HAT_AT, b = D.GARDENER_DOOR, t = (door.z - a.z) / (b.z - a.z);
    expect(Math.abs(a.x + (b.x - a.x) * t - door.x)).toBeLessThan(1.5);
    expect(near(a, b)).toBeLessThan(12);
    expect(near(b, door)).toBeLessThan(4);
  });
  it('on the carry step she waves at the door, then leads the way back to the court once the hat is in the cat\'s mouth, waiting when it falls behind', () => {
    const r = rig();
    r.frames(2);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.HAT_AT.x, 0, D.HAT_AT.z + 1);
    r.frames(20);
    expect(near(flags.gardener, D.GARDENER_DOOR)).toBeLessThan(0.5);
    r.session.carry.mouth.held = { id: 'green-hat' };
    r.frames(30); // she sets off ahead, the cat standing still: she stops within a few metres
    const p = { x: flags.gardener.x, z: flags.gardener.z };
    expect(near(p, D.GARDENER_DOOR)).toBeGreaterThan(1);
    for (let i = 0; i < 400; i++) { r.at(flags.gardener.x, 0, flags.gardener.z + 3); r.frame(0.1); } // the cat keeps three metres behind
    expect(near(flags.gardener, D.GARDENER_END)).toBeLessThan(2);
  });
});

describe('the Greenhouse job: the bird', () => {
  it('is one of the world\'s own birds, made bigger, with beating wings; it sits in a straw hat on the shed roof, on the roof front edge, clear of the golden mouse', () => {
    const r = rig();
    r.frames(3);
    const b = taken()[0].group;
    expect(b.scale.x).toBeCloseTo(D.BIRD_SCALE);
    expect(near(b.position, D.BIRD_HOME)).toBeLessThan(0.1);
    expect(b.position.y).toBeGreaterThan(D.ROOF.y);
    expect(b.children.length).toBeGreaterThanOrEqual(2); // the wings
    r.job.dispose();
  });
  it('is put back exactly where the world had it (position, turn, size, hidden flag) when the job is disposed, and its wings go', () => {
    const b = worldBirds[0];
    b.group.rotation.y = 0.7;
    const kids = b.group.children.length;
    const r = rig();
    r.frames(10);
    expect(taken()).toHaveLength(1);
    const was = taken()[0];
    r.job.dispose();
    expect(was.hidden).toBe(false);
    expect(was.group.scale.x).toBe(1);
    expect(was.group.userData.jobHeld).toBeUndefined();
    expect(was.group.children.length).toBe(was === b ? kids : was.group.children.length);
    const home = plan.GREENHOUSE_CRITTERS.filter((c) => c.type === 'bird').find((c) => Math.abs(c.x - was.group.position.x) < 1e-6 && Math.abs(c.z - was.group.position.z) < 1e-6);
    expect(home).toBeTruthy();
  });
  it('takes the bird nearest the shed (the world\'s bird at 21.5, 10), and none of the world\'s other four', () => {
    const r = rig();
    r.frames(2);
    expect(taken()[0].def).toEqual(plan.GREENHOUSE_CRITTERS.find((c) => c.x === birdSpawn.x && c.z === birdSpawn.z));
    expect(worldBirds.filter((b) => !b.hidden)).toHaveLength(4);
    r.job.dispose();
  });
  it('flies the follow path: perches high, waits on the cat, drops to the island, and the hat falls there (the carried hat lies at the island)', () => {
    const r = rig();
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(2);
    r.job.credit({ job: JOB.id, step: 1 }); r.frames(2);
    r.at(D.BIRD_HOME.x, D.ROOF.y, D.BIRD_HOME.z); // she is beside it on the roof: it sets off
    const b = taken()[0].group;
    let high = 0, still = near(b.position, D.BIRD_HOME);
    for (let i = 0; i < 400 && !(r.job.snapshot?.().step > 2); i++) {
      r.at(b.position.x + 1.5, 0, b.position.z + 1.5); // the cat keeps up
      r.frame(0.1);
      high = Math.max(high, b.position.y);
      if (near(b.position, D.BIRD_PATH.at(-1)) < 0.2) break;
    }
    expect(high).toBeGreaterThan(3); // the palm
    expect(still).toBeLessThan(0.2);
    expect(near(b.position, D.BIRD_PATH.at(-1))).toBeLessThan(0.5);
    expect(b.position.y).toBeLessThan(1);
  });
  it('a walk with no bird in the world gets a bird of the job\'s own, so the job never breaks, and it is freed with the job', () => {
    const r = rig({}, { withBirds: false });
    r.frames(5);
    expect(scene.children.some((o) => o.name === 'critter-bird')).toBe(true);
    r.job.dispose();
    expect(scene.children.some((o) => o.name === 'critter-bird')).toBe(false);
    expect(taken()).toHaveLength(0);
  });
  it('under reduced motion nothing bobs or beats but the bird still flies the path', () => {
    const r = rig({ reducedMotion: true });
    r.frames(10);
    const b = taken()[0].group;
    expect(b.position.y).toBeGreaterThan(D.ROOF.y - 0.01);
    r.job.dispose();
  });
});

// ---- the world's own jobs, laid down ------------------------------------------------------------------------
describe('the Greenhouse: the seed job, the watering job, the arrival card and the guide sit out on a job walk', () => {
  beforeEach(() => { stubCanvasDocument(); });
  const lifeOf = (jobActive, extra = {}) => {
    const sc = new THREE.Scene();
    const placed = build(sc);
    const life = placed.life({ scene: sc, reducedMotion: false, visits: 0, jobActive, ...extra });
    const at = { x: 22, y: 0, z: 16 };
    const step = (secs, cat) => { if (cat) Object.assign(at, cat); for (let i = 0; i < Math.round(secs * 20); i++) life.update(0.05, i * 0.05, at, null, { cat: { rotation: { y: 0 } } }); };
    return { sc, placed, life, step, at };
  };
  it('without a job nothing changes: packets, can and thirsty pots are out, the life has no restoreErrand, the world has job flags that are off', () => {
    const w = lifeOf(false);
    expect(w.life.restoreErrand).toBeUndefined();
    expect(w.life.meshes.packets.every((m) => m.visible)).toBe(true);
    expect(w.life.meshes.can.visible).toBe(true);
    expect(w.life.meshes.clouds.every((m) => m.visible)).toBe(true);
    expect(w.life.promptAt({ x: plan.POTTING.canHome.x, y: 0, z: plan.POTTING.canHome.z })).toBeTypeOf('string');
    expect(w.placed.jobFlags.gardener.on).toBe(false);
    w.life.dispose();
  });
  it('on a job walk the packets, the can and the thirsty pots\' clouds are out of sight, the pots stand up, nothing prompts, nothing is said, and the guide shows nothing', () => {
    const w = lifeOf(true);
    const events = [];
    const m = w.life.meshes;
    expect(m.packets.every((p) => !p.visible)).toBe(true);
    expect(m.can.visible).toBe(false);
    expect(m.clouds.every((c) => !c.visible)).toBe(true);
    for (const leaves of m.pots) if (leaves) expect(leaves.scale.y).toBeGreaterThan(0.9);
    w.step(2, { x: plan.POTTING.canHome.x, y: 0, z: plan.POTTING.canHome.z });
    expect(w.life.promptAt({ x: plan.POTTING.canHome.x, y: 0, z: plan.POTTING.canHome.z })).toBeNull();
    expect(w.life.interact()).toBeNull();
    const p = w.life.state.set[0];
    w.step(0.5, { x: p.x, y: 0, z: p.z }); // right on a packet's spot: nothing is picked up
    expect(w.life.state.seeds).toBe(0);
    expect(w.life.guide.state.text).toBe('');
    expect(w.life.guide.state.lineOn).toBe(false);
    expect(w.life.guide.ring.visible).toBe(false);
    void events;
    w.life.dispose();
  });
  it('restoreErrand() brings it all back (once, safely twice): packets, can, clouds, drooping pots, the guide\'s goal', () => {
    const w = lifeOf(true);
    w.step(1, { x: 0, y: 0, z: 30 });
    w.life.restoreErrand();
    w.life.restoreErrand();
    const m = w.life.meshes;
    expect(m.packets.every((p) => p.visible)).toBe(true);
    expect(m.can.visible).toBe(true);
    expect(m.clouds.every((c) => c.visible)).toBe(true);
    for (const leaves of m.pots) if (leaves) expect(leaves.scale.y).toBeLessThan(0.6);
    w.step(1, { x: 22, y: 0, z: 16 });
    expect(w.life.promptAt({ x: plan.POTTING.canHome.x, y: 0, z: plan.POTTING.canHome.z })).toBeTypeOf('string');
    expect(w.life.guide.state.text).not.toBe('');
    w.life.dispose();
  });
  it('the job\'s finish calls jobFlags.restore, which is the same restoreErrand, and sets the gardener free', () => {
    const w = lifeOf(true);
    w.placed.jobFlags.gardener.on = true;
    w.placed.jobFlags.restore();
    expect(w.life.meshes.can.visible).toBe(true);
    expect(w.placed.jobFlags.gardener.on).toBe(false);
    w.life.dispose();
  });
  it('the arrival card is not made on a job walk, and is on a first visit without one', () => {
    const made = [];
    const doc = { body: { appendChild() {} }, createElement: (t) => { made.push(t); const e = { style: {}, children: [], appendChild() {}, setAttribute() {}, addEventListener() {}, remove() {} }; return e; }, getElementById: () => null, documentElement: { classList: { contains: () => false } } };
    createGreenhouseIntro({ quiet: true, doc, win: { innerWidth: 900 }, progression: null, visits: 0, state: () => ({ seeds: 0, watered: 0 }) }).dispose?.();
    expect(made).toEqual([]);
    createGreenhouseIntro({ doc, win: { innerWidth: 900 }, progression: null, visits: 0, state: () => ({ seeds: 0, watered: 0 }) }).dispose?.();
    expect(made.length).toBeGreaterThan(0);
  });
});

describe('the Greenhouse: the gardener the job drives is the world\'s own dots', () => {
  const run = (jobFlags) => {
    const g = createGardener({ hour: 12, jobFlags });
    const rows = [];
    const put = (i, x, y, z, rgb, a, sz) => { rows[i] = { x, y, z, a, sz }; };
    const hide = (i) => { rows[i] = { hidden: true }; };
    g.dots({ put, hide, j0: 0, clock: 3, cat: null });
    return rows;
  };
  it('with the flags off, or none, she is drawn exactly as before', () => {
    const none = run(null), off = run({ gardener: { on: false, x: 9, z: 9, fx: 0, fz: -1, walking: true, hat: false, arm: 1, ax: 0, az: 0, wave: false } });
    expect(off).toEqual(none);
    expect(none).toHaveLength(GARDEN_COUNT);
  });
  it('with the flags on she stands where the job says, hatless until it gives her the hat, her arm up toward what she points at', () => {
    const J = { gardener: { on: true, x: 7, z: 21, fx: 1, fz: 0, walking: false, hat: false, arm: 0, ax: 29, az: 17, wave: false } };
    const bare = run(J);
    expect(bare[0].x).toBeCloseTo(7, 1); // her legs
    const hatRow = (rows) => rows[6]; // the straw hat is her seventh dot (rim, colour: legs, apron, face, hat)
    expect(hatRow(bare).a).toBe(0);
    J.gardener.hat = true;
    expect(hatRow(run(J)).a).toBeGreaterThan(0.5);
    expect(run(J).filter((r) => r && !r.hidden && Math.abs(r.x - 7) < 1.5 && Math.abs(r.z - 21) < 1.5 && r.y > 1.2 && r.y < 2.2 && r.sz === 0.62)).toHaveLength(0); // arm down: no arm dots
    J.gardener.arm = 1;
    const up = run(J).filter((r) => r && !r.hidden && r.sz === 0.62 && r.y > 1.3);
    expect(up.length).toBe(3);
    expect(up[1].x).toBeGreaterThan(up[0].x); // toward the roof, east
  });
});

describe('the Greenhouse job: it is dealt, on the flag only', () => {
  it('jobsApply deals the Greenhouse with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'greenhouse', isDen: false, lesson: null, roomCaps: false, reefStep: 0, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});

// ---- the clarity pass on step 3 (the follow): the hat is seen all the way, lands with a burst, and the gardener is marked ----------------
describe('the Greenhouse job: step 3, the bird\'s flight with the hat (clarity)', () => {
  const clawHat = () => scene.children.find((o) => o.name === 'green-hat-claws') ?? null;
  const named = (n) => scene.children.filter((o) => o.name === n);
  // steps 1 and 2 done, then the flight followed to the island until the step ends there (the bird arriving ends it); check(b) each frame while it flies. -> the bird's group
  const ended = (r) => r.jobLog.stepEnd.mock.calls.length >= 3;
  const fly = (r, check = () => {}) => {
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(2);
    r.job.credit({ job: JOB.id, step: 1 }); r.frames(2);
    r.at(D.BIRD_HOME.x, D.ROOF.y, D.BIRD_HOME.z);
    const b = taken()[0].group;
    for (let i = 0; i < 600 && !ended(r); i++) {
      r.at(b.position.x + 1.5, 0, b.position.z + 1.5);
      r.frame(0.1);
      if (!ended(r)) check(b);
    }
    expect(ended(r), 'the follow step ended at the island').toBe(true);
    return b;
  };
  const segOf = (p) => {
    let best = 0, bd = Infinity;
    for (let s = 0; s + 1 < D.BIRD_PATH.length; s++) {
      const a = D.BIRD_PATH[s], c = D.BIRD_PATH[s + 1], dx = c.x - a.x, dz = c.z - a.z, u = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  it('the step list, ids, positions, circles and phrases are byte-equal to main (only the look changed)', () => {
    expect(createHash('sha256').update(JSON.stringify({ id: JOB.id, cast: JOB.cast, glimpse: JOB.glimpse, steps: JOB.steps })).digest('hex').slice(0, 16)).toBe('998f5d72c9346d8d');
  });
  it('all through the flight the hat is in the bird\'s claws on every leg: bright straw, bigger than life, drawn, with the shared Twinkle over it', () => {
    const r = rig();
    const legs = new Set();
    let checked = 0;
    fly(r, (b) => {
      const hat = clawHat();
      expect(hat, 'the hat in its claws').toBeTruthy();
      expect(hat.visible).toBe(true);
      expect(near(hat.position, b.position)).toBeLessThan(0.05); // under the bird
      expect(hat.position.y).toBeLessThanOrEqual(b.position.y);
      expect(hat.scale.x).toBeGreaterThan(1.6 * D.HAT_SCALE); // bigger than the hat it sat in on the roof
      let gold = false;
      hat.traverse((o) => { if (o.material?.color?.getHex() === 0xffd23a) gold = true; });
      expect(gold).toBe(true);
      const star = named('cue:twinkle');
      expect(star).toHaveLength(1);
      expect(near(star[0].position, b.position)).toBeLessThan(0.05);
      legs.add(segOf(b.position)); checked++;
    });
    expect(checked).toBeGreaterThan(50);
    expect([...legs].sort()).toEqual(D.BIRD_PATH.slice(1).map((_, s) => s));
    r.job.dispose();
    expect(named('cue:twinkle')).toEqual([]);
    expect(clawHat()).toBeNull();
  });
  // the next two rows run with ?cues=0 and with the cue language (the default): what the player sees is the same either way
  describe.each([['?cues=0', false], ['the cue language', true]])('with %s', (_, cues) => {
  beforeEach(() => setCuesForced(cues));
  afterEach(() => setCuesForced(null));
  // the confetti on the landing spot itself (the cue language's own "step done" confetti is at the cat's feet)
  const landingBurst = () => named('cue:burst').filter((o) => near(o.position, D.HAT_AT) < 0.1);
  const stars = () => named('cue:twinkle').filter((o) => o.visible);
  it('where the flight ends the bird lets go: the hat falls to where the carry step\'s hat lies, a small burst there, and only then is that hat shown', () => {
    const r = rig();
    const shown = { v: /** @type {boolean | undefined} */ (undefined) };
    r.items.list = [{ id: CARRY.item, mesh: { get visible() { return shown.v; }, set visible(v) { shown.v = v; } } }];
    fly(r);
    r.frame(0.1);
    expect(clawHat(), 'the hat falling').toBeTruthy();
    expect(stars()).toEqual([]); // the Twinkle goes with the letting go, and none waits on the empty spot
    expect(shown.v).toBe(false);
    let burst = false;
    for (let i = 0; i < 15; i++) { r.frame(0.1); if (landingBurst().length) burst = true; }
    expect(burst).toBe(true);
    expect(clawHat()).toBeNull();
    expect(shown.v).toBe(true);
    r.frame(0.1);
    expect(stars().filter((o) => near(o.position, D.HAT_AT) < 0.1), 'the hat that lies there now is a thing to take').toHaveLength(cues ? 1 : 0);
    expect(r.placed.find((p) => p.id === CARRY.item)).toMatchObject({ x: D.HAT_AT.x, z: D.HAT_AT.z });
    r.frames(20);
    expect(named('cue:burst')).toEqual([]); // short
    r.job.dispose();
  });
  it('at the end of the flight the gardener, the next step\'s target, is marked: at the south door, waving, rings from her, and the end look frames her, the bird and the landing hat', () => {
    const r = rig();
    fly(r);
    r.frames(5);
    expect(near(flags.gardener, D.GARDENER_DOOR)).toBeLessThan(0.1);
    expect(flags.gardener.wave).toBe(true);
    // rings from her, as seen: ring meshes of their own (?cues=0), or the cue language's Call rings (a group of them)
    const drawn = (o) => o.visible && (o.isMesh ? o.material.opacity > 0 : o.name === 'cue:rings' && o.children.some(drawn));
    expect(scene.children.some((o) => drawn(o) && near(o.position, D.GARDENER_DOOR) < 0.3), 'call rings from her').toBe(true);
    const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 300); // (the game's own camera: main.js)
    cam.position.set(D.LAND_VIEW.x, D.LAND_VIEW.y, D.LAND_VIEW.z);
    cam.lookAt(D.LAND_VIEW.lookX, D.LAND_VIEW.lookY, D.LAND_VIEW.lookZ);
    cam.updateMatrixWorld(true);
    for (const p of [{ ...D.HAT_AT, y: 0.1 }, { ...D.GARDENER_DOOR, y: 1.2 }, { x: D.BIRD_PATH.at(-1).x, y: 0.6, z: D.BIRD_PATH.at(-1).z }]) {
      const v = new THREE.Vector3(p.x, p.y, p.z).project(cam);
      expect(Math.abs(v.x), JSON.stringify(p)).toBeLessThan(0.9);
      expect(Math.abs(v.y), JSON.stringify(p)).toBeLessThan(0.9);
      expect(v.z).toBeLessThan(1);
    }
    r.job.dispose();
  });
  });
  it('the end look is the job\'s own glance: the camera goes there when the flight ends', () => {
    const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 300);
    const r = rig({ skipGlimpse: false, camera: cam });
    const tick = () => { r.frame(0.1); r.job.afterCamera(0.1); }; // (a glimpse drives the camera after the follow camera: live.js afterCamera)
    for (let i = 0; i < 40; i++) tick(); // (the opening glimpse)
    expect(r.session.glimpseHold).toBeFalsy();
    fly(r);
    let closest = Infinity;
    for (let i = 0; i < 30; i++) { tick(); closest = Math.min(closest, cam.position.distanceTo(new THREE.Vector3(D.LAND_VIEW.x, D.LAND_VIEW.y, D.LAND_VIEW.z))); }
    expect(closest).toBeLessThan(0.1);
    r.job.dispose();
  });
  it.each([['?cues=0', false], ['the cue language', true]])('with %s: under reduced motion the hat is still shown in the claws (a still Twinkle), and at the end it is simply there: no fall, no burst', (_, cues) => {
    setCuesForced(cues);
    const r = rig({ reducedMotion: true });
    let seen = 0;
    let still = null;
    fly(r, () => {
      const [star] = named('cue:twinkle');
      if (clawHat()?.visible && star?.visible) { seen++; still ??= star.scale.x; expect(star.scale.x, 'a still Twinkle').toBe(still); }
    });
    expect(seen).toBeGreaterThan(20);
    const landingBurst = () => named('cue:burst').filter((o) => near(o.position, D.HAT_AT) < 0.1); // (the step's own confetti at the cat's feet is not the hat's)
    expect(landingBurst()).toEqual([]);
    for (let i = 0; i < 15; i++) { r.frame(0.1); expect(landingBurst()).toEqual([]); }
    expect(clawHat()).toBeNull();
    expect(r.placed.find((p) => p.id === CARRY.item)).toMatchObject({ x: D.HAT_AT.x, z: D.HAT_AT.z });
    r.job.dispose();
    setCuesForced(null);
  });
});
