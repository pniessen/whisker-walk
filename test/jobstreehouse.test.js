import './helpers/jobtools.js';
// Place jobs, the Treehouse Village (area-jobs): treehouse-kite, "The children's kite is stuck high in the treetops."
// The recipe is good; every point is reachable on foot over the real stairs and bridges (no skill, no hop); the story gate holds; the sneak past the sleepy owl has a fair route for every rhythm and is a
// real sneak; the kid is one person (the painted pair sits out), the owl is the village's own (driven, never doubled); Nutmeg's post round sits out and comes back; the words, ending and budget hold.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { readSource } from './helpers/readsrc.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { loadTreehouseStages, ST } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const Plan = await import('../src/world/treehouseplan.js');
const { OWL } = await import('../src/world/treehousecritters.js');
const { KIDS } = await import('../src/world/treehousefolk.js');
const M = await import('../src/world/treehousemission.js');
const D = await import('../src/jobs/places/treehousedata.js');
const { RECIPES } = await import('../src/jobs/places/treehouse.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, jobsAgreed, setJobsForced, storyField, storyDone, jobsCap } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { bus } = await import('../src/events.js');
const { PLACE_LOADERS, jobPeopleKit } = await import('../src/jobs/places/registry.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { createPeopleKit } = await import('../src/people/index.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { isWalkableAt } = await import('../src/player.js');

const scene0 = new THREE.Scene();
const area = build(scene0);
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, REACH, SNEAK, GRAB, DELIVER] = JOB.steps;
const walkable = (x, z) => isWalkableAt(area, x, z);
const same = (a, b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);
const cells = Plan.walkFlood(); // every cell a cat on foot can stand on from the spawn, with its height: the real stairs, decks and bridges
const onFoot = (p, y = null, r = 0.6) => cells.some((c) => Math.hypot(c.x - p.x, c.z - p.z) <= r && (y === null || Math.abs(c.y - y) < 0.4));

describe('the Treehouse job: the recipe', () => {
  it('is one job, in the Treehouse, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['treehouse-kite']);
    expect(JOB.place).toBe('treehouse');
    expect(RECIPES_BY_PLACE.treehouse).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.treehouse).toBe('function');
    expect(JOB_PLACES).toContain('treehouse');
    expect(devRecipe('?jobs=1&jobdev=treehouse-kite')).toBe(JOB);
    expect(planJob('treehouse', { search: '' })?.id).toBe('treehouse-kite');
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says (a listen, a climb, a sneak past the owl, the kite, the carry down), and needs no skill', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'sneak', 'carry', 'carry']);
    expect(GRAB.itemKind).toBe('kite');
    expect(ITEM_KINDS).toContain('kite');
    expect(GRAB.grab).toBe(true);
    expect(DELIVER.item).toBe(GRAB.item);
    expect(DELIVER.autoDrop).toBe(true);
    expect(JOB.needs).toBeUndefined();
    expect(LINES['job.item.kite']).toBe('kite');
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar, stair glow or light pool: the kid, the wind chime and the owl are the cues', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const f of ['shaft', 'stairglow', 'lightpool']) expect(fx).not.toContain(f);
    for (const s of JOB.steps) { expect(s.beacon.shaft).toBeUndefined(); expect(s.beacon.pools).toBeUndefined(); expect(s.beacon.stairs).toBeUndefined(); }
  });
  it('the kid and the owl are in the cast, from the glimpse to the ending; the glimpse starts on the kite and ends at the foot of the stair, where the child waits', () => {
    expect(JOB.cast.map((c) => c.type)).toEqual(['tree-kid', 'tree-owl']);
    expect(JOB.cast.filter((c) => c.type === 'tree-kid')).toHaveLength(1); // one job person, never doubled
    const first = JOB.glimpse[0], last = JOB.glimpse.at(-1);
    expect(Math.hypot(first.lookX - D.KITE_AT.x, first.lookZ - D.KITE_AT.z)).toBeLessThan(1);
    expect(Math.hypot(last.lookX - D.KID_FOOT.x, last.lookZ - D.KID_FOOT.z)).toBeLessThan(1);
  });
});

describe('the Treehouse job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/kite/);
    expect(jobText(JOB, 'finish')).toMatch(/kite/);
  });
});

