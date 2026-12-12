import './helpers/jobtools.js';
// Place jobs, the Seaside (area-jobs): seaside-flag, "A gull stole the flag off a sand castle, and the little boy is sad".
// The recipe is good; every point is reachable on foot from the spawn; every number the job copies is the world's own; the sneak along the pier has a fair route for every rhythm and is a real sneak;
// the words and the ending hold; the budget holds; the boy and the gull are the job's, never doubled (the beach's own boy, the first post's gull and the gull-heist moment sit out on a job walk, and
// come back through restoreErrand() or the job's finish); the gull is never hurt.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { createPeopleKit } from '../src/people/index.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument();
const { build } = await import('../src/world/seaside.js');
const plan = await import('../src/world/seasideplan.js');
const D = await import('../src/jobs/places/seasidedata.js');
const { RECIPES } = await import('../src/jobs/places/seaside.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, setJobsForced } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { isWalkableAt } = await import('../src/player.js');
const { createSeasideLife } = await import('../src/world/seasidelife.js');

const area = build(new THREE.Scene());
const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, SNEAK, HUNT, CARRY] = JOB.steps;
// the walk's own rule for a cat with no Sea Legs, with the fish crates the job puts on the deck while it runs
const solids = [...area.colliders, ...D.STACK_COLLIDERS];
const walkable = (x, z) => isWalkableAt({ ...area, colliders: solids }, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const same = (a, b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.01);

describe('the Seaside job: the recipe', () => {
  it('is one job, in the Seaside, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['seaside-flag', 'seaside-lunch', 'seaside-ball']);
    expect(JOB.place).toBe('seaside');
    expect(RECIPES_BY_PLACE.seaside).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.seaside).toBe('function');
    expect(JOB_PLACES).toContain('seaside');
    expect(devRecipe('?jobs=1&jobdev=seaside-flag')).toBe(JOB);
    expect(RECIPES).toContain(planJob('seaside', { search: '' }));
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, sneak, hunt, carry (a flag)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'sneak', 'hunt', 'carry']);
    expect(CARRY.itemKind).toBe('flag');
    expect(CARRY.autoDrop).toBe(true);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar and no stair glow: the boy, the gull\'s cry, the cone and the crates do the guiding', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'stairglow', 'lightpool']) expect(fx).not.toContain(banned);
  });
  it('every step is shown by a character who looks, calls, walks or watches (never by a sparkle alone)', () => {
    for (const s of JOB.steps) expect(s.handoff.actor ?? s.beacon.actor, `step ${s.kind}`).toBeTruthy();
  });
  it('the cast is the boy (a person) and the thief (a gull): no second thief and no second boy', () => {
    expect(JOB.cast.map((a) => a.who).sort()).toEqual(['gull', 'kid']);
    expect(JOB.cast.find((a) => a.who === 'gull').type).toBe('seaside-gull');
    expect(JOB.cast.find((a) => a.who === 'kid')).toMatchObject({ type: 'person', kind: 'child' });
  });
});

describe('the Seaside job: the boy\'s call comes from where he stands', () => {
  it('step 4: the beacon sounds a call panned from the pier\'s landward end (his own place), not from the flag', () => {
    const b = JOB.steps[3].beacon;
    expect(b.sound).toBe('call');
    expect(b.soundAt).toEqual({ x: D.KID_WAVE.x, z: D.KID_WAVE.z });
    expect(Math.hypot(b.soundAt.x - b.at.x, b.soundAt.z - b.at.z)).toBeGreaterThan(5);
    expect(validateJob(JOB)).toEqual([]);
    expect(validateJob({ ...JOB, steps: JOB.steps.map((s, i) => (i === 3 ? { ...s, beacon: { ...s.beacon, soundAt: { x: 'a' } } } : s)) }).some((e) => /soundAt/.test(e))).toBe(true);
  });
});

