// One job at a time (src/jobs/notice.js; review focus 1): noticing a second trouble while a job runs does nothing, finishing frees her, a room offers one job.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { startNoticed, jobBusy, claimOwn, releaseOwn, createJobSet } from '../src/jobs/notice.js';
import { planJobs } from '../src/jobs/index.js';
import { registerPlace, unregisterPlace } from '../src/jobs/places/registry.js';

const fakeJob = (id, over = {}) => ({ id, active: true, done: false, over: false, recipe: { id, steps: [{ where: { x: 0, z: 0, r: 1 } }] }, update() {}, afterCamera() {}, dispose() { this.disposed = true; }, snapshot: () => ({ id }), ...over });

describe('startNoticed: the one-at-a-time gate', () => {
  it('returns false while a job is active and leaves the run unchanged', () => {
    const running = fakeJob('docks-key');
    const session = { job: running };
    let started = 0;
    const deps = { start: () => { started++; return fakeJob('docks-kitten'); }, adopt: () => { throw new Error('must not adopt'); } };
    expect(startNoticed(session, { id: 'docks-kitten' }, deps)).toBe(false);
    expect(started).toBe(0);
    expect(session.job).toBe(running);
    expect(running.active).toBe(true);
  });
  it('after the job finishes the next one may start', () => {
    const session = { job: fakeJob('docks-key') };
    session.job.active = false;
    const got = [];
    expect(startNoticed(session, { id: 'docks-kitten' }, { start: () => fakeJob('docks-kitten'), adopt: (j) => got.push(j.id) })).toBe(true);
    expect(got).toEqual(['docks-kitten']);
  });
  it('is false when the job would not build', () => {
    expect(startNoticed({ job: null }, { id: 'x-y' }, { start: () => null })).toBe(false);
    expect(startNoticed({ job: null }, { id: 'x-y' }, {})).toBe(false);
  });
  it('a job that runs from its own code takes the same gate', () => {
    const set = createJobSet({ session: {}, scene: null }, [], () => null, null, () => ({ update: () => 'idle', dispose() {} }));
    const session = { job: set };
    expect(claimOwn(session, 'farm-goat')).toBe(true);
    expect(jobBusy(session)).toBe(true);
    expect(claimOwn(session, 'farm-cow')).toBe(false);
    expect(startNoticed(session, { id: 'docks-key' }, { start: () => fakeJob('docks-key') })).toBe(false);
    releaseOwn(session, 'farm-goat');
    expect(jobBusy(session)).toBe(false);
    expect(claimOwn(session, 'farm-cow')).toBe(true);
    expect(claimOwn({}, 'x-y')).toBe(true); // no set on the walk: nothing to ask
  });
});