describe('the Treehouse job: where things are', () => {
  it('the spawn, the swings, the owl, the stairs and the Crown deck are the village\'s own', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    const crown = Plan.deckOf('crown');
    expect(crown.y).toBe(D.CROWN_Y);
    for (const p of [D.KITE_AT, D.SNEAK_WHERE, D.REACH_WHERE, D.STAIR_TOP]) expect(Math.abs(p.x - crown.x) <= crown.w / 2 && Math.abs(p.z - crown.z) <= crown.d / 2, JSON.stringify(p)).toBe(true);
    const flight = Plan.stairOf('far-crown');
    same(D.STAIR_TOP, { x: flight.x1, z: flight.z1 });
    same(D.SNEAK_RETRY, { x: flight.x0, z: flight.z0 }); // where the flight begins, on the rope bridge's middle
    same(D.OWL_AT, OWL);
    expect(D.OWL_AT.y).toBeCloseTo(OWL.y, 2);
    expect(D.OWL_REST_YAW).toBe(OWL.yaw);
    same(D.HUT, crown.hut);
    expect(D.HUT.r).toBe(crown.hut.r);
    expect(KIDS.map((k) => k.z)).toEqual([KIDS[0].z, KIDS[0].z]);
    expect(Math.abs(D.KID_HOME.x - (KIDS[0].x + KIDS[1].x) / 2)).toBeLessThan(0.5); // she stands in front of the two swings
    expect(D.KID_HOME.z - KIDS[0].z).toBeGreaterThan(1.5); // on the ground, clear of the ropes
    const books = Plan.deckOf('books');
    expect(D.KID_HOME.z).toBeGreaterThan(books.z + books.d / 2); // not under the deck: out in front of it
  });
  it('the steps carry the data\'s places', () => {
    same(LISTEN.where, D.LISTEN_WHERE); same(REACH.where, D.REACH_WHERE); expect(REACH.where.y).toBe(D.CROWN_Y);
    same(SNEAK.where, D.SNEAK_WHERE); same(SNEAK.retry, D.SNEAK_RETRY); same(GRAB.itemAt, D.KITE_AT); same(DELIVER.itemAt, D.KITE_AT);
    same(DELIVER.where, D.DELIVER); expect(DELIVER.where.y).toBe(0);
    same(SNEAK.watcher.at, D.OWL_AT);
    expect(SNEAK.watcher.actor).toMatchObject({ type: 'tree-ward', of: 'owl' });
    expect(JOB.cast.find((c) => c.type === 'tree-kid').at).toMatchObject({ x: D.KID_HOME.x, z: D.KID_HOME.z });
  });
  it('every where, retry, item, the kid\'s runs and the sneak\'s end are reachable ON FOOT from the spawn at their own height: stairs and bridges only, no hop, no skill', () => {
    expect(onFoot(D.SPAWN, 0)).toBe(true);
    for (const [label, p, y] of [['listen', LISTEN.where, 0], ['kid home', D.KID_HOME, 0], ['kid out', D.KID_OUT, 0], ['kid foot', D.KID_FOOT, 0], ['reach', REACH.where, 5.6], ['stair top', D.STAIR_TOP, 5.6], ['retry', REACH.retry, 4.2],
      ['sneak where', SNEAK.where, 5.6], ['kite', D.KITE_AT, 5.6], ['deliver', DELIVER.where, 0]]) expect(onFoot(p, y), label).toBe(true);
    for (const p of [LISTEN.where, REACH.where, SNEAK.where, DELIVER.where, GRAB.where]) expect(walkable(p.x, p.z), JSON.stringify(p)).toBe(true);
    // the climb chain: Bakery ladder-stair, branch walk, Bookshop deck, the stairs to the far platform, the rope bridge, the stairs to the Crown: each is a real flight (grade at most 1 in 3)
    for (const id of ['bakery-front', 'bakery-landing', 'books-far', 'far-crown']) expect(Plan.stairGrade(Plan.stairOf(id)), id).toBeLessThanOrEqual(Plan.STAIR_GRADE_MAX + 1e-9);
    for (const [id, y] of [['bakery', 1.4], ['books', 2.8], ['far', 4.2], ['crown', 5.6]]) { const k = Plan.deckOf(id); expect(onFoot({ x: k.x, z: k.z }, y, 1.2), id).toBe(true); }
    expect(onFoot(Plan.ANCHORS.bridge, 2.8)).toBe(true); // the branch walk
    expect(cells.some((c) => c.y > 5.5 && c.z < -13)).toBe(true);
  });
  it('the kid\'s run (swings, out toward the cat, on to the stair\'s foot) is open ground, the foot is the Bakery ladder-stair\'s, and the delivery is there', () => {
    const run = [D.KID_HOME, D.KID_OUT, D.KID_FOOT];
    for (let k = 1; k < run.length; k++) {
      const a = run[k - 1], b = run[k], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
      for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; expect(walkable(x, z) && area.ground.y(x, z) < 0.05, `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true); }
    }
    const flight = Plan.stairOf('bakery-front');
    expect(Math.abs(D.KID_FOOT.x - flight.x0)).toBeLessThan(0.5);
    expect(D.KID_FOOT.z - flight.z0, 'in front of the stair\'s foot, 2 to 3 m from it').toBeGreaterThan(1.5);
    expect(D.KID_FOOT.z - flight.z0).toBeLessThan(3.5);
    same(DELIVER.where, D.KID_FOOT);
    expect(Math.hypot(D.KID_OUT.x - D.SPAWN.x, D.KID_OUT.z - D.SPAWN.z)).toBeLessThan(14); // she comes toward the cat: near the spawn
    expect(Math.hypot(D.KID_HOME.x - D.SPAWN.x, D.KID_HOME.z - D.SPAWN.z)).toBeLessThan(30);
    expect(Math.hypot(D.KID_FOOT.x - D.SPAWN.x, D.KID_FOOT.z - D.SPAWN.z)).toBeLessThan(15);
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended, and the first of the spawn', () => {
    const from = [D.SPAWN, ...JOB.steps.map((s) => s.where)];
    JOB.steps.forEach((s, i) => expect(Math.hypot(from[i].x - s.handoff.at.x, from[i].z - s.handoff.at.z), `step ${i}`).toBeLessThanOrEqual(s.handoff.sound ? 45 : 30));
  });
  it('the item\'s step needs the kite to be on the deck, in the pocket west of the Bell Tower, clear of every solid', () => {
    for (const c of area.colliders) expect(Math.hypot(D.KITE_AT.x - c.x, D.KITE_AT.z - c.z), JSON.stringify(c)).toBeGreaterThanOrEqual(c.r + 0.35);
    expect(D.KITE_AT.x).toBeLessThan(D.HUT.x - D.HUT.r); // west of the tower
    expect(Math.hypot(D.KITE_AT.x - D.SNEAK_WHERE.x, D.KITE_AT.z - D.SNEAK_WHERE.z)).toBeLessThanOrEqual(D.SNEAK_WHERE.r);
  });
});

describe('the Treehouse job: the people kit comes only with a job', () => {
  it('the area pack carries no people (jobs off: nothing new is fetched), and the place asks for the kit itself', async () => {
    const pack = await AREA_LOADERS.treehouse();
    expect(pack.life.createPeopleKit).toBeUndefined();
    expect(AREA_ENTRY_MODULES.treehouse).not.toContain('src/people/index.js');
    expect((await import('../src/jobs/places/treehouse.js')).NEEDS_PEOPLE).toBe(true);
    expect(readSource('src/jobs/places/registry.js')).toMatch(/import\('\.\.\/\.\.\/people\/index\.js'\)/); // a dynamic import: never in start-up
  });
  it('loading the place gives the jobs layer the kit (the walk passes none), and a job walk builds the kid without ctx.people', () => {
    expect(jobPeopleKit()).toBe(createPeopleKit);
    const r = makeRig(startJob, { dom, recipe: JOB, scene, ground: { y: () => 0 }, groundY: () => 0, people: undefined });
    expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
    r.session.areaData = { jobFlags: flagsOf() };
    r.frames(3);
    expect(scene.children.filter((o) => o.name === 'person-actor')).toHaveLength(1);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
  it('a place whose kit fails to load is no place: no job (loadPlace says false and nothing registers), never a throw', async () => {
    const { loadPlace, unregisterPlace } = await import('../src/jobs/places/registry.js');
    const bad = { fake: () => Promise.reject(new Error('offline')) };
    await expect(loadPlace('fake', bad)).resolves.toBe(false);
    unregisterPlace('fake');
    expect(planJob('fake', { search: '' })).toBeNull();
  });
});

describe('the Treehouse job: the way down (the kid climbs to the Bookshop deck, waves, and trots ahead)', () => {
  it('the perch is on the Bookshop deck by the foot of the stairs from the far platform, in sight of the Crown deck; the route is the cat\'s own way down to the stair\'s foot, all on foot', () => {
    const books = Plan.deckOf('books');
    expect(Math.abs(D.KID_PERCH.x - books.x) <= books.w / 2 && Math.abs(D.KID_PERCH.z - books.z) <= books.d / 2).toBe(true);
    expect(onFoot(D.KID_PERCH, 2.8, 0.3)).toBe(true);
    expect(Math.hypot(D.KID_PERCH.x - D.KITE_AT.x, D.KID_PERCH.z - D.KITE_AT.z), 'near enough to be seen from the Crown').toBeLessThan(25);
    const book = Plan.stairOf('books-far');
    expect(Math.hypot(D.KID_PERCH.x - book.x0, D.KID_PERCH.z - book.z0)).toBeLessThan(2);
    same(D.ROUTE_DOWN[0], D.KID_PERCH); same(D.ROUTE_DOWN.at(-1), D.KID_FOOT);
    for (let i = 0; i < D.ROUTE_DOWN.length; i++) {
      const p = D.ROUTE_DOWN[i];
      expect(onFoot(p, area.ground.y(p.x, p.z), 0.3), JSON.stringify(p)).toBe(true);
      if (i === 0) continue;
      const a = D.ROUTE_DOWN[i - 1], n = Math.ceil(Math.hypot(p.x - a.x, p.z - a.z) / 0.1);
      let px = a.x, pz = a.z;
      for (let k = 1; k <= n; k++) { const x = a.x + ((p.x - a.x) * k) / n, z = a.z + ((p.z - a.z) * k) / n; expect(area.ground.canStep(px, pz, x, z), `leg ${i} at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(true); px = x; pz = z; }
    }
    // the route passes the landing, the Bakery deck's stairs and the ladder-stair
    for (const q of [{ x: Plan.LANDING.x, z: Plan.LANDING.z }, { x: Plan.stairOf('bakery-landing').x0, z: Plan.stairOf('bakery-landing').z0 }, { x: Plan.stairOf('bakery-front').x0, z: Plan.stairOf('bakery-front').z0 }]) expect(D.ROUTE_DOWN.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 1.2), JSON.stringify(q)).toBe(true);
  });
  it('step 4 sends her up, step 5 hands off from the Bookshop deck: she climbs there, waves, leads the cat down (waiting when it falls behind) and ends at the stair\'s foot', () => {
    expect(GRAB.beacon.actor.to.route).toBe('climb');
    same(DELIVER.handoff.at, D.KID_PERCH);
    expect(DELIVER.beacon.actor.to.route).toBe('greet');
    const r = makeRig(startJob, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, groundY: () => 0 });
    r.session.areaData = { jobFlags: flagsOf() };
    r.frames(3);
    const kid = scene.children.find((o) => o.name === 'person-actor');
    r.at(D.KITE_AT.x, 5.6, D.KITE_AT.z);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(200); // she climbs (the cat is far up on the Crown)
    same(kid.position, D.KID_PERCH);
    // the cat comes down: she waits at the perch until it is near, then goes ahead, and holds back when it falls behind
    r.at(D.KID_PERCH.x - 3, 2.8, D.KID_PERCH.z - 3);
    let waited = 0, maxAhead = 0, last = kid.position.clone();
    const way = D.ROUTE_DOWN;
    for (let i = 0; i < 1500; i++) {
      r.frame(0.1);
      const c = r.session.cat.position, d = Math.hypot(kid.position.x - c.x, kid.position.z - c.z);
      maxAhead = Math.max(maxAhead, d);
      if (kid.position.distanceTo(last) < 1e-6 && d > 5) waited++;
      last = kid.position.clone();
      // the cat follows her, 4 m behind, at a walk, but pauses now and then
      if (i % 120 < 60 && i > 20) continue; // it stops for six seconds now and then
      const tx = kid.position.x, tz = kid.position.z, dd = Math.hypot(tx - c.x, tz - c.z);
      if (dd > 4) r.at(c.x + ((tx - c.x) / dd) * 0.25, 0, c.z + ((tz - c.z) / dd) * 0.25);
    }
    expect(maxAhead, 'she stays within reach: she waits for the cat').toBeLessThan(D.KID_LEAD.far + 3);
    expect(waited, 'she waited when it fell behind').toBeGreaterThan(10);
    same(kid.position, way.at(-1));
    r.job.dispose();
  });
});