describe('the Seaside job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/flag/);
  });
  it('the flag has a name for the E prompt', () => { expect(LINES['job.item.flag']).toBe('flag'); });
});

describe('the Seaside job: where things are', () => {
  it('the spawn, the castle, the boy\'s kneeling spot, the first post and the deck match the Seaside itself', () => {
    expect(area.spawn).toMatchObject(D.SPAWN);
    const castle = plan.SEASIDE_CASTLES.find((c) => c.stage === 0);
    same(castle, D.CASTLE);
    const kid = plan.SEASIDE_FOLK.find((f) => f.id === 'kneel-kid');
    same(kid, D.KID_KNEEL);
    expect(Math.hypot(D.KID_KNEEL.x - D.CASTLE.x, D.KID_KNEEL.z - D.CASTLE.z)).toBeLessThan(1.5);
    expect(D.POST).toMatchObject({ x: plan.SEASIDE_POSTS[0].x, z: plan.SEASIDE_POSTS[0].z, y: plan.POST_TOP });
    expect(D.DECK).toEqual(plan.PIER_DECK);
    expect(plan.SEASIDE_GULLS.find((g) => g.mode === 'post' && g.post === 0).id).toBe('post-1'); // the gull that sits this walk out
  });
  it('every where, retry, item, bolt-hole and the boy\'s spots are on sand or deck the cat can reach from the spawn without swimming', () => {
    const pts = [];
    for (const [i, s] of JOB.steps.entries()) {
      pts.push([`step ${i} where`, s.where, i === 1 ? 0.4 : 1.1]);
      if (s.retry) pts.push([`step ${i} retry`, s.retry, 0.3]);
      if (s.itemAt) pts.push([`step ${i} itemAt`, s.itemAt, 0.3]);
    }
    for (const [i, p] of D.HUNT.entries()) pts.push([`bolt-hole ${i}`, p, 0.4]);
    pts.push(['boy start', D.KID_START, 0.3], ['boy run', D.KID_RUN, 0.3], ['boy kneel', D.KID_KNEEL, 0.5], ['sneak retry', D.SNEAK_RETRY, 0.3]);
    for (const [label, p, slack] of pts) expect(near(p, slack + 0.1), label).toBe(true);
  });
  it('the hunt\'s bolt-holes are on the deck, the bolts are 4 to 9 metres long, and the first is right under the post', () => {
    for (const p of D.HUNT) { expect(p.x).toBeGreaterThanOrEqual(D.DECK.minX); expect(p.x).toBeLessThanOrEqual(36); expect(p.z).toBeGreaterThan(D.DECK.minZ + 0.5); expect(p.z).toBeLessThan(D.DECK.maxZ - 0.5); }
    for (let i = 0; i < D.HUNT.length; i++) {
      const a = D.HUNT[i], b = D.HUNT[(i + 1) % D.HUNT.length], d = Math.hypot(a.x - b.x, a.z - b.z);
      expect(d, `leg ${i}`).toBeGreaterThan(3.5);
      expect(d, `leg ${i}`).toBeLessThan(9);
    }
    expect(Math.hypot(D.HUNT[0].x - D.POST.x, D.HUNT[0].z - D.POST.z)).toBeLessThan(2.5);
  });
  it('the boy is in sight from the spawn (under 25 m) and clear of the beach\'s own bathers, towels, umbrella and stands', () => {
    expect(Math.hypot(D.KID_START.x - D.SPAWN.x, D.KID_START.z - D.SPAWN.z)).toBeLessThan(25);
    for (const s of plan.seasideSpots()) for (const p of [D.KID_START, D.KID_RUN]) expect(Math.hypot(p.x - s.x, p.z - s.z), `${s.id}`).toBeGreaterThan(s.r + 0.6);
  });
  it('the fish crates sit on the deck, leave a corridor the cat can walk, and do not touch the beach\'s own deck props', () => {
    for (const c of D.STACK_COLLIDERS) { expect(c.x - c.r).toBeGreaterThan(D.DECK.minX); expect(c.z - c.r).toBeGreaterThan(D.DECK.minZ); expect(c.z + c.r).toBeLessThan(D.DECK.maxZ); }
    expect(flood.reachesWithin(36, -10, 0.6)).toBe(true); // the far end of the deck is reached past the crates
    for (const p of [[27, -8.75], [27, -11.25]]) expect(Math.hypot(D.STACK.x - p[0], D.STACK.z - p[1])).toBeGreaterThan(0.6); // the bollards
  });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    for (let i = 1; i < JOB.steps.length; i++) {
      const a = JOB.steps[i - 1].where, b = JOB.steps[i].handoff.at;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
    }
  });
  it('there is no climb in this job: nothing needs a height', () => {
    for (const s of JOB.steps) expect(s.where.y).toBeUndefined();
  });
});

