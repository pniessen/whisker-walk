import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { jobsAgreed, jobsApply, setJobsForced, jobsCap, storyDone, storyField, STORY_DONE_STEP, JOB_PLACES } from '../src/jobs/jobflag.js';

describe('the shared story gate', () => {
  beforeEach(() => setJobsForced(true));
  afterEach(() => setJobsForced(null));
  const rows = Object.entries(STORY_DONE_STEP);
  const saveAt = (key, step) => ({ [key]: { step } });

  it('has the rows the later areas rely on', () => {
    expect(STORY_DONE_STEP).toEqual({ reef: 7, treehouse: 7, jungle: 7, moon: 8, crystal: 7, snowville: 7 });
  });
  for (const [area, step] of rows) {
    it(`${area}: below step ${step} no job, at it a job (when the place is a job place)`, () => {
      expect(storyDone(area, saveAt(area, step - 1))).toBe(false);
      expect(storyDone(area, saveAt(area, step))).toBe(true);
      expect(storyDone(area, saveAt(area, step + 1))).toBe(true);
      expect(storyDone(area, {})).toBe(false);
      expect(storyDone(area, undefined)).toBe(false);
      // jobsApply only deals it inside JOB_PLACES
      if (JOB_PLACES.includes(area)) {
        expect(jobsApply({ areaId: area, storyDone: storyDone(area, saveAt(area, step - 1)) })).toBe(false);
        expect(jobsApply({ areaId: area, storyDone: storyDone(area, saveAt(area, step)) })).toBe(true);
      } else expect(jobsApply({ areaId: area, storyDone: true })).toBe(false);
    });
  }
  it('an area without a row has a job whatever the save says', () => {
    expect(storyDone('farm', {})).toBe(true);
    expect(jobsApply({ areaId: 'farm', storyDone: storyDone('farm', {}) })).toBe(true);
  });
  it('in a room one member not done means no job for anyone; a member sending nothing means none', () => {
    const me = { playerId: 'me', jobs: jobsCap() };
    const peer = (x = {}) => ({ playerId: 'p', jobs: jobsCap(), ...x });
    expect(storyField({ reef: { step: 7 } })).toEqual({ sd: ['reef'] });
    const mine = storyField({ reef: { step: 7 }, treehouse: { step: 7 } });
    expect(mine).toEqual({ sd: ['reef', 'treehouse'] });
    expect(jobsAgreed([{ ...me, ...mine }, peer({ sd: ['reef'] })], 'me', false, 'reef')).toBe(true);
    expect(jobsAgreed([me, peer({ sd: ['treehouse'] })], 'me', false, 'reef'), 'friend has not told the Reef').toBe(false);
    expect(jobsAgreed([me, peer({ sd: ['reef'] }), peer({ sd: [] })], 'me', false, 'reef'), 'one of three').toBe(false);
    expect(jobsAgreed([me, peer()], 'me', false, 'reef'), 'an older build sends nothing').toBe(false);
    expect(jobsAgreed([me, peer({ sd: ['moon'] })], 'me', false, 'moon')).toBe(true);
    expect(jobsAgreed([me, peer()], 'me', false, 'farm'), 'ungated place').toBe(true);
    setJobsForced(false);
    expect(storyField({ reef: { step: 7 } })).toEqual({});
  });
});
