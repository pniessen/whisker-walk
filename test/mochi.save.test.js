// Mochi's saved record (design 5.2, "Change A"): one new id, `mochi`, in the existing story-record shape; the sanitizer, the
// writer and the merge are the existing ones. And the switch: off, a save and a walk are as they were.
import { describe, it, expect } from 'vitest';
import { STORY_PLACE_IDS, cleanRecord, cleanPlaceStories } from '../src/placestory/save.js';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';
import { writePlaceStory, storyRecord } from '../src/placestory/change.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { sanitizeSave } from '../src/progression.js';
import { KEY } from '../src/placestory/mochi/log.js';
import { createMochiLog } from '../src/placestory/mochi/log.js';
import { classify } from '../src/savekeys.js';
import { memoryStorage } from './helpers/storage.js';

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });

describe('the mochi record', () => {
  it('is one id more, last, and no story row (the arc is not a place story: it has no card in slice 1)', () => {
    const storied = STORY_PLACE_IDS.filter((id) => !RESERVED_PLACE_IDS.includes(id)); // (the ladder's reserved ids, save format 13, come after)
    expect(storied.at(-2)).toBe('mochi'); // (Pocket's `snowville`, save format 10, comes after it)
    expect(storied.at(-1)).toBe('snowville');
    expect(STORY_PLACE_IDS.filter((id) => id === 'mochi')).toHaveLength(1);
    expect(Object.keys(PLACE_STORIES)).not.toContain('mochi');
  });
  it('a save without it reads as today, and a save with it is cleaned like every record', () => {
    expect(sanitizeSave({ version: 4 }).placeStories).toEqual({});
    const out = cleanPlaceStories({ mochi: { step: 2, done: 0, flags: 1, keeps: 0, best: [], time: [], slot: [1, 6, 999, -1] }, nothing: { step: 3 } });
    expect(Object.keys(out)).toEqual(['mochi']);
    expect(out.mochi).toEqual(rec({ step: 2, flags: 1, slot: [1, 6, 255, 0, 0, 0, 0, 0] }));
    expect(sanitizeSave({ version: 4, placeStories: { mochi: { step: 2, flags: 1 } } }).placeStories.mochi).toMatchObject({ step: 2, flags: 1 });
    for (const bad of [null, 5, 'x', [], { mochi: 'x' }, { mochi: [1] }, { mochi: { step: 'two', flags: 1.5 } }]) expect(cleanPlaceStories(bad).mochi ?? rec()).toEqual(rec());
  });
  it('is written the way every story is: forward only, the slot free', () => {
    const state = { placeStories: {} };
    expect(writePlaceStory(state, 'mochi', { step: 1 })).toBe(true);
    expect(writePlaceStory(state, 'mochi', { step: 1 })).toBe(false);
    expect(writePlaceStory(state, 'mochi', { slot: [0, 2] })).toBe(true);
    expect(writePlaceStory(state, 'mochi', { slot: [0, 4] })).toBe(true);
    expect(writePlaceStory(state, 'mochi', { flags: 1, step: 2 })).toBe(true);
    expect(writePlaceStory(state, 'mochi', { slot: [0, 0] })).toBe(true);
    expect(writePlaceStory(state, 'mochi', { step: 1 })).toBe(false);
    expect(storyRecord(state, 'mochi')).toEqual(rec({ step: 2, flags: 1 }));
  });
  it('merges two devices: the further along keeps its slot, nothing earned is lost', () => {
    const local = { mochi: rec({ step: 1, slot: [1, 4] }) };
    const cloud = { mochi: rec({ step: 2, flags: 1, slot: [0, 0] }) };
    const merged = mergePlaceStories(local, cloud, undefined, false).mochi;
    expect(merged).toMatchObject({ step: 2, flags: 1, slot: [0, 0, 0, 0, 0, 0, 0, 0] });
    expect(mergePlaceStories(cloud, local, undefined, true).mochi).toEqual(merged);
    expect(mergePlaceStories({}, {}, undefined, false).mochi).toBeUndefined(); // (blank stays out)
  });
});

describe('the device log', () => {
  it('is a device key, kept when a cat starts over, and rows only ever hold numbers and plain words', () => {
    expect(classify(KEY)).toBe('kept');
    const store = memoryStorage({}, { removeItem: true });
    const log = createMochiLog(store);
    log.walk({ place: 'park', greeted: true, greetS: 4, metres: 120, putBack: 1, looks: 2, followed: 1 });
    log.beat({ lesson: 'up', ev: 'show', secs: 90, halves: 2 });
    const rows = log.entries();
    expect(rows.map((r) => r.t)).toEqual(['walk', 'beat']);
    for (const r of rows) for (const v of Object.values(r)) expect(['number', 'string', 'boolean']).toContain(typeof v);
    for (let i = 0; i < 300; i++) log.beat({ lesson: 'up', ev: 'show', secs: i, halves: 0 });
    expect(log.entries().length).toBeLessThanOrEqual(200);
    log.clear();
    expect(log.entries()).toEqual([]);
  });
});
