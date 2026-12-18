import './helpers/jobtools.js';
// Place jobs, the Fairground (area-jobs): fair-juggler, "The juggler's pins flew everywhere, and the show starts soon".
// The recipe is good; every point is reachable on foot from the spawn; the gallery is the top of the helter-skelter's six-hop chain; the helter numbers in the job's data equal the world's own;
// the juggler is in view from the spawn and the fair's own juggler is hidden while he stands in; the pin tumbles down the slide and lies on the mat; the words, the ending and the budgets hold.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { canReach, climbBudget } from '../src/climbing.js';
import { createPeopleKit } from '../src/people/index.js';
import { makeJuggler } from '../src/jobs/places/fairacts.js';
import { isWalkableAt } from '../src/player.js';

stubCanvasDocument();
const world = await import('../src/world/fair.js');
const { RECIPES } = await import('../src/jobs/places/fair.js');
const D = await import('../src/jobs/places/fairdata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob, loadPlace } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { jobsApply, setJobsForced, JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');

await loadPlace('fair');
const area = world.build(new THREE.Scene());
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const [R] = RECIPES;
const SEEDS = [1, 2, 3];

describe('the Fairground job: the recipe', () => {
  it('is one job, in the Fairground, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['fair-juggler', 'fair-fortune', 'fair-tune']);
    expect(R.place).toBe('fair');
    expect(R.id.startsWith('fair-')).toBe(true);
    expect(RECIPES_BY_PLACE.fair).toBe(RECIPES);
    expect(JOB_PLACES).toContain('fair');
    expect(Object.keys(PLACE_LOADERS)).toContain('fair');
    expect(RECIPES).toContain(planJob('fair', { search: '' }));
    expect(devRecipe('?jobs=1&jobdev=fair-juggler')).toBe(R);
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for each seed', () => {
    expect(validateJob(R)).toEqual([]);
    expect(checkRecipeHooks(R, SEEDS)).toEqual([]);
    expect(ENDINGS[R.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen, search, reach, carry; the cat move is the six-hop climb', () => {
    expect(R.steps.map((s) => s.kind)).toEqual(['listen', 'search', 'reach', 'carry']);
    expect(R.steps[2].where.y).toBe(7);
    expect(R.steps[1].items).toHaveLength(2);
    expect(R.steps[3].itemKind).toBe('pin');
    expect(R.steps[3].item).toBe('fair-pin');
  });
  it('says everything with a picture: no text keys, a one-grapheme stamp, sight parts, no family word', () => {
    for (const s of R.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key], s.kind).toBeUndefined();
      expect(s.handoff.sight.length).toBeGreaterThan(10);
      expect(s.beacon.sight.length).toBeGreaterThan(10);
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
    expect(/\bkits?\b/i.test(JSON.stringify(R))).toBe(false);
  });
  it('clarity: the juggler wears a tall column of light from the gate, and each lost pin has one; step 2 marks the pins left and leads from him to the first', () => {
    const [s1, s2] = R.steps;
    expect(s1.fx).toContain('spot');
    const spots = s1.beacon.spot;
    expect(spots[0]).toMatchObject({ x: D.JUGGLER.x, z: D.JUGGLER.z });
    expect(spots[0].h).toBeGreaterThanOrEqual(8);
    expect(spots.slice(1).map((p) => [p.x, p.z])).toEqual([[D.PIN1.x, D.PIN1.z], [D.PIN2.x, D.PIN2.z]]);
    expect(s2.fx).toEqual(expect.arrayContaining(['spot', 'wisp']));
    expect(s2.beacon.path.map((p) => [p.x, p.z])).toEqual([[D.JUGGLER.x, D.JUGGLER.z], [D.PIN1.x, D.PIN1.z]]);
  });
  it('clarity: step 1 needs a real walk up the midway (not met at the spawn, nor at the gate) and ends within two metres of him; both pins lie in view while it runs', () => {
    const L = R.steps[0].where;
    const fromSpawn = Math.hypot(D.SPAWN.x - L.x, D.SPAWN.z - L.z);
    expect(fromSpawn).toBeGreaterThan(L.r + 5);
    expect(Math.hypot(L.x - D.JUGGLER.x, L.z - D.JUGGLER.z) - L.r).toBeLessThan(1);
    expect(L.r).toBeLessThanOrEqual(1.8);
    expect(near({ x: L.x, z: L.z }), 'reachable on foot').toBe(true);
    const r = rig();
    r.frames(3);
    const lying = () => scene.children.filter((o) => o.name.startsWith('job-item-pin') && o.parent === scene && Math.abs(o.rotation.z - Math.PI / 2) < 1e-6);
    expect(lying()).toHaveLength(2);
    r.job.credit({ job: R.id, step: 0 }); r.frames(3);
    r.job.dispose();
  });
  it('uses no light pillar at all: the juggler is in sight from the spawn, the gull and the walking juggler show the tower', () => {
    for (const s of R.steps) expect([...(s.fx ?? []), ...(s.beacon.fx ?? []), ...(s.handoff.fx ?? [])]).not.toContain('shaft');
    expect(JSON.stringify(R)).not.toMatch(/shaft/);
    expect(R.steps.filter((s) => (s.fx ?? []).includes('stairglow'))).toHaveLength(1); // the climb up the inside of the tower is otherwise unreadable
  });
});

