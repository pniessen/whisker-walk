import './helpers/jobtools.js';
// Place jobs, seams S2: the hooks the place writers need (heights, step effects, endings, actors, adopt, seeded recipes, the dev recipe).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';

const rec = { shown: [], hidden: [] };
vi.mock('../src/jobs/cuesound.js', () => ({
  createCueSounds: () => ({ play() { return { stop() {}, setLoud() {} }; }, update() {}, dispose() {} }),
}));
vi.mock('../src/jobs/sparkle.js', () => ({
  JOB_SPARKLE_COLOR: 0xffd166,
  createSparkle: () => ({ show(id, at) { rec.shown.push({ id, at }); }, hide(id) { rec.hidden.push(id); }, pulse() {}, update() {}, dispose() {} }),
}));

const { startJob, registerEnding, ENDINGS, jobSeed } = await import('../src/jobs/live.js');
const { registerActor, registerStepFx, atGround, hasStepFx } = await import('../src/jobs/kindslive.js');
const { createCritterActor, createAdoptActor } = await import('../src/jobs/actors.js');
const { TEST_RECIPES, TEST_RECIPE } = await import('../src/jobs/testrecipes.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { planJob, devRecipe, RECIPES_BY_PLACE } = await import('../src/jobs/index.js');

let dom, scene;
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  rec.shown = []; rec.hidden = [];
  registerEnding('test-ending', () => ({ update: () => false, dispose() {} }));
});
afterEach(() => dom.restore());
const clone = (r) => JSON.parse(JSON.stringify(r));
const slope = { y: (x, z) => 0.1 * x + 0.05 * z };
const rig = (recipe, extra = {}) => makeRig(startJob, { dom, recipe, scene, ground: slope, ...extra });
const toMiddle = (r) => { r.frame(); r.at(6, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); };

describe('item 4: sparkles sit on the ground', () => {
  it('atGround uses the cue\'s own y, else the ground there (plus a lift)', () => {
    const k = { groundY: slope.y };
    expect(atGround(k, { x: 10, z: 20 })).toEqual({ x: 10, y: 2, z: 20 });
    expect(atGround(k, { x: 10, z: 20 }, 0.3).y).toBeCloseTo(2.3, 9);
    expect(atGround(k, { x: 10, y: 5, z: 20 }).y).toBe(5);
    expect(atGround({}, { x: 1, z: 1 }).y).toBe(0);
  });
  it('the beacon, the search glints and the repeat lights show at the ground height on a slope', () => {
    const r = rig(TEST_RECIPES.search);
    r.frame();
    expect(rec.shown.find((s) => s.id === 'step0').at.y).toBeCloseTo(0.6, 9); // 6 m along the slope
    r.at(6, 0, 0); r.frame();
    r.at(14, 1.4, 0); r.frame();
    const g = rec.shown.find((s) => s.id === 'item2'); // (18, 0): a metre-and-a-half away from the cat's 14 is 4 m: revealed
    expect(g.at.y).toBeCloseTo(1.8, 9);
    const q = rig(TEST_RECIPES.repeat);
    rec.shown = [];
    toMiddle(q);
    q.frames(3);
    const lit = rec.shown.filter((s) => s.id === 'rep');
    expect(lit.length).toBeGreaterThan(0);
    for (const s of lit) expect(s.at.y).toBeCloseTo(0.1 * s.at.x + 0.05 * s.at.z, 9);
  });
});

