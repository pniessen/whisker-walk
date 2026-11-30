import './helpers/jobtools.js';
// Place jobs, the Farm (area-jobs): farm-kitten, "The barn cat's kitten wandered into the wheat".
// The recipe is good for every seed; every point is reachable on foot from the spawn; the bale stair is one hop at a time on the BASELINE climb (a cat with no skill
// can finish it); the words and the ending hold; the budget holds; the farm's own jobs and the hayloft's own barn cat sit out on a job walk (and the finds do not).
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
const { build, wheatGrowsAt, WHEAT_FIELD } = await import('../src/world/farm.js');
const { createFarmAnimals } = await import('../src/farmanimals.js');
const D = await import('../src/jobs/places/farmdata.js');
const { RECIPES } = await import('../src/jobs/places/farm.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS, jobSeed } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { jobsApply, setJobsForced, JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { DELIVER_HEIGHT } = await import('../src/jobs/kinds.js');
const { isWalkableAt } = await import('../src/player.js');

const area = build(new THREE.Scene());
const KITTEN = RECIPES[0];
const SEEDS = [1, 2, 3, 4, 5, 6];
const variants = SEEDS.map((s) => KITTEN.resolve(s));
const plain = (seed) => ({ ...KITTEN, ...KITTEN.resolve(seed), resolve: undefined }); // the recipe a walk with this seed plays
const same = (a, b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
const CAT_RADIUS = 0.35;
const POND = area.waters[0];
const walkable = (x, z) => x >= area.bounds.minX && x <= area.bounds.maxX && z >= area.bounds.minZ && z <= area.bounds.maxZ
  && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) && Math.hypot(x - POND.x, z - POND.z) > POND.r;
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);

describe('the Farm job: the recipe', () => {
  it('is one job, on the Farm, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['farm-kitten']);
    expect(KITTEN.place).toBe('farm');
    expect(RECIPES_BY_PLACE.farm).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.farm).toBe('function');
    expect(JOB_PLACES).toContain('farm');
    expect(devRecipe('?jobs=1&jobdev=farm-kitten')).toBe(KITTEN);
    expect(planJob('farm', { search: '' })?.id).toBe('farm-kitten');
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(KITTEN)).toEqual([]);
    for (const v of variants) expect(validateJob(v)).toEqual([]);
    expect(checkRecipeHooks(KITTEN, SEEDS)).toEqual([]);
    expect(ENDINGS[KITTEN.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, search, carry (pick up), carry (deliver at height)', () => {
    expect(KITTEN.steps.map((s) => s.kind)).toEqual(['listen', 'search', 'carry', 'carry']);
    expect(KITTEN.steps[2].grab).toBe(true);
    expect(KITTEN.steps[3].autoDrop).toBe(true);
    for (const s of KITTEN.steps.slice(2)) { expect(s.itemKind).toBe('kitten'); expect(ITEM_KINDS).toContain(s.itemKind); expect(s.item).toBe('farm-kitten'); }
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of KITTEN.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar at all (the barn cat is the cue), and the stair glow once', () => {
    const fx = (r) => r.steps.flatMap((s, i) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])].map((f) => [i, f]));
    for (const v of variants) {
      expect(fx(v).filter(([, f]) => f === 'shaft')).toEqual([]);
      expect(fx(v).filter(([, f]) => f === 'stairglow')).toEqual([[3, 'stairglow']]);
      for (const st of v.steps) expect(st.beacon.shaft).toBeUndefined();
    }
  });
  it('the kitten sits in a different tuft for different seeds, and always in one of the three', () => {
    const spots = new Set(variants.map((v) => `${v.steps[1].items[0].x},${v.steps[1].items[0].z}`));
    expect(spots.size).toBe(D.SPOTS.length);
    for (const v of variants) {
      const it = v.steps[1].items[0];
      expect(D.SPOTS.some((p) => p.x === it.x && p.z === it.z)).toBe(true);
      expect(v.steps[2].itemAt).toEqual(it);
      expect(v.steps[3].itemAt).toEqual(it);
      expect(v.steps[1].actors[0].at).toEqual(it);
      expect(v.id).toBe('farm-kitten');
      expect(v.place).toBe('farm');
    }
    expect(KITTEN.steps).toEqual(KITTEN.resolve(0).steps); // the unresolved recipe is the first tuft's
  });
  it('the job seed picks the spot the same way each time (solo: by the walk count; a room: by its seed)', () => {
    expect(jobSeed(KITTEN, undefined, 3)).toBe(jobSeed(KITTEN, undefined, 3));
    const a = KITTEN.resolve(jobSeed(KITTEN, 77)), b = KITTEN.resolve(jobSeed(KITTEN, 77));
    expect(a.steps[1].items).toEqual(b.steps[1].items);
  });
});