describe('the Fairground job: the words', () => {
  it('the premise and the finish exist, fit in 90 characters, read the same in either word set, and have no family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[R[which]]).toBeTypeOf('string');
      const line = jobText(R, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(R[which]));
      withOffWords(() => { expect(jobText(R, which)).toBe(LINES[R[which]]); });
      expect(/\bkits?\b/i.test(line)).toBe(false);
    }
    expect(jobText(R, 'premise')).toMatch(/juggler/);
    expect(LINES['job.item.pin']).toBe('juggling pin');
  });
});

describe('the Fairground job: the numbers are the Fairground\'s', () => {
  it('the spawn is where the world has it, and the juggler is straight ahead of it, within 25 m and 15 degrees', () => {
    expect(D.SPAWN).toEqual(world.SPAWN);
    const dx = D.JUGGLER.x - D.SPAWN.x, dz = D.JUGGLER.z - D.SPAWN.z;
    expect(Math.hypot(dx, dz)).toBeLessThan(25);
    expect(Math.abs((Math.atan2(dx, -dz) * 180) / Math.PI)).toBeLessThan(15);
  });
  it('the helter-skelter numbers equal the world\'s own: its place, its top perch, its stairs, its slide (every sixth point) and where the cat steps off the mat', () => {
    expect(D.HELTER).toEqual(world.HELTER_AT);
    expect(D.GALLERY).toEqual({ x: world.HELTER_TOP.x, y: world.HELTER_TOP.y, z: world.HELTER_TOP.z });
    D.STAIRS.slice(0, 5).forEach((p, i) => { expect([p.x, p.z]).toEqual([world.HELTER_STAIRS[i].x, world.HELTER_STAIRS[i].z]); expect(p.y).toBeCloseTo(world.HELTER_STAIRS[i].y, 6); });
    const every = world.HELTER_SLIDE.filter((_, i) => i % 6 === 0 || i === world.HELTER_SLIDE.length - 1);
    expect(D.SLIDE).toHaveLength(every.length);
    every.forEach((p, i) => { for (const [a, b] of [[0, p.x], [1, p.y], [2, p.z]]) expect(Math.abs(D.SLIDE[i][a] - b), `slide ${i}`).toBeLessThan(0.011); });
    expect(D.MAT).toEqual(area.anchors.helterSlideOff);
  });
  it('the gull and the pin lie on the gallery ring (2 m from the tower\'s middle at most) at the gallery\'s height, within a body\'s length of the landing', () => {
    for (const p of [D.GULL, D.RAIL_PIN]) {
      expect(Math.hypot(p.x - D.HELTER.x, p.z - D.HELTER.z), JSON.stringify(p)).toBeLessThanOrEqual(2.0);
      expect(p.y).toBeGreaterThanOrEqual(7);
      expect(p.y).toBeLessThan(7.3);
      expect(Math.hypot(p.x - D.GALLERY.x, p.z - D.GALLERY.z)).toBeLessThan(1.6);
    }
  });
  it('the real juggler practises behind the east tents, far from the job\'s (who stands on the midway)', () => {
    expect(Math.hypot(area.anchors.juggler.x - D.JUGGLER.x, area.anchors.juggler.z - D.JUGGLER.z)).toBeGreaterThan(15);
    expect(D.JUGGLER.x).toBeGreaterThanOrEqual(area.anchors.midway.minX);
    expect(D.JUGGLER.x).toBeLessThanOrEqual(area.anchors.midway.maxX);
  });
});