describe('the Seaside job: the sneak along the pier is fair for every rhythm', () => {
  const w = SNEAK.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25; // a stalking cat at a metre a second, a quarter-second at a time (slower than the game's own stalk)
  const x0 = 21, x1 = 36, z0 = -11.6, z1 = -8.4;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) ? 1 : 0;
  const mk = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start, hides = w.hides) {
    const wt = createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides, seed });
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((SNEAK.retry.x - x0) / CELL), Math.round((SNEAK.retry.z - z0) / CELL))] = 1;
    for (let step = 0; step < 400; step++) {
      wt.tick(DT);
      const next = new Uint8Array(nx * nz);
      let any = false;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!front[idx(i, j)]) continue;
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || !open[idx(a, b)] || next[idx(a, b)]) continue;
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
  it('from the retry spot there is a stalking route to the gull that is never in its cone (or is behind the crates), whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the gull is seen in some phase', () => {
    let seen = 0;
    for (let start = 0; start < 14; start += 0.5) {
      const wt = mk(1);
      for (let t = 0; t < start; t += DT) wt.tick(DT);
      const from = SNEAK.retry, to = SNEAK.where, len = Math.hypot(to.x - from.x, to.z - from.z);
      let spotted = false;
      for (let d = 0; d < len && !spotted; d += SPEED) {
        wt.tick(DT);
        spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking: true });
      }
      if (spotted) seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('the retry spot is out of the gull\'s reach, and the rhythm is slow and readable: holds of 3 to 5 s, three looks (down the deck at her, at the deck below the post, then out to sea)', () => {
    expect(Math.hypot(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(3);
    const toRetry = Math.atan2(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z);
    expect(Math.abs(w.yaws[0] - toRetry)).toBeLessThan(w.half + 0.4); // the first look is down the deck, toward where she starts
    expect(Math.abs(w.yaws[2] - toRetry)).toBeGreaterThan(Math.PI / 2); // the last is out to sea, away
  });
  it('the hide is the fish crates on the deck, between the post and the retry spot, in the gull\'s reach; the watcher is the cast\'s gull on its post', () => {
    expect(w.hides[0]).toMatchObject({ x: D.STACK_HIDE.x, z: D.STACK_HIDE.z });
    expect(Math.hypot(w.hides[0].x - w.at.x, w.hides[0].z - w.at.z)).toBeLessThan(w.depth);
    expect(w.actor).toMatchObject({ type: 'seaside-ward', of: 'gull' });
    same(w.at, D.POST);
    expect(JOB.cast.find((a) => a.who === 'gull').at).toMatchObject({ x: D.POST.x, y: D.POST.y, z: D.POST.z });
  });
  it('the crates matter: a cat in their shadow, inside the gull\'s reach, is seen in some phase without them and in none with them', () => {
    const shadow = { x: 27.1, z: -9.35, high: false, stalking: true };
    expect(Math.hypot(shadow.x - w.at.x, shadow.z - w.at.z)).toBeLessThan(w.depth * 0.6);
    const seenIn = (hides) => {
      const wt = createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides, seed: 1 });
      let n = 0;
      for (let t = 0; t < 60; t += DT) { wt.tick(DT); if (wt.sees(shadow)) n++; }
      return n;
    };
    expect(seenIn([])).toBeGreaterThan(0);
    expect(seenIn(w.hides)).toBe(0);
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extra = {}, areaData = null) {
  const data = areaData ?? { colliders: [], jobFlags: { restoreFolk: null } };
  const r = makeRig((c) => { c.session.areaData = data; return startJob(c); }, { dom, recipe: JOB, scene, people: createPeopleKit, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.data = data;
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
const gullOf = () => scene.children.find((o) => o.name === 'critter-seagull');
const flagsOn = (g) => { let n = 0; g.traverse((o) => { if (o.name === 'job-item-flag') n++; }); return n; };

describe('the Seaside job: what is on screen at once (budgets)', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      const c = census(scene);
      expect(c.cats).toBeLessThanOrEqual(2);
      expect(c.critters).toBeLessThanOrEqual(3);
      expect(c.people).toBeLessThanOrEqual(1);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.length, 'left things in the scene').toBe(0);
    expect(r.data.colliders, 'the crates\' footprints left with them').toEqual([]);
  });
  it('there is exactly one gull and one boy in every step, and the gull is about twice life size so it reads from the beach', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(3);
      expect(scene.children.filter((o) => o.name === 'critter-seagull'), `step ${i}`).toHaveLength(1);
      expect(scene.children.filter((o) => o.name === 'person-actor'), `step ${i}`).toHaveLength(1);
      if (i === 0) expect(gullOf().scale.x).toBeGreaterThanOrEqual(1.8);
      r.job.credit({ job: JOB.id, step: i });
    }
    r.job.dispose();
  });
  it('the fish crates and their footprints are out from the first step to the last, solid, and gone with the job', () => {
    const r = rig();
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(3);
      expect(r.data.colliders, `step ${i}`).toHaveLength(2);
      expect(scene.getObjectByName('docks-crates'), `step ${i}`).toBeTruthy();
      if (i < JOB.steps.length - 1) r.job.credit({ job: JOB.id, step: i });
    }
    r.job.dispose();
    expect(r.data.colliders).toEqual([]);
  });
});