describe('the Farm job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[KITTEN[which]]).toBeTypeOf('string');
      const line = jobText(KITTEN, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(KITTEN[which]));
      withOffWords(() => { expect(jobText(KITTEN, which)).toBe(LINES[KITTEN[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(KITTEN, 'premise')).toMatch(/kitten/);
    expect(jobText(KITTEN, 'premise')).toMatch(/wheat/);
  });
  it('the kitten has a name for the E prompt', () => { expect(LINES['job.item.kitten']).toBe('kitten'); });
});

describe('the Farm job: where things are', () => {
  it('the spawn, the hay door, the hayloft, the bale stair, the nest and the wheat match the Farm itself', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    const route = area.anchors.baleRoute;
    expect(route).toHaveLength(4);
    route.forEach((p, i) => { same(p, D.CLIMB[i]); expect(p.y).toBe(D.CLIMB[i].y); });
    expect(route[3].y).toBe(D.LOFT_Y);
    expect(area.anchors.hayloftNest).toMatchObject({ x: D.NEST.x, z: D.NEST.z, y: D.NEST.y });
    expect(area.anchors.hayloft).toMatchObject({ x: D.HAYLOFT.x, z: D.HAYLOFT.z, y: D.HAYLOFT.y });
    const loft = area.perches.find((p) => p.label === 'the hayloft');
    expect(loft).toMatchObject({ x: D.HAYLOFT.x, z: D.HAYLOFT.z, y: D.LOFT_Y });
    expect(KITTEN.steps[3].where).toMatchObject({ x: loft.x, z: loft.z, y: loft.y });
  });
  it('the barn cat ends the job in the loft, by the hay door: on the loft floor, inside the barn, a hop from the hay door perch', () => {
    const door = area.anchors.baleRoute[2];
    expect(D.MUM_LOFT.y).toBe(door.y);
    expect(Math.hypot(D.MUM_LOFT.x - door.x, D.MUM_LOFT.z - door.z)).toBeGreaterThan(1);
    expect(Math.hypot(D.MUM_LOFT.x - door.x, D.MUM_LOFT.z - door.z)).toBeLessThan(2.5);
    expect(D.MUM_LOFT.z).toBeLessThan(-10.5);
    expect(Math.abs(D.MUM_LOFT.x)).toBeLessThan(6);
  });
  it('she starts on the lane between the gate and the barn, 15 to 20 m from the spawn, in the open', () => {
    const d = Math.hypot(D.MUM_START.x - area.spawn.x, D.MUM_START.z - area.spawn.z);
    expect(d).toBeGreaterThanOrEqual(15); expect(d).toBeLessThanOrEqual(20);
    expect(near(D.MUM_START, 0.3)).toBe(true);
    expect(Math.abs(D.MUM_START.x)).toBeLessThan(4); // on the lane
    expect(KITTEN.cast[0]).toMatchObject({ type: 'farm-mum', who: 'mum', at: { x: D.MUM_START.x, z: D.MUM_START.z } });
  });
  it('her two routes (to the field edge, then to the stair foot) are walkable the whole way: no collider, no water, in the bounds; the edge is step 1\'s end', () => {
    for (const [name, list] of Object.entries(D.ROUTES)) {
      const pts = name === 'edge' ? [D.MUM_START, ...list] : [D.FIELD_EDGE, ...list];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
        for (let j = 0; j <= n; j++) { const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n; expect(walkable(x, z), `${name} ${x.toFixed(1)},${z.toFixed(1)}`).toBe(true); }
      }
    }
    const end = D.ROUTES.edge.at(-1);
    for (const v of variants) expect(Math.hypot(end.x - v.steps[0].where.x, end.z - v.steps[0].where.z)).toBeLessThan(v.steps[0].where.r);
    expect(KITTEN.steps[0].where.z).toBeGreaterThan(-23.5); // the field's edge, not in the wheat
    expect(Math.hypot(D.STAIR_FOOT.x - D.CLIMB[0].x, D.STAIR_FOOT.z - D.CLIMB[0].z)).toBeLessThan(5); // the foot of the bales
    expect(KITTEN.steps[3].handoff.at).toEqual({ x: D.STAIR_FOOT.x, z: D.STAIR_FOOT.z }); // the picture's camera aims at her
  });
  it('the three tufts are in the wheat, off the track and the scarecrow\'s clearing, and the kitten\'s nest slot is where the hayloft puts its orange kitten', () => {
    for (const p of D.SPOTS) {
      expect(p.x).toBeGreaterThan(WHEAT_FIELD.minX); expect(p.x).toBeLessThan(WHEAT_FIELD.maxX);
      expect(p.z).toBeGreaterThan(WHEAT_FIELD.minZ); expect(p.z).toBeLessThan(WHEAT_FIELD.maxZ);
      expect(wheatGrowsAt(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    }
    const TO = Math.atan2(D.HAYLOFT.x - D.NEST.x, D.HAYLOFT.z - D.NEST.z);
    expect(D.NEST_KITTEN.x).toBeCloseTo(D.NEST.x + Math.sin(TO + 0.15) * 0.72, 6);
    expect(D.NEST_KITTEN.z).toBeCloseTo(D.NEST.z + Math.cos(TO + 0.15) * 0.72, 6);
  });
  it('every where, item and tuft is on ground the cat can reach from the spawn without swimming (the yard, then round the barn to the wheat)', () => {
    const pts = [['the field edge', D.FIELD_EDGE, 1.1], ['her start', D.MUM_START, 0.3], ['the stair foot', D.STAIR_FOOT, 0.3]];
    for (const [v, r] of variants.map((x, i) => [x, i])) {
      const s = v.steps;
      pts.push([`seed ${r} search where`, s[1].where, 1.1], [`seed ${r} item`, s[1].items[0], 0.3], [`seed ${r} carry`, s[2].itemAt, 0.3], [`seed ${r} carry where`, s[2].where, 1.1]);
    }
    for (const [i, p] of D.SPOTS.entries()) pts.push([`tuft ${i}`, p, 0.3]);
    pts.push(['the bale stair\'s foot', D.CLIMB[0], 1.3]);
    for (const [label, p, slack] of pts) expect(near(p, slack + 0.1), label).toBe(true);
    expect(near({ x: 10.5, z: -21 }, 0.4)).toBe(true); // the track into the wheat
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended, for every seed', () => {
    for (const v of variants) {
      for (let i = 1; i < v.steps.length; i++) {
        const a = v.steps[i - 1].where, b = v.steps[i].handoff;
        expect(Math.hypot(a.x - b.at.x, a.z - b.at.z)).toBeLessThanOrEqual(b.sound ? 45 : 30);
      }
    }
  });
});

describe('the Farm job: the climb is the bale stair, on the baseline (no Spring Paws needed)', () => {
  const base = climbBudget({});
  const perches = area.perches.filter((p) => !p.requires);
  const ground = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) if (flood.reaches(x, z)) ground.push({ x, z });
  const at = (p) => perches.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.01 && q.y === p.y);
  const [bale1, bale2, door, loft] = D.CLIMB.map(at);
  it('all four stair perches exist and none is gated by a skill', () => {
    for (const p of [bale1, bale2, door, loft]) expect(p).toBeTruthy();
    for (const p of area.perches.filter((q) => D.CLIMB.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 0.01))) expect(p.requires).toBeUndefined();
  });
  it('ground to bale, bale to bale, bale to hay door, hay door to loft: each one hop on the baseline climb', () => {
    expect(ground.some((g) => canReach(bale1, g, 0, base))).toBe(true);
    expect(canReach(bale2, bale1, bale1.y, base)).toBe(true);
    expect(canReach(door, bale2, bale2.y, base)).toBe(true);
    expect(canReach(loft, door, door.y, base)).toBe(true);
  });
  it('and it really is a stair: the hay door and the loft are not one hop from the ground, nor the door from the first bale', () => {
    expect(ground.some((g) => canReach(door, g, 0, base))).toBe(false);
    expect(ground.some((g) => canReach(loft, g, 0, base))).toBe(false);
    expect(canReach(door, bale1, bale1.y, base)).toBe(false);
  });
  it('the delivery spot is the loft perch itself, at the loft\'s height (inside the delivery tolerance)', () => {
    const w = KITTEN.steps[3].where;
    expect(Math.hypot(w.x - loft.x, w.z - loft.z)).toBeLessThan(w.r);
    expect(Math.abs(w.y - loft.y)).toBeLessThanOrEqual(DELIVER_HEIGHT);
    expect(Math.hypot(w.x - door.x, w.z - door.z)).toBeGreaterThan(w.r); // the hay door alone does not deliver: she goes in
  });
});