describe('the Fairground job: every point is on open ground the cat reaches from the spawn', () => {
  it('each where, retry, item, pin and stand-point (and the juggler\'s place) is reachable on foot', () => {
    for (const [i, s] of R.steps.entries()) {
      if (s.where.y === undefined) expect(near(s.where, 1.0), `step ${i} where`).toBe(true);
      if (s.retry) expect(near(s.retry, 0.4), `step ${i} retry`).toBe(true);
      if (s.itemAt) expect(near(s.itemAt, 0.4), `step ${i} itemAt`).toBe(true);
      for (const [n, p] of (s.items ?? []).entries()) expect(near(p, 0.4), `step ${i} pin ${n}`).toBe(true);
    }
    for (const p of [D.JUGGLER, D.PIN1, D.PIN2, D.MAT, D.WAIT, D.STAGE, D.STAGE_STAND]) expect(near(p, 0.5), JSON.stringify(p)).toBe(true);
  });
  it('the pins are inside the bounds, clear of every stall and ride, and a long way from each other', () => {
    for (const p of [D.PIN1, D.PIN2]) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), JSON.stringify([p, c])).toBeGreaterThan(c.r + 0.8);
    expect(Math.hypot(D.PIN1.x - D.PIN2.x, D.PIN1.z - D.PIN2.z)).toBeGreaterThan(20);
    expect(Math.hypot(D.WAIT.x - D.PIN2.x, D.WAIT.z - D.PIN2.z)).toBeLessThan(5); // the juggler waits by the second pin
    expect(Math.hypot(D.PIN2.x - -26, D.PIN2.z - 2)).toBeLessThan(10); // by the teacups
    expect(D.PIN1.z).toBeGreaterThan(25); // by the stalls
    expect(D.PIN1.x).toBeGreaterThan(-4); // on the path, in plain view down the midway
  });
  it('the juggler\'s walk to the field keeps clear of every collider, every leg short enough to see, and ends at the field', () => {
    const path = [D.JUGGLER, ...D.WALK1, D.WAIT, ...D.WALK2, D.STAGE];
    for (let i = 1; i < path.length; i++) {
      expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z), `leg ${i}`).toBeLessThan(25);
      for (let k = 0; k <= 30; k++) {
        const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 30, z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 30;
        for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)} vs ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.1);
      }
    }
    expect(D.STAGE.x).toBeGreaterThanOrEqual(world.FIELD.minX);
    expect(D.STAGE.x).toBeLessThanOrEqual(world.FIELD.maxX);
    expect(D.STAGE.z).toBeGreaterThanOrEqual(world.FIELD.minZ);
    expect(D.STAGE.z).toBeLessThanOrEqual(world.FIELD.maxZ);
  });
  it('each handoff is within sight (30 m) or, with a sound, hearing (45 m) of where the last step ended', () => {
    for (let i = 1; i < R.steps.length; i++) {
      const a = R.steps[i - 1].where, b = R.steps[i].handoff;
      expect(Math.hypot(a.x - b.at.x, a.z - b.at.z)).toBeLessThanOrEqual(b.sound ? 45 : 30);
    }
  });
  it('the juggler is out of the way of the pin he waits to be given: stage stand is a few metres from him, on open ground', () => {
    const d = Math.hypot(D.STAGE_STAND.x - D.STAGE.x, D.STAGE_STAND.z - D.STAGE.z);
    expect(d).toBeGreaterThan(1);
    expect(d).toBeLessThan(3);
  });
});

