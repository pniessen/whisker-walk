import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createProgression, sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { sanitizeEdition } from '../src/edition.js';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';

// Legacy Edition is retired (docs/superpowers/specs/2026-11-28-legacy-retirement-design.md).
// test/fixtures/saves/save-legacy-2026-11-28.json is a real Legacy save written through the public API by the build
// BEFORE the migration. It is never re-recorded. Everything in it must survive the move, and the only thing that
// reads differently in memory is `edition`.
useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const SAVE_KEY = 'whisker-walk-save';
const RAW = readFileSync(new URL('./fixtures/saves/save-legacy-2026-11-28.json', import.meta.url), 'utf8');
const FIXTURE = JSON.parse(RAW);
const storageOf = (raw) => {
  const map = new Map([[SAVE_KEY, raw]]);
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
};
const plain = (o) => JSON.parse(JSON.stringify(o));
const withoutEdition = ({ edition, ...rest }) => rest;

// Every leaf of `want` must be in `got`, equal (a later build may add fields).
function missingLeaves(want, got, path = '') {
  if (want !== null && typeof want === 'object') {
    if (got === null || typeof got !== 'object') return [`${path}: expected ${Array.isArray(want) ? 'an array' : 'an object'}`];
    return Object.keys(want).flatMap((key) => missingLeaves(want[key], got[key], `${path}/${key}`));
  }
  return Object.is(want, got) ? [] : [`${path}: ${JSON.stringify(want)} became ${JSON.stringify(got)}`];
}

describe('the frozen Legacy save', () => {
  it('has substance and says legacy', () => {
    expect(FIXTURE.edition).toBe('legacy');
    expect(FIXTURE.lifetimePoints).toBeGreaterThan(0);
    expect(FIXTURE.unlocked.areas.length).toBeGreaterThan(2);
    expect(FIXTURE.outfits.length).toBe(2);
    expect(FIXTURE.golden.length).toBe(2);
    expect(Object.keys(FIXTURE.journal).length).toBeGreaterThan(0);
    expect(FIXTURE.colony.cats.length).toBe(2);
    expect(FIXTURE.customCats.length).toBe(1);
  });

  it('loads as the one edition and keeps every other value', () => {
    const p = createProgression(storageOf(RAW));
    expect(p.state.edition).toBe('canon');
    expect(p.state.movedFromLegacy).toBe(true);
    expect(missingLeaves(withoutEdition(FIXTURE), plain(p.state))).toEqual([]);
    for (const key of ['points', 'lifetimePoints', 'golden', 'journal', 'outfits', 'customCats', 'unlocked', 'walks', 'colony', 'area', 'equipped', 'streak', 'keptOffers']) {
      // (`walks` also gains the ladder's reserved ids at 0, save format 13)
      const want = key === 'walks' ? { ...Object.fromEntries(RESERVED_PLACE_IDS.map((id) => [id, 0])), ...FIXTURE.walks } : FIXTURE[key];
      expect(plain(p.state)[key], key).toEqual(want);
    }
  });

  it('does not write on load and the movedFromLegacy flag is never stored', () => {
    const storage = storageOf(RAW);
    createProgression(storage);
    expect(storage.map.get(SAVE_KEY)).toBe(RAW);
    const p = createProgression(storageOf(RAW));
    p.addPoints(1); // any save
    expect(Object.keys(p.state)).not.toContain('movedFromLegacy');
    expect(Object.keys(p.state)).not.toContain('editionStored');
    const written = JSON.parse(p.state && JSON.stringify(p.state));
    expect('movedFromLegacy' in written).toBe(false);
    expect('editionStored' in written).toBe(false);
  });

  it('stage 1: it is written back as it came, with nothing else changed', () => {
    const storage = storageOf(RAW);
    const p = createProgression(storage);
    p.addPoints(5);
    const written = JSON.parse(storage.map.get(SAVE_KEY));
    expect(written.edition).toBe('legacy');
    expect(written.points).toBe(FIXTURE.points + 5);
    expect(withoutEdition({ ...written, points: FIXTURE.points, lifetimePoints: FIXTURE.lifetimePoints })).toEqual(withoutEdition(plain(createProgression(storageOf(RAW)).state)));
  });

  it('loading the written save again is a no-op', () => {
    const a = createProgression(storageOf(RAW));
    const again = createProgression(storageOf(JSON.stringify(a.state)));
    // (skills is the union of the records, which a load of the written save fills in; the records themselves are the same)
    expect({ ...plain(again.state), skills: [] }).toEqual({ ...plain(a.state), skills: [] });
    expect(again.state.movedFromLegacy).toBe(true);
  });

  it('a Clan-only place a Legacy kid was standing in is kept and real after the move', () => {
    const owned = { ...FIXTURE.unlocked, areas: [...FIXTURE.unlocked.areas, 'woods'] };
    const p = createProgression(storageOf(JSON.stringify({ ...FIXTURE, area: 'woods', unlocked: owned })));
    expect(p.state.area).toBe('woods');
    expect(p.state.unlocked.areas).toEqual(owned.areas);
  });

  it('junk and missing editions load as the one edition and are not marked moved', () => {
    for (const edition of ['sideways', 42, null, {}, 'canon', undefined]) {
      const p = createProgression(storageOf(JSON.stringify({ version: 4, edition })));
      expect(p.state.edition).toBe('canon');
      expect(p.state.movedFromLegacy).toBe(false);
      expect(JSON.parse(JSON.stringify(p.state)).edition).toBe('canon');
    }
    expect(sanitizeEdition('legacy')).toBe('canon');
  });
});

describe('an old cloud payload with edition legacy', () => {
  const sane = (raw) => sanitizeSave(raw);
  it('merges with itself to the same save, every field kept', () => {
    const local = sane(FIXTURE);
    const { save } = mergeSaves({ local, cloud: FIXTURE, base: null, now: 10, localAt: 10, cloudAt: 5 });
    expect(save.edition).toBe('canon');
    expect(missingLeaves(withoutEdition(FIXTURE), plain(save))).toEqual([]);
  });
  it('merged result is still written as legacy while either side says so (stage 1)', () => {
    const canonLocal = sane({ ...FIXTURE, edition: 'canon' });
    const { save } = mergeSaves({ local: canonLocal, cloud: FIXTURE, base: FIXTURE, now: 10, localAt: 10, cloudAt: 5 });
    expect(JSON.parse(JSON.stringify(save)).edition).toBe('legacy');
    expect(save.edition).toBe('canon');
  });
  it('a pull through replaceFromPayload moves the save and keeps everything', () => {
    const p = createProgression(storageOf('{}'));
    expect(p.replaceFromPayload(FIXTURE)).toBe(true);
    expect(p.state.edition).toBe('canon');
    // (a loaded cat that has walked is marked 'old' for the guide: cat login M5.3, not part of this move)
    expect(missingLeaves((({ tutorial, ...rest }) => withoutEdition(rest))(FIXTURE), plain(p.state))).toEqual([]);
  });
  it('an applied merge carries it too', () => {
    const p = createProgression(storageOf(RAW));
    expect(p.applyMerged({ ...FIXTURE, points: FIXTURE.points + 10 })).toBe(true);
    expect(p.state.edition).toBe('canon');
    expect(p.state.points).toBe(FIXTURE.points + 10);
  });
});
