// THE PLACE STORIES AND THE PLACE JOBS TOGETHER, on real walks with jobs on (the default since 2026-12-04): the Market's, the Old House's and Pebble's (src/placestory/). A story
// speaks over whatever else the action button would do, so where a job needs her, the story has nothing to say; the Market's story keeps the cheese job back until it is told; and
// Pebble's lends the keeper's cat to the glasses job and has her back after.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { walkHarness, areas } from './helpers/walkharness.js';
import { jobPage } from './helpers/jobpage.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { offeredJobs } from '../src/jobs/card.js';
import { troubleAnchor } from '../src/jobs/notice.js';
import { RECIPES_BY_PLACE } from '../src/jobs/places/registry.js';
import { FLAG } from '../src/placestory/market/rules.js';
import { BOY } from '../src/placestory/market/layout.js';
import * as H from '../src/placestory/house/spots.js';
import * as P from '../src/placestory/lighthouse/spots.js';
import { diagnostics } from '../src/diagnostics.js';

const WALK_MS = 90_000;
const DT = 0.05;
const failures = () => diagnostics.entries().filter((e) => !(e.kind === 'gl' && /precision/.test(e.message))).map((e) => `${e.kind}: ${e.message} (${e.source})`);

beforeAll(async () => {
  globalThis.location = { search: '' };
  globalThis.document = jobPage();
  await areas.ensureAll(['market', 'house', 'lighthouse']);
  for (const place of ['market', 'house', 'lighthouse']) await loadPlaceStory(place, false);
}, 120_000);
beforeEach(() => { globalThis.document = jobPage(); diagnostics.clear(); });
afterAll(() => { delete globalThis.location; });

async function walk(place, save = () => {}) {
  const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.addPoints(9999); p.state.unlocked.areas.push(place); p.setArea(place); save(p); } });
  await h.w.startWalkWhenReady({ areaOverride: place });
  const session = h.getSession();
  expect(session.story, `${place}'s story runs`).toBeTruthy();
  let t = 0;
  const stand = (at) => session.cat.position.set(at.x, at.y ?? session.ground.y(at.x, at.z), at.z);
  // frames of the walk as main.js drives these parts
  const frames = (n) => {
    for (let i = 0; i < n; i++) {
      t += DT;
      session.story?.update(DT, t, session.cat.position);
      session.areaLife.update?.(DT, t, session.cat.position, h.camera, session);
      session.job?.update(DT, t, session.cat.position, h.camera, session);
      session.errands?.update(DT);
      session.job?.afterCamera(DT);
    }
  };
  // what the story would put on the action button where she stands
  const storyLine = (at) => { if (at) stand(at); let line = null; session.story.offer({ cat: session.cat, prompt: null }, (l) => { line = l; }); return line; };
  // walk up to one job's trouble and stand there till it is noticed
  const start = (recipe) => {
    const at = recipe.noticeAt ?? troubleAnchor(recipe);
    stand({ x: at.x, z: at.z, y: recipe.noticeY });
    frames(90);
    // while the story's step is open a job is offered quietly (play-test 13): she presses E to start it
    if (!session.job.active && session.story?.cueOpen?.()) { const offer = session.job.lift(session.cat.position); expect(offer?.line, `${recipe.id} offered`).toMatch(/^E/); offer.then(); frames(2); }
    expect(session.job.active, `${recipe.id} noticed`).toBe(true);
    expect(session.job.recipe.id).toBe(recipe.id);
  };
  return { h, session, stand, frames, storyLine, start, end: () => h.w.endWalk() };
}
const recipe = (place, id) => RECIPES_BY_PLACE[place].find((r) => r.id === id);
// every spot a job's steps send her to
const stepSpots = (r) => r.steps.flatMap((s) => [s.where, ...(s.items ?? []), s.handoff?.at]).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z));
// the story has nothing for the button anywhere the job sends her
function expectNoStoryLine(w, r) {
  for (const spot of stepSpots(r)) expect(w.storyLine({ x: spot.x, z: spot.z, y: spot.y }), `${r.id} at ${spot.x}, ${spot.z}`).toBeNull();
}
const record = (done, over = {}) => ({ step: 0, done, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0], ...over });