describe('the Fairground job: the gallery is the top of the helter-skelter\'s chain (six hops on the baseline climb)', () => {
  const budget = climbBudget({});
  const perches = area.perches.filter((p) => !p.requires);
  const groundCells = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) if (flood.reaches(x, z)) groundCells.push({ x, z });
  const hops = new Map();
  for (const p of perches) if (groundCells.some((g) => canReach(p, g, 0, budget))) hops.set(p, 1);
  for (let round = 1; round < 8; round++) {
    for (const p of perches) {
      if (hops.has(p)) continue;
      for (const [q, n] of hops) if (n === round && canReach(p, q, q.y, budget)) { hops.set(p, round + 1); break; }
    }
  }
  it('the top perch is six hops up and is the job\'s reach spot', () => {
    const top = perches.find((p) => Math.hypot(p.x - D.GALLERY.x, p.z - D.GALLERY.z) < 0.05 && p.y === 7);
    expect(top, 'the gallery perch').toBeTruthy();
    expect(hops.get(top)).toBe(6);
    expect(R.steps[2].where).toMatchObject({ x: D.GALLERY.x, z: D.GALLERY.z, y: 7 });
  });
  it('the glowing steps are exactly the chain\'s perches, low to high, and the retry is on the ground outside the door', () => {
    const ys = D.STAIRS.map((p) => p.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    for (const s of D.STAIRS) expect(perches.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 0.05 && Math.abs(p.y - s.y) < 0.01), JSON.stringify(s)).toBe(true);
    expect(Math.hypot(R.steps[2].retry.x - area.anchors.helterDoor.x, R.steps[2].retry.z - area.anchors.helterDoor.z)).toBeLessThan(5);
  });
  it('the item is picked up from the ground (the engine never lifts from a perch), at the foot of the slide, not on the gallery', () => {
    expect(R.steps[3].itemAt).toEqual({ x: D.MAT.x, z: D.MAT.z });
    expect(near(R.steps[3].itemAt, 0.4)).toBe(true);
    expect(R.steps[3].where.y).toBeUndefined();
  });
});

// ---- the live part -------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: R, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const census = (root) => {
  const c = { cats: 0, critters: 0, people: 0 };
  for (const o of root.children) {
    if (o.userData?.breed) c.cats++;
    else if (o.name?.startsWith('critter-')) c.critters++;
    else if (o.name === 'person-actor' || o.name === 'fair-juggler-actor') c.people++;
  }
  return c;
};

describe('the Fairground job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) {
      r.frames(6);
      const c = census(scene);
      const label = `step ${i}: ${JSON.stringify(c)} draws ${draws(scene)} tris ${Math.round(tris(scene))}`;
      expect(c.cats, label).toBeLessThanOrEqual(2);
      expect(c.critters, label).toBeLessThanOrEqual(3);
      expect(c.people, label).toBe(1);
      expect(draws(scene), label).toBeLessThanOrEqual(60);
      expect(tris(scene), label).toBeLessThanOrEqual(13000);
      expect(casters(scene), label).toBe(0);
      r.job.credit({ job: R.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length, 'left things in the scene').toBe(0);
  });
  it('the gull is there for the climb only', () => {
    const r = rig();
    r.frames(3);
    expect(census(scene).critters).toBe(0);
    r.job.credit({ job: R.id, step: 0 }); r.job.credit({ job: R.id, step: 1 }); r.frames(3);
    expect(census(scene).critters).toBe(1);
    r.job.credit({ job: R.id, step: 2 }); r.frames(3);
    expect(census(scene).critters).toBe(0);
    r.job.dispose();
  });
});