describe('the set on a walk', () => {
  const recipe = (id, x) => ({ id, place: 'docks', steps: [{ where: { x, z: 0, r: 2 }, handoff: { at: { x, z: 0 }, sound: 'mew' } }] });
  const cue = (log) => (r, anchor) => ({ update: (dt, cat) => (Math.hypot(cat.x - anchor.x, cat.z - anchor.z) < 6 ? 'noticed' : 'idle'), dispose() { log.push(`dispose ${r.id}`); } });
  it('starts the one she walks up to, and no second while it runs; finishing frees her to notice another', () => {
    const log = [];
    const jobs = {};
    const ctx = { session: {}, scene: null };
    const set = createJobSet(ctx, [recipe('docks-key', 0), recipe('docks-kitten', 40)], (r) => (jobs[r.id] = fakeJob(r.id)), null, cue(log));
    ctx.session.job = set;
    expect(set.troubles).toEqual(['docks-key', 'docks-kitten']);
    expect(set.active).toBe(false);
    set.update(0.1, 1, { x: 100, z: 100 }, null, ctx.session);
    expect(set.active).toBe(false);
    set.update(0.1, 2, { x: 1, z: 0 }, null, ctx.session);
    expect(set.active).toBe(true);
    expect(set.recipe.id).toBe('docks-key');
    expect(set.troubles).toEqual([]); // the other troubles are scenery while a job runs
    set.update(0.1, 3, { x: 40, z: 0 }, null, ctx.session);
    expect(set.recipe.id).toBe('docks-key');
    jobs['docks-key'].active = false; jobs['docks-key'].done = true; jobs['docks-key'].over = true;
    set.update(0.1, 4, { x: 40, z: 0 }, null, ctx.session);
    expect(jobs['docks-key'].disposed).toBe(true);
    expect(set.active).toBe(false);
    expect(set.done).toBe(true);
    expect(set.snapshot()).toEqual({ id: 'docks-key', done: true });
    expect(set.troubles).toEqual(['docks-kitten']); // the one done stays quiet
    set.update(0.1, 5, { x: 41, z: 0 }, null, ctx.session);
    expect(set.recipe.id).toBe('docks-kitten');
    set.dispose();
  });
  it('a saved job in progress picks up at once; a saved finished one stays quiet', () => {
    const started = [];
    const mk = (resume) => createJobSet({ session: {}, scene: null }, [recipe('docks-key', 0), recipe('docks-kitten', 40)], (r, saved) => { started.push([r.id, saved?.id]); return fakeJob(r.id); }, resume, cue([]));
    const a = mk({ id: 'docks-kitten', step: 1 });
    expect(started).toEqual([['docks-kitten', 'docks-kitten']]);
    expect(a.active).toBe(true);
    const b = mk({ id: 'docks-key', done: true });
    expect(b.troubles).toEqual(['docks-kitten']);
    expect(b.done).toBe(true);
  });
  it('a job that fails to build or crashes is not started again at once', () => {
    let tries = 0;
    const j = fakeJob('docks-key');
    const set = createJobSet({ session: {}, scene: null }, [recipe('docks-key', 0)], () => { tries++; return j; }, null, cue([]));
    set.update(0.1, 1, { x: 0, z: 0 }, null, {});
    j.active = false; // live.js crash(): disposed, not done
    set.update(0.1, 2, { x: 0, z: 0 }, null, {});
    set.update(0.1, 3, { x: 0, z: 0 }, null, {});
    expect(tries).toBe(1);
    expect(set.active).toBe(false);
  });
  it('disposing the set frees the cues and the running job', () => {
    const log = [];
    const j = fakeJob('docks-key');
    const set = createJobSet({ session: {}, scene: null }, [recipe('docks-key', 0), recipe('docks-kitten', 40)], () => j, null, cue(log));
    set.dispose();
    expect(log.sort()).toEqual(['dispose docks-key', 'dispose docks-kitten']);
  });
});

describe('planJobs: what a walk may notice', () => {
  const R = (id, extra = {}) => ({ id, place: 'zzcast', steps: [], ...extra });
  it('is the whole place solo, only the room seed\'s pick in a room', () => {
    registerPlace('zzcast', [R('zzcast-a'), R('zzcast-b'), R('zzcast-c', { needs: ['grow'] })]);
    try {
      expect(planJobs('zzcast', { search: '', can: () => true }).map((r) => r.id)).toEqual(['zzcast-a', 'zzcast-b', 'zzcast-c']);
      expect(planJobs('zzcast', { search: '', can: (n) => n !== 'grow' }).map((r) => r.id)).toEqual(['zzcast-a', 'zzcast-b']);
      const one = (seed) => planJobs('zzcast', { search: '', roomSeed: seed, can: () => true });
      for (const seed of [1, 77, 4242]) { expect(one(seed)).toHaveLength(1); expect(one(seed)[0].id).toBe(one(seed)[0].id); }
      for (const seed of [1, 77, 4242]) expect(planJobs('zzcast', { search: '', roomSeed: seed, visits: 9, last: 'zzcast-a' })[0].id).toBe(one(seed)[0].id); // the same row on every device, whatever its own walks
      expect(planJobs('nowhere', { search: '' })).toBeNull();
    } finally { unregisterPlace('zzcast'); }
  });
});