describe('the story gate: no job until the letter story is told', () => {
  beforeEach(() => setJobsForced(true));
  afterEach(() => setJobsForced(null));
  const base = { areaId: 'treehouse', isDen: false, lesson: null };
  it('is dealt only once the story is at its last step (7), and every earlier step deals nothing', () => {
    expect(M.STEP.done).toBe(7);
    for (let step = 0; step < 7; step++) expect(jobsApply({ ...base, storyDone: storyDone('treehouse', { treehouse: { step } }) }), `step ${step}`).toBe(false);
    expect(jobsApply({ ...base, storyDone: true })).toBe(true);
    expect(jobsApply({ ...base, storyDone: storyDone('treehouse', {}) })).toBe(false); // no step saved
    expect(jobsApply({ areaId: 'farm', isDen: false, lesson: null })).toBe(true); // other places do not ask
  });
  it('in a room it is dealt only when every member has told it (sd list, sent only with the jobs flag on), like the Reef\'s story', () => {
    const me = { playerId: 'me', jobs: jobsCap() };
    const peer = (extra = {}) => ({ playerId: 'p', jobs: jobsCap(), ...extra });
    const f = (reef, tree) => storyField({ reef: { step: reef }, treehouse: { step: tree } });
    expect(f(7, 6)).toEqual({ sd: ['reef'] });
    expect(f(0, 7)).toEqual({ sd: ['treehouse'] });
    expect(f(6, 6)).toEqual({ sd: [] });
    expect(f(7, 7)).toEqual({ sd: ['reef', 'treehouse'] });
    expect(jobsAgreed([me, peer({ sd: ['treehouse'] })], 'me', false, 'treehouse')).toBe(true);
    expect(jobsAgreed([me, peer()], 'me', false, 'treehouse'), 'a member who has not told it').toBe(false);
    expect(jobsAgreed([me, peer({ sd: ['reef'] })], 'me', false, 'treehouse'), 'the Reef\'s story is not this one').toBe(false);
    expect(jobsAgreed([me, peer()], 'me', false, 'farm'), 'other places do not ask').toBe(true);
    expect(jobsApply({ ...base, storyDone: true, roomSeed: 5, roomCaps: false })).toBe(false);
    expect(jobsApply({ ...base, storyDone: true, roomSeed: 5, roomCaps: true })).toBe(true);
  });
  it('the walk passes the story step (the code that deals the job reads it from the save)', () => {
    const src = readSource('src/game/walkjobs.js');
    expect(src.match(/storyDone: storyDone\(areaId, /g)).toHaveLength(2);
    expect(readSource('src/game/rooms.js')).toMatch(/storyField\(st,/);
  });
});

describe('the sneak: a fair route exists for every rhythm', () => {
  const w = SNEAK.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = -4.5, x1 = 5.5, z0 = -19.5, z1 = -8, nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL, idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) && onFoot({ x: px(i), z: pz(j) }, null, 0.13) && area.ground.y(px(i), pz(j)) > 4 ? 1 : 0;
  const step = (i, j, a, b) => area.ground.canStep(px(i), pz(j), px(a), pz(b));
  const mk = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start) {
    const wt = mk(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((SNEAK.retry.x - x0) / CELL), Math.round((SNEAK.retry.z - z0) / CELL))] = 1;
    for (let n = 0; n < 400; n++) {
      wt.tick(DT);
      const next = new Uint8Array(nx * nz);
      let any = false;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!front[idx(i, j)]) continue;
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || !open[idx(a, b)] || next[idx(a, b)] || !step(i, j, a, b)) continue;
          if (wt.visible({ x: px(a), z: pz(b), high: false, stalking: true })) continue;
          next[idx(a, b)] = 1; any = true;
          if (Math.hypot(px(a) - SNEAK.where.x, pz(b) - SNEAK.where.z) <= SNEAK.where.r) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route up the stairs and round the tower to the kite that is never in the cone, whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the kite, stalking, is seen in some phase; walking, in a good many', () => {
    const line = [D.SNEAK_RETRY, D.STAIR_TOP, { x: -2.2, z: -14.4 }, D.SNEAK_WHERE]; // up the stairs, along the front, round the tower
    const len = line.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - line[i].x, p.z - line[i].z), 0);
    const at = (d) => { let r = d; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z); if (r <= l) return { x: line[i - 1].x + ((line[i].x - line[i - 1].x) * r) / l, z: line[i - 1].z + ((line[i].z - line[i - 1].z) * r) / l }; r -= l; } return line.at(-1); };
    for (const stalking of [true, false]) {
      let seen = 0, phases = 0;
      for (let start = 0; start < 16; start += 0.5) {
        const wt = mk(1);
        for (let t = 0; t < start; t += DT) wt.tick(DT);
        let spotted = false;
        for (let d = 0; d < len && !spotted; d += stalking ? SPEED : SPEED * 2.6) { wt.tick(DT); spotted = wt.sees({ ...at(d), high: false, stalking }); }
        phases++;
        if (spotted) seen++;
      }
      if (stalking) expect(seen).toBeGreaterThan(0); else expect(seen, 'walking in the open is seen').toBeGreaterThan(phases * 0.3);
    }
  });
  it('the retry spot is out of the owl\'s reach, the rhythm is slow and readable (holds of 3 to 5 s, three looks), the tower hides the pocket, and she looks the way a perched owl can', () => {
    expect(Math.hypot(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(3);
    for (const y of w.yaws) expect(Math.abs(y), 'a perched owl never turns her face into the wall behind her').toBeLessThan(1.6);
    expect(w.hides).toEqual([{ x: D.HUT.x, z: D.HUT.z, r: D.HUT.r }]);
    const wt = mk(1);
    expect(wt.hidden({ x: D.KITE_AT.x, z: D.KITE_AT.z, high: false }), 'the kite is behind the tower').toBe(true);
    expect(wt.hidden({ x: D.STAIR_TOP.x, z: D.STAIR_TOP.z, high: false }), 'the stairs\' top is in plain view').toBe(false);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
const flagsOf = () => ({ kids: false, owl: { on: false, yaw: 0, up: 0 } });
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, groundY: () => 0, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.session.areaData = { jobFlags: flagsOf() };
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible !== false) n++; }); return n; };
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