describe('item 7: step effects', () => {
  const log = [];
  beforeEach(() => {
    log.length = 0;
    registerStepFx('test-glow', { enter: (k, step, h) => { log.push('enter'); return { n: 0, h }; }, update: (f, dt) => { f.n += dt; log.push('update'); }, exit: () => log.push('exit') });
  });
  const withFx = (where) => {
    const r = clone(TEST_RECIPES.listen);
    if (where === 'step') r.steps[0].fx = ['test-glow'];
    else r.steps[0][where] = { ...r.steps[0][where], fx: ['test-glow'] };
    return r;
  };
  it('a step fx runs from the entry, updates each frame and exits with the step', () => {
    const r = rig(withFx('step'));
    r.frame();
    expect(log[0]).toBe('enter');
    r.frames(3);
    expect(log.filter((l) => l === 'update').length).toBeGreaterThanOrEqual(3);
    expect(log).not.toContain('exit');
    r.at(6, 0, 0); r.frame();
    expect(log.filter((l) => l === 'exit').length).toBe(1);
  });
  it('a beacon fx is held to the exit; a handoff fx ends after the hand-off', () => {
    const b = rig(withFx('beacon'));
    b.frames(30, 0.1);
    expect(log).not.toContain('exit');
    b.job.dispose();
    expect(log.filter((l) => l === 'exit').length).toBe(1);
    log.length = 0;
    const h = rig(withFx('handoff'));
    h.frames(5, 0.1);
    expect(log).not.toContain('exit');
    h.frames(10, 0.1);
    expect(log.filter((l) => l === 'exit').length).toBe(1);
    h.job.dispose();
    expect(log.filter((l) => l === 'exit').length).toBe(1);
  });
  it('an unknown fx name is noted and skipped, never thrown; a throwing fx is noted and the job goes on', () => {
    const r1 = withFx('step'); r1.steps[0].fx = ['no-such-fx'];
    const a = rig(r1);
    a.expectJobErrors(); // (broken on purpose)
    a.frame();
    expect(a.note).toHaveBeenCalled();
    expect(String(a.note.mock.calls[0][1])).toContain('no-such-fx');
    registerStepFx('test-bad', { enter() { throw new Error('boom'); } });
    const r2 = withFx('step'); r2.steps[0].fx = ['test-bad'];
    const b = rig(r2);
    b.expectJobErrors(); // (broken on purpose)
    b.frame();
    b.at(6, 0, 0); b.frame();
    expect(b.job.run.index).toBe(1);
  });
  it('validateJob wants fx to be a list of strings', () => {
    const bad = clone(TEST_RECIPES.listen); bad.steps[0].fx = 'glow'; bad.steps[1].handoff.fx = [3]; bad.steps[2].beacon.fx = [''];
    const p = validateJob(bad);
    expect(p.some((x) => x.includes('steps[0].fx'))).toBe(true);
    expect(p.some((x) => x.includes('steps[1].handoff.fx'))).toBe(true);
    expect(p.some((x) => x.includes('steps[2].beacon.fx'))).toBe(true);
    expect(validateJob(withFx('step'))).toEqual([]);
    expect(hasStepFx('test-glow')).toBe(true);
  });
});

describe('item 7: endings', () => {
  it('get actorCtx, groundY, sparkle, cues, session, scene, reduced and tools; live.js disposes the ending', () => {
    let got = null, disposed = 0;
    registerEnding('test-ending', (c) => { got = c; return { update: () => false, dispose() { disposed += 1; } }; });
    const r = rig(TEST_RECIPES.listen, { reducedMotion: true });
    toMiddle(r); r.at(14, 0, 0); r.frame(); r.at(30, 0, 0); r.frame();
    expect(r.job.done).toBe(true);
    for (const key of ['actorCtx', 'groundY', 'sparkle', 'cues', 'session', 'scene', 'reduced', 'tools']) expect(got[key], key).toBeTruthy();
    expect(got.groundY(10, 0)).toBeCloseTo(1, 9);
    expect(got.tools.phrase).toBeTypeOf('function');
    expect(got.scene).toBe(scene);
    expect(disposed).toBe(0);
    r.job.dispose();
    expect(disposed).toBe(1);
  });
  it('step actors are gone by the ending; the ending can build its own from actorCtx', () => {
    const r0 = clone(TEST_RECIPES.listen);
    r0.steps[2].actors = [{ type: 'critter', critter: 'mouse', who: 'm', at: { x: 30, z: 1 } }];
    let mine = null;
    registerEnding('test-ending', (c) => { mine = createCritterActor(c.actorCtx, { type: 'rabbit', at: { x: 1, z: 1 } }); return { update: () => false, dispose() { mine.dispose(); } }; });
    const r = rig(r0);
    const base = scene.children.length;
    toMiddle(r); r.at(14, 0, 0); r.frame(); r.at(30, 0, 0); r.frame();
    expect(r.job.done).toBe(true);
    expect(scene.children.some((c) => c.name === 'critter-mouse')).toBe(false);
    expect(mine.group.parent).toBe(scene);
    r.job.dispose();
    expect(mine.group.parent).toBe(null);
    expect(scene.children.length).toBe(base);
  });
});

