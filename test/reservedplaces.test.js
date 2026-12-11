// The ladder's reserved place ids (src/reservedplaces.js, save formats 13 and 14): a save that holds one comes through a load and a
// merge whole, and nothing a player sees names one. A world that is built moves its id into the catalog; these keep holding.
import { describe, it, expect } from 'vitest';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';
import { CATALOG, createProgression, sanitizeSave, SAVE_KEY } from '../src/progression.js';
import { isDarkPlace } from '../src/progcatalogue.js';
import { effectiveArea, placeName } from '../src/edition.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { mergeJobs, recordFinish } from '../src/jobs/jobsave.js';
import { REGIONS } from '../src/regions.js';
import { LAYOUT, STREET_PLACES, GATE_PLACES, TOWN_PLACES } from '../src/worldmap.js';
import { TERRITORIES } from '../src/territories.js';
import { devWorldShortcut } from '../src/devworlds.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const LADDER = [
  'hollow', 'bonebrook', 'lake', 'fen', 'lakefen', 'venice', 'canal', 'skyreach', 'savanna', 'dunes',
  'greatwall', 'terraces', 'paris', 'clockbend', 'canyon', 'hillpath', 'polder', 'fjord', 'sunreed', 'windisle',
];
const dark = RESERVED_PLACE_IDS.filter(isDarkPlace);
const json = (/** @type {unknown} */ v) => JSON.parse(JSON.stringify(v));
const fresh = () => json(createProgression(memoryStorage({}, { removeItem: true })).state);

// A save from a build that has the world: every place a save can name it.
const holding = (/** @type {string} */ id) => ({
  ...fresh(),
  area: id,
  walks: { ...fresh().walks, [id]: 3 },
  unlocked: { ...fresh().unlocked, areas: ['neighborhood', id] },
  placeStories: { [id]: { step: 2, done: 1, flags: 5, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } },
  jobs: { last: { docks: '', reef: '', woods: '', [id]: `${id}-first` }, done: { [`${id}-first`]: 2 }, album: { docks: 0, woods: 0 } },
  race: { date: '2026-12-10', area: id, bestMs: 4000 },
  gifts: [{ area: id, spot: 'a' }],
  holidayFinds: { winter2026: { [id]: 2 } },
});
const kept = (/** @type {any} */ s, /** @type {string} */ id) => ({
  area: s.area, walks: s.walks[id], unlocked: s.unlocked.areas.includes(id), story: s.placeStories[id]?.step,
  last: s.jobs.last[id], done: s.jobs.done[`${id}-first`], race: s.race.area, gift: s.gifts.some((/** @type {any} */ g) => g.area === id), lights: s.holidayFinds.winter2026?.[id],
});
// Today's place is kept only for a place in the catalog (save format 13, docs/save-format.md); everything else comes through.
const whole = (/** @type {string} */ id) => ({ area: isDarkPlace(id) ? 'neighborhood' : id, walks: 3, unlocked: true, story: 2, last: `${id}-first`, done: 2, race: id, gift: true, lights: 2 });

describe('the reserved place ids', () => {
  it('holds every ladder world, each a plain lowercase id once', () => {
    for (const id of LADDER) expect(RESERVED_PLACE_IDS, `${id}: a reserved id is never removed`).toContain(id);
    for (const id of RESERVED_PLACE_IDS) expect(id).toMatch(/^[a-z]{3,20}$/);
    expect(new Set(RESERVED_PLACE_IDS).size).toBe(RESERVED_PLACE_IDS.length);
  });

  describe.each(RESERVED_PLACE_IDS)('%s', (id) => {
    it('comes through a load whole, and through the write and the load after it', () => {
      const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify(holding(id)) }, { removeItem: true });
      const first = createProgression(storage);
      expect(kept(first.state, id)).toEqual(whole(id));
      first.addPoints(0); // writes the save
      expect(kept(createProgression(storage).state, id)).toEqual(whole(id));
    });
    it('comes through a merge with a fresh save, both ways round', () => {
      const has = json(sanitizeSave(holding(id)));
      const a = mergeSaves({ local: has, cloud: fresh(), localAt: 2, cloudAt: 1 }).save;
      const b = mergeSaves({ local: fresh(), cloud: has, localAt: 1, cloudAt: 2 }).save;
      for (const save of [a, b]) {
        const got = kept(json(sanitizeSave(save)), id);
        expect({ ...got, area: whole(id).area }).toEqual(whole(id)); // (today's place is a choice: the merge's own rule picks a side)
      }
    });
    it('keeps a finished job as the place\'s last', () => {
      const state = /** @type {any} */ (fresh());
      recordFinish(state, id, `${id}-again`, 'test');
      expect(state.jobs.last[id]).toBe(`${id}-again`);
    });
  });
});

describe('nothing shows a reserved place that has no world on the map', () => {
  const onMap = [STREET_PLACES, GATE_PLACES, TOWN_PLACES, TERRITORIES].flatMap((l) => l.map((p) => p.areaId));
  const inRegions = REGIONS.flatMap((r) => [...r.members]);
  it('no catalog row (the menu and the area lists), map place, layout spot or region', () => {
    expect(dark.length).toBeGreaterThan(0);
    for (const id of dark) {
      expect(Object.keys(CATALOG.areas), id).not.toContain(id);
      expect(onMap, id).not.toContain(id);
      expect(Object.keys(LAYOUT), id).not.toContain(id);
      expect(inRegions, id).not.toContain(id);
      expect(placeName(id, 'canon', CATALOG), id).toBe('');
    }
  });
  it('a fresh save owns none and has walked none', () => {
    const s = fresh();
    for (const id of dark) {
      expect(s.unlocked.areas, id).not.toContain(id);
      expect(s.walks[id], id).toBe(0);
    }
  });
  it('today\'s place being one walks the town, and the save keeps the choice', () => {
    for (const id of dark) {
      const state = { area: id };
      expect(effectiveArea(state, CATALOG), id).toBe('neighborhood');
      expect(state.area).toBe(id);
      const progression = createProgression(memoryStorage({}, { removeItem: true }));
      progression.setArea(id); // a player cannot choose it
      expect(progression.state.area, id).toBe('neighborhood');
    }
  });
  it('turns no switch on by itself', () => {
    expect(devWorldShortcut()).toBeNull();
  });
});