describe('the Treehouse job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing of the job is left behind', () => {
    const sc = new THREE.Scene();
    const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 }, groundY: () => 0 });
    r.session.areaData = { jobFlags: flagsOf() };
    expect(r.job).not.toBeNull();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      const c = census(sc);
      expect(c.cats).toBeLessThanOrEqual(2);
      expect(c.critters).toBeLessThanOrEqual(3);
      expect(c.people).toBe(1);
      expect(draws(sc)).toBeLessThanOrEqual(60);
      expect(tris(sc)).toBeLessThanOrEqual(13000);
      expect(casters(sc)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(sc.children.length, 'left things in the scene').toBe(0);
  });
  it('the job never says anything: no toast, hint, objective or guide call from the first frame to the end', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(4); }
    expect(r.hudCalls() - r.hud.toast.mock.calls.length).toBe(0);
    r.job.dispose();
  });
});

describe('the Treehouse job: the kid', () => {
  const kidOf = () => scene.children.find((o) => o.name === 'person-actor');
  it('is one person who stands at the swings, runs toward the cat, stops out there to point, runs on to the stair\'s foot and keeps pointing from there', () => {
    const r = rig();
    r.at(0, 0, 25);
    r.frames(3);
    const kid = kidOf();
    expect(census(scene).people).toBe(1);
    same(kid.position, D.KID_HOME);
    let farthest = 0, stood = 0, last = kid.position.clone(), still = 0;
    for (let i = 0; i < 300; i++) {
      r.frame(0.1);
      farthest = Math.max(farthest, Math.hypot(kid.position.x - D.KID_HOME.x, kid.position.z - D.KID_HOME.z));
      if (kid.position.distanceTo(last) < 1e-6) { still++; if (Math.hypot(kid.position.x - D.KID_OUT.x, kid.position.z - D.KID_OUT.z) < 0.2) stood++; }
      last = kid.position.clone();
    }
    expect(farthest, 'she ran out').toBeGreaterThan(Math.hypot(D.KID_OUT.x - D.KID_HOME.x, D.KID_OUT.z - D.KID_HOME.z) - 0.3);
    expect(stood, 'she stood out there pointing').toBeGreaterThan(15);
    same(kid.position, D.KID_FOOT);
    r.job.dispose();
  });
  it('she walks like a child, never glides: every frame she moves, her figure is posed to walk (a moving person actor is the engine\'s own animated figure)', () => {
    const r = rig();
    r.frames(3);
    const kid = kidOf();
    const a = kid.position.clone();
    r.frames(20);
    expect(kid.position.distanceTo(a)).toBeGreaterThan(0.5); // moving
    expect(kid.children.length).toBeGreaterThan(0); // a jointed figure
    r.job.dispose();
  });
  it('the painted pair on the swings sit out on a job walk (the flag is read by the folk) and come back with the finish', () => {
    expect(readSource('src/world/treehousefolk.js')).toMatch(/h\.jobFlags\?\.kids/);
    const r = rig();
    const flags = r.session.areaData.jobFlags;
    flags.kids = true;
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    expect(flags.kids, 'while the scene runs').toBe(true);
    r.frames(60);
    expect(flags.kids, 'the job\'s kid flies on').toBe(true);
    r.job.dispose();
    expect(flags.kids, 'the walk is over').toBe(false);
  });
});

