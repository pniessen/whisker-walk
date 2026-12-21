// THE SWITCH-ON (job sets, Task B5; 2026-12-04): jobs and errands are on for everyone, ?jobs=0 turns them off in a browser, and every place has jobs enough to be worth switching on.
// (Not asserted here: that every recipe has a passing blind-test record. About five steps still fail after round 2; the owner chose to switch on before fixing them, docs/jobs-blindtest.md.)
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, afterEach } from 'vitest';
import { JOBS_DEFAULT_ON, jobsOn, jobsCap, setJobsForced, JOB_PLACES, DEV_JOB_PLACES, JOBS_KEY } from '../src/jobs/jobflag.js';
import { JOB_SET, jobsFor } from '../src/jobs/jobset.js';

const saved = globalThis.location;
const at = (search) => { globalThis.location = { search }; };
afterEach(() => { setJobsForced(null); if (saved === undefined) delete globalThis.location; else globalThis.location = saved; });

describe('the switch', () => {
  it('is on: with no address bar, and with nothing about jobs in it', () => {
    expect(JOBS_DEFAULT_ON).toBe(true);
    delete globalThis.location;
    expect(jobsOn()).toBe(true);
    for (const search of ['', '?perf', '?jobs=', '?jobs=yes']) { at(search); expect(jobsOn(), search).toBe(true); }
  });
  it('?jobs=0 turns it off, ?jobs=1 on, and a test\'s own word still wins', () => {
    at('?jobs=0');
    expect(jobsOn()).toBe(false);
    expect(jobsCap()).toBeNull(); // (such a device advertises nothing to a room)
    setJobsForced(true);
    expect(jobsOn()).toBe(true);
    setJobsForced(null);
    at('?jobs=1');
    expect(jobsOn()).toBe(true);
    expect(jobsCap()).toBe(JOBS_KEY);
    setJobsForced(false);
    expect(jobsOn()).toBe(false);
  });
});

describe('what it switches on', () => {
  it('every place: has at least three jobs in the registry', () => eachRow(JOB_PLACES, String, (place) => {
    expect(jobsFor(place).length).toBeGreaterThanOrEqual(3);
  }), 120000);
  it('the registry names all 25 places and no other', () => {
    expect(JOB_PLACES).toHaveLength(25);
    expect([...new Set(JOB_SET.map((r) => r.place))].sort()).toEqual([...JOB_PLACES, ...DEV_JOB_PLACES].sort());
  });
});
