// The save's format number (a build never writes over a newer save), unknown keys carried through,
// and the time of the last choice change (changedAt) that "the side saved later wins" compares.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { createCloudSync }from '../src/game/cloudsync.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { SAVE_FORMAT, SAVE_VERSION_LIMIT, saveIsNewer, cleanChangedAt, carryUnknown, createChangeStamp, CARRY_KEYS_MAX, CARRY_VALUE_MAX, CARRY_TOTAL_MAX, CHANGED_AT_MIN } from '../src/saveformat.js';
import { createProgression, sanitizeSave, freshStateKeys, SAVE_VERSION, CATALOG, SAVE_KEY } from '../src/progression.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const NOW = Date.now();

describe('the format number', () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/save-keys.json', import.meta.url), 'utf8'));
  const formats = Object.keys(fixture.formats).map(Number).sort((a, b) => a - b);
  it('SAVE_VERSION_LIMIT is the SAVE_VERSION of progression.js', () => {
    expect(SAVE_VERSION_LIMIT).toBe(SAVE_VERSION);
  });
  it('the recorded key lists go up by one format at a time, and each holds all the one before', () => {
    expect(formats).toEqual(formats.map((_, i) => i + 1));
    for (let i = 1; i < formats.length; i++) {
      const before = fixture.formats[formats[i - 1]];
      for (const k of before) expect(fixture.formats[formats[i]], `format ${formats[i]} lost the key "${k}"`).toContain(k);
    }
  });
  it('SAVE_FORMAT is the newest recorded format', () => {
    expect(SAVE_FORMAT).toBe(formats[formats.length - 1]);
  });
  it('a fresh save has exactly the keys recorded for SAVE_FORMAT: a new key needs a bump (docs/save-format.md)', () => {
    const now = [...freshStateKeys()].sort();
    const recorded = fixture.formats[SAVE_FORMAT];
    const added = now.filter((k) => !recorded.includes(k));
    const gone = recorded.filter((k) => !now.includes(k));
    expect(added, `new save key(s) ${added}: raise SAVE_FORMAT in src/saveformat.js and add the next entry to test/fixtures/save-keys.json`).toEqual([]);
    expect(gone, `save key(s) ${gone} are gone from a fresh save: older builds still write them, so keep them or record why`).toEqual([]);
  });
  // docs/save-format.md "Log of bumps": one "- N (date): ..." or "- N: ..." line per format after 1.
  const logSection = readSource('docs/save-format.md').split(/^## Log of bumps$/m)[1]?.split(/^## /m)[0] ?? '';
  const log = [...logSection.matchAll(/^- (\d+)(?: \([^)]*\))?: (.*)$/gm)].map((m) => ({ format: Number(m[1]), text: m[2] }));
  it('the doc\'s log ends at SAVE_FORMAT and names only recorded formats', () => {
    expect(log.at(-1)?.format, 'the last log entry in docs/save-format.md must be SAVE_FORMAT').toBe(SAVE_FORMAT);
    for (const { format } of log) expect(formats, `log entry ${format} has no list in test/fixtures/save-keys.json`).toContain(format);
  });
  it('a format adds only the keys its log line names (in backticks), and none if the line says "no new key"', () => {
    for (let i = 1; i < formats.length; i++) {
      const format = formats[i];
      const lines = log.filter((e) => e.format === format);
      expect(lines.length, `docs/save-format.md needs one log line for format ${format}`).toBe(1);
      const { text } = lines[0];
      const added = fixture.formats[format].filter((k) => !fixture.formats[formats[i - 1]].includes(k));
      expect(added.filter((k) => !text.includes(`\`${k}\``)), `format ${format} adds key(s) its log line does not name`).toEqual([]);
      if (/\bno new (top-level )?key\b/i.test(text)) expect(added, `format ${format}'s log line says "no new key"`).toEqual([]);
    }
  });
  it('a save carries it, and an older save is lifted to this build\'s', () => {
    expect(sanitizeSave({ version: 4 }).format).toBe(SAVE_FORMAT);
    expect(sanitizeSave({ version: 4, format: 0 }).format).toBe(SAVE_FORMAT);
    expect(sanitizeSave({ version: 4, format: 'x' }).format).toBe(SAVE_FORMAT);
    expect(sanitizeSave({ version: 4, format: SAVE_FORMAT + 3 }).format).toBe(SAVE_FORMAT + 3);
    expect(sanitizeSave({ version: 4, format: 1e9 }).format).toBe(SAVE_FORMAT);
  });
  it('saveIsNewer: a higher format or version only', () => {
    expect(saveIsNewer({ version: 4, format: SAVE_FORMAT })).toBe(false);
    expect(saveIsNewer({ version: 4 })).toBe(false);
    expect(saveIsNewer({ version: 4, format: SAVE_FORMAT + 1 })).toBe(true);
    expect(saveIsNewer({ version: 5 })).toBe(true);
    expect(saveIsNewer(null)).toBe(false);
    expect(saveIsNewer('x')).toBe(false);
  });
});