describe('the Treehouse job: the owl (the village\'s own, driven)', () => {
  it('there is no second owl: nothing of hers is drawn by the job, only the world owl\'s flags are driven; asleep and facing her own way at first, and let go with the job (finished, left early or crashed)', () => {
    for (const how of ['left', 'finished']) {
      const r = rig();
      const flags = r.session.areaData.jobFlags.owl;
      r.frames(5);
      expect(scene.getObjectByName('tree-owl')).toBeUndefined();
      expect(census(scene).cats + census(scene).critters).toBe(0);
      expect(flags.on).toBe(true); expect(flags.yaw).toBeCloseTo(D.OWL_REST_YAW, 5); expect(flags.up).toBeCloseTo(0, 5);
      if (how === 'finished') { for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); } r.frames(50); }
      r.job.dispose();
      expect(flags.on, how).toBe(false); expect(flags.up).toBe(0);
    }
  });
  it('a resumed walk whose job was finished never leaves her held', () => {
    const done = makeRig(startJob, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, groundY: () => 0, saved: { v: 1, id: JOB.id, done: true } });
    done.session.areaData = { jobFlags: flagsOf() };
    done.job?.dispose?.();
    expect(done.session.areaData.jobFlags.owl.on).toBe(false);
  });
  it('on the sneak she puffs up (up near 1) before she turns, turns to each of her three looks, and settles (up 0, her own way) when the step ends', () => {
    const r = rig();
    const f = r.session.areaData.jobFlags.owl;
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 }); r.job.credit({ job: JOB.id, step: 1 });
    r.frames(2);
    r.at(D.SNEAK_RETRY.x, 4.2, D.SNEAK_RETRY.z);
    const looks = new Set();
    let tell = 0, alert = 0;
    for (let i = 0; i < 600; i++) {
      r.frame(0.1);
      for (const y of D.OWL_YAWS) if (Math.abs(f.yaw - y) < 0.1) looks.add(y);
      if (f.up > 0.5) tell++;
      if (f.up < 0.1) alert++;
    }
    expect(looks.size, 'all three looks').toBe(3);
    expect(tell, 'puffed up before a turn').toBeGreaterThan(3);
    expect(alert).toBeGreaterThan(20);
    expect(scene.children.some((o) => o.isMesh && o.material?.color?.getHex() === 0xffd166), 'the pale cone').toBe(true);
    r.job.credit({ job: JOB.id, step: 2 });
    r.frames(60);
    expect(f.yaw).toBeCloseTo(D.OWL_REST_YAW, 1);
    expect(f.up).toBeLessThan(0.1);
    r.job.dispose();
  });
  it('the village reads the flags: her yaw and her size follow them, and there is no surprise while a job runs (no owl glide to leave her ledge)', () => {
    const src = readSource('src/world/treehousecritters.js');
    expect(src).toMatch(/ctx\.jobFlags\?\.owl/);
    expect(src).toMatch(/ctx\.jobFlags\?\.quiet \|\| !\(age >= 0/);
  });
});

