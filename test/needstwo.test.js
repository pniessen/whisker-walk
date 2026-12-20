import './helpers/jobtools.js';
// "Needs two" moments in place jobs (?needstwo=1): the rule, the real places, the live job in couch and room shapes, and that a solo walk is untouched.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { makeDom, makeRig } from './helpers/joblive.js';

stubCanvasDocument();
const { MOMENTS, TWO_GIVE_UP, createTwoRule } = await import('../src/jobs/needstwo.js');
const { needsTwoOn, needsTwoField, needsTwoAgreed, setNeedsTwoForced } = await import('../src/jobs/needstwoflag.js');
const { loadTwo, loadPlace, jobTwoKit, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { startJob } = await import('../src/jobs/live.js');
const { createJobSet } = await import('../src/jobs/notice.js');
const { isWalkableAt } = await import('../src/player.js');
const places = { farm: await import('../src/world/farm.js'), docks: await import('../src/world/docks.js'), park: await import('../src/world/park.js') };
// Terraces (slice 3): its stone-door moment, its recipes and its stage
const { loadTerracesStages } = await import('../src/world/terracesstages.js');
await loadTerracesStages();
places.terraces = await import('../src/world/terraces.js');
// Venice (S4): its two-cat moments, its recipes and its stage (the place is built only after its stage loads)
const { loadVeniceStages } = await import('../src/world/venicestages.js');
await loadVeniceStages();
places.venice = await import('../src/world/venice.js');
await loadTwo();
await loadPlace('venice');
await loadPlace('terraces');

const recipeOf = (id) => { const r = RECIPES_BY_PLACE[id.split('-')[0]].find((x) => x.id === id); return typeof r.resolve === 'function' ? r.resolve(1) : r; };
const at = (p) => ({ x: p.x, y: 0, z: p.z });
const [A, B] = [0, 1];

describe('the rule', () => {
  const m = MOMENTS['farm-kitten'];
  const run = (cats, secs = 2) => { const rule = createTwoRule(m); let r; for (let i = 0; i < secs * 10; i++) r = rule.step(0.1, cats); return r; };
  it('wants two DIFFERENT cats, one on each mark, and does not care which', () => {
    const [a, b] = m.marks.map(at);
    expect(run([a, b]).done).toBe(true);
    expect(run([b, a]).done).toBe(true);
    expect(run([a, a])).toMatchObject({ done: false, taken: [true, false] });
    expect(run([a]).done).toBe(false);
  });
  it('a cat up high is not on a mark; the hold must be unbroken', () => {
    const [a, b] = m.marks.map(at);
    expect(run([{ ...a, y: 3 }, b]).done).toBe(false);
    const rule = createTwoRule(m);
    rule.step(0.6, [a, b]); rule.step(0.1, [a]);
    expect(rule.step(0.6, [a, b]).done).toBe(false);
  });
  it('gives up in the end', () => { expect(run([], TWO_GIVE_UP + 1).gaveUp).toBe(true); });
  it('answers, step for step, as the plain rule does over a few hundred steps of cats coming and going', () => {
    const rule = createTwoRule(m);
    const spots = [...m.marks.map(at), { ...at(m.marks[A]), y: 3 }, { x: 0, y: 0, z: 0 }];
    let n = 7, held = 0, waited = 0, cats = [], kept = rule.step(0, []).taken, solved = 0;
    const roll = (k) => { n = (n * 48271) % 2147483647; return n % k; };
    for (let step = 0; step < 600; step++) {
      if (step % 15 === 0) cats = Array.from({ length: roll(4) }, () => spots[roll(spots.length)]);
      const on = (c, p) => Math.hypot(c.x - p.x, c.z - p.z) <= 0.9 && c.y <= 1; // the rule as it was first written
      const who = m.marks.map((p) => cats.map((c, i) => (on(c, p) ? i : -1)).filter((i) => i >= 0));
      held = who[0].some((i) => who[1].some((j) => i !== j)) ? held + 0.2 : 0;
      waited += 0.2;
      const before = kept, was = [...before];
      const r = rule.step(0.2, cats);
      expect(r, `step ${step}`).toEqual({ taken: who.map((w) => w.length > 0), done: held >= m.hold, gaveUp: waited >= TWO_GIVE_UP });
      expect(before, 'a kept answer is never changed under the keeper').toEqual(was);
      if (r.taken[0] === was[0] && r.taken[1] === was[1]) expect(r.taken).toBe(before);
      kept = r.taken;
      if (r.done) solved += 1;
    }
    expect(solved).toBeGreaterThan(0);
    expect(waited).toBeGreaterThan(TWO_GIVE_UP);
  });
});

describe('the three places', () => {
  it('are one job in each of five places (Docks, Farm, Park, Venice, Terraces), never at the first step, with the marks within couch reach (under the 8 m follow)', () => {
    const ids = Object.keys(MOMENTS);
    expect(new Set(ids.map((i) => i.split('-')[0])).size).toBe(5);
    for (const id of ids) {
      const m = MOMENTS[id];
      expect(m.step).toBeGreaterThan(0);
      expect(m.step).toBeLessThan(recipeOf(id).steps.length);
      expect(Math.hypot(m.marks[A].x - m.marks[B].x, m.marks[A].z - m.marks[B].z)).toBeLessThan(7);
    }
  });
  for (const [id, m] of Object.entries(MOMENTS)) {
    it(`${id}: both marks are on open ground a cat can walk to from the spawn`, () => {
      const area = places[id.split('-')[0]].build(new THREE.Scene());
      const flood = floodFrom(area, area.spawn, (x, z) => isWalkableAt(area, x, z));
      for (const p of m.marks) {
        expect(isWalkableAt(area, p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
        expect(flood.reachesWithin(p.x, p.z, 0.6)).toBe(true);
      }
    });
  }
});

describe('the flag', () => {
  afterEach(() => setNeedsTwoForced(null));
  it('is off by default and adds nothing to the room profile', () => {
    expect(needsTwoOn()).toBe(false);
    expect(needsTwoField()).toEqual({});
    expect(needsTwoAgreed([{ playerId: 'me' }], 'me')).toBe(false);
  });
  it('in a room every other member must show it', () => {
    setNeedsTwoForced(true);
    expect(needsTwoField()).toEqual({ needsTwo: 1 });
    expect(needsTwoAgreed([{ playerId: 'me' }, { playerId: 'pal', needsTwo: 1 }], 'me')).toBe(true);
    expect(needsTwoAgreed([{ playerId: 'pal' }], 'me')).toBe(false);
  });
});

describe('in a live job', () => {
  let dom, rig;
  beforeEach(() => { dom = makeDom(); });
  afterEach(() => { rig?.job.dispose(); rig = null; dom.restore(); });

  const friendAt = (p) => ({ playerId: 'local:2', group: { visible: true, position: new THREE.Vector3(p.x, 0, p.z) } });
  // A job resumed at the moment's step, with or without a friend already in the walk.
  function walk(id, { friend = true, ...extra } = {}) {
    const m = MOMENTS[id];
    const sent = [];
    const recipe = recipeOf(id);
    const scene = new THREE.Scene();
    rig = makeRig((ctx) => {
      if (friend) ctx.session.remotes.list.push(friendAt({ x: 40, z: 40 }));
      return startJob(ctx);
    }, { dom, recipe: { ...recipe, resolve: undefined }, scene, saved: { id, index: m.step, state: {} }, ...extra });
    rig.at(30, 0, 30);
    rig.session.net = extra.room ? { sendEvent: (e) => sent.push(e) } : undefined;
    rig.sent = sent; rig.m = m; rig.pal = rig.session.remotes.list[0]?.group.position;
    rig.frame();
    return rig;
  }
  const stand = (me, pal) => { rig.at(rig.m.marks[me].x, 0, rig.m.marks[me].z); rig.pal.set(rig.m.marks[pal].x, 0, rig.m.marks[pal].z); };

  const waiting = () => rig.scene.children.some((o) => o.isGroup && o.children.length > 15); // a paw mark: pad, three toes and the ring
  for (const id of Object.keys(MOMENTS)) {
    for (const [me, pal] of [[A, B], [B, A]]) {
      it(`${id}: the step waits for both cats (cat one on mark ${me}, cat two on mark ${pal}), with no words`, () => {
        walk(id);
        rig.at(rig.m.marks[me].x, 0, rig.m.marks[me].z);
        rig.frames(30);
        expect(waiting()).toBe(true);
        expect(rig.job.run.index).toBe(rig.m.step);
        stand(me, pal);
        rig.frames(30);
        expect(waiting()).toBe(false);
        expect(rig.hudCalls()).toBe(0);
      });
    }
  }

  it('a solo walk shows none of it', () => {
    walk('farm-kitten', { friend: false });
    expect(waiting()).toBe(false);
  });
  it('a friend who leaves lets the job go on; so does waiting too long', () => {
    walk('farm-kitten');
    rig.session.remotes.list.length = 0; rig.frames(20);
    expect(waiting()).toBe(false);
    rig.job.dispose();
    walk('farm-kitten');
    rig.frames(TWO_GIVE_UP + 3, 1);
    expect(waiting()).toBe(false);
  });
  it('couch play sends nothing; a room asks for help, then says it is done', () => {
    walk('docks-kitten', { room: false });
    expect(rig.sent).toEqual([]);
    rig.job.dispose();
    const sent = [];
    rig = makeRig((ctx) => { ctx.session.net = { sendEvent: (e) => sent.push(e) }; ctx.session.playerId = 'me'; ctx.session.remotes.list.push(friendAt({ x: 40, z: 40 })); return startJob(ctx); },
      { dom, recipe: recipeOf('docks-kitten'), scene: new THREE.Scene(), saved: { id: 'docks-kitten', index: 3, state: {} }, twoRoom: () => true });
    rig.m = MOMENTS['docks-kitten']; rig.pal = rig.session.remotes.list[0].group.position; rig.at(30, 0, 30); rig.frame();
    expect(sent).toEqual([{ v: 1, id: 'me', type: 'job-two', job: 'docks-kitten', step: 3, done: false }]);
    stand(A, B); rig.frames(20);
    expect(sent[1]).toMatchObject({ type: 'job-two', done: true });
  });
  it('a room where someone does not show the moments has none', () => {
    rig = makeRig((ctx) => { ctx.session.net = { sendEvent: () => {} }; ctx.session.remotes.list.push(friendAt({ x: 40, z: 40 })); return startJob(ctx); },
      { dom, recipe: recipeOf('docks-kitten'), scene: new THREE.Scene(), saved: { id: 'docks-kitten', index: 3, state: {} }, twoRoom: () => false });
    rig.frame();
    expect(waiting()).toBe(false);
  });
  it('the friend\'s "done" ends it here, and "come and help" brings this job to that step', () => {
    walk('farm-kitten');
    rig.job.credit({ job: 'farm-kitten', step: 1, two: true }); rig.frames(20);
    expect(waiting()).toBe(false);
    expect(rig.job.run.index).toBe(1);
    rig.job.dispose();
    rig = makeRig((ctx) => { ctx.session.remotes.list.push(friendAt({ x: 40, z: 40 })); return startJob(ctx); },
      { dom, recipe: recipeOf('farm-kitten'), scene: new THREE.Scene() });
    rig.at(30, 0, 30); rig.frame();
    rig.job.credit({ job: 'farm-kitten', step: 1, two: false }); rig.frame();
    expect(rig.job.run.index).toBe(1);
    expect(waiting()).toBe(true);
  });
});

describe('a job set that has not noticed the job yet', () => {
  it('starts it at the asked step', () => {
    const started = vi.fn(() => ({ active: true, done: false, over: false, recipe: { id: 'farm-kitten' }, update() {}, dispose() {}, credit() {}, snapshot: () => null }));
    const set = createJobSet({ session: {} }, [{ id: 'farm-kitten' }], started, null, () => ({ update: () => 'idle', dispose() {} }));
    set.credit({ job: 'farm-kitten', step: 1 });
    expect(started).not.toHaveBeenCalled();
    set.credit({ job: 'farm-kitten', step: 1, two: false });
    expect(started).toHaveBeenCalledWith({ id: 'farm-kitten' }, { id: 'farm-kitten', index: 1, state: {} });
  });
});

it('the live chunk is there once asked for', () => { expect(typeof jobTwoKit().createTwoGate).toBe('function'); });
