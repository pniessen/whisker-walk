// The play-test inventory (scripts/playtest/items.mjs): it covers the game's own job, errand and chapter tables, and its judge
// reads progress right for each kind of item.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ITEMS, CHAPTERS, runOrder, itemById } from '../scripts/playtest/items.mjs';
import { observe } from '../scripts/playtest/observe.mjs';
import { classify } from '../scripts/playtest/results.mjs';
import { nextPass } from '../scripts/playtest/batch.mjs';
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
    for (const place of Object.keys(ERRAND_SPOTS)) for (const kind of errandsFor(place)) expect(ids).toContain(`${place}-errand-${kind}`);
    expect(CHAPTERS).toEqual(STORY_DONE_STEP);
    expect(runOrder()).toHaveLength(ITEMS.length);
    expect(runOrder()[0].released).toBe(true);
    expect(runOrder().at(-1).released).toBe(false);
  });
  it('is written down as the committed list', () => {
    const md = readFileSync(new URL('../docs/reviews/playtest/inventory.md', import.meta.url), 'utf8');
    for (const i of ITEMS) expect(md).toContain(`\`${i.id}\``);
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
  it('are repeated only when stuck, up to three in all', () => {
    expect(nextPass([], 3)).toBe(1);
    expect(nextPass([{ result: 'passed' }], 3)).toBe(0);
    expect(nextPass([{ result: 'stuck' }], 3)).toBe(2);
    expect(nextPass([{ result: 'stuck' }, { result: 'passed' }], 3)).toBe(3);
    expect(nextPass([{ result: 'stuck' }, { result: 'stuck' }, { result: 'stuck' }], 3)).toBe(0);
    expect(nextPass([{ result: 'error' }, { result: 'error' }, { result: 'error' }], 3)).toBe(0);
  });
});