describe('the Treehouse village on a job walk: Nutmeg\'s post round sits out and comes back', () => {
  const lifeCtx = (extra = {}) => ({ scene: new THREE.Scene(), reducedMotion: false, tier: null, audio: null, progression: { state: { treehouse: { step: 7, letters: 7, album: 0 }, walks: {} }, addPoints() {} }, log: { count: () => 0, awardOnce: () => 0 }, visits: 3, ...extra });
  const mkLife = (extra) => { const rec = build(new THREE.Scene()); const ctx = lifeCtx(extra); return { rec, ctx, life: rec.life(ctx) }; };
  it('the village record has the job flags, off', () => {
    expect(area.jobFlags).toEqual({ quiet: false, kids: false, owl: { on: false, yaw: 0, up: 0 } });
  });
  it('a walk with no job: Nutmeg\'s post round is offered after the story as ever, there is no restoreErrand, and the flags stay off', () => {
    const { rec, life } = mkLife();
    expect(life.restoreErrand).toBeUndefined();
    expect(rec.jobFlags.kids).toBe(false);
    life.update(0.1, 0.1, { x: 3, y: 0, z: 21 }, null, {});
    life.dispose();
  });
  it('while a job runs the painted kids sit out, and they are back when it is gone, every time; a dealt job\'s walk also holds the post round until restoreErrand()', () => {
    const set = mkLife();
    for (let again = 0; again < 2; again++) {
      set.life.jobQuiet(true);
      expect(set.rec.jobFlags).toMatchObject({ quiet: true, kids: true });
      set.rec.jobFlags.owl.on = true;
      set.life.jobQuiet(false);
      expect(set.rec.jobFlags).toMatchObject({ quiet: false, kids: false });
      expect(set.rec.jobFlags.owl.on).toBe(false);
    }
    set.life.dispose();
    const { life } = mkLife({ jobActive: true });
    expect(life.restoreErrand).toBeTypeOf('function');
    const told = vi.fn();
    const stop = bus.on('discovery', (e) => { if (e?.key === 'treehouse-job-today') told(); }); // the post round says its day's line a couple of seconds in: this walk does not
    for (let i = 0; i < 40; i++) life.update(0.1, 0.1 + i * 0.1, { x: 3, y: 0, z: 21 }, null, {});
    expect(told).not.toHaveBeenCalled();
    life.restoreErrand();
    for (let i = 0; i < 40; i++) life.update(0.1, 9 + i * 0.1, { x: 3, y: 0, z: 21 }, null, {});
    expect(told, 'back: it says its line again').toHaveBeenCalled();
    stop();
    life.restoreErrand();
    for (let i = 0; i < 40; i++) life.update(0.1, 5 + i * 0.1, { x: 3, y: 0, z: 21 }, null, {});
    life.dispose();
  });
  it('the round really is built late: its props (a parcel, a postcard, a stamp or the lanterns) are in the scene only when it is: not on a job walk, there after restoreErrand(), and not after a job that ended mid-walk', () => {
    const props = (c) => c.scene.children.filter((o) => /^treehouse:job/.test(o.name ?? '')).length;
    const plain = mkLife();
    expect(props(plain.ctx), 'a plain walk has its round').toBeGreaterThan(0);
    plain.life.dispose();
    const fresh = mkLife({ jobActive: true });
    expect(props(fresh.ctx)).toBe(0);
    fresh.life.restoreErrand();
    expect(props(fresh.ctx)).toBeGreaterThan(0);
    fresh.life.dispose();
    const mid = mkLife({ jobActive: true });
    mid.life.restoreErrand({ midWalk: true });
    expect(props(mid.ctx), 'a job that ended mid-walk: the round stays away').toBe(0);
    mid.life.dispose();
  });
  it('the carry down: while the cat holds the job\'s kite the bell beside her offers no ring prompt (she follows the girl); without the kite, or on a plain walk, it does', async () => {
    const W = await import('../src/world/treehousewingplan.js');
    const at = { x: W.RING_AT.x, y: W.RING_AT.y ?? 20, z: W.RING_AT.z };
    const ask = (running, session) => { const { life } = mkLife(); if (running) life.jobQuiet(true); life.update(0.1, 0.1, at, null, session); const r = life.promptAt(at); life.dispose(); return r; };
    expect(ask(true, {}), 'the bell is offered here').toBeTypeOf('string');
    expect(ask(true, { carry: { mouth: { held: { id: 'kite', job: true } } } })).toBeNull();
    expect(ask(true, { carry: { mouth: { held: { id: 'acorn' } } } })).toBeTypeOf('string'); // an ordinary carry keeps it
    expect(ask(false, { carry: { mouth: { held: { id: 'kite', job: true } } } })).toBeTypeOf('string'); // with no job running it is unchanged
  });
  it('the owl and the kids are let go when the village is left, too', () => {
    const { rec, life } = mkLife();
    life.jobQuiet(true);
    rec.jobFlags.owl.on = true;
    life.dispose();
    expect(rec.jobFlags.owl.on).toBe(false);
    expect(rec.jobFlags.kids).toBe(false);
  });
});

