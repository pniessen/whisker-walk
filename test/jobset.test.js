// The job set (src/jobs/jobset.js; job sets design 2026-12-03): one list of every job a place has, the counts per place, the words, the promoted job, and S1 (`last` for every source).
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { JOB_SET, jobsFor, promoteJob, STATS } from '../src/jobs/jobset.js';
import { RECIPES_BY_PLACE, loadPlace } from '../src/jobs/index.js';
import { JOB_PLACES, DEV_JOB_PLACES } from '../src/jobs/jobflag.js';
import { phrase } from '../src/clanphrases.js';
import { sanitizeJobs, freshJobs, recordJobDone, recordFinish, mergeJobs } from '../src/jobs/jobsave.js';
import { FARM_JOB_IDS } from '../src/farmjobids.js';
import { ERRAND_IDS } from '../src/world/marketerrands.js';
import { GREENHOUSE_JOB_IDS } from '../src/greenhousepages.js';
import { LIGHTHOUSE_JOB_PAGES } from '../src/lighthousepages.js';
import { JOB_KINDS } from '../src/world/moonjob.js';
import { ERRAND_KINDS as REEF_KINDS } from '../src/world/reeferrand.js';
import { ERRAND_KINDS as CRYSTAL_KINDS } from '../src/world/crystalerrand.js';
import { ERRAND_KINDS as DEEP_KINDS } from '../src/world/crystaldeeperrand.js';
import { ERRAND_KINDS as SNOW_KINDS } from '../src/world/snowvillejob.js';
import { ERRAND_KINDS as TREE_KINDS } from '../src/world/treehousejob.js';
import { ERRAND_KINDS as JUNGLE_KINDS } from '../src/world/junglejob.js';

// (the shared helper loads most places; these two it leaves out)
await loadPlace('neighborhood'); await loadPlace('fair'); await loadPlace('venice'); await loadPlace('savanna'); await loadPlace('granite'); await loadPlace('terraces'); await loadPlace('redrockdesert'); await loadPlace('tumbleford'); await loadPlace('scottishhighlands'); await loadPlace('piratecove'); await loadPlace('castlehill'); await loadPlace('nightmarket');
const count = (p) => jobsFor(p).length;

describe('the job set: one row per job today', () => {
  it('has the per-place counts of spec section 3', () => {
    const want = { neighborhood: 3, park: 3, seaside: 3, docks: 3, woods: 3, river: 3, moor: 3, pines: 3, gorge: 3, farm: 5, fair: 3, roofs: 4, market: 7, house: 3, lighthouse: 3, greenhouse: 3, moon: 7, reef: 9, crystal: 11, treehouse: 6, jungle: 7, snowville: 6, venice: 3, savanna: 4, granite: 3 };
    for (const p of JOB_PLACES) expect(count(p), p).toBe(want[p]);
    expect(Object.keys(want).sort()).toEqual([...JOB_PLACES].sort());
    expect(jobsFor('docks')).toHaveLength(3);
  });
  it('every place is a job place, every id is unique, every row names a source and one or two stats', () => {
    const ids = JOB_SET.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of JOB_SET) {
      expect([...JOB_PLACES, ...DEV_JOB_PLACES], r.id).toContain(r.place);
      expect(['recipe', 'farm', 'market', 'lighthouse', 'greenhouse', 'errand-of-day'], r.id).toContain(r.source);
      expect(r.stats.length, r.id).toBeGreaterThanOrEqual(1);
      expect(r.stats.length, r.id).toBeLessThanOrEqual(2);
      for (const s of r.stats) expect(STATS, r.id).toContain(s);
    }
  });
  it('its recipe rows are exactly the recipes the places register (nothing missing, nothing extra)', () => {
    const rows = JOB_SET.filter((r) => r.source === 'recipe').map((r) => r.id).sort();
    const recipes = Object.values(RECIPES_BY_PLACE).flat().map((r) => r.id).sort();
    expect(rows).toEqual(recipes);
    for (const r of JOB_SET.filter((x) => x.source === 'recipe')) expect(RECIPES_BY_PLACE[r.place].map((x) => x.id), r.id).toContain(r.id);
  });
  it('its hand-built and errand-of-day rows are exactly the kinds the world code has', () => {
    const ids = (src, place) => JOB_SET.filter((r) => r.source === src && r.place === place).map((r) => r.id.slice(place.length + 1)).sort();
    expect(ids('farm', 'farm')).toEqual([...FARM_JOB_IDS].sort());
    expect(ids('market', 'market')).toEqual([...ERRAND_IDS].sort());
    expect(ids('greenhouse', 'greenhouse')).toEqual(GREENHOUSE_JOB_IDS.map((i) => i.replace(/^job/, '')).sort());
    expect(ids('lighthouse', 'lighthouse')).toEqual(Object.keys(LIGHTHOUSE_JOB_PAGES).sort());
    expect(ids('errand-of-day', 'moon')).toEqual([...JOB_KINDS].sort());
    expect(ids('errand-of-day', 'reef')).toEqual([...REEF_KINDS].sort());
    expect(ids('errand-of-day', 'crystal')).toEqual([...CRYSTAL_KINDS, ...DEEP_KINDS].sort());
    expect(ids('errand-of-day', 'snowville')).toEqual([...SNOW_KINDS].sort());
    expect(ids('errand-of-day', 'treehouse')).toEqual([...TREE_KINDS].sort());
    expect(ids('errand-of-day', 'jungle')).toEqual([...JUNGLE_KINDS].sort());
  });
  it('every nameKey resolves in both word sets, with no banned word in the everyday one', () => {
    const names = () => JOB_SET.map((r) => [r.id, phrase(r.nameKey)]);
    for (const [id, n] of names()) { expect(typeof n, id).toBe('string'); expect(n.length, id).toBeGreaterThan(3); }
    withOffWords(() => { for (const [id, n] of names()) { expect(typeof n, id).toBe('string'); expect(bannedIn(n), `${id}: ${n}`).toBeNull(); } });
    expect(new Set(JOB_SET.map((r) => r.nameKey)).size).toBe(JOB_SET.length);
  });
});

