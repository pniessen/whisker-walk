// The welcome card names only a job this walk really offers (game/walkjobs.js cardJob): the troubles laid, and, alone, the world's own jobs and today's errand; in a room only the
// room's pick; nothing on a walk with no job set (an older build in the room, the guided lesson) or while a job runs.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createWalkJobs } from '../src/game/walkjobs.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import * as mod from '../src/jobs/index.js';

const { offeredJobs } = await import('../src/jobs/card.js');

const progression = { state: { walks: {}, tutorial: { first: 'done' }, petName: 'Pip' } };
const state = (visits) => ({ walks: { market: visits, moon: visits }, jobs: { last: {} }, moon: { step: 8 } });
let wj;
beforeEach(async () => {
  setJobsForced(true);
  wj = createWalkJobs({ jobThree: {}, progression, pid: 'p', getPendingRoom: () => null, note: () => {} });
  await wj.load('market', false);
});
afterEach(() => { setJobsForced(null); });

const walk = (over = {}) => ({ job: { troubles: ['market-cheese'], active: false }, areaLife: { jobOffers: () => ['glove', 'bell'] }, ...over });
const namesSeen = (areaId, session, roomSeed) => new Set(Array.from({ length: 40 }, (_, i) => wj.cardJob(areaId, state(i), roomSeed === undefined ? undefined : roomSeed + i, session)?.job).filter(Boolean));
const nameOf = (id) => mod.JOB_SET.find((r) => r.id === id).nameKey;

describe('the card names only what the walk offers', () => {
  it('alone: the troubles laid and the world\'s own jobs, never one of the others in the registry', () => {
    expect(namesSeen('market', walk())).toEqual(new Set(['market-cheese', 'market-glove', 'market-bell'].map(nameOf)));
  });
  it('an errand place names today\'s kind only', () => {
    const seen = namesSeen('moon', { job: { troubles: ['moon-moonling'], active: false }, areaLife: { jobOffers: () => ['rocket'] } });
    expect(seen).toEqual(new Set(['moon-moonling', 'moon-rocket'].map(nameOf)));
  });
  it('the Moon\'s postcard of today is read from its life\'s job, and only while it can be done', () => {
    const life = (done) => ({ job: { troubles: ['moon-moonling'] }, areaLife: { job: { state: { kind: 'glove', eligible: true, done } } } });
    expect([...offeredJobs('moon', life(false))]).toEqual(['moon-moonling', 'moon-glove']);
    expect([...offeredJobs('moon', life(true))]).toEqual(['moon-moonling']);
  });
  it('Race and Lend a paw are named too, where the walk made them: by name, in both word sets, and never in a room', async () => {
    await import('../src/errands/pay.js'); // (their words, as when the errands' chunk is in)
    const session = walk({ errands: { race: {}, lend: {} } });
    const names = new Set([...['market-cheese', 'market-glove', 'market-bell'].map(nameOf), 'job.name.errand.race', 'job.name.errand.lend']);
    expect(namesSeen('market', session)).toEqual(names);
    expect(namesSeen('market', walk({ errands: { race: null, lend: {} } })).has('job.name.errand.race')).toBe(false);
    expect(namesSeen('market', session, 7)).toEqual(new Set([nameOf('market-cheese')]));
    const { phrase } = await import('../src/clanphrases.js');
    for (const key of ['job.name.errand.race', 'job.name.errand.lend']) expect(phrase(key)).toMatch(/\w/);
    expect(wj.cardJob('market', { walks: {}, jobs: { last: {} } }, undefined, walk({ job: null, errands: { race: {} } })), 'no job set: no line, errands or not').toBeNull();
  });
  it('no errand beside a waiting chapter', () => {
    const session = { job: { troubles: [], active: false }, areaLife: {}, errands: { race: {}, lend: {} } };
    expect(wj.cardJob('moon', { walks: {}, jobs: { last: {} }, moon: { step: 3 } }, undefined, session)).toBeNull();
  });
  it('in a room: the room\'s pick, nothing else', () => {
    expect(namesSeen('market', walk(), 7)).toEqual(new Set([nameOf('market-cheese')]));
  });
  it('no job set (an older build in the room, the guided lesson), or a job running: no job line', () => {
    expect(wj.cardJob('market', state(1), undefined, walk({ job: null }))).toBeNull();
    expect(wj.cardJob('market', state(1), 7, walk({ job: null }))).toBeNull();
    expect(wj.cardJob('market', state(1), undefined, walk({ job: { troubles: [], active: true } }))).toBeNull();
    expect(wj.cardJob('market', state(1), undefined, null)).toBeNull();
  });
  it('nothing left to offer: no job line', () => {
    expect(wj.cardJob('market', state(1), undefined, walk({ job: { troubles: [], active: false }, areaLife: {} }))).toBeNull();
  });
  it('the farm\'s own jobs are the ones still on offer, and none while the farm sits them out', () => {
    const farm = { jobs: { state: { chicks: 'offer', cow: 'done', goat: 'active', mice: 'offer' } } };
    expect([...offeredJobs('farm', { job: { troubles: ['farm-kitten'] }, farm, areaData: { jobFlags: { quiet: false } } })]).toEqual(['farm-kitten', 'farm-chicks', 'farm-mice']);
    expect([...offeredJobs('farm', { job: { troubles: ['farm-kitten'] }, farm, areaData: { jobFlags: { quiet: true } } })]).toEqual(['farm-kitten']);
  });
});

describe('the card trains her weakest stat', () => {
  // A Persian: speed 1, agility 1, stealth 3.5, senses 2, courage 2, heart 3, so Cheese (speed, agility) beats Glove (heart, senses) every time.
  const persian = (visits) => ({ ...state(visits), equipped: { cat: 'persian' }, catStats: {} });
  const session = () => walk({ job: { troubles: ['market-cheese'], active: false }, areaLife: { jobOffers: () => ['glove'] } });
  it('names the job that trains her weakest stat, whatever the seed', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => wj.cardJob('market', persian(i), undefined, session())?.job));
    expect(seen).toEqual(new Set([nameOf('market-cheese')]));
  });
  it('a stat she has grown past the other is no longer the weakest', () => {
    const grown = (i) => ({ ...persian(i), catStats: { persian: { grow: { speed: 40, agility: 40 }, skills: [] } } });
    const seen = new Set(Array.from({ length: 40 }, (_, i) => wj.cardJob('market', grown(i), undefined, session())?.job));
    expect(seen).toEqual(new Set([nameOf('market-glove')]));
  });
  it('a cat with no profile falls back to the seed (both are named)', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => wj.cardJob('market', state(i), undefined, session())?.job));
    expect(seen.size).toBe(2);
  });
});