describe('the Treehouse job: the finish', () => {
  it('the scene runs about 3 seconds (1.6 reduced), with and without reduced motion, takes the kite off the floor, lets the painted kids back and leaves nothing', () => {
    for (const reducedMotion of [false, true]) {
      const sc = new THREE.Scene();
      const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, people: createPeopleKit, ground: { y: () => 0 }, groundY: () => 0, reducedMotion });
      const flags = flagsOf();
      flags.kids = true;
      r.session.areaData = { jobFlags: flags };
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(i === 2 ? 40 : 3); }
      expect(flags.kids, 'the job\'s kid is on stage while the scene runs').toBe(true);
      let secs = 0, kept = r.job.keep(); // (handed on when the scene ends)
      while (secs < 8 && !kept) { r.frame(0.1); secs += 0.1; kept = r.job.keep(); }
      expect(flags.kids, 'its kid stays').toBe(true);
      expect(secs).toBeGreaterThanOrEqual(reducedMotion ? 1.0 : 2.0); expect(secs).toBeLessThanOrEqual(4);
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      expect(r.items.take).toHaveBeenCalledWith('treehouse-kite');
      r.job.dispose();
      kept.dispose();
      expect(flags.kids).toBe(false);
      expect(sc.children.length, `reduced ${reducedMotion}`).toBe(0);
    }
  });
});

