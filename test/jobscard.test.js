// The welcome card names only a job this walk really offers (game/walkjobs.js cardJob): the troubles laid, and, alone, the world's own jobs and today's errand; in a room only the
// room's pick; nothing on a walk with no job set (an older build in the room, the guided lesson) or while a job runs.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createWalkJobs } from '../src/game/walkjobs.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import * as mod from '../src/jobs/index.js';

const { offeredJobs } = mod;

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
