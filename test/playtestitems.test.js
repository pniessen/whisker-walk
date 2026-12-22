// The play-test inventory (scripts/playtest/items.mjs): it covers the game's own job, errand and chapter tables, and its judge
// reads progress right for each kind of item.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ITEMS, CHAPTERS, runOrder, itemById } from '../scripts/playtest/items.mjs';
import { observe } from '../scripts/playtest/observe.mjs';
import { classify } from '../scripts/playtest/results.mjs';
import { plan } from '../scripts/playtest/batch.mjs';
import { WORLDS, WORLD_ITEMS, hasStory, jobIdsOf } from '../scripts/playtest/worlds.mjs';
import { ALL_PLACES } from '../scripts/soak/save.mjs';
import { plantedSave } from '../scripts/playtest/game.mjs';
import { STORY_DONE_STEP } from '../src/jobs/jobflag.js';
import { JOB_SET } from '../src/jobs/jobset.js';
import { ERRAND_SPOTS, errandsFor } from '../src/errands/spots.js';
import { sanitizeSave } from '../src/progression.js';

describe('the inventory', () => {
  it('has every job, world errand and chapter story, once', () => {
    const ids = ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of JOB_SET) expect(ids).toContain(r.source === 'errand-of-day' ? `${r.place}-day-${r.id.slice(r.place.length + 1)}` : r.id);
    for (const place of Object.keys(ERRAND_SPOTS).filter((p) => ALL_PLACES.includes(p) || WORLDS.includes(p))) for (const kind of errandsFor(place)) expect(ids).toContain(`${place}-errand-${kind}`);
    expect(CHAPTERS).toEqual(STORY_DONE_STEP);
    expect(runOrder()).toHaveLength(ITEMS.length);
    expect(runOrder()[0].released).toBe(true);
    expect(runOrder().at(-1).released).toBe(false);
  });
  it('is written down as the committed list', () => {
    const md = readFileSync(new URL('../docs/reviews/playtest/inventory.md', import.meta.url), 'utf8');
    // (the older places' job rows follow flags that plain Node and the test setup read differently, so they are left out here)
    for (const i of ITEMS.filter((x) => x.group !== 'job' || x.world)) expect(md).toContain(`\`${i.id}\``);
  });
  it('plants a save the game\'s own loader keeps', () => {
    for (const id of ['story-longdry-dam', 'story-mochi-hayloft', 'crystal-day-hide', 'lighthouse-glasses']) {
      const item = itemById(id);
      const planted = plantedSave(item, item.place, 'tabby');
      const kept = sanitizeSave(structuredClone(planted));
      expect(kept.walks[item.place]).toBe(planted.walks[item.place]);
      for (const [place, rec] of Object.entries(planted.placeStories ?? {})) expect(kept.placeStories[place]).toMatchObject(rec);
    }
  });
});

describe('what the judge sees of an item', () => {
  const raw = (extra) => ({ save: {}, awards: [], gate: [], errands: {}, quest: null, goals: [], ...extra });
  it('counts a story\'s steps from where the planted save stood', () => {
    const item = itemById('story-longdry-gathering');
    expect(observe(item, raw({ save: { placeStories: { longdry: { step: 1 } } } }), 1)).toMatchObject({ job: null, done: false });
    expect(observe(item, raw({ save: { placeStories: { longdry: { step: 2 } } } }), 1)).toMatchObject({ job: item.id, done: true });
  });
  it('sees a hand-built job started and then paid', () => {
    const item = itemById('farm-cow');
    expect(observe(item, raw({ gate: ['farm-cow'] }))).toMatchObject({ job: item.id, index: 0, done: false });
    expect(observe(item, raw({ awards: [{ type: 'farmjob', key: 'farm-job-cow' }] }))).toMatchObject({ job: item.id, done: true });
  });
  it('sees an errand running and done', () => {
    const item = itemById('woods-errand-stalk');
    expect(observe(item, raw({ errands: { stalk: 'running' } }))).toMatchObject({ job: item.id, done: false });
    expect(observe(item, raw({ awards: [{ type: 'errand', key: 'errand-stalk' }] }))).toMatchObject({ done: true });
  });
  it('leaves a recipe job as the seam reports it', () => {
    const state = { job: 'docks-key', index: 1, steps: ['listen', 'carry'], done: false };
    expect(observe(itemById('docks-key'), state)).toBe(state);
  });
});

describe('runs', () => {
  const judge = { done: true, barriers: [], playerActions: 30 };
  it('are passed, stuck or failed', () => {
    expect(classify(judge).result).toBe('passed');
    expect(classify({ ...judge, barriers: [{ step: 2 }] })).toMatchObject({ result: 'stuck', stuck: [2] });
    expect(classify({ ...judge, done: false, stoppedAt: { step: 1 } })).toMatchObject({ result: 'stuck', stuck: [1] });
    expect(classify({ ...judge, done: false }, 'Claude usage limit reached').result).toBe('error');
    expect(classify({ ...judge, done: false, playerActions: 0 }).result).toBe('error');
  });
  it('count a step the story took by itself as one the player was stuck on, even when it finished', () => {
    expect(classify({ ...judge, steps: [{ step: 1, result: 'unaided' }, { step: 2, result: 'game' }] })).toMatchObject({ result: 'stuck', stuck: [2], why: 'finished with help' });
  });
  it('are planned as every item of a world with each of the three players', () => {
    const runs = plan({ worlds: ['granite'] });
    const items = ITEMS.filter((i) => i.world === 'granite').map((i) => i.id);
    expect(runs).toHaveLength(items.length * 3);
    expect(new Set(runs.map((r) => r.player))).toEqual(new Set(['careful', 'impatient', 'control']));
    expect(plan({ items: ['castlehill-story'], players: ['control'] })).toEqual([{ item: 'castlehill-story', player: 'control' }]);
  });
});

describe('the new worlds (one word a world)', () => {
  it('reads each world\'s story, jobs and errands from its own files', () => {
    expect(WORLDS).toEqual(expect.arrayContaining(['castlehill', 'granite', 'venice']));
    expect(jobIdsOf('granite')).toEqual(['granite-snack', 'granite-fish', 'granite-hay']);
    const ids = WORLD_ITEMS.map((i) => i.id);
    for (const w of WORLDS) {
      if (hasStory(w)) expect(ids).toContain(`${w}-story`);
      for (const kind of Object.hasOwn(ERRAND_SPOTS, w) ? errandsFor(w) : []) expect(ids).toContain(`${w}-errand-${kind}`);
    }
    expect(ITEMS.filter((i) => i.id === 'venice-errand-race')).toHaveLength(1); // (not counted twice with the older places' errands)
  });
  it('plays the story with everything laid out, and a job or an errand alone', () => {
    expect(itemById('castlehill-story').only).toBeUndefined();
    expect(itemById('granite-snack').only).toBe('granite-snack');
    expect(itemById('venice-errand-lend').only).toBe('errand-venice-lend');
  });
  it('plants a first walk in the world that the game\'s own loader keeps', () => {
    for (const id of ['castlehill-story', 'granite-hay', 'venice-errand-race']) {
      const item = itemById(id);
      const planted = plantedSave(item, item.place, 'tabby');
      expect(planted.area).toBe(item.world);
      expect(planted.walks[item.world]).toBe(0);
      expect(planted.unlocked.areas).toContain(item.world);
    }
    expect(plantedSave(itemById('granite-hay'), 'granite', 'tabby').placeStories.granite.done).toBe(1); // (Hay Day waits for the story)
  });
});
