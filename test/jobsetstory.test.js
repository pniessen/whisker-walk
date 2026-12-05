// Story first (review focus 2): while a chapter waits in a place, its jobs are quiet and the card names the chapter, never a job beside it.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { availableJobs, cardLine, jobsFor, storyWaiting } from '../src/jobs/jobset.js';
import { STORY_DONE_STEP, storyDone, jobsAgreed, setJobsForced, JOB_PLACES, JOBS_KEY } from '../src/jobs/jobflag.js';

const at = (place, step) => ({ [place]: { step } });

describe('availableJobs', () => {
  it('is [] in every story place while its chapter waits, and the whole set once it is told', () => {
    for (const [place, done] of Object.entries(STORY_DONE_STEP)) {
      for (let step = 0; step < done; step++) {
        expect(availableJobs(place, at(place, step)), `${place} step ${step}`).toEqual([]);
        expect(cardLine(place, at(place, step), { name: 'Pickles', seed: 3 }).kind, `${place} step ${step}`).toBe('chapter');
      }
      expect(availableJobs(place, at(place, done)).length, place).toBe(jobsFor(place).length);
      expect(cardLine(place, at(place, done), { name: 'Pickles', seed: 3 }).kind, place).toBe('job');
    }
    expect(availableJobs('reef', {})).toEqual([]); // a save with no reef at all: the story comes first
  });
  it('every job is available every day in a place with no story', () => {
    for (const p of JOB_PLACES.filter((x) => !(x in STORY_DONE_STEP))) expect(availableJobs(p, {}).map((r) => r.id), p).toEqual(jobsFor(p).map((r) => r.id));
  });
  it('is [] for a place that is not a job place, and honours a storyDone override and a filter', () => {
    expect(availableJobs('den', {})).toEqual([]);
    expect(availableJobs('reef', {}, { storyDone: true }).length).toBe(jobsFor('reef').length);
    expect(availableJobs('docks', {}, { storyDone: false })).toEqual([]);
    expect(availableJobs('docks', {}, { can: (r) => r.id === 'docks-key' }).map((r) => r.id)).toEqual(['docks-key']);
  });
  it('the single seam: storyWaiting agrees with storyDone', () => {
    for (const p of Object.keys(STORY_DONE_STEP)) for (const step of [0, 3, 9]) expect(storyWaiting(p, at(p, step))).toBe(!storyDone(p, at(p, step)));
    expect(storyWaiting('lighthouse', {})).toBe(false); // their stories are not built yet: no row, so their jobs stay open
    expect(storyWaiting('roofs', {})).toBe(false);
  });
});

describe('a room needs every member to have told the story', () => {
  it('jobsAgreed stays false for a member lacking `sd`', () => {
    setJobsForced(true);
    try {
      const mine = jobsAgreed([], 'me', false, 'reef');
      expect(mine).toBe(true);
      const withKey = (m) => jobsAgreed([{ playerId: 'me' }, m], 'me', false, 'reef');
      const key = JOBS_KEY;
      expect(withKey({ playerId: 'a', jobs: key })).toBe(false); // no sd at all
      expect(withKey({ playerId: 'a', jobs: key, sd: ['moon'] })).toBe(false);
      expect(withKey({ playerId: 'a', jobs: key, sd: ['reef'] })).toBe(true);
      expect(jobsAgreed([{ playerId: 'a', jobs: key }], 'me', false, 'docks')).toBe(true); // no story there: no sd needed
    } finally { setJobsForced(null); }
  });
});
