import { describe, it, expect, afterEach } from 'vitest';
import { jobsOn, setJobsForced, JOB_PLACES, jobsApply, storyDone } from '../src/jobs/jobflag.js';

afterEach(() => setJobsForced(null));
const base = { areaId: 'docks', isDen: false, lesson: null, roomCaps: false, roomSeed: undefined };

describe('the jobs flag', () => {
  it('is on by default (no address bar) and a test can force it', () => {
    expect(jobsOn()).toBe(true);
    setJobsForced(false); expect(jobsOn()).toBe(false);
    setJobsForced(true); expect(jobsOn()).toBe(true);
    setJobsForced(null); expect(jobsOn()).toBe(true);
  });
  it('reads ?jobs= at call time', () => {
    const saved = globalThis.location;
    try {
      globalThis.location = { search: '?jobs=1' }; expect(jobsOn()).toBe(true);
      globalThis.location = { search: '?jobs=0' }; expect(jobsOn()).toBe(false);
      globalThis.location = { search: '' }; expect(jobsOn()).toBe(true);
    } finally { if (saved === undefined) delete globalThis.location; else globalThis.location = saved; }
  });
});

describe('jobsApply: when a walk gets a job', () => {
  it('names the pilot places', () => { expect(JOB_PLACES).toEqual(['docks', 'reef', 'woods', 'park', 'neighborhood', 'farm', 'market', 'fair', 'roofs', 'seaside', 'house', 'lighthouse', 'treehouse', 'greenhouse', 'jungle', 'crystal', 'moon', 'snowville', 'moor', 'river', 'pines', 'gorge', 'venice', 'savanna', 'granite']); });
  it('flag off: never', () => { setJobsForced(false); expect(jobsApply(base)).toBe(false); });
  describe('flag on', () => {
    it('a pilot place applies; others do not', () => {
      setJobsForced(true);
      expect(jobsApply(base)).toBe(true);
      expect(jobsApply({ ...base, areaId: 'woods' })).toBe(true);
      expect(jobsApply({ ...base, areaId: 'nowhere' })).toBe(false);
    });
    it('never in the den', () => { setJobsForced(true); expect(jobsApply({ ...base, isDen: true })).toBe(false); });
    it('not while a guided lesson runs; yes once it is finished', () => {
      setJobsForced(true);
      expect(jobsApply({ ...base, lesson: { finished: false } })).toBe(false);
      expect(jobsApply({ ...base, lesson: { finished: true } })).toBe(true);
    });
    it('the Reef only from story step 7', () => {
      setJobsForced(true);
      expect(jobsApply({ ...base, areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 6 } }) })).toBe(false);
      expect(jobsApply({ ...base, areaId: 'reef', storyDone: storyDone('reef', { reef: { step: 7 } }) })).toBe(true);
    });
    it('a room only when every member advertises the capability', () => {
      setJobsForced(true);
      expect(jobsApply({ ...base, roomSeed: 5, roomCaps: false })).toBe(false);
      expect(jobsApply({ ...base, roomSeed: 5 })).toBe(false);
      expect(jobsApply({ ...base, roomSeed: 5, roomCaps: true })).toBe(true);
      expect(jobsApply({ ...base, roomSeed: 0, roomCaps: true })).toBe(true);
    });
  });
});
