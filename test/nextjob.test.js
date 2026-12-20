// The next job or story step (src/nextjob/pointer.js), and the home line and end card that name it (fun review, change 1).
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from 'vitest';
import { nextOpen } from '../src/nextjob/pointer.js';
import { STORY_HOOKS } from '../src/nextjob/nextjobwords.js';
import { nextThing, nextSummaryHtml, loadPointer } from '../src/ui/nextthing.js';
import { createProgression, CATALOG } from '../src/progression.js';
import { setJobsForced, JOB_PLACES, STORY_DONE_STEP } from '../src/jobs/jobflag.js';
import { JOB_SET } from '../src/jobs/jobset.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { setRoundupForced } from '../src/roundupflag.js';
import { setTeaselForced } from '../src/teaselflag.js';
import { dayStamp, setRoundupDayForced } from '../src/placestory/farm/rules.js';
import { setMoonDayForced } from '../src/placestory/greenhouse/rules.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { setVenice } from '../src/venflag.js';
import { setSavanna } from '../src/savannaflag.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

const KEY = 'whisker-walk-save';
const save = (fields = {}) => createProgression(memoryStorage({ [KEY]: JSON.stringify({ version: 4, ...fields }) }, { removeItem: true })).state;
const recipes = (place) => JOB_SET.filter((r) => r.place === place && r.source === 'recipe').map((r) => r.id);
const doneAll = (...ids) => ({ last: {}, done: Object.fromEntries(ids.map((id) => [id, 1])), album: {} });
const told = { step: 9, done: 1 };
// Past the first walks with a home picked, so rules 1 to 7 are quiet.
// The first neighbourhood is always hers, so it is finished here unless a test is about it (`fresh`).
const base = (areas, { jobs, placeStories, fresh = false, ...extra } = {}) => ({
  clanPick: { mine: 'woods' }, walks: { neighborhood: 3, woods: 1 }, area: areas[0], unlocked: { areas }, points: 9999, ...extra,
  jobs: doneAll(...(fresh ? [] : recipes('neighborhood')), ...Object.keys(jobs?.done ?? {})),
  placeStories: { ...(fresh ? {} : { neighborhood: told }), ...placeStories },
});
// The Long Dry told, so the Woods has jobs.
const dry = { step: 4, done: 1 };
const point = (fields) => { const s = save(fields); return nextOpen(s, CATALOG, s.area); };

// (the gate places, the Treehouse, the Jungle and Venice are on in a browser, off in node unless forced)
const switches = (v) => { setTele(v); setTreehouse(v); setJungle(v); setVenice(v); setSavanna(v); };
beforeAll(async () => { switches(true); await loadPointer(); });
afterAll(() => switches(null));
afterEach(() => setJobsForced(null));