describe('promoteJob: the welcome card promotes one job', () => {
  const rows = jobsFor('farm');
  it('without cat stats is a seeded pick: the same for the same seed, never `last`', () => {
    for (let seed = 0; seed < 40; seed++) {
      const a = promoteJob(rows, null, 'farm-cow', seed);
      expect(promoteJob(rows, null, 'farm-cow', seed)).toBe(a);
      expect(a.id).not.toBe('farm-cow');
    }
    expect(new Set(Array.from({ length: 60 }, (_, s) => promoteJob(rows, null, undefined, s).id)).size).toBeGreaterThan(1);
  });
  it('with stats picks the job that trains the weakest stat', () => {
    const stats = { speed: 3, agility: 3, stealth: 3, senses: 3, courage: 0.5, heart: 3 };
    const row = promoteJob(jobsFor('market'), stats, undefined, 7);
    expect(row.stats).toContain('courage');
  });
  it('is null for no jobs, the only job when there is one', () => {
    expect(promoteJob([], null, undefined, 1)).toBeNull();
    expect(promoteJob(jobsFor('park').filter((r) => r.id === 'park-picnic'), null, 'park-picnic', 1).id).toBe('park-picnic');
  });
});

describe('S1: `last` is written for every source', () => {
  const prog = (jobs) => ({ state: { jobs, reef: {} }, addPoints() {} });
  it('a finished recipe job in any place becomes that place\'s last (was: only docks, reef, woods)', () => {
    for (const p of JOB_PLACES) {
      const r = JOB_SET.find((x) => x.place === p && x.source === 'recipe');
      const pr = prog(freshJobs());
      recordJobDone(pr, r.id, p);
      expect(pr.state.jobs.last[p], p).toBe(r.id);
    }
  });
  it('a farm job finished from its own code sets state.jobs.last.farm, and sanitizeJobs keeps it', () => {
    const state = { jobs: freshJobs() };
    recordFinish(state, 'farm', 'farm-goat', 'farm');
    expect(state.jobs.last.farm).toBe('farm-goat');
    expect(sanitizeJobs(state.jobs).last.farm).toBe('farm-goat');
    expect(Object.keys(state.jobs.done)).toEqual([]); // the journal keeps its counts
  });
  it('every source can record, a bad place or id is ignored', () => {
    for (const r of JOB_SET) { const state = { jobs: freshJobs() }; recordFinish(state, r.place, r.id, r.source); expect(state.jobs.last[r.place], r.id).toBe(r.id); }
    const state = { jobs: freshJobs() };
    recordFinish(state, 'mars', 'mars-x', 'farm'); recordFinish(state, 'farm', 'BAD ID', 'farm'); recordFinish(state, 'farm', 'farm-goat', '');
    expect(state.jobs).toEqual(freshJobs());
  });
  it('an old save loads unchanged: the three places, nothing added', () => {
    const old = { last: { docks: 'docks-key', reef: '', woods: 'woods-border' }, done: { 'docks-key': 2 }, album: { docks: 1, woods: 0 } };
    expect(sanitizeJobs(old)).toEqual(old);
    expect(Object.keys(freshJobs().last)).toEqual(['docks', 'reef', 'woods']);
  });
  it('merging keeps last for the new places, local first', () => {
    const L = sanitizeJobs({ last: { farm: 'farm-cow' } }), C = sanitizeJobs({ last: { farm: 'farm-goat', park: 'park-picnic' } });
    const m = mergeJobs(L, C);
    expect(m.last.farm).toBe('farm-cow');
    expect(m.last.park).toBe('park-picnic');
  });
});