describe('the Seaside job: the gull', () => {
  it('it sits on the first post with the flag in its beak, on the deck\'s side of the sea, from the first frame', () => {
    const r = rig();
    r.frames(2);
    const g = gullOf();
    expect(g.position.x).toBeCloseTo(D.POST.x, 2);
    expect(g.position.z).toBeCloseTo(D.POST.z, 2);
    expect(g.position.y).toBeCloseTo(D.POST.y, 2);
    expect(flagsOn(g)).toBe(1);
    r.job.dispose();
  });
  it('on the sneak it turns to face where the watcher looks, and the flag stays in its beak', () => {
    const r = rig();
    r.frames(2);
    r.job.credit({ job: JOB.id, step: 0 }); r.at(D.SNEAK_RETRY.x, 0, D.SNEAK_RETRY.z); r.frames(4);
    const g = gullOf();
    const yaws = new Set();
    for (let i = 0; i < 160; i++) { r.frame(0.1); yaws.add(Math.round(g.rotation.y * 4)); }
    expect(yaws.size).toBeGreaterThan(2);
    expect(flagsOn(g)).toBe(1);
    expect(g.position.y).toBeCloseTo(D.POST.y, 2);
    r.job.dispose();
  });
  it('on the hunt it hops down from the post onto the deck (up to 0.25 above the sand) with the flag, and runs from her', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.at(D.SNEAK_TO.x, 0, D.SNEAK_TO.z);
    const g = gullOf();
    const lows = [];
    for (let i = 0; i < 40; i++) { r.frame(0.05); lows.push(g.position.y); }
    expect(Math.max(...lows)).toBeGreaterThan(D.POST.y - 0.1); // it started on the post
    expect(g.position.y).toBeGreaterThanOrEqual(0.24); // and it is down on the deck, not in it
    expect(g.position.y).toBeLessThan(0.6);
    expect(flagsOn(g)).toBe(1);
    let far = 0;
    for (let i = 0; i < 100; i++) { r.at(g.position.x - 1.5, 0, g.position.z); r.frame(0.1); far = Math.max(far, Math.hypot(g.position.x - D.HUNT[0].x, g.position.z - D.HUNT[0].z)); }
    expect(far).toBeGreaterThan(3);
    r.job.dispose();
  });
  it('when it is caught the flag is gone from its beak, the flag lies where it was caught (or at its first bolt-hole on a resumed walk), and the gull flies up and away, then is gone, unharmed', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(10);
    const placed = r.placed.filter((p) => p.id === 'seaside-flag');
    expect(placed.length).toBeGreaterThan(0);
    const spot = placed.at(-1);
    expect(near(spot, 1)).toBe(true);
    expect(spot.x).toBeGreaterThan(D.DECK.minX);
    const g = gullOf();
    expect(flagsOn(g)).toBe(0);
    const y0 = g.position.y;
    r.frames(20);
    expect(g.position.y).toBeGreaterThan(y0 + 1);
    r.frames(60);
    expect(gullOf() === undefined || gullOf().visible === false).toBe(true);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('under reduced motion nothing flaps or bobs: the gull is simply gone after the pounce', () => {
    const r = rig({ reducedMotion: true });
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(5);
    expect(gullOf().visible).toBe(false);
    r.job.dispose();
    expect(scene.children.length).toBe(0);
  });
});