describe('reserved place ids (format 13, src/reservedplaces.js)', () => {
  const mine = { version: 4, walks: { hollow: 3, bonebrook: 1 }, unlocked: { areas: ['hollow', 'lakefen', 'nowhere'] }, area: 'bonebrook', placeStories: { bonebrook: { step: 2 } }, jobs: { last: { hollow: 'hollow-apple' } } };
  it('a load keeps their walk counts, stories, unlocks and jobs "last"; today\'s place still has to be in the catalog', () => {
    const s = sanitizeSave(mine);
    expect(s.walks).toMatchObject({ hollow: 3, bonebrook: 1, lakefen: 0 });
    expect(s.unlocked.areas).toEqual(['hollow', 'lakefen', 'neighborhood']);
    expect(s.area).toBe('neighborhood');
    expect(s.placeStories.bonebrook.step).toBe(2);
    expect(s.jobs.last.hollow).toBe('hollow-apple');
  });
  it('a merge keeps them from either side', () => {
    const m = mergeSaves({ local: sanitizeSave({ version: 4 }), cloud: sanitizeSave(mine) }).save;
    expect(m.walks.hollow).toBe(3);
    expect(m.unlocked.areas).toEqual(expect.arrayContaining(['hollow', 'lakefen']));
    expect(m.placeStories.bonebrook.step).toBe(2);
    expect(m.jobs.last.hollow).toBe('hollow-apple');
  });
});

describe('changedAt is sanitized', () => {
  it('keeps a recent time; drops none, junk, the distant past and the future', () => {
    expect(cleanChangedAt(NOW - 5000, NOW)).toBe(NOW - 5000);
    expect(cleanChangedAt(NOW + 60_000, NOW)).toBe(NOW + 60_000); // a little clock skew
    for (const bad of [0, -1, 1.5, '1', null, undefined, NaN, CHANGED_AT_MIN - 1, NOW + 3_600_000, 1e20]) expect(cleanChangedAt(bad, NOW)).toBe(0);
    expect(sanitizeSave({ version: 4, changedAt: NOW - 10 }).changedAt).toBe(NOW - 10);
    expect(sanitizeSave({ version: 4, changedAt: Date.now() + 86_400_000 }).changedAt).toBe(0);
  });
});

describe('unknown keys are carried, capped, never read', () => {
  it('a key a newer build added survives the cleaner, a nested one too', () => {
    const s = sanitizeSave({ version: 4, format: 2, hats: { a: [1, 2, { b: 'c' }] }, mood: 'calm' });
    expect(s.hats).toEqual({ a: [1, 2, { b: 'c' }] });
    expect(s.mood).toBe('calm');
    expect(JSON.parse(JSON.stringify(s)).hats).toEqual(s.hats);
  });
  it('it never overwrites a key this build knows, and a bad name is dropped', () => {
    const out = carryUnknown({ points: 'x', 'bad name': 1, __proto__x: 1, '1x': 2, ok: 3 }, { points: 0 });
    expect(out).toEqual({ ok: 3 });
    const evil = JSON.parse('{"__proto__": {"polluted": true}, "constructor": 1, "fine": 1}');
    const s = sanitizeSave({ version: 4, ...evil });
    expect(Object.getPrototypeOf(s)).toBe(Object.prototype);
    expect({}.polluted).toBeUndefined();
    expect(s.fine).toBe(1);
  });
  it('is size-capped: per key, in all, and in number', () => {
    const big = 'x'.repeat(CARRY_VALUE_MAX);
    expect(Object.keys(carryUnknown({ a: big }, {}))).toEqual([]); // the quotes push it over
    const many = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`k${i}`, 1]));
    expect(Object.keys(carryUnknown(many, {})).length).toBe(CARRY_KEYS_MAX);
    const chunky = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`c${i}`, 'y'.repeat(3000)]));
    const kept = carryUnknown(chunky, {});
    expect(JSON.stringify(Object.values(kept)).length).toBeLessThanOrEqual(CARRY_TOTAL_MAX + 20);
    expect(Object.keys(kept).length).toBeLessThan(10);
  });
  it('no unknown key lands in a fresh save, and none is added by a known one', () => {
    expect(Object.keys(sanitizeSave({ version: 4 })).sort()).toEqual([...freshStateKeys()].sort());
  });
});