describe('nextOpen: which job or story step', () => {
  it('a new place: today\'s first, its first job by name', () => {
    expect(point(base(['park', 'neighborhood']))).toMatchObject({ place: 'park', kind: 'job', id: recipes('park')[0], text: 'City Park: the feather crown' });
  });

  it('a story already begun beats any job, and the one furthest along wins', () => {
    const fields = base(['park', 'docks', 'market'], { placeStories: { docks: { step: 1 }, market: { step: 4 } } });
    expect(point(fields)).toMatchObject({ place: 'market', kind: 'story', text: `The Market Square: ${STORY_HOOKS.market}` });
  });

  it('with no story begun, the place with the fewest jobs left', () => {
    const fields = base(['neighborhood', 'park', 'docks'], { jobs: doneAll('park-feathers', 'docks-sardine', 'docks-kitten') });
    expect(point(fields)).toMatchObject({ place: 'docks', id: 'docks-key', text: 'The Old Docks: the stolen barge key' });
  });

  it('a place whose story holds its jobs names the story', () => {
    expect(point(base(['reef']))).toMatchObject({ place: 'reef', kind: 'story', text: `The Reef: ${STORY_HOOKS.reef}` });
    expect(point(base(['reef'], { reef: { step: STORY_DONE_STEP.reef } }))).toMatchObject({ kind: 'job', id: 'reef-hatchling' });
  });

  it('a story not begun waits behind the place\'s jobs, and a quieted job is never named', () => {
    expect(point(base(['neighborhood'], { fresh: true }))).toMatchObject({ kind: 'job', id: expect.not.stringContaining('glasses') });
    const left = recipes('neighborhood').filter((id) => id !== 'neighborhood-glasses');
    expect(point(base(['neighborhood'], { fresh: true, jobs: doneAll(...left) }))).toMatchObject({ kind: 'story', text: expect.stringContaining(STORY_HOOKS.neighborhood) });
  });

  it('never promises a story that needs a skill she does not have', () => {
    const jobs = doneAll(...recipes('lighthouse'), ...recipes('roofs'));
    expect(point(base(['lighthouse', 'roofs'], { jobs }))).toBeNull();
  });

  it.each([
    ['farm', setRoundupForced, setRoundupDayForced],
    ['greenhouse', setTeaselForced, setMoonDayForced],
  ])('one stage a day: the %s story is not named again until tomorrow', (place, on, everyDay) => {
    const at = (slot) => point(base([place], { placeStories: { [place]: { step: 1, slot: [slot] } } }));
    const today = dayStamp(), yesterday = dayStamp(new Date(Date.now() - 86400000));
    on(true);
    try {
      expect(at(today)?.kind).not.toBe('story');
      expect(at(yesterday)).toMatchObject({ place, kind: 'story', text: expect.stringContaining(STORY_HOOKS[place]) });
      everyDay(true); // (?roundupday=1, ?moonday=1: every walk is a new day)
      expect(at(today)).toMatchObject({ place, kind: 'story' });
    } finally {
      on(null);
      everyDay(null);
    }
  });

  it('the Long Dry: a part waiting in her territory is the step there', () => {
    expect(point(base(['woods']))).toMatchObject({ place: 'woods', kind: 'story', text: expect.stringContaining(STORY_HOOKS.longdry) });
  });

  it('Mochi waiting for the Hayloft is the step, on the end card as on the home line', () => {
    expect(point(base(['park', 'farm'], { kitten: { stage: 3 }, placeStories: { mochi: { flags: 1 } } }))).toMatchObject({ place: 'farm', kind: 'story', text: expect.stringContaining(STORY_HOOKS.mochi) });
  });

  it('only places she owns, and null when everything is done', () => {
    const jobs = doneAll(...recipes('park'));
    expect(point(base(['park'], { jobs, placeStories: { park: told } }))).toBeNull();
    expect(point(base(['woods'], { jobs: doneAll(...recipes('woods')), placeStories: { longdry: dry } }))).toBeNull();
    expect(point(base(['neighborhood']))).toBeNull();
  });

  it('every job place and place story has a line, with no banned word in either set', () => {
    for (const place of [...Object.keys(STORY_DONE_STEP), ...Object.keys(PLACE_STORIES).filter((p) => !PLACE_STORIES[p].record)]) expect(STORY_HOOKS[place], place).toBeTruthy();
    for (const text of Object.values(STORY_HOOKS)) expect(bannedIn(text), text).toBeFalsy();
    // (a dev-switch world with jobs has no catalog row, so nothing to own and no line to point at: the one exemption, named here so a second one cannot slip in)
    expect(JOB_PLACES.filter((p) => !CATALOG.areas[p])).toEqual(['granite']);
    for (const place of JOB_PLACES.filter((p) => CATALOG.areas[p])) {
      const fields = base([place], { fresh: place === 'neighborhood', [place]: { step: 99 }, placeStories: { [place]: told, longdry: dry } });
      for (const check of [() => point(fields), () => withOffWords(() => point(fields))]) {
        const p = check();
        expect(p?.text, place).toMatch(/^[A-Z].*: .+/);
      }
      withOffWords(() => expect(bannedIn(point(fields).text), place).toBeFalsy());
    }
  });
});

describe('the home line and the end card', () => {
  it('names the job instead of a hat; a tap picks the place, or starts when it is today\'s', () => {
    const here = nextThing(save(base(['park'])));
    expect(here).toMatchObject({ rule: 8, id: 'next.job', action: 'start', text: 'City Park: the feather crown' });
    const there = nextThing(save(base(['neighborhood', 'docks'], { jobs: doneAll('docks-sardine') })));
    expect(there).toMatchObject({ id: 'next.job', action: 'place', place: 'docks' });
  });

  it('keeps the older lines when nothing is open, and with jobs off', () => {
    expect(nextThing(save(base(['park'], { jobs: doneAll(...recipes('park')), placeStories: { park: told } }))).id).toBe('home.wear');
    setJobsForced(false);
    expect(nextThing(save(base(['park'], { placeStories: { park: told } }))).id).toBe('home.wear');
    expect(nextSummaryHtml(save(base(['park'], { placeStories: { park: told } })))).toBe('');
  });

  it('the walk summary ends with what to do next time', () => {
    expect(nextSummaryHtml(save(base(['park'])))).toContain('Next time 🧺 City Park: the feather crown');
    expect(nextSummaryHtml(save(base(['park'], { tutorial: { first: 'part' } })))).toBe('');
  });
});

describe('the next-job pointer when its job rows do not load', () => {
  it('notes the failure once, still resolves, and finds no rows (the empty state)', async () => {
    vi.resetModules();
    vi.doMock('../src/jobs/allrows.js', () => { throw new Error('rows chunk lost'); });
    try {
      const { diagnostics } = await import('../src/diagnostics.js'); // (the same instance the module below notes to, from this registry)
      const areaNotes = () => diagnostics.entries().filter((e) => e.kind === 'area').reduce((n, e) => n + e.count, 0);
      const before = areaNotes(); // (taken before the module loads: its failed import is noted as it comes)
      const fresh = await import('../src/nextjob/pointer.js');
      const { JOB_SET: rows } = await import('../src/jobs/jobset.js');
      await expect(fresh.rowsReady).resolves.toBeUndefined();
      expect(areaNotes() - before).toBe(1);
      expect(rows).toHaveLength(0);
    } finally {
      vi.doUnmock('../src/jobs/allrows.js');
      vi.resetModules();
    }
  });
});
