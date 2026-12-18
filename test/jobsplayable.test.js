// How many jobs a REAL walk offers in each place, with jobs on (job sets: every job is there to be noticed, one at a time). test/jobset.test.js counts the registry's rows; this counts
// what a walk lays out: the troubles of the place's Big Jobs, the world's own jobs and today's errand (jobs/card.js offeredJobs). A world that sits one of them out for the whole
// walk fails here.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { JOB_PLACES, STORY_DONE_STEP } from '../src/jobs/jobflag.js';
import { jobsFor } from '../src/jobs/jobset.js';
import { offeredJobs, errandRows } from '../src/jobs/card.js';
import { errandsFor } from '../src/errands/spots.js';
import { writePlaceStory } from '../src/placestory/change.js';

// PENDING THE OWNER'S DECISION (2026-12-03): these five have one Big Job and one errand of the day on a walk, so two jobs; every other place has at least three. With Race and
// Lend a paw (src/errands/) beside them, every place, these five too, offers at least three things to do.
const TWO_PLACES = ['moon', 'crystal', 'jungle', 'snowville', 'treehouse'];
const needs = (/** @type {string} */ place) => (TWO_PLACES.includes(place) ? 2 : 3);
const storiesTold = (p) => {
  for (const [area, step] of Object.entries(STORY_DONE_STEP)) p.state[area] = { ...(p.state[area] ?? {}), step };
  p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done', camp: 'done' };
  // a place story that keeps a job back until it is told (src/placestory/list.js `quiet`) is told too
  p.savePlaceStory((state) => { const a = writePlaceStory(state, 'neighborhood', { done: true }); return writePlaceStory(state, 'granite', { done: true }) || a; });
};

// (as a browser with nothing in the address sees it: jobs, the released areas and the grow strips are on)
beforeAll(async () => { globalThis.location = { search: '' }; await areas.ensureAll([...JOB_PLACES]); }, 120000);
beforeEach(() => { globalThis.document = fakeDocument(); });
afterAll(() => { delete globalThis.location; });

describe('the jobs a real walk offers', () => {
  it('every place offers its jobs on a real walk', () => eachRow(JOB_PLACES, String, async (place) => {
    globalThis.document = fakeDocument(); // (a fresh page for each place)
    const { w, getSession } = walkHarness({ save: storiesTold });
    await w.startWalkWhenReady({ areaOverride: place });
    const session = getSession();
    expect(session?.areaId).toBe(place);
    const ids = [...offeredJobs(place, session)];
    const rows = jobsFor(place).map((r) => r.id);
    expect(ids.filter((id) => !rows.includes(id)), 'every offer is a row of the registry').toEqual([]);
    expect(ids.length, ids.join(', ')).toBeGreaterThanOrEqual(needs(place));
    // Race and Lend a paw, where the place has a spot for one (errands/spots.js): the walk made it, and it counts
    const errands = errandRows(place, session.errands).map((r) => r.id);
    expect(errands).toEqual(['race', 'lend'].filter((k) => errandsFor(place).includes(k)).map((k) => `errand-${k}`));
    expect(ids.length + errands.length, [...ids, ...errands].join(', ')).toBeGreaterThanOrEqual(3);
    w.endWalk();
  }), 600000);
  // While the Odd Sock Mystery is under way the glasses job (it borrows the yard dog) sits out: the story, two jobs and the errands.
  it('the Neighbourhood during its story', async () => {
    const { w, getSession } = walkHarness({ save: (p) => { p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done', camp: 'done' }; p.setArea('neighborhood'); } });
    await w.startWalkWhenReady({ areaOverride: 'neighborhood' });
    const session = getSession();
    expect([...offeredJobs('neighborhood', session)].sort()).toEqual(['neighborhood-gate', 'neighborhood-seed']);
    expect(errandRows('neighborhood', session.errands).length).toBeGreaterThanOrEqual(1);
    w.endWalk();
  }, 60000);
});