describe('the merge', () => {
  const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
  it('carries a key only one side knows, and takes the later side\'s when both have it', () => {
    const l = fresh({ hats: 1, only: 'local' });
    const c = fresh({ hats: 2, other: 'cloud' });
    const later = mergeSaves({ local: l, cloud: c, localAt: 1, cloudAt: 5 }).save;
    expect(later).toMatchObject({ hats: 2, only: 'local', other: 'cloud' });
    const mine = mergeSaves({ local: l, cloud: c, localAt: 9, cloudAt: 5 }).save;
    expect(mine.hats).toBe(1);
  });
  it('format and changedAt follow the larger', () => {
    const r = mergeSaves({ local: fresh({ format: SAVE_FORMAT - 1, changedAt: NOW - 100 }), cloud: fresh({ changedAt: NOW - 50 }) }).save;
    expect(r.format).toBe(SAVE_FORMAT);
    expect(r.changedAt).toBe(NOW - 50);
  });
  const area = (cat, changedAt) => fresh({ equipped: { cat }, unlocked: { cats: ['tabby', 'siamese'], accessories: [], areas: [] }, changedAt });
  it('a choice both sides changed goes to the side whose own change is later, not to this device', () => {
    // the cloud changed it later; this device is "now" (the old rule would have kept this device's)
    const r = mergeSaves({ local: area('tabby', NOW - 9000), cloud: area('siamese', NOW - 1000), base: { equipped: { cat: 'x' } }, now: NOW, localAt: NOW, cloudAt: NOW - 2000 }).save;
    expect(r.equipped.cat).toBe('siamese');
    const r2 = mergeSaves({ local: area('tabby', NOW - 1000), cloud: area('siamese', NOW - 9000), base: { equipped: { cat: 'x' } }, now: NOW, localAt: NOW, cloudAt: NOW + 1 }).save;
    expect(r2.equipped.cat).toBe('tabby');
  });
  it('a tie goes to this device', () => {
    const r = mergeSaves({ local: area('tabby', NOW - 500), cloud: area('siamese', NOW - 500), base: { equipped: { cat: 'x' } } }).save;
    expect(r.equipped.cat).toBe('tabby');
  });
  it('a side with no changedAt keeps today\'s rule (the cloud\'s save time against now)', () => {
    const base = { equipped: { cat: 'x' } };
    const old = mergeSaves({ local: area('tabby', 0), cloud: area('siamese', NOW - 1), base, now: NOW, localAt: NOW, cloudAt: NOW - 5 }).save;
    expect(old.equipped.cat).toBe('tabby'); // this device is "now"
    const later = mergeSaves({ local: area('tabby', NOW - 1), cloud: area('siamese', 0), base, now: NOW, localAt: 10, cloudAt: 20 }).save;
    expect(later.equipped.cat).toBe('siamese');
  });
  it('with no base, a save that never recorded a choice does not beat one that did', () => {
    const merge = (l, c) => mergeSaves({ local: area('tabby', l), cloud: area('siamese', c), now: NOW, localAt: NOW, cloudAt: NOW - 5 }).save.equipped.cat;
    expect(merge(0, NOW - 9000)).toBe('siamese');
    expect(merge(NOW - 1000, NOW - 9000)).toBe('tabby'); // a choice made on this device since: the later change
    expect(merge(0, 0)).toBe('tabby'); // neither recorded one: today's rule
    expect(merge(NOW - 1000, 0)).toBe('tabby');
  });
});

describe('the device stamps a choice change', () => {
  it('a changed choice moves changedAt; a counter, a load and a repeat do not', () => {
    let clock = NOW - 100_000;
    const stamp = createChangeStamp(() => clock);
    const s = { equipped: { cat: 'a' }, area: 'x', changedAt: 0 };
    stamp.reset(s);
    stamp.stamp(s);
    expect(s.changedAt).toBe(0);
    s.points = 3; stamp.stamp(s);
    expect(s.changedAt).toBe(0);
    clock += 10; s.equipped = { cat: 'b' }; stamp.stamp(s);
    expect(s.changedAt).toBe(clock);
    const was = s.changedAt; clock += 10; stamp.stamp(s);
    expect(s.changedAt).toBe(was);
  });
  it('in the real save: equipping writes changedAt to storage, opening the game does not', () => {
    const raw = memoryStorage({}, { removeItem: true, expose: 'm' });
    const p = createProgression(raw);
    expect(p.state.changedAt).toBe(0);
    p.state.unlocked.cats.push('siamese');
    p.equipCat('siamese');
    expect(p.state.changedAt).toBeGreaterThan(NOW - 5000);
    expect(JSON.parse(raw.getItem(SAVE_KEY)).changedAt).toBe(p.state.changedAt);
    const again = createProgression(raw);
    expect(again.state.changedAt).toBe(p.state.changedAt);
    expect(JSON.parse(raw.getItem(SAVE_KEY)).format).toBe(SAVE_FORMAT);
  });
});