describe('item 7: checkRecipeHooks', () => {
  it('lists unknown fx, endings, actor types and undeclared handoff/beacon actors', () => {
    expect(checkRecipeHooks(TEST_RECIPES.listen)).toEqual([]);
    const r = clone(TEST_RECIPES.listen);
    r.ending = 'nowhere';
    r.steps[0].fx = ['nope'];
    r.steps[1].handoff.fx = ['nope2'];
    r.steps[1].actors = [{ type: 'dragon', who: 'd' }, { type: 'person', who: 'ok' }];
    r.steps[1].handoff.actor = { who: 'typo', act: 'look' };
    r.steps[1].beacon.actor = { who: 'ok', act: 'look' };
    r.steps[2].beacon.actor = { who: 'ghost', act: 'call' };
    const out = checkRecipeHooks(r);
    expect(out).toEqual(expect.arrayContaining([
      expect.stringContaining('unknown ending "nowhere"'),
      expect.stringContaining('steps[0].fx: unknown fx "nope"'),
      expect.stringContaining('steps[1].handoff.fx: unknown fx "nope2"'),
      expect.stringContaining('unknown actor type "dragon"'),
      expect.stringContaining('handoff.actor.who "typo"'),
      expect.stringContaining('beacon.actor.who "ghost"'),
    ]));
    expect(out.some((l) => l.includes('"ok"'))).toBe(false);
    expect(out.length).toBe(6);
  });
  it('registered hooks silence it', () => {
    registerStepFx('known-fx', { enter() {} });
    registerActor('known-actor', () => null);
    registerEnding('known-end', () => null);
    const r = clone(TEST_RECIPES.listen);
    r.ending = 'known-end'; r.steps[0].fx = ['known-fx']; r.steps[1].actors = [{ type: 'known-actor', who: 'a' }];
    expect(checkRecipeHooks(r)).toEqual([]);
    expect(ENDINGS['known-end']).toBeTypeOf('function');
  });
});

describe('item 8: actors', () => {
  it('registerActor builds a type and passes k as the third argument; a null actor is skipped', () => {
    const seen = [];
    const made = { group: new THREE.Group(), walkTo() {}, update() {}, dispose: vi.fn() };
    registerActor('probe', (ctx, opts, k) => { seen.push({ ctx, opts, k }); return opts.none ? null : made; });
    const r0 = clone(TEST_RECIPES.listen);
    r0.steps[0].actors = [{ type: 'probe', who: 'p', at: { x: 1, z: 2 }, extra: 7 }, { type: 'probe', who: 'q', none: true }];
    const r = rig(r0);
    r.frame();
    expect(seen).toHaveLength(2);
    expect(seen[0].opts).toEqual({ at: { x: 1, z: 2 }, extra: 7 });
    expect(seen[0].k.session).toBe(r.session);
    expect(seen[0].k.groundY).toBeTypeOf('function');
    expect(seen[0].ctx).toBe(seen[0].k.actorCtx);
    r.job.dispose();
    expect(made.dispose).toHaveBeenCalledTimes(1);
  });
  it('an unknown actor type is noted and skipped', () => {
    const r0 = clone(TEST_RECIPES.listen);
    r0.steps[0].actors = [{ type: 'wyvern', who: 'w' }];
    const r = rig(r0);
    r.expectJobErrors(); // (broken on purpose)
    r.frame();
    expect(r.note).toHaveBeenCalled();
    r.at(6, 0, 0); r.frame();
    expect(r.job.run.index).toBe(1);
  });
  it('walkTo honours p.y (no ground snap); without it the actor follows the ground; at.y places it and it stays', () => {
    const ctx = { scene, groundY: slope.y };
    const a = createCritterActor(ctx, { type: 'rabbit', at: { x: 0, y: 3, z: 0 } });
    expect(a.group.position.y).toBe(3);
    a.update(0.5);
    expect(a.group.position.y).toBe(3); // idle: stays at height
    a.walkTo({ x: 10, y: 5, z: 0 }, 2);
    a.update(2.5); // half way
    expect(a.group.position.y).toBeCloseTo(4, 5);
    a.update(3);
    expect(a.group.position.x).toBe(10);
    expect(a.group.position.y).toBe(5);
    a.walkTo({ x: 20, z: 0 }, 5);
    a.update(3);
    expect(a.group.position.y).toBeCloseTo(slope.y(a.group.position.x, 0), 9);
    a.dispose();
  });
});

