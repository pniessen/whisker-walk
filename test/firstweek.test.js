// The first week of a new player (src/ui/firstweek.js, ?firstweek=1): five nudges on the home line, in order.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { nextThing } from '../src/ui/nextthing.js';
import { setFirstWeekForced, firstWeekOn } from '../src/ui/firstweek.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import { createProgression, CATALOG } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { setSeriesMode, SERIES_ON, SERIES_OFF } from '../src/wordset.js';

const KEY = 'whisker-walk-save';
const progression = (fields = {}) => createProgression(memoryStorage({ [KEY]: JSON.stringify({ version: 4, ...fields }) }, { removeItem: true }));
// A new player after two town walks, home picked and its camp seen, so rules 2 to 6 are quiet.
const base = (over = {}) => ({
  tutorial: { first: 'done' }, clanPick: { mine: 'woods' }, walks: { neighborhood: 2, woods: 1 }, points: 60,
  unlocked: { areas: ['neighborhood', 'woods'] }, area: 'neighborhood', ...over,
});
const park = { unlocked: { areas: ['neighborhood', 'woods', 'park'] }, walks: { neighborhood: 2, woods: 1, park: 1 } };
const jobbed = { jobs: { done: { 'park-ball': 1 } } };
const market = { unlocked: { areas: ['neighborhood', 'woods', 'park', 'market'] }, walks: { ...park.walks, market: 1 } };
const told = { placeStories: { neighborhood: { step: 5, done: 1 } } };
const line = (over, ctx = {}) => nextThing(progression(base(over)).state, ctx);

beforeEach(() => { setSeriesMode(SERIES_OFF); setFirstWeekForced(true); setJobsForced(true); });
afterEach(() => { setSeriesMode(SERIES_ON); setFirstWeekForced(null); setJobsForced(null); });

describe('the first week', () => {
  it('is off unless the switch is on', () => {
    setFirstWeekForced(null);
    expect(firstWeekOn()).toBe(false);
    expect(line({}).id).not.toMatch(/^home\.week/);
  });

  it('1. the Park, saying the price the tap pays', () => {
    expect(line({})).toMatchObject({ id: 'home.week.park-buy', action: 'place', place: 'park', text: expect.stringContaining('50 🐾') });
    expect(line({ unlocked: { areas: ['neighborhood', 'woods', 'park'] } })).toMatchObject({ id: 'home.week.park', place: 'park' });
    // today's place already: Explore
    expect(line({ unlocked: { areas: ['neighborhood', 'woods', 'park'] }, area: 'park' })).toMatchObject({ id: 'home.week.park', action: 'start' });
  });

  it('a tap on the price line opens the Park', () => {
    const p = progression(base());
    expect(p.pickPlace(nextThing(p.state).place)).toBe('bought');
    expect(nextThing(p.state)).toMatchObject({ id: 'home.week.park', action: 'start' });
  });

  it('a step that is not open yet waits: the ordinary line, and no later step', () => {
    expect(line({ points: 0 }).id).not.toMatch(/^home\.week/);
    expect(line({ ...park, ...jobbed, points: 0 }).id).not.toMatch(/^home\.week/);
  });

  it('2. a first job, then 3. the Market, 4. a story, 5. a find, then nothing', () => {
    expect(line({ ...park, area: 'park' })).toMatchObject({ id: 'home.week.job', action: 'start' });
    expect(line({ ...park, ...jobbed, points: 200 })).toMatchObject({ id: 'home.week.market-buy', place: 'market' });
    expect(line({ ...market, ...jobbed })).toMatchObject({ id: 'home.week.story', action: 'start' });
    expect(line({ ...market, ...jobbed, ...told })).toMatchObject({ id: 'home.week.find', action: 'start' });
    const find = Object.keys(CATALOG.accessories).find((id) => CATALOG.accessories[id].find);
    expect(line({ ...market, ...jobbed, ...told, foundWear: [find] }).id).not.toMatch(/^home\.week/);
  });

  it('a job run from a place’s own code counts, and so does an older story', () => {
    expect(line({ ...park, jobs: { last: { farm: 'farm-eggs' } }, points: 200 }).id).toBe('home.week.market-buy');
    expect(line({ ...market, ...jobbed, moon: { step: 8 } }).id).toBe('home.week.find');
  });

  it('a story she has begun is the one it points at', () => {
    expect(line({ ...market, ...jobbed, placeStories: { docks: { step: 2 } }, unlocked: { areas: [...market.unlocked.areas, 'docks'] } }))
      .toMatchObject({ id: 'home.week.story', place: 'docks' });
  });

  it('a record holding only a seen cut scene is not a story she has begun', () => {
    const areas = [...market.unlocked.areas, 'docks'];
    const none = line({ ...market, ...jobbed, unlocked: { areas } });
    expect(line({ ...market, ...jobbed, placeStories: { docks: { seen: 1 } }, unlocked: { areas } })).toEqual(none);
    expect(none.place).not.toBe('docks');
    expect(line({ ...market, ...jobbed, placeStories: { park: { seen: 1 }, docks: { step: 2 } }, unlocked: { areas } }))
      .toMatchObject({ id: 'home.week.story', place: 'docks' });
  });

  it('with jobs off the job step is skipped', () => {
    setJobsForced(false);
    expect(line({ ...park, points: 200 }).id).toBe('home.week.market-buy');
  });

  it('stays out of the way of the guided walk, a present, the home pick and an old save', () => {
    expect(nextThing(progression().state).id).toBe('home.first');
    expect(line({ tutorial: { first: 'part' } }).id).toBe('home.part-friend');
    expect(line({}, { present: true }).id).toBe('home.present');
    expect(line({ clanPick: { mine: null } }).id).toBe('home.pick');
    expect(line({ tutorial: { first: 'old' } }).id).not.toMatch(/^home\.week/);
  });

  it('is not shown with the family’s words', () => {
    setSeriesMode(SERIES_ON);
    expect(line({}).id).not.toMatch(/^home\.week/);
  });

  it('saves nothing of its own', () => {
    const p = progression(base());
    const before = JSON.stringify(p.state);
    nextThing(p.state);
    expect(JSON.stringify(p.state)).toBe(before);
  });
});
