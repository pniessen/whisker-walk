import './helpers/jobtools.js';
// Place jobs, seams S1: the defects that only showed when the pieces ran together in the real game.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';

const rec = { moverCats: [], kits: 0, kitDisposed: 0, kitUpdates: 0, kitArgs: [], personCalls: 0, trails: [] };
vi.mock('../src/jobs/cuesound.js', () => ({
  createCueSounds: () => ({ play() { return { stop() {}, setLoud() {} }; }, update() {}, dispose() {} }),
}));
vi.mock('../src/jobs/sparkle.js', () => ({
  JOB_SPARKLE_COLOR: 0xffd166,
  createSparkle: () => ({ show() {}, hide() {}, pulse() {}, update() {}, dispose() {} }),
}));
vi.mock('../src/jobs/movers.js', async (orig) => {
  const real = await orig();
  return { ...real, followMover: (spec) => { const m = real.followMover(spec); return { ...m, step: (st, cat, dt) => { rec.moverCats.push({ running: cat.running }); return m.step(st, cat, dt); } }; } };
});
const fakeActor = () => ({ group: new THREE.Group(), voice: 'call', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {}, update() {}, dispose() {} });
vi.mock('../src/jobs/actors.js', () => ({
  createCatActor: () => fakeActor(),
  createCritterActor: () => fakeActor(),
  // like the real one: resolve the people factory once, into the ctx
  createPersonActor: (ctx) => {
    rec.personCalls += 1;
    if (typeof ctx.people === 'function') ctx.people = ctx.people();
    if (!ctx.people) throw new Error('no people');
    return fakeActor();
  },
}));

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPES, TEST_RECIPE } = await import('../src/jobs/testrecipes.js');

let dom, scene;
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  Object.assign(rec, { moverCats: [], kits: 0, kitDisposed: 0, kitUpdates: 0, kitArgs: [], personCalls: 0 });
  registerEnding('test-ending', () => ({ update: () => false, dispose() {} }));
});
afterEach(() => dom.restore());

const rig = (recipe, extra = {}) => makeRig(startJob, { dom, recipe, scene, ...extra });
const toMiddle = (r) => { r.frame(); r.at(6, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); };

describe('item 2: running is judged against the cat\'s real pace', () => {
  const lastRunning = (r) => rec.moverCats.at(-1).running;
  it('full stick at the real pace is not running; the zoomies are; a faster pace (a quick breed) moves the line', () => {
    const r = rig(TEST_RECIPES.follow, { pace: 3.0 });
    toMiddle(r);
    r.player.inputActive = true;
    r.player.speed = 3.0; r.frame();
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 3.4; r.frame(); // 1.13 times the pace: still a walk
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 3.6; r.frame();
    expect(lastRunning(r)).toBe(true);
    r.player.speed = 3.0; r.player.zooming = true; r.frame();
    expect(lastRunning(r)).toBe(true);
    r.player.zooming = false; r.player.inputActive = false; r.player.speed = 4; r.frame(); // coasting with no input
    expect(lastRunning(r)).toBe(false);
    r.player.inputActive = true; r.player.stalking = true; r.frame(); // creeping is never running
    expect(lastRunning(r)).toBe(false);
  });
  it('a slow breed at full stick (2.4 m/s of 2.4) is not running, though a fixed 3.0 line would not have shown it either way', () => {
    const r = rig(TEST_RECIPES.follow, { pace: 2.4 });
    toMiddle(r);
    r.player.inputActive = true; r.player.speed = 2.4; r.frame();
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 2.9; r.frame(); // a run for her
    expect(lastRunning(r)).toBe(true);
  });
});

describe('item 3: one people kit per job', () => {
  const fakeKit = () => ({ update: () => { rec.kitUpdates += 1; }, dispose: () => { rec.kitDisposed += 1; }, people: [] });
  const people = vi.fn((opts) => { rec.kits += 1; rec.kitArgs.push(opts); return fakeKit(); });
  const withPeople = () => {
    const r = JSON.parse(JSON.stringify(TEST_RECIPES.listen));
    r.steps[1].actors = [{ type: 'person', who: 'a', at: { x: 1, z: 1 } }, { type: 'person', who: 'b', at: { x: 2, z: 2 } }];
    r.steps[2].actors = [{ type: 'person', who: 'c', at: { x: 3, z: 3 } }];
    return r;
  };
  beforeEach(() => people.mockClear());

  it('two person actors, a later step and an ending share one kit, built with the camera and reduced motion; dispose frees it', () => {
    const camera = new THREE.PerspectiveCamera();
    let ended = null;
    registerEnding('test-ending', (c) => { ended = c; c.actorCtx.people && (typeof c.actorCtx.people === 'function' ? (c.actorCtx.people = c.actorCtx.people()) : 0); return { update: () => false, dispose() {} }; });
    const r = rig(withPeople(), { people, camera, reducedMotion: true });
    toMiddle(r);
    expect(rec.personCalls).toBe(2);
    expect(people).toHaveBeenCalledTimes(1);
    expect(people).toHaveBeenCalledWith({ camera, reducedMotion: true });
    r.at(14, 0, 0); r.frame(); // the next step has a person too
    expect(rec.personCalls).toBe(3);
    r.at(30, 0, 0); r.frame(); // done: the ending starts
    expect(r.job.done).toBe(true);
    expect(ended.actorCtx).toBeTruthy();
    expect(people).toHaveBeenCalledTimes(1);
    expect(rec.kits).toBe(1);
    expect(rec.kitDisposed).toBe(0);
    r.job.dispose();
    expect(rec.kitDisposed).toBe(1);
    r.job.dispose();
    expect(rec.kitDisposed).toBe(1);
  });

  it('the kit\'s LOD is updated every frame, and a job with no people never builds one', () => {
    const camera = new THREE.PerspectiveCamera();
    const r = rig(withPeople(), { people, camera });
    toMiddle(r);
    const before = rec.kitUpdates;
    r.frames(3);
    expect(rec.kitUpdates).toBe(before + 3);
    const q = rig(TEST_RECIPES.listen, { people, camera });
    people.mockClear(); toMiddle(q); q.job.dispose();
    expect(people).not.toHaveBeenCalled();
    r.job.dispose();
  });
});

describe('item 9: the tests draw with the same three.js members as the real walk', () => {
  it('the helper reads JOB_THREE from walk.js, and every THREE.<Member> in src/jobs/ is in it', async () => {
    const { jobThreeMembers } = await import('./helpers/jobtools.js');
    const { readdirSync, readFileSync } = await import('node:fs');
    const members = new Set(jobThreeMembers());
    expect(members.size).toBeGreaterThan(8);
    expect(members.has('Group')).toBe(true);
    const dir = new URL('../src/jobs/', import.meta.url);
    const used = new Map();
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
      const src = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      expect(src, `${f} must not import three itself`).not.toMatch(/from\s+['"]three['"]/);
      for (const m of src.matchAll(/\bTHREE\.(\w+)/g)) if (!members.has(m[1])) used.set(`${f}: ${m[1]}`, true);
    }
    expect([...used.keys()]).toEqual([]);
  });
});