describe('item 8: adopt', () => {
  const wanderer = () => { const g = new THREE.Group(); g.position.set(4, 1, 2); g.rotation.y = 0.7; g.visible = false; g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial())); scene.add(g); return g; };
  it('wraps an existing object, takes it over, and on exit puts it back without disposing it', () => {
    const obj = wanderer();
    const geo = obj.children[0].geometry;
    const disp = vi.spyOn(geo, 'dispose');
    const hold = vi.fn();
    const ctx = { scene, groundY: slope.y };
    const a = createAdoptActor(ctx, { find: () => obj, hold }, { scene });
    expect(a.group).toBe(obj);
    expect(obj.visible).toBe(true);
    expect(obj.userData.jobHeld).toBe(true);
    expect(hold).toHaveBeenLastCalledWith(true);
    a.walkTo({ x: 10, y: 6, z: 2 }, 3);
    for (let i = 0; i < 40; i++) a.update(0.1);
    expect(obj.position.x).toBe(10);
    expect(obj.position.y).toBe(6);
    a.faceTo({ x: 10, z: 10 });
    for (let i = 0; i < 20; i++) a.update(0.1);
    a.dispose(); a.dispose();
    expect(obj.position.toArray()).toEqual([4, 1, 2]);
    expect(obj.rotation.y).toBeCloseTo(0.7, 9);
    expect(obj.visible).toBe(false);
    expect(obj.userData.jobHeld).toBeUndefined();
    expect(hold).toHaveBeenLastCalledWith(false);
    expect(hold).toHaveBeenCalledTimes(2);
    expect(obj.parent).toBe(scene);
    expect(disp).not.toHaveBeenCalled();
  });
  it('find returning null gives no actor and the job goes on; the spec { type: "adopt", find } works from a recipe, restored at the step exit', () => {
    const obj = wanderer();
    const r0 = clone(TEST_RECIPES.listen);
    const find = vi.fn((k) => (k.session ? obj : null));
    r0.steps[1].actors = [{ type: 'adopt', who: 'guest', find: 0 }];
    const rr = { ...r0, steps: r0.steps.map((s, i) => (i === 1 ? { ...s, actors: [{ type: 'adopt', who: 'guest', find }, { type: 'adopt', who: 'none', find: () => null }] } : s)) };
    const r = rig(rr);
    toMiddle(r);
    expect(find).toHaveBeenCalled();
    expect(obj.userData.jobHeld).toBe(true);
    r.at(14, 0, 0); r.frame();
    expect(r.job.run.index).toBe(2);
    expect(obj.userData.jobHeld).toBeUndefined();
    expect(obj.position.toArray()).toEqual([4, 1, 2]);
    expect(obj.parent).toBe(scene);
    r.job.dispose();
  });
});

