// createWalkJobs (src/game/walkjobs.js) with a stubbed jobs core: each place is its own chunk, fetched for the walk's own area.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const loaded = new Set();
const mocks = vi.hoisted(() => ({ loadPlace: vi.fn(), useJobTools: vi.fn(), planJobs: vi.fn(), jobCueMissing: vi.fn() }));
vi.mock('../src/jobs/index.js', async () => ({ loadPlace: mocks.loadPlace, useJobTools: mocks.useJobTools, planJobs: mocks.planJobs, jobCueMissing: mocks.jobCueMissing,runQuietly: (await import('../src/jobs/quiet.js')).runQuietly }));

const { createWalkJobs } = await import('../src/game/walkjobs.js');
const { setJobsForced } = await import('../src/jobs/jobflag.js');

const progression = { state: { reef: { step: 7 }, walks: {}, tutorial: { first: 'done' } } };
const make = () => createWalkJobs({ jobThree: {}, progression, pid: 'p', getPendingRoom: () => null, note: vi.fn() });
const pickIn = (wj, areaId) => wj.pick({ areaId, isDen: false, lesson: null, roomSeed: undefined, roster: [], state: { walks: {}, reef: { step: 7 } }, resume: null });

beforeEach(() => {
  loaded.clear();
  setJobsForced(true);
  mocks.loadPlace.mockReset().mockImplementation(async (id) => { loaded.add(id); return true; });
  mocks.planJobs.mockReset().mockImplementation((id) => (loaded.has(id) ? [{ id: `${id}-job` }] : null)); // (the walk now gets the place's set to notice: a list)
  mocks.jobCueMissing.mockReset().mockReturnValue(false);
});
afterEach(() => { setJobsForced(null); vi.useRealTimers(); });

describe('walkjobs.load, one place chunk per area', () => {
  it('two walks in different areas each load their own place; a repeat loads nothing', async () => {
    const wj = make();
    await wj.load('docks', false);
    expect(pickIn(wj, 'docks')?.[0].id).toBe('docks-job');
    expect(wj.load('docks', false)).toBeNull();
    await wj.load('woods', false);
    expect(mocks.loadPlace.mock.calls.map((c) => c[0])).toEqual(['docks', 'woods']);
    expect(mocks.useJobTools).toHaveBeenCalledTimes(1);
    expect(pickIn(wj, 'woods')?.[0].id).toBe('woods-job');
  });

  it('while the cue marks have not come, the next walk in the same place loads it again', async () => {
    mocks.jobCueMissing.mockReturnValue(true);
    const wj = make();
    await wj.load('docks', false);
    mocks.jobCueMissing.mockReturnValue(false); // they came this time
    await wj.load('docks', false);
    expect(mocks.loadPlace.mock.calls.map((c) => c[0])).toEqual(['docks', 'docks']);
    expect(wj.load('docks', false)).toBeNull();
  });

  it('a failed place import gives no job, and the walk proceeds', async () => {
    mocks.loadPlace.mockImplementation(async () => false);
    const wj = make();
    await expect(wj.load('docks', false)).resolves.toBeUndefined();
    expect(pickIn(wj, 'docks')).toBeNull();
    // a later walk tries the place again
    mocks.loadPlace.mockImplementation(async (id) => { loaded.add(id); return true; });
    await wj.load('docks', false);
    expect(pickIn(wj, 'docks')?.[0].id).toBe('docks-job');
  });

  it('a place that arrives after the 4 s bound gives no job that walk', async () => {
    vi.useFakeTimers();
    let arrive;
    mocks.loadPlace.mockImplementation((id) => new Promise((r) => { arrive = () => { loaded.add(id); r(true); }; }));
    const wj = make();
    let done = false;
    const w = wj.loadWithin('docks', false).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(3900);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await w;
    expect(done).toBe(true);
    expect(pickIn(wj, 'docks')).toBeNull();
    arrive();
  });

  it('loadWithin (the gate walk) loads the destination, and is null when nothing is to be fetched', async () => {
    const wj = make();
    await wj.loadWithin('reef', false);
    expect(mocks.loadPlace).toHaveBeenCalledWith('reef');
    expect(pickIn(wj, 'reef')?.[0].id).toBe('reef-job');
    expect(wj.loadWithin('reef', false)).toBeNull();
    expect(wj.loadWithin('nowhere', false)).toBeNull(); // not a jobs place
  });

  it('the gate path in walk.js starts the destination load in the moment and waits for it', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    const src = readSource('src/game/walk.js');
    expect(src).toMatch(/jobs\.loadWithin\(to, roomSeed !== undefined\)/);
    expect(src).toMatch(/jobsW \? jobsW\.then\(launch\) : launch\(\)/);
  });
});

describe('walkjobs.start gives the errand back', () => {
  const rig = async (job) => {
    const wj = make();
    await wj.load('farm', false);
    const mod = wj.mod;
    mod.startJob = () => job;
    return wj;
  };
  it('a job disposed without being done (a crash, roomCheck) gives the errand back once; a finished one does not', async () => {
    const life = { restoreErrand: vi.fn() };
    const job = { done: false, active: true, dispose: vi.fn() };
    const wj = await rig(job);
    expect(wj.start({ id: 'farm-kitten' }, {}, null, life)).toBe(job);
    expect(life.restoreErrand).not.toHaveBeenCalled();
    job.dispose(); job.dispose();
    expect(life.restoreErrand).toHaveBeenCalledTimes(1);
    expect(life.restoreErrand).toHaveBeenCalledWith({ midWalk: true });
    const life2 = { restoreErrand: vi.fn() };
    const done = { done: false, active: true, dispose: vi.fn() };
    const wj2 = await rig(done);
    wj2.start({ id: 'x' }, {}, null, life2);
    done.done = true;
    done.dispose();
    expect(life2.restoreErrand).not.toHaveBeenCalled();
  });
  it('a resumed walk whose job was already finished (the inert stand-in) gets the errand back at the start', async () => {
    const life = { restoreErrand: vi.fn() };
    const wj = await rig({ done: true, active: false, dispose() {} });
    wj.start({ id: 'farm-kitten' }, {}, { job: { id: 'farm-kitten', done: true } }, life);
    expect(life.restoreErrand).toHaveBeenCalledTimes(1);
  });
  it('the world is quieted just before a job is built and let go when it is disposed, for every job of the walk', async () => {
    const calls = [];
    const life = { jobQuiet: (on) => calls.push(on) };
    const jobs = [{ done: false, active: true, dispose: () => calls.push('end') }, { done: false, active: true, dispose: () => calls.push('end') }];
    const wj = await rig(null);
    let i = 0;
    wj.mod.startJob = () => { calls.push('start'); return jobs[i++]; };
    for (let k = 0; k < 2; k++) wj.start({ id: 'farm-kitten' }, {}, null, life).dispose();
    expect(calls).toEqual([true, 'start', 'end', false, true, 'start', 'end', false]);
  });
  it('a job that did not start, or was already finished, leaves nothing quiet', async () => {
    for (const job of [null, { done: true, active: false, dispose() {} }]) {
      const calls = [];
      const wj = await rig(job);
      wj.start({ id: 'farm-kitten' }, {}, null, { jobQuiet: (on) => calls.push(on) });
      expect(calls).toEqual([true, false]);
    }
  });
});