describe('the Farm job: there is no sneak and no hunt', () => {
  it('no step can fail', () => { expect(KITTEN.steps.some((s) => ['sneak', 'hunt', 'follow'].includes(s.kind))).toBe(false); });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: plain(1), scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.session.areaData = { jobFlags: { quiet: true, nest: true } };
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

describe('the Farm job: what is on screen at once (budgets)', () => {
  it('in every step, for every seed: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    for (const seed of [0, 1, 2]) {
      const sc = new THREE.Scene();
      const r = makeRig(startJob, { dom, recipe: plain(seed), scene: sc, people: createPeopleKit, ground: { y: () => 0 } });
      expect(r.job).not.toBeNull();
      r.frames(3);
      for (let i = 0; i < KITTEN.steps.length; i++) {
        r.frames(5);
        const c = census(sc);
        expect(c.cats).toBeLessThanOrEqual(2);
        expect(c.critters).toBeLessThanOrEqual(3);
        expect(c.people).toBeLessThanOrEqual(1);
        expect(draws(sc)).toBeLessThanOrEqual(60);
        expect(tris(sc)).toBeLessThanOrEqual(13000);
        expect(casters(sc)).toBe(0);
        r.job.credit({ job: KITTEN.id, step: i });
        r.frames(2);
      }
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      expect(sc.children.length, 'left things in the scene').toBe(0);
    }
  });
  it('the kitten is findable: a cat at least 0.6 big, sitting at the tuft that sways hardest; the carried one is the same size; the barn cat is in the cast from the start', () => {
    const r = rig();
    r.frames(3);
    const cats = scene.children.filter((o) => o.userData?.breed);
    expect(cats).toHaveLength(1); // only the barn cat before the search
    same(cats[0].position, D.MUM_START);
    r.job.credit({ job: KITTEN.id, step: 0 }); r.frames(3);
    const kitten = scene.children.find((o) => o.name === 'farm-kitten');
    expect(kitten).toBeTruthy();
    expect(kitten.scale.x).toBeGreaterThanOrEqual(0.6);
    const spot = plain(1).steps[1].items[0];
    expect(Math.hypot(kitten.position.x - spot.x, kitten.position.z - spot.z)).toBeLessThan(0.1);
    r.job.dispose();
  });
  it('the tufts: three, one swaying harder than the others; none is left behind when the step ends', () => {
    const r = rig();
    r.frames(2);
    const before = scene.children.length;
    r.job.credit({ job: KITTEN.id, step: 0 }); r.frames(2);
    const tufts = scene.children.filter((o) => o.name === 'farm-wheat');
    expect(tufts).toHaveLength(3);
    r.frames(12);
    const swing = tufts.map((m) => Math.abs(m.rotation.z) + Math.abs(m.rotation.x));
    expect(Math.max(...swing)).toBeGreaterThan(0.01);
    r.job.credit({ job: KITTEN.id, step: 1 }); r.frames(3);
    expect(scene.children.filter((o) => tufts.includes(o))).toHaveLength(0);
    expect(scene.children.length).toBeLessThanOrEqual(before + 2);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('under reduced motion the tufts keep still', () => {
    const r = rig({ reducedMotion: true });
    r.frames(2);
    r.job.credit({ job: KITTEN.id, step: 0 }); r.frames(2);
    const tufts = scene.children.filter((o) => o.name === 'farm-wheat');
    r.frames(10);
    const a = tufts.map((m) => m.rotation.z);
    r.frames(10);
    expect(tufts.map((m) => m.rotation.z)).toEqual(a);
    r.job.dispose();
  });
});

describe('the Farm job: the barn cat leads the way', () => {
  const place = (r, x, z) => r.at(x, 0, z);
  const mumOf = () => scene.getObjectByName('Barn cat');
  it('she waits on the lane while the child is far off, and looks at her once she is within 16 m; she does not go until then', () => {
    const r = rig();
    place(r, 0, 47.8);
    r.frames(60);
    same(mumOf().position, D.MUM_START); // the spawn is 17.8 m away
    place(r, 0, 36);
    r.frames(25); // (her walk starts a moment after her call)
    expect(Math.hypot(mumOf().position.x - D.MUM_START.x, mumOf().position.z - D.MUM_START.z)).toBeGreaterThan(0.5); // now she goes
    r.job.dispose();
  });
  it('she trots to the field\'s edge, stops there, and step 1 ends there with her beside the child; she waits whenever the child falls back', () => {
    const r = rig();
    place(r, 0, 40);
    r.frames(25);
    // the child stays put: she goes a few metres and then sits (she waits for her)
    r.frames(100);
    const waited = mumOf().position.clone();
    expect(Math.hypot(waited.x - D.MUM_START.x, waited.z - D.MUM_START.z)).toBeLessThan(6);
    r.frames(50);
    same(mumOf().position, waited);
    // the child follows, 5 m behind her: she gets to the end of the route and the step is done there
    const end = D.ROUTES.edge.at(-1);
    for (let i = 0; i < 1200 && Math.hypot(mumOf().position.x - end.x, mumOf().position.z - end.z) > 0.1; i++) { const m = mumOf().position; place(r, m.x + (m.x - end.x) * 0.0, m.z + 5); r.frame(0.1); }
    same(mumOf().position, D.ROUTES.edge.at(-1));
    r.job.dispose();
  });
  it('after the pick-up she trots to the foot of the bale stair (no waiting) and stays there; she is a plain cat in the scene all the while', () => {
    const r = rig();
    for (const i of [0, 1, 2]) { r.job.credit({ job: KITTEN.id, step: i }); r.frames(3); }
    r.frames(400);
    same(mumOf().position, D.STAIR_FOOT);
    expect(mumOf().position.y).toBeCloseTo(0, 5);
    expect(scene.children.filter((o) => o.userData?.breed)).toHaveLength(1);
    r.job.dispose();
  });
});

describe('the Farm job: the finish', () => {
  it('the nuzzle scene runs 2 to 4 seconds, with and without reduced motion, puts the barn cat and kitten at the nest, gives the hayloft its own pair back, and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < KITTEN.steps.length; i++) { r.job.credit({ job: KITTEN.id, step: i }); r.frames(i === KITTEN.steps.length - 2 ? 20 : 3); } // (she has long since stopped calling when the last step is done)
      expect(r.session.areaData.jobFlags.nest, 'the nest stays out while the scene runs').toBe(true);
      let secs = 0;
      while (secs < 6 && r.session.areaData.jobFlags.nest) { r.frame(0.1); secs += 0.1; }
      const lying = scene.children.filter((o) => o.userData?.breed);
      if (!reducedMotion) { expect(secs).toBeGreaterThanOrEqual(1.5); expect(secs).toBeLessThanOrEqual(4.1); }
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      expect(lying.length).toBeLessThanOrEqual(2);
      r.job.dispose();
      expect(scene.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
  it('the barn cat and kitten end at the nest and at its orange kitten\'s place (where the hayloft\'s own pair will be)', () => {
    const r = rig();
    r.at(D.HAYLOFT.x, D.HAYLOFT.y, D.HAYLOFT.z); // she has carried the kitten up to the loft
    r.frames(2);
    for (let i = 0; i < KITTEN.steps.length; i++) { r.job.credit({ job: KITTEN.id, step: i }); r.frames(i === KITTEN.steps.length - 2 ? 20 : 3); } // (she has long since stopped calling when the last step is done)
    const find = () => ({ mum: scene.getObjectByName('Barn cat'), kit: scene.getObjectByName('farm-kitten') });
    let seen = null;
    for (let i = 0; i < 40 && r.session.areaData.jobFlags.nest; i++) { r.frame(0.1); const f = find(); if (f.mum && f.kit) seen = { mum: f.mum.position.clone(), kit: f.kit.position.clone() }; }
    expect(seen, 'both were on stage').not.toBeNull();
    expect(Math.hypot(seen.mum.x - D.NEST.x, seen.mum.z - D.NEST.z)).toBeLessThan(0.06);
    expect(seen.mum.y).toBeCloseTo(D.NEST.y, 5);
    expect(Math.hypot(seen.kit.x - D.NEST_KITTEN.x, seen.kit.z - D.NEST_KITTEN.z)).toBeLessThan(0.06);
    r.job.dispose();
  });
});

describe('the Farm job: the farm\'s own jobs and the nest cats sit out on a job walk (and the finds stay)', () => {
  const OFFER_SPOTS = (A) => [A.coopDoor, A.pastureGate, A.farmhouseDoor, A.grainStoreDoor];
  const world = (opts = {}) => {
    const sc = new THREE.Scene();
    const a = build(sc);
    const farm = createFarmAnimals(sc, a, { isFree: (x, z) => isWalkableAt(a, x, z), ...opts });
    return { sc, a, farm };
  };
  const catAt = (p, extra = {}) => ({ x: p.x, z: p.z, y: 0, speed: 0, running: false, perched: false, inWater: false, riding: null, fx: 0, fz: 1, ...extra });
  it('without a job the Farm has no life of its own, and its jobs are offered', () => {
    const { a, farm } = world();
    expect(a.life({ jobActive: false })).toBeNull();
    expect(a.life()).toBeNull();
    expect(a.jobFlags).toEqual({ quiet: false, nest: false });
    for (const spot of OFFER_SPOTS(a.anchors)) expect(farm.jobs.actionFor(catAt(spot))?.kind, `${spot.x},${spot.z}`).toBe('offer');
    farm.dispose();
  });
  it('on a job walk none of the four jobs is offered anywhere, and restoreErrand() brings them back, once', () => {
    const { a, farm } = world();
    const life = a.life({ jobActive: true });
    expect(life.update).toBeTypeOf('function');
    expect(life.dispose).toBeTypeOf('function');
    expect(a.jobFlags).toEqual({ quiet: true, nest: true });
    for (const spot of OFFER_SPOTS(a.anchors)) expect(farm.jobs.actionFor(catAt(spot))).toBeNull();
    expect(farm.actionFor()).toBeNull();
    life.restoreErrand();
    expect(a.jobFlags).toEqual({ quiet: false, nest: false });
    for (const spot of OFFER_SPOTS(a.anchors)) expect(farm.jobs.actionFor(catAt(spot))?.kind).toBe('offer');
    life.restoreErrand();
    expect(a.jobFlags).toEqual({ quiet: false, nest: false });
    farm.dispose();
  });
  it('a job that ended mid-walk (a crash, a resumed walk whose job was finished): restoreErrand({ midWalk: true }) puts the barn cat pair and the four jobs back', () => {
    const { a, farm } = world();
    const life = a.life({ jobActive: true });
    expect(a.jobFlags).toEqual({ quiet: true, nest: true });
    life.restoreErrand({ midWalk: true });
    expect(a.jobFlags).toEqual({ quiet: false, nest: false });
    for (const spot of OFFER_SPOTS(a.anchors)) expect(farm.jobs.actionFor(catAt(spot))?.kind).toBe('offer');
    farm.dispose();
  });
  it('a second build of the Farm is not touched by the first one\'s job walk', () => {
    const { a } = world();
    a.life({ jobActive: true });
    expect(build(new THREE.Scene()).jobFlags).toEqual({ quiet: false, nest: false });
  });
  it('the tractor-roof key, the scarecrow\'s hat and the other finds are still there on a job walk: the scarecrow still offers its hat', () => {
    const { a, farm } = world();
    a.life({ jobActive: true });
    expect(farm.jobs.actionFor(catAt({ x: a.anchors.scarecrow.x, z: a.anchors.scarecrow.z }))?.kind).toBe('tryhat');
    farm.dispose();
  });
  it('the loft cats are still found from up in the loft on a job walk, and the job\'s own barn cat does not double the nest: the nest\'s cat and orange kitten are hidden, the other two kittens stay', () => {
    const { a, farm } = world();
    const nestPieces = () => farm.extras.filter((o) => o.position.y === a.anchors.hayloftNest.y && Math.hypot(o.position.x - a.anchors.hayloftNest.x, o.position.z - a.anchors.hayloftNest.z) < 1.2);
    const cat = new THREE.Object3D();
    const run = (n) => { for (let i = 0; i < n; i++) farm.update(1 / 30, i / 30, { cat, player: { speed: 0 }, session: { perched: null, pounceTime: 0 } }); };
    cat.position.set(0, 0, 46);
    run(2);
    expect(nestPieces().map((o) => o.visible)).toEqual([true, true, true, true]); // the cat and three kittens, as ever
    a.life({ jobActive: true });
    run(2);
    expect(nestPieces().filter((o) => o.visible)).toHaveLength(2); // the grey and the cream kitten
    expect(nestPieces().filter((o) => !o.visible)).toHaveLength(2); // the barn cat and the orange kitten
    // up in the loft, by the nest: the find fires (event) while the farm's jobs sit out
    const events = [];
    const w2 = world({ onEvent: (e) => events.push(e) });
    w2.a.life({ jobActive: true });
    const c2 = new THREE.Object3D();
    c2.position.set(a.anchors.hayloft.x, a.anchors.hayloft.y, a.anchors.hayloft.z);
    const perch = w2.a.perches.find((p) => p.label === 'the hayloft');
    for (let i = 0; i < 4; i++) w2.farm.update(1 / 30, i / 30, { cat: c2, player: { speed: 0 }, session: { perched: perch, pounceTime: 0 } });
    c2.position.set(w2.a.anchors.hayloftNest.x + 1, w2.a.anchors.hayloftNest.y, w2.a.anchors.hayloftNest.z);
    for (let i = 0; i < 4; i++) w2.farm.update(1 / 30, i / 30, { cat: c2, player: { speed: 0 }, session: { perched: perch, pounceTime: 0 } });
    expect(events.filter((e) => e.type === 'find').map((e) => e.id)).toContain('loftcats');
    farm.dispose(); w2.farm.dispose();
  });
  it('the nest comes back whole when the flag is cleared (the job did not start, or its ending is over)', () => {
    const { a, farm } = world();
    const life = a.life({ jobActive: true });
    const cat = new THREE.Object3D();
    cat.position.set(0, 0, 46);
    const go = () => farm.update(1 / 30, 0, { cat, player: { speed: 0 }, session: { perched: null, pounceTime: 0 } });
    go();
    const hidden = farm.extras.filter((o) => o.visible === false && o.position.y === a.anchors.hayloftNest.y);
    expect(hidden).toHaveLength(2);
    life.restoreErrand();
    go();
    expect(hidden.every((o) => o.visible)).toBe(true);
    farm.dispose();
  });
});

describe('the Farm job: it is dealt, on the flag only', () => {
  it('jobsApply deals the Farm with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'farm', isDen: false, lesson: null, roomCaps: false, reefStep: 0, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});