describe('item 12: seeded recipes', () => {
  const seeded = () => {
    const base = clone(TEST_RECIPES.listen);
    return { ...base, resolve(seed) { const s = clone(base); if (seed % 2) s.steps[0].where.x += 1; s.seedSeen = seed; return s; } };
  };
  it('live.js plays the resolved recipe with the shared job seed (same on both devices), validated after resolving', () => {
    const a = rig(seeded(), { roomSeed: 5 });
    const b = rig(seeded(), { roomSeed: 5 });
    expect(a.job.recipe.seedSeen).toBeTypeOf('number');
    expect(a.job.recipe.seedSeen).toBe(b.job.recipe.seedSeen);
    expect(a.job.recipe.steps[0].where.x).toBe(b.job.recipe.steps[0].where.x);
    const c = rig(seeded(), { roomSeed: 6 });
    expect(c.job.recipe.seedSeen).not.toBe(a.job.recipe.seedSeen);
  });
  it('a resolved recipe that is not good is refused (nothing built); a throwing resolve is noted', () => {
    const bad = { ...clone(TEST_RECIPES.listen), resolve: () => ({ ...clone(TEST_RECIPES.listen), steps: [] }) };
    const note = vi.fn();
    const before = scene.children.length;
    const r1 = rig(bad, { note });
    expect(r1.job).toBeNull();
    expect(note).toHaveBeenCalled();
    const boom = { ...clone(TEST_RECIPES.listen), resolve() { throw new Error('nope'); } };
    const r2 = rig(boom, { note });
    expect(r2.job).toBeNull();
    expect(scene.children.length).toBe(before);
  });
  it('a recipe with no resolve is used as it is', () => {
    const r = rig(TEST_RECIPES.listen);
    expect(r.job.recipe).toBe(TEST_RECIPES.listen);
  });
});

describe('a walk picked up again is dealt the saved job (finished or not), never a second one', () => {
  it('planJob with resumeId returns that recipe of the place whatever the walk count says; an unknown id or a need not met deals the usual pick', () => {
    for (const place of Object.keys(RECIPES_BY_PLACE)) {
      for (const rcp of RECIPES_BY_PLACE[place]) {
        for (const visits of [0, 1, 2, 3, 7]) expect(planJob(place, { visits, resumeId: rcp.id, search: '' })?.id, `${rcp.id} at ${visits}`).toBe(rcp.id);
      }
    }
    expect(planJob('docks', { visits: 1, resumeId: 'nope', search: '' }).id).toBe(planJob('docks', { visits: 1, search: '' }).id);
    expect(planJob('docks', { visits: 1, resumeId: 'reef-anything', search: '' }).place).toBe('docks');
  });
});

describe('item 13: ?jobdev', () => {
  it('deals the named test recipe in any place, only together with ?jobs=1; never touches RECIPES_BY_PLACE', () => {
    expect(planJob('docks', { search: '?jobs=1&jobdev=test-carry' })).toBe(TEST_RECIPES.carry);
    expect(planJob('woods', { search: '?jobs=1&jobdev=test-ball' })).toBe(TEST_RECIPE);
    // (a place with real recipes deals one of its own when the dev switch gives nothing, so the "no dev recipe" checks read devRecipe itself)
    expect(devRecipe('?jobdev=test-carry')).toBeNull();
    expect(devRecipe('?jobs=1&jobdev=nope')).toBeNull();
    expect(devRecipe('?jobs=1')).toBeNull();
    expect(devRecipe(undefined)).toBeNull();
    expect(planJob('nowhere', { search: '?jobs=1' })).toBeNull(); // a place with no recipes
    expect(Object.keys(RECIPES_BY_PLACE).sort()).toEqual(['crystal', 'docks', 'farm', 'gorge', 'greenhouse', 'house', 'jungle', 'lighthouse', 'market', 'moon', 'moor', 'park', 'pines', 'reef', 'river', 'roofs', 'seaside', 'snowville', 'treehouse', 'woods']); // the dev switch never adds to the lists
    expect(validateJob(planJob('nowhere', { search: '?jobs=1&jobdev=test-search' }))).toEqual([]);
  });
});