describe('the Seaside job: the boy', () => {
  it('he starts where the data says, runs a few steps up the beach toward the pier on the first step, and is back at his mound on the last', () => {
    const r = rig();
    r.frames(2);
    const kid = () => scene.children.find((o) => o.name === 'person-actor');
    same(kid().position, D.KID_START);
    r.frames(60); // the hand-off, then the walk
    expect(Math.hypot(kid().position.x - D.KID_RUN.x, kid().position.z - D.KID_RUN.z)).toBeLessThan(Math.hypot(D.KID_START.x - D.KID_RUN.x, D.KID_START.z - D.KID_RUN.z));
    r.frames(120);
    same(kid().position, D.KID_RUN);
    for (const i of [0, 1]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    r.frames(300);
    same(kid().position, D.KID_WAVE); // on the hunt he runs up to the pier's landward end, to be in sight when it ends
    r.job.dispose();
  });
  it('on the last step he waves at the pier end until she has the flag, then trots to his castle ahead of her, waiting when she falls back', () => {
    const r = rig();
    r.frames(2);
    for (const i of [0, 1, 2]) { r.job.credit({ job: JOB.id, step: i }); r.frames(2); }
    const kid = () => scene.children.find((o) => o.name === 'person-actor');
    r.at(30, 0, -10);
    r.frames(200);
    same(kid().position, D.KID_WAVE);
    expect(Math.hypot(D.KID_WAVE.x - 30, D.KID_WAVE.z + 10), 'in frame from where the hunt ends').toBeLessThan(13);
    r.frames(20);
    same(kid().position, D.KID_WAVE); // she has not the flag: he stays and waves
    r.session.carry.mouth.held = { id: 'seaside-flag' };
    r.at(D.KID_WAVE.x + 1, 0, D.KID_WAVE.z + 1); // close behind him
    r.frames(40);
    const mid = kid().position.clone();
    expect(Math.hypot(mid.x - D.KID_WAVE.x, mid.z - D.KID_WAVE.z)).toBeGreaterThan(2); // he is off to the castle
    r.at(mid.x + 12, 0, mid.z - 12); // she falls far back
    r.frames(30);
    expect(Math.hypot(kid().position.x - mid.x, kid().position.z - mid.z)).toBeLessThan(0.5); // he waits
    for (let i = 0; i < 300; i++) { r.at(kid().position.x + 2, 0, kid().position.z - 2); r.frame(0.1); }
    expect(Math.hypot(kid().position.x - D.KID_KNEEL.x, kid().position.z - D.KID_KNEEL.z)).toBeLessThan(1);
    r.job.dispose();
  });
});

describe('the Seaside job: the finish', () => {
  it('the planting scene is over inside the ending\'s slot (2.5 s, 1.5 s reduced), with and without reduced motion, leaves nothing, and brings the beach\'s own boy and gull back through jobFlags', () => {
    for (const reducedMotion of [false, true]) {
      let back = 0;
      const data = { colliders: [], jobFlags: { restoreFolk() { back++; } } };
      const r = rig({ reducedMotion }, data);
      r.frames(2);
      for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
      let secs = 0, kept = r.job.keep(); // (handed on when the scene ends)
      while (!kept && secs < 6) { r.frame(0.1); secs += 0.1; kept = r.job.keep(); }
      expect(secs, `reduced ${reducedMotion}`).toBeGreaterThanOrEqual(reducedMotion ? 0.5 : 1.5);
      expect(secs, `reduced ${reducedMotion}`).toBeLessThanOrEqual(reducedMotion ? 1.6 : 2.6);
      r.frames(3);
      expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
      r.job.dispose();
      kept.dispose(); // (the walk ends: the beach's own boy and gull come back)
      expect(scene.children.length, `reduced ${reducedMotion}`).toBe(0);
      expect(back, `reduced ${reducedMotion}`).toBeGreaterThanOrEqual(1);
    }
  });
  it('a flag is planted on the mound during the scene', () => {
    const r = rig();
    r.frames(2);
    for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    r.frames(12);
    let found = null;
    scene.traverse((o) => { if (o.name === 'job-item-flag') found = o; });
    expect(found).toBeTruthy();
    expect(Math.hypot(found.position.x - D.CASTLE.x, found.position.z - D.CASTLE.z)).toBeLessThan(0.5);
    r.job.dispose();
  });
});

describe('the Seaside job: the beach\'s own boy, gull and gull-heist sit out while a job runs', () => {
  const ids = (a) => a.moments.map((m) => m.id);
  const hiddenGull = (life, id) => life.gulls.gulls.find((g) => g.g.id === id).y < -10;
  const kidFigure = (life) => life.folk.figures.find((f) => f.id === 'kneel-kid');
  const lifeOf = (a, running, extra = {}) => { const life = a.life({ scene: new THREE.Scene(), people: createPeopleKit, reducedMotion: false, tier: { rung: 0 }, ...extra }); if (running) life.jobQuiet(true); return life; };
  it('without a job the beach keeps both moments, its boy and its gull', () => {
    const a = build(new THREE.Scene());
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    const life = lifeOf(a, false);
    life.update(0.1, 0.1, { x: 18, z: 42 });
    expect(kidFigure(life).group.visible).toBe(true);
    expect(hiddenGull(life, 'post-1')).toBe(false);
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    life.dispose();
  });
  it('while a job runs the heist is out of the moments, the kneeling boy and the first post\'s gull are out of sight (his grown-up and the other gulls stay), and it is all back when the job is gone, every time', () => {
    const a = build(new THREE.Scene());
    const life = lifeOf(a, true);
    life.update(0.1, 0.1, { x: 18, z: 42 });
    expect(ids(a)).toEqual(['crab-race']);
    expect(kidFigure(life).group.visible).toBe(false);
    expect(life.folk.figures.find((f) => f.id === 'kneel-kid-adult').group.visible).toBe(true);
    expect(hiddenGull(life, 'post-1')).toBe(true);
    expect(hiddenGull(life, 'post-2')).toBe(false);
    expect(life.update).toBeTypeOf('function');
    expect(life.dispose).toBeTypeOf('function');
    life.jobQuiet(false);
    life.update(0.1, 0.2, { x: 18, z: 42 });
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    expect(kidFigure(life).group.visible).toBe(true);
    expect(hiddenGull(life, 'post-1')).toBe(false);
    life.jobQuiet(false);
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    life.jobQuiet(true); // a second job
    life.update(0.1, 0.3, { x: 18, z: 42 });
    expect(ids(a)).toEqual(['crab-race']);
    expect(hiddenGull(life, 'post-1')).toBe(true);
    life.jobQuiet(false);
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    life.dispose();
  });
  it('the job\'s finish (jobFlags.restoreFolk) puts back the boy and the gull but leaves the heist out until the job is gone', () => {
    const a = build(new THREE.Scene());
    const life = lifeOf(a, true);
    life.update(0.1, 0.1, { x: 18, z: 42 });
    a.jobFlags.restoreFolk();
    life.update(0.1, 0.2, { x: 18, z: 42 });
    expect(kidFigure(life).group.visible).toBe(true);
    expect(hiddenGull(life, 'post-1')).toBe(false);
    expect(ids(a)).toEqual(['crab-race']);
    life.jobQuiet(false);
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
    life.dispose();
  });
  it('under reduced motion (the gulls are written once) the borrowed gull is still hidden, and still comes back', () => {
    const a = build(new THREE.Scene());
    const life = lifeOf(a, true, { reducedMotion: true });
    life.update(0.1, 0.1, { x: 18, z: 42 });
    expect(hiddenGull(life, 'post-1')).toBe(true);
    life.jobQuiet(false);
    expect(hiddenGull(life, 'post-1')).toBe(false);
    life.dispose();
  });
  it('the world\'s villager on the pier (32, -10) is out of sight while a job runs, and comes back when it is gone and with the job\'s finish, not touched without a job', () => {
    const mk = () => ({ list: [{ type: 'villager', def: { x: 32, z: -10 }, hidden: false, group: { visible: true } }, { type: 'villager', def: { x: 18, z: 16 }, hidden: false, group: { visible: true } }] });
    let a = build(new THREE.Scene()), cr = mk();
    lifeOf(a, false, { critters: cr });
    expect(cr.list.map((c) => c.hidden)).toEqual([false, false]);
    for (const how of ['gone', 'finish']) {
      a = build(new THREE.Scene()); cr = mk();
      const life = lifeOf(a, true, { critters: cr });
      expect(cr.list.map((c) => c.hidden), how).toEqual([true, false]); // only the pier's one
      expect(cr.list[0].group.visible).toBe(false);
      if (how === 'finish') a.jobFlags.restoreFolk(); else life.jobQuiet(false);
      expect(cr.list.map((c) => c.hidden), how).toEqual([false, false]);
      expect(cr.list[0].group.visible).toBe(true);
      life.dispose();
    }
  });
  it('without the people factory (the picture pages) the life still builds, quiets and restores', () => {
    const a = build(new THREE.Scene());
    const life = createSeasideLife({ scene: new THREE.Scene(), tier: { rung: 0 } });
    life.borrowFolk();
    life.restoreFolk();
    life.dispose();
    expect(ids(a)).toEqual(['gull-heist', 'crab-race']);
  });
  it('a second build of the Seaside is not touched by the first one\'s job', () => {
    const a = build(new THREE.Scene());
    lifeOf(a, true);
    expect(ids(build(new THREE.Scene()))).toEqual(['gull-heist', 'crab-race']);
  });
});

describe('the Seaside job: it is dealt, on the flag only', () => {
  it('jobsApply deals the Seaside with the flag on and not with it off, never in the den', () => {
    const base = { areaId: 'seaside', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };
    setJobsForced(true);
    expect(jobsApply(base)).toBe(true);
    expect(jobsApply({ ...base, isDen: true })).toBe(false);
    setJobsForced(false);
    expect(jobsApply(base)).toBe(false);
    setJobsForced(null);
  });
});