// ---- a build that meets a newer save in the cloud ------------------------------------------------
const CODE = 'PLUM-OTTER-CROW-42';
const SECRET = 'row-secret-of-the-cat';
function world({ cloudSave }) {
  const s = { rev: 3, payload: { save: cloudSave, album: { version: 1, photos: [] }, savedAt: 5000 }, writes: 0, calls: [] };
  const cloud = {
    peekSave: async () => { s.calls.push('peek'); return { status: 'ok', rev: s.rev, lifetime: 0 }; },
    syncSave: async (_c, _s, baseRev, payload) => {
      s.calls.push('sync');
      if (baseRev !== s.rev) { const { album: _a, ...rest } = s.payload; return { status: 'merge', rev: s.rev, payload: rest }; }
      s.writes += 1; s.payload = { ...JSON.parse(JSON.stringify(payload)) }; s.rev += 1; return { status: 'ok', rev: s.rev };
    },
    saveToCloud: async () => { s.calls.push('upsert'); s.writes += 1; return 'updated'; },
    loadFromCloud: async () => ({ payload: JSON.parse(JSON.stringify(s.payload)), secret: SECRET, lifetime: 0 }),
  };
  const raw = memoryStorage({}, { removeItem: true, expose: 'm' });
  raw.setItem('whisker-walk-cloudcode', CODE); raw.setItem('whisker-walk-cloudsecret', SECRET);
  const progression = createProgression(raw);
  progression.setPetName('Pickle');
  const dev = { toasts: [], statuses: [], raw, progression };
  dev.sync = createCloudSync({
    MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage: raw, progression, album: { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload() {} },
    cloudToast: (t) => dev.toasts.push(t), makeCloud: () => cloud, onCatStatus: (st) => dev.statuses.push(st),
  }).sync;
  return { s, dev };
}

describe('a build that sees a newer save in the cloud', () => {
  const newerSave = () => ({ ...JSON.parse(JSON.stringify(sanitizeSave({ version: 4, lifetimePoints: 500, petName: 'Pickle' }))), format: SAVE_FORMAT + 1, hats: ['a'] });

  it('catch-up: never writes over it, says one calm line once, then stays quiet', async () => {
    const { s, dev } = world({ cloudSave: newerSave() });
    const before = JSON.stringify(s.payload);
    expect(await dev.sync.catchUp()).toBe('newer');
    expect(s.writes).toBe(0);
    expect(JSON.stringify(s.payload)).toBe(before);
    expect(dev.toasts).toHaveLength(1);
    expect(dev.toasts[0]).toMatch(/Update the game/);
    expect(dev.toasts[0]).toMatch(/Pickle/);
    expect(dev.statuses.at(-1)).toBe('newer');
    // a walk ends: the push is paused, with no network at all
    const calls = s.calls.length;
    dev.sync.autoSync();
    await vi.waitFor(() => expect(s.calls.length).toBe(calls));
    const r = await dev.sync.syncNow();
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/Update the game/);
    expect(s.writes).toBe(0);
    expect(dev.toasts).toHaveLength(1);
    expect(dev.sync.catStatus().state).toBe('newer');
    expect(dev.sync.catStatus().line).toMatch(/Update the game/); // the sheet's line
  });
  it('a push (after a walk) meets it too and does not overwrite it', async () => {
    const { s, dev } = world({ cloudSave: newerSave() });
    const r = await dev.sync.syncNow();
    expect(r.ok).toBe(false);
    expect(s.writes).toBe(0);
    expect(s.payload.save.hats).toEqual(['a']);
  });
  it('a newer save VERSION is held the same way', async () => {
    const { s, dev } = world({ cloudSave: { ...newerSave(), format: 1, version: SAVE_VERSION + 1 } });
    expect(await dev.sync.catchUp()).toBe('newer');
    expect(s.writes).toBe(0);
  });
  it('a save of this build\'s own format goes on as always', async () => {
    const { s, dev } = world({ cloudSave: { ...newerSave(), format: SAVE_FORMAT, hats: undefined } });
    expect(await dev.sync.catchUp()).not.toBe('newer');
    expect(s.writes).toBeGreaterThan(0);
    expect(dev.toasts.join(' ')).not.toMatch(/Update the game/);
  });
  it('Load from cloud refuses it, in the same words', async () => {
    const { dev } = world({ cloudSave: newerSave() });
    const r = await dev.sync.previewLoad(CODE);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Update the game/);
  });
  it('merged together with unknown keys intact: what a newer build wrote is not dropped on this side', () => {
    const merged = mergeSaves({ local: sanitizeSave({ version: 4, points: 5 }), cloud: newerSave() }).save;
    expect(merged.hats).toEqual(['a']);
    expect(merged.format).toBe(SAVE_FORMAT + 1);
  });
});
