// How many jobs a REAL walk offers in each place, with jobs on (job sets: every job is there to be noticed, one at a time). test/jobset.test.js counts the registry's rows; this counts
// what a walk lays out: the troubles of the place's Big Jobs, the world's own jobs and today's errand (game/walkjobs.js offeredJobs). A world that sits one of them out for the whole
// walk fails here.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { offeredJobs } from '../src/game/walkjobs.js';
import { setJobsForced, JOB_PLACES, STORY_DONE_STEP } from '../src/jobs/jobflag.js';
import { jobsFor } from '../src/jobs/jobset.js';

// PENDING THE OWNER'S DECISION (2026-12-03): these five have one Big Job and one errand of the day on a walk, so two; every other place has at least three.
const TWO_PLACES = ['moon', 'crystal', 'jungle', 'snowville', 'treehouse'];
const needs = (/** @type {string} */ place) => (TWO_PLACES.includes(place) ? 2 : 3);
const storiesTold = (p) => {
  for (const [area, step] of Object.entries(STORY_DONE_STEP)) p.state[area] = { ...(p.state[area] ?? {}), step };
  p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done', camp: 'done' };
};

// (as a browser with nothing in the address sees it: the released areas and the grow strips are on)
beforeAll(async () => { globalThis.location = { search: '' }; await areas.ensureAll([...JOB_PLACES]); }, 120000);
beforeEach(() => { globalThis.document = fakeDocument(); setJobsForced(true); });
afterAll(() => { setJobsForced(null); delete globalThis.location; });

describe('the jobs a real walk offers', () => {
  it.each(JOB_PLACES)('%s', async (place) => {
    const { w, getSession } = walkHarness({ save: storiesTold });
    await w.startWalkWhenReady({ areaOverride: place });
    const session = getSession();
    expect(session?.areaId).toBe(place);
    const ids = [...offeredJobs(place, session)];
    const rows = jobsFor(place).map((r) => r.id);
    expect(ids.filter((id) => !rows.includes(id)), 'every offer is a row of the registry').toEqual([]);
    expect(ids.length, ids.join(', ')).toBeGreaterThanOrEqual(needs(place));
    w.endWalk();
  }, 60000);
});