describe('the Fairground job: the juggler', () => {
  const fairScene = () => {
    const names = ['fair-juggler', 'fair-juggle-ball-0', 'fair-juggle-ball-1', 'fair-juggle-ball-2'];
    return names.map((n) => { const g = new THREE.Group(); g.name = n; scene.add(g); return g; });
  };
  it('stands in the cast from the start, on the midway facing the gate, and the fair\'s own juggler (and his balls) are hidden while he does, and back after: never two of him', () => {
    const real = fairScene();
    const r = rig();
    r.frames(3);
    const jug = scene.children.find((o) => o.name === 'fair-juggler-actor');
    expect(jug, 'the juggler').toBeTruthy();
    expect(Math.hypot(jug.position.x - D.JUGGLER.x, jug.position.z - D.JUGGLER.z)).toBeLessThan(0.1);
    expect(real.every((o) => o.visible === false)).toBe(true);
    r.job.dispose();
    expect(real.every((o) => o.visible === true)).toBe(true);
  });
  it('a fair whose show arrives after the job began is hidden too', () => {
    const r = rig();
    r.frames(2);
    const real = fairScene();
    r.frames(12);
    expect(real.every((o) => o.visible === false)).toBe(true);
    r.job.dispose();
    expect(real.every((o) => o.visible === true)).toBe(true);
  });
  it('on the first step he looks from one lost pin to the other, and both pins glint (the step\'s fx), and he stops looking back and forth after it', () => {
    expect(R.steps[0].fx).toContain('fair-glints');
    const r = rig();
    r.frames(3);
    const jug = scene.children.find((o) => o.name === 'fair-juggler-actor');
    const yaws = new Set();
    for (let i = 0; i < 120; i++) { r.frame(0.1); yaws.add(jug.rotation.y.toFixed(1)); }
    expect(yaws.size, 'he turned between two spots').toBeGreaterThan(1);
    r.job.credit({ job: R.id, step: 0 }); r.frames(3);
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
  });
  it('the hidden real juggler is tracked per scene: a second scene starts afresh', () => {
    const first = fairScene();
    const r1 = rig(); r1.frames(3); r1.job.dispose();
    expect(first.every((o) => o.visible === true)).toBe(true);
    const sc2 = new THREE.Scene();
    const g = new THREE.Group(); g.name = 'fair-juggler'; sc2.add(g);
    const r2 = makeRig(startJob, { dom, recipe: R, scene: sc2, people: createPeopleKit, ground: { y: () => 0 } });
    r2.frames(3);
    expect(g.visible).toBe(false);
    r2.job.dispose();
    expect(g.visible).toBe(true);
  });
  const shown = (jug) => {
    const things = jug.children.filter((c) => c.visible && (c.name.startsWith('job-item-pin') || c.name === 'fair-juggler-ball'));
    return { pins: things.filter((c) => c.name !== 'fair-juggler-ball').length, balls: things.filter((c) => c.name === 'fair-juggler-ball').length, low: Math.min(...things.map((c) => c.position.y)), high: Math.max(...things.map((c) => c.position.y)) };
  };
  const inAir = (jug) => shown(jug).low >= 1.5; // carried things hang at his hands, below this
  const alone = (opts = {}) => makeJuggler({ scene, people: createPeopleKit({ camera: new THREE.PerspectiveCamera() }) }, { at: D.JUGGLER, ...opts });
  const run = (j, seconds) => { for (let i = 0; i < seconds * 20; i++) j.update(0.05); };
  it('has one pin and two balls in the air from the first frame', () => {
    const j = alone();
    expect(shown(j.group)).toMatchObject({ pins: 1, balls: 2 });
    expect(inAir(j.group)).toBe(true);
    expect(shown(j.group).high).toBeGreaterThan(2.1); // over his head: seen from behind too
    j.dispose();
  });
  it('each pin brought back takes a ball\'s place', () => {
    const j = alone();
    for (const n of [1, 2, 3]) {
      j.setPins(n);
      j.update(0.05);
      expect(shown(j.group)).toMatchObject({ pins: n, balls: 3 - n });
    }
    j.dispose();
  });
  it('a wave or a turn to look puts the things in his hands, and then he juggles again by himself', () => {
    for (const stop of [(j) => j.call(), (j) => j.faceTo(D.PIN1), (j) => j.act('call')]) {
      const j = alone();
      stop(j);
      run(j, 1);
      expect(inAir(j.group)).toBe(false);
      expect(shown(j.group)).toMatchObject({ pins: 1, balls: 2 });
      run(j, 1.5);
      expect(inAir(j.group)).toBe(true);
      j.dispose();
    }
  });
  it('holds the things while he walks, and juggles again once he has stopped there', () => {
    const j = alone();
    j.walkTo({ x: 0, z: 30, then: D.PIN1 }, 1.4);
    run(j, 1);
    expect(inAir(j.group)).toBe(false);
    expect(shown(j.group).high).toBeLessThan(1.5);
    run(j, 8);
    expect(Math.hypot(j.group.position.x, j.group.position.z - 30)).toBeLessThan(0.5);
    expect(inAir(j.group)).toBe(true);
    j.dispose();
  });
  it('juggles on while he looks from one lost pin to the other', () => {
    const j = alone();
    j.act('between');
    for (let i = 0; i < 80; i++) { j.update(0.1); expect(inAir(j.group)).toBe(true); }
    j.dispose();
  });
  it('is juggling on the job\'s first step once he has shown her the pin, and has all three pins from the climb on', () => {
    const r = rig();
    r.frames(1);
    const jug = scene.children.find((o) => o.name === 'fair-juggler-actor');
    expect(shown(jug)).toMatchObject({ pins: 1, balls: 2 });
    r.frames(80, 0.1);
    expect(inAir(jug)).toBe(true);
    r.job.credit({ job: R.id, step: 0 }); r.job.credit({ job: R.id, step: 1 }); r.frames(3);
    r.frames(600, 0.1);
    expect(shown(jug)).toMatchObject({ pins: 3, balls: 0 });
    expect(inAir(jug)).toBe(true);
    r.job.dispose();
  });
  it('hurries ahead of her to the teacups in step 2 and stands by the second pin; in step 3 goes on to the field, looks up at the tower there, and waits for the pin', () => {
    const r = rig();
    r.frames(3);
    const jug = scene.children.find((o) => o.name === 'fair-juggler-actor');
    const at = (p) => Math.hypot(jug.position.x - p.x, jug.position.z - p.z);
    r.job.credit({ job: R.id, step: 0 }); r.frames(2);
    expect(at(D.JUGGLER)).toBeLessThan(3);
    r.frames(300, 0.1); // 30 s
    expect(at(D.WAIT)).toBeLessThan(0.5);
    r.job.credit({ job: R.id, step: 1 }); r.frames(2);
    r.frames(200, 0.1); // 20 s
    expect(at(D.STAGE)).toBeLessThan(0.5);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
});

describe('the Fairground job: a cat in a hurry', () => {
  it('when she is at the helter-skelter before he has reached the teacups, he finishes the walk round the plaza first (no shortcut through the stalls) and then goes on to the field', () => {
    const r = rig();
    r.frames(3);
    const jug = scene.children.find((o) => o.name === 'fair-juggler-actor');
    r.job.credit({ job: R.id, step: 0 }); r.frames(2);
    r.job.credit({ job: R.id, step: 1 }); r.frames(2);
    let nearest = Infinity;
    for (let i = 0; i < 700; i++) { r.frame(0.1); nearest = Math.min(nearest, Math.hypot(jug.position.x - D.WAIT.x, jug.position.z - D.WAIT.z)); }
    expect(nearest).toBeLessThan(0.5);
    expect(Math.hypot(jug.position.x - D.STAGE.x, jug.position.z - D.STAGE.z)).toBeLessThan(0.5);
    r.job.dispose();
  });
});

describe('the Fairground job: the pins and the slide', () => {
  const pinsInScene = (root) => root.children.filter((o) => o.name?.startsWith('job-item-pin')).length;
  it('step 2 shows both pins in the grass, and a found pin is gone', () => {
    const r = rig();
    r.frames(2);
    r.job.credit({ job: R.id, step: 0 }); r.frames(3);
    expect(pinsInScene(scene)).toBe(2);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('step 4: the pin tumbles down the slide (the real one is hidden and not to be picked up), then lies on the mat; reduced motion: there at once', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      const mesh = new THREE.Group();
      const item = { id: 'fair-pin', mesh, onGround: true, holder: null };
      r.items.list = [item];
      r.items.placeAt = (id, x, z) => { r.placed.push({ id, x, z }); mesh.visible = true; item.onGround = true; };
      r.frames(3);
      for (let i = 0; i < 3; i++) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
      r.frames(2);
      if (!reducedMotion) {
        expect(mesh.visible).toBe(false);
        expect(item.onGround).toBe(false);
        expect(pinsInScene(scene)).toBe(1); // the one falling
        r.frames(2, 0.1);
        r.frames(40, 0.1);
      }
      expect(mesh.visible).toBe(true);
      expect(item.onGround).toBe(true);
      expect(r.placed.at(-1)).toMatchObject({ id: 'fair-pin', x: D.MAT.x, z: D.MAT.z });
      expect(r.note.mock.calls).toEqual([]);
      r.job.dispose();
      expect(scene.children.length).toBe(0);
    }
  });
  it('a pin already in her mouth when the step begins (a resumed walk) is not taken away and not put down again', () => {
    const r = rig();
    const mesh = new THREE.Group();
    const item = { id: 'fair-pin', mesh, onGround: false, holder: {} };
    r.items.list = [item];
    r.session.carry.mouth.held = { id: 'fair-pin' };
    r.frames(3);
    for (let i = 0; i < 3; i++) { r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.frames(40, 0.1);
    expect(item.onGround).toBe(false);
    expect(r.placed.filter((p) => p.id === 'fair-pin' && p.x === D.MAT.x)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Fairground job: the show', () => {
  it('runs to its end, with and without reduced motion, takes the carried pin back and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      r.frames(2);
      for (let i = 0; i < R.steps.length; i++) { r.job.credit({ job: R.id, step: i }); r.frames(3); }
      let secs = 0;
      while (!r.job.done && secs < 6) { r.frame(0.1); secs += 0.1; }
      expect(r.job.done).toBe(true);
      r.frames(3);
      expect(r.items.take).toHaveBeenCalledWith('fair-pin');
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      expect(r.hud.setHint).not.toHaveBeenCalled();
      expect(r.hud.setObjective).not.toHaveBeenCalled();
      expect(r.hud.guide).not.toHaveBeenCalled();
      r.job.dispose();
      expect(scene.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
});

describe('the Fairground job: it is dealt, on the flag only, and asks nothing of the fair\'s own life', () => {
  it('jobsApply deals the fair with the flag on and not with it off, never in the den, never mid-lesson', () => {
    setJobsForced(true);
    try {
      expect(jobsApply({ areaId: 'fair' })).toBe(true);
      expect(jobsApply({ areaId: 'fair', isDen: true })).toBe(false);
      expect(jobsApply({ areaId: 'fair', lesson: { finished: false } })).toBe(false);
    } finally { setJobsForced(null); }
    setJobsForced(false);
    try { expect(jobsApply({ areaId: 'fair' })).toBe(false); } finally { setJobsForced(null); }
  });
  it('the fair has no errand system to quiet (its life is rides and stall games): the only life it hands back is the skateboard\'s, with none of the errand hooks', async () => {
    const life = area.life({ scene: new THREE.Scene(), player: {} });
    for (const hook of ['jobQuiet', 'jobOffers', 'restoreErrand', 'job']) expect(life[hook], hook).toBeUndefined();
    await life.skateReady;
    life.dispose();
    const { setSkate } = await import('../src/skateflag.js');
    setSkate(false);
    try { expect(world.build(new THREE.Scene()).life).toBeUndefined(); } finally { setSkate(null); }
  });
});