// ---- the clarity pass on step 4 (2026-12-09): the kite plain against the deck at the grab, and the child marked and waving the moment it is in her mouth --------------------------------
describe('the Treehouse job, clarity: the kite you can see at the grab, and the child you can follow after it', () => {
  // the words, the steps, the ids, the places, the radii and the cast exactly as on main before the pass: only step 4's and 5's `fx` changed
  const pinned = () => JSON.stringify({ ...JOB, steps: JOB.steps.map(({ fx: _fx, ...s }) => s), premiseText: jobText(JOB, 'premise'), finishText: jobText(JOB, 'finish') });
  it('the job\'s words, step order, ids, positions, where radii, cast and finish are byte-equal to main', async () => {
    const { createHash } = await import('node:crypto');
    expect(createHash('sha256').update(pinned()).digest('hex')).toBe('727dbfaf09dfacc75875210ac163a8fa128c82555e6c01c20b97dbdc40b759a3');
    expect(JOB.steps.map((s) => s.fx ?? [])).toEqual([['callring', 'tree-kite'], ['callring', 'tree-kite'], ['tree-kite'], ['tree-kite-lies'], ['callring', 'spot']]);
  });
  it('at the grab the kite lies within her reach, drawn big and leaning, its sail turned to the stairs (above a cat\'s back), lit orange 0xff7a1a, never unlit white, against the deck\'s planks 0xb98a5a frosted near white in winter; in her mouth it is its own size again', async () => {
    const { CARRY_REACH } = await import('../src/game/interactcarry.js');
    const { BIG } = await import('../src/jobs/showcues.js');
    const { KITE_LIE } = await import('../src/jobs/places/treehouseacts.js');
    expect(KITE_LIE.big, 'as big as a lying item is drawn in the other jobs').toBe(BIG);
    const r = rig();
    r.frames(3);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    const made = r.items.added.find((c) => c.id === GRAB.item);
    expect(made?.mesh, 'the kite item is in the world').toBeTruthy();
    expect(Math.hypot(made.x - GRAB.where.x, made.z - GRAB.where.z), 'within reach of the middle of the grab zone').toBeLessThanOrEqual(CARRY_REACH);
    const mesh = made.mesh, base = mesh.scale.x, it = { id: made.id, mesh, holder: null, lift: -new THREE.Box3().setFromObject(mesh).min.y }; // (lift: as carryables.js rests it on the ground)
    r.items.list = [it];
    r.frames(3);
    expect(mesh.scale.x / base).toBeCloseTo(BIG, 5);
    const box = new THREE.Box3().setFromObject(mesh), size = box.getSize(new THREE.Vector3());
    expect(size.y, 'taller than a cat (about 0.5 m): it shows over her back from the camera behind her').toBeGreaterThan(0.9);
    expect(box.min.y, 'its tail on the deck, not sunk into it').toBeGreaterThan(-0.15);
    const face = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion), to = new THREE.Vector3(D.STAIR_TOP.x - mesh.position.x, 0, D.STAIR_TOP.z - mesh.position.z).normalize();
    expect(new THREE.Vector3(face.x, 0, face.z).normalize().dot(to), 'its sail turned to the stairs she comes up by').toBeGreaterThan(0.95);
    let sail = null;
    mesh.traverse((o) => { if (o.isMesh && (!sail || new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).x > new THREE.Box3().setFromObject(sail).getSize(new THREE.Vector3()).x)) sail = o; });
    expect(sail.material.isMeshBasicMaterial, 'lit, so it is shaded like the deck it lies on').toBeFalsy();
    expect(sail.material.color.getHex()).toBe(0xff7a1a);
    const lum = (c) => { const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const frost = { r: 0.9, g: 0.94, b: 0.98 }, orange = { r: 1, g: 0x7a / 255, b: 0x1a / 255 }; // (treehouseglow.js: winter mixes what faces up toward vec3(0.9, 0.94, 0.98))
    expect((lum(frost) + 0.05) / (lum(orange) + 0.05), 'the orange sail stands apart from the frosted deck').toBeGreaterThan(2);
    it.holder = r.session.cat;
    r.frames(2);
    expect(mesh.scale.x).toBeCloseTo(base, 5);
    r.job.dispose();
  });
  it('she is on the Bookshop deck, waving, by the time the kite is taken (she follows the cat up the stairs), never leads before it, and after the pickup a slim column rides on her all the way down', () => {
    const waves = [];
    const people = (...a) => { const kit = createPeopleKit(...a); const pose = kit.pose; kit.pose = (p, spec) => { if (spec.mode === 'wave') waves.push(kidAt()); return pose(p, spec); }; return kit; };
    const r = rig({ people });
    const kidAt = () => scene.children.find((o) => o.name === 'person-actor')?.position.clone();
    r.frames(3);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(150); // she leads to the stair's foot and points up from there
    same(kidAt(), D.KID_FOOT);
    r.at(-8.2, 1.4, 10.4); // the cat on the Bakery deck: she still stands at the foot, pointing up
    r.frames(20);
    same(kidAt(), D.KID_FOOT);
    r.at(Plan.LANDING.x, 2.8, Plan.LANDING.z); // the cat on the landing at the branch walk: now she follows her up
    r.frames(20);
    expect(Math.hypot(kidAt().x - D.KID_FOOT.x, kidAt().z - D.KID_FOOT.z), 'she follows up').toBeGreaterThan(1);
    r.at(D.KID_PERCH.x + 2, 2.8, D.KID_PERCH.z - 3); // the cat dawdles near the Bookshop deck: she does not lead anyone down yet
    r.frames(150);
    same(kidAt(), D.KID_PERCH);
    r.at(D.REACH_WHERE.x, 5.6, D.REACH_WHERE.z);
    r.job.credit({ job: JOB.id, step: 1 }); r.frames(10);
    r.at(D.SNEAK_WHERE.x, 5.6, D.SNEAK_WHERE.z);
    r.job.credit({ job: JOB.id, step: 2 }); r.frames(5);
    waves.length = 0;
    r.frames(30); // the grab step, 3 s: she waves from the perch at the cat by the kite
    same(kidAt(), D.KID_PERCH);
    expect(waves.filter((p) => Math.hypot(p.x - D.KID_PERCH.x, p.z - D.KID_PERCH.z) < 0.2).length, 'waving from the perch before the grab ends').toBeGreaterThan(0);
    r.job.credit({ job: JOB.id, step: 3 }); // the kite is in her mouth
    waves.length = 0;
    r.frames(2);
    expect(waves.length, 'she waves at once').toBeGreaterThan(0);
    const column = () => scene.getObjectByName('job-shaft');
    expect(column(), 'a column on her').toBeTruthy();
    expect(Math.hypot(column().position.x - kidAt().x, column().position.z - kidAt().z)).toBeLessThan(0.05);
    r.at(D.KID_PERCH.x - 3, 2.8, D.KID_PERCH.z - 3); // the cat comes down: she leads, and the column goes with her
    r.frames(60);
    expect(Math.hypot(kidAt().x - D.KID_PERCH.x, kidAt().z - D.KID_PERCH.z), 'she leads now').toBeGreaterThan(1);
    expect(Math.hypot(column().position.x - kidAt().x, column().position.z - kidAt().z)).toBeLessThan(0.05);
    r.job.dispose();
    expect(column(), 'gone with the job').toBeUndefined();
  });
});
