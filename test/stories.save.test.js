// The Long Leap stories' saved state (docs/superpowers/specs/2026-12-03-long-leap-stories-design.md, "Shared rules"):
// lightstory { pebble: 0|1|2 } and roofstory { magpie: 0|1|2 }, additive, sanitised, merged as the larger number.
import { describe, it, expect } from 'vitest';
import { createProgression, sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { pebbleDue, leapStoryPending, magpieStarted, STORY_CHARM } from '../src/stories/save.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
const saveOf = (storage) => createProgression(storage);

describe('the shape', () => {
  it('a fresh save has both stories not started', () => {
    const s = fresh();
    expect(s.lightstory).toEqual({ pebble: 0 });
    expect(s.roofstory).toEqual({ magpie: 0 });
  });
  it('an old save without them loads unchanged apart from the two defaults', () => {
    const old = JSON.parse(JSON.stringify(fresh({ points: 12, walks: { lighthouse: 3 }, journal: { lhjobkitten: 2 } })));
    delete old.lightstory; delete old.roofstory;
    const s = sanitizeSave(old);
    expect(s.points).toBe(12);
    expect(s.journal.lhjobkitten).toBe(2);
    expect(s.unlocked.accessories).not.toContain(STORY_CHARM);
    const rest = { ...JSON.parse(JSON.stringify(s)) };
    delete rest.lightstory; delete rest.roofstory;
    expect(rest).toEqual(old);
  });
  it('keeps only the numbers 0, 1 and 2', () => {
    for (const bad of [3, -1, 1.5, '2', null, undefined, {}, [], NaN, true]) {
      expect(fresh({ lightstory: { pebble: bad } }).lightstory).toEqual({ pebble: 0 });
      expect(fresh({ roofstory: { magpie: bad } }).roofstory).toEqual({ magpie: 0 });
    }
    for (const junk of ['x', 7, null, [2]]) expect(fresh({ lightstory: junk, roofstory: junk })).toMatchObject({ lightstory: { pebble: 0 }, roofstory: { magpie: 0 } });
    expect(fresh({ lightstory: { pebble: 2, extra: 9 } }).lightstory).toEqual({ pebble: 2 });
  });
});

describe('writing', () => {
  it('only moves forward, and is saved', () => {
    const storage = memoryStorage();
    const p = saveOf(storage);
    expect(p.recordStory('pebble', 1)).toBe(true);
    expect(p.recordStory('pebble', 1)).toBe(false);
    expect(p.recordStory('pebble', 2)).toBe(true);
    expect(p.recordStory('pebble', 1)).toBe(false);
    expect(p.recordStory('nonsense', 2)).toBe(false);
    expect(p.recordStory('magpie', 9)).toBe(false);
    expect(saveOf(storage).state.lightstory.pebble).toBe(2);
    expect(saveOf(storage).state.roofstory.magpie).toBe(0);
  });
  it('the magpie story done owns the Magpie\'s Treasure charm, at once and after a load, and it cannot be bought', () => {
    const storage = memoryStorage();
    const p = saveOf(storage);
    p.recordStory('magpie', 1);
    expect(p.state.unlocked.accessories).not.toContain(STORY_CHARM);
    p.recordStory('magpie', 2);
    expect(p.state.unlocked.accessories).toContain(STORY_CHARM);
    expect(saveOf(storage).state.unlocked.accessories).toContain(STORY_CHARM);
    expect(fresh({ roofstory: { magpie: 2 } }).unlocked.accessories).toContain(STORY_CHARM);
    expect(CATALOG.accessories[STORY_CHARM]).toMatchObject({ name: 'Magpie\'s Treasure', slot: 'collar', price: 0, prize: true });
    expect(saveOf(memoryStorage()).canBuy('accessories', STORY_CHARM)).toBe(false);
  });
});

describe('merging two devices', () => {
  const both = (l, c) => mergeSaves({ local: fresh(l), cloud: fresh(c) }).save;
  it('takes the larger number, either way round', () => {
    expect(both({ lightstory: { pebble: 2 } }, { lightstory: { pebble: 1 } }).lightstory.pebble).toBe(2);
    expect(both({ lightstory: { pebble: 0 } }, { lightstory: { pebble: 1 } }).lightstory.pebble).toBe(1);
    expect(both({ roofstory: { magpie: 1 } }, {}).roofstory.magpie).toBe(1);
    expect(both({}, { roofstory: { magpie: 2 } }).roofstory.magpie).toBe(2);
  });
  it('a cloud save from a build without the fields never takes a story back, and the charm stays', () => {
    const cloud = JSON.parse(JSON.stringify(fresh()));
    delete cloud.lightstory; delete cloud.roofstory;
    const r = mergeSaves({ local: fresh({ lightstory: { pebble: 2 }, roofstory: { magpie: 2 } }), cloud });
    expect(r.save.lightstory.pebble).toBe(2);
    expect(r.save.roofstory.magpie).toBe(2);
    expect(r.save.unlocked.accessories).toContain(STORY_CHARM);
    expect(r.changed.cloud).toBe(true);
  });
});

describe('the rules', () => {
  const s = (pebble, kitten = 0) => ({ lightstory: { pebble }, journal: { lhjobkitten: kitten } });
  it('Pebble\'s chapter is due after the kitten job has been done twice, stays while started, and never returns', () => {
    expect(pebbleDue(s(0, 0))).toBe(false);
    expect(pebbleDue(s(0, 1))).toBe(false);
    expect(pebbleDue(s(0, 2))).toBe(true);
    expect(pebbleDue(s(1, 0))).toBe(true);
    expect(pebbleDue(s(2, 9))).toBe(false);
    expect(pebbleDue(null)).toBe(false);
  });
  it('the magpie story is under way only at 1', () => {
    expect([0, 1, 2].map((m) => magpieStarted({ roofstory: { magpie: m } }))).toEqual([false, true, false]);
  });
  it('a place job waits until that place\'s story is told', () => {
    expect(leapStoryPending('lighthouse', { lightstory: { pebble: 1 } })).toBe(true);
    expect(leapStoryPending('lighthouse', { lightstory: { pebble: 2 } })).toBe(false);
    expect(leapStoryPending('roofs', { roofstory: { magpie: 0 } })).toBe(true);
    expect(leapStoryPending('roofs', { roofstory: { magpie: 2 } })).toBe(false);
    expect(leapStoryPending('park', {})).toBe(false);
  });
});