describe('follow-up: seeds, resolve contract, devRecipe, dispose safety', () => {
  it('solo seeds vary with the walk count; a room seed is the same on two devices and ignores visits', () => {
    const r = { id: 'docks-x' };
    expect(jobSeed(r, undefined, 3)).not.toBe(jobSeed(r, undefined, 4));
    expect(jobSeed(r, undefined, 3)).toBe(jobSeed(r, undefined, 3));
    expect(jobSeed(r, 77, 3)).toBe(jobSeed(r, 77, 9));
    expect(jobSeed(r, 77)).not.toBe(jobSeed(r, 78));
  });
  it('planJob carries the walk count on a seeded recipe solo, and a solo job is resolved with it', () => {
    const base = clone(TEST_RECIPES.listen);
    const seen = [];
    const recipe = { ...base, resolve(sd) { seen.push(sd); return clone(base); } };
    rig({ ...recipe, visits: 3 }); rig({ ...recipe, visits: 4 });
    expect(seen[0]).not.toBe(seen[1]);
  });
  it('resolve must keep the id and place; a finished saved job is not resolved at all', () => {
    const note = vi.fn();
    const renamed = { ...clone(TEST_RECIPES.listen), resolve: () => ({ ...clone(TEST_RECIPES.listen), id: 'test-other' }) };
    expect(rig(renamed, { note }).job).toBeNull();
    expect(note).toHaveBeenCalled();
    const moved = { ...clone(TEST_RECIPES.listen), resolve: () => ({ ...clone(TEST_RECIPES.listen), place: 'elsewhere' }) };
    expect(rig(moved, { note: vi.fn() }).job).toBeNull();
    const resolve = vi.fn(() => { throw new Error('must not run'); });
    const done = rig({ ...clone(TEST_RECIPES.listen), resolve }, { saved: { id: 'test-listen', done: true } });
    expect(resolve).not.toHaveBeenCalled();
    expect(done.job.done).toBe(true);
  });
  it('jobdev=constructor (an Object.prototype name) gives no job', () => {
    for (const n of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(devRecipe(`?jobs=1&jobdev=${n}`)).toBeNull();
  });
  it('an adopted object is restored when the job is left mid-step, even if another actor throws on dispose', () => {
    const obj = new THREE.Group(); obj.position.set(4, 1, 2); obj.visible = false; scene.add(obj);
    const hold = vi.fn();
    registerActor('bad-dispose', () => ({ group: new THREE.Group(), update() {}, dispose() { throw new Error('bad'); } }));
    const r0 = clone(TEST_RECIPES.listen);
    const rr = { ...r0, steps: r0.steps.map((s, i) => (i === 1 ? { ...s, actors: [{ type: 'bad-dispose', who: 'b' }, { type: 'adopt', who: 'a', find: () => obj, hold }] } : s)) };
    const r = rig(rr);
    r.expectJobErrors(); // (broken on purpose)
    toMiddle(r);
    expect(obj.userData.jobHeld).toBe(true);
    r.job.dispose();
    expect(obj.userData.jobHeld).toBeUndefined();
    expect(obj.position.toArray()).toEqual([4, 1, 2]);
    expect(obj.visible).toBe(false);
    expect(hold).toHaveBeenLastCalledWith(false);
    expect(r.note).toHaveBeenCalled();
  });
  it('checkRecipeHooks checks every resolved variant for the seeds given (default 1, 2, 3)', () => {
    const base = clone(TEST_RECIPES.listen);
    const recipe = { ...base, resolve(sd) { const s = clone(base); if (sd === 3) s.steps[0].fx = ['typo-fx']; return s; } };
    expect(checkRecipeHooks(recipe)).toEqual([expect.stringContaining('typo-fx')]);
    expect(checkRecipeHooks(recipe, [1, 2])).toEqual([]);
  });
});