describe('the Market: its story and its jobs', () => {
  const cheese = () => recipe('market', 'market-cheese');
  it('while the story is untold the cheese job is not there, the six missions are, and the story speaks by the boy', async () => {
    const w = await walk('market');
    expect(w.session.job, 'the one Big Job is kept back: a walk with no job').toBeNull();
    const at = cheese().noticeAt ?? troubleAnchor(cheese());
    w.stand(at);
    w.frames(90);
    expect(w.session.job).toBeNull();
    expect(w.session.areaData.jobFlags).toMatchObject({ quiet: false, keeperAway: false });
    expect([...offeredJobs('market', w.session)].sort()).toEqual(['market-bell', 'market-fiddle', 'market-glove', 'market-mouse', 'market-pigeons', 'market-stray']);
    expect(w.storyLine({ x: BOY.x + 0.5, z: BOY.z + 0.3 })).toBe('E — look at the boat');
    w.end();
    expect(failures()).toEqual([]);
  }, WALK_MS);
  it('once told, the cheese job is back, and the story has no line anywhere it sends her', async () => {
    const w = await walk('market', (p) => { p.state.placeStories = { market: record(1, { step: 6, flags: Object.values(FLAG).reduce((a, b) => a | b, 0), keeps: 1 }) }; });
    expect(w.session.job.troubles).toEqual(['market-cheese']);
    expect(w.storyLine({ x: BOY.x + 0.5, z: BOY.z + 0.3 })).toBeNull();
    w.start(cheese());
    expectNoStoryLine(w, cheese());
    w.end();
    expect(failures()).toEqual([]);
  }, WALK_MS);
});

describe('the Old House: its story and its jobs', () => {
  it.each(['house-toymouse', 'house-robin', 'house-cheese'])('%s runs beside the story: no story line anywhere the job sends her', async (id) => {
    const w = await walk('house');
    expect(w.session.job.troubles).toContain(id);
    w.start(recipe('house', id));
    expectNoStoryLine(w, recipe('house', id));
    // the old cat still greets and still offers her drawing beside her cushion, away from the job
    expect(w.storyLine({ x: H.CAT_AT.x - 1, z: H.CAT_AT.z + 0.4, y: 0 })).toBeTruthy();
    w.end();
    expect(failures()).toEqual([]);
  }, WALK_MS);
});

describe('Pebble on Gull Rock: the story and the glasses job, which both have the keeper\'s cat', () => {
  const chapter = (p) => { p.state.journal.lhjobkitten = 2; p.state.feats.leap = 15; p.state.skills = ['long-leap']; p.state.trialRule = 1; p.state.catStats.tabby = { grow: {}, skills: ['long-leap'] }; };
  it('the real job takes her from the story, the story says nothing while it runs, and she is back at the lip after', async () => {
    const w = await walk('lighthouse', chapter);
    const { mother } = w.session.areaLife.cats.meshes;
    w.frames(5);
    expect(w.session.areaLife.cats.state, 'the story has the cats').toBe('story');
    expect([...offeredJobs('lighthouse', w.session)].sort()).toEqual(['lighthouse-glasses', 'lighthouse-lamp']);
    const lip = mother.position.clone();
    expect(Math.hypot(lip.x - P.BISCUIT_AT.x, lip.z - P.BISCUIT_AT.z)).toBeLessThan(0.5);
    const glasses = recipe('lighthouse', 'lighthouse-glasses');
    w.start(glasses);
    expect(Math.hypot(mother.position.x - lip.x, mother.position.z - lip.z), 'she has come out to meet the cat').toBeGreaterThan(20);
    w.frames(60);
    expect(mother.position.x, 'and the story does not pull her back').toBeGreaterThan(0);
    expectNoStoryLine(w, glasses);
    expect(w.storyLine(P.NEAR_POST), 'not even the story\'s own post').toBeNull();
    // the job through to the end, its finish scene and its box
    for (let i = 0; i < glasses.steps.length; i++) { w.session.job.credit({ job: glasses.id, step: i }); w.frames(2); }
    for (let i = 0; i < 400 && !(w.session.job.done && w.session.job.over); i++) { w.frames(1); await Promise.resolve(); }
    expect(w.session.job.over, 'the job is over').toBe(true);
    w.frames(10);
    expect(Math.hypot(mother.position.x - lip.x, mother.position.z - lip.z), 'back at the lip').toBeLessThan(0.5);
    expect(mother.userData.jobHeld, 'the story has her again').toBe(true);
    w.end();
    expect(failures()).toEqual([]);
  }, WALK_MS);
});
