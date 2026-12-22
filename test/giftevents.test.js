// Gift events (the birthday): the event window, the save's
// `events` field, progression.hasEvent, and what the two birthday codes give.
// The real codes are never here: a code is hashed only from TEST_CODE below,
// and the codes' rewards are taken from the table by their labels.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createProgression, CATALOG } from '../src/progression.js';
import { BIRTHDAY_EVENT, BIRTHDAY_KITTEN, eventWindowOpen, sanitizeEvents, eventWear, eventWearOnOpen, eventPresent, setEventWindow, localDay, EVENTS_MAX } from '../src/giftevents.js';
import { REDEEM_CODES } from '../src/redeemcodes.js';
import { createRedeemer, normalizeCode, hashCode, redeemMessage } from '../src/redeem.js';
import { sanitizeSave, SAVE_KEY } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { mergeJobs } from '../src/jobs/jobsave.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}
const KEY = 'whisker-walk-save';
const H = 'ab'.repeat(32);
const H2 = 'cd'.repeat(32);
// what her code lists, and what the event itself gives (the Birthday Hat too)
const CODE_WEAR = ['partyhat', 'bdayrosette', 'bdayballoon', 'cakecharm'];
const BDAY_WEAR = [...CODE_WEAR, 'birthdayhat'];
const TEST_CODE = 'TEST-ONLY-CAKE-2Z9Q';
// how a save from before the date-free id spells the birthday (a made-up day)
const OLD = 'bday-2000-01-01';
useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

describe('the event window', () => {
  beforeEach(() => setEventWindow(BIRTHDAY_EVENT, [2000, 1, 2]));
  afterEach(() => setEventWindow(BIRTHDAY_EVENT, undefined));
  it('with no window set it is not on now', () => {
    setEventWindow(BIRTHDAY_EVENT, undefined);
    expect(eventWindowOpen(BIRTHDAY_EVENT)).toBe(false);
    expect(eventWindowOpen(OLD, new Date(2000, 0, 1))).toBe(false);
  });
  it('is open on the day and the next, to midnight local time', () => {
    expect(eventWindowOpen(BIRTHDAY_EVENT, new Date(2000, 0, 1, 9, 0))).toBe(true);
    expect(eventWindowOpen(BIRTHDAY_EVENT, new Date(2000, 0, 2, 23, 59, 59))).toBe(true);
    expect(eventWindowOpen(BIRTHDAY_EVENT, new Date(2000, 0, 3, 0, 0, 0))).toBe(false);
    expect(eventWindowOpen(BIRTHDAY_EVENT, new Date(2001, 0, 1))).toBe(false);
  });
  it('is shut for an unknown id or a bad clock', () => {
    expect(eventWindowOpen('bday-1-1', new Date(2000, 0, 1))).toBe(false);
    expect(eventWindowOpen('__proto__', new Date(2000, 0, 1))).toBe(false);
    expect(eventWindowOpen(BIRTHDAY_EVENT, NaN)).toBe(false);
  });
  it('a local day key', () => {
    expect(localDay(new Date(2000, 0, 1, 23, 30))).toBe('2000-01-01');
    expect(localDay(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  });
  it('sanitizeEvents keeps known ids once each', () => {
    expect(sanitizeEvents([BIRTHDAY_EVENT, 'nope', 7, BIRTHDAY_EVENT, '__proto__'])).toEqual([BIRTHDAY_EVENT]);
    expect(sanitizeEvents('x')).toEqual([]);
    expect(sanitizeEvents(Array(EVENTS_MAX * 3).fill(BIRTHDAY_EVENT))).toEqual([BIRTHDAY_EVENT]);
    expect(eventWear(BIRTHDAY_EVENT)).toEqual(BDAY_WEAR);
    expect(eventWear('nope')).toEqual([]);
  });
});

describe('the save keeps events, and hasEvent reads them', () => {
  let storage, p;
  beforeEach(() => { storage = fakeStorage(); p = createProgression(storage); });

  it('a fresh save has none', () => {
    expect(p.state.events).toEqual([]);
    expect(p.hasEvent(BIRTHDAY_EVENT)).toBe(false);
    expect(p.hasEvent('__proto__')).toBe(false);
    expect(p.hasEvent(undefined)).toBe(false);
  });

  it('an older save with no events field loads with none, and keeps the rest', () => {
    const q = createProgression(fakeStorage({ [KEY]: JSON.stringify({ ...p.state, points: 12, events: undefined }) }));
    expect(q.state.events).toEqual([]);
    expect(q.state.points).toBe(12);
  });

  it('junk in events is dropped on load', () => {
    const q = createProgression(fakeStorage({ [KEY]: JSON.stringify({ ...p.state, events: ['x', BIRTHDAY_EVENT, { a: 1 }] }) }));
    expect(q.state.events).toEqual([BIRTHDAY_EVENT]);
    expect(q.hasEvent(BIRTHDAY_EVENT)).toBe(true);
  });

  it('a code with an event adds it once and says so', () => {
    const r = p.redeemCode(H, { points: 0, accessories: [], cats: [], events: [BIRTHDAY_EVENT, 'nope'] });
    expect(r.ok).toBe(true);
    expect(r.events).toEqual([BIRTHDAY_EVENT]);
    expect(p.hasEvent(BIRTHDAY_EVENT)).toBe(true);
    p.redeemCode(H2, { events: [BIRTHDAY_EVENT] });
    expect(p.state.events).toEqual([BIRTHDAY_EVENT]);
    // it survives a reload
    expect(createProgression(storage).hasEvent(BIRTHDAY_EVENT)).toBe(true);
  });

  it('a code with no event leaves events alone; confetti is passed back, never kept', () => {
    const r = p.redeemCode(H, { points: 0, accessories: ['partyhat'], cats: [], confetti: true });
    expect(r.events).toBeUndefined();
    expect(r.confetti).toBe(true);
    expect(p.state.events).toEqual([]);
    expect(JSON.stringify(p.state)).not.toMatch(/confetti/);
    expect(p.redeemCode(H2, { points: 5 }).confetti).toBeUndefined();
  });

  it('the birthday outfits are code-only: a code unlocks them, the shop never sells them', () => {
    for (const id of BDAY_WEAR) {
      expect(CATALOG.accessories[id].code).toBe(true);
      expect(p.canBuy('accessories', id)).toBe(false);
    }
    const r = p.redeemCode(H, { points: 0, accessories: BDAY_WEAR, cats: [] });
    expect(r.items.map((it) => it.id)).toEqual(BDAY_WEAR);
    for (const id of BDAY_WEAR) expect(p.isUnlocked('accessories', id)).toBe(true);
  });

  it('a save with the birthday owns its outfits, even if the list lost them', () => {
    const q = createProgression(fakeStorage({ [KEY]: JSON.stringify({ ...p.state, events: [BIRTHDAY_EVENT] }) }));
    for (const id of BDAY_WEAR) expect(q.isUnlocked('accessories', id)).toBe(true);
  });

  it('a save that opened the code before the Birthday Hat existed gains it on load, unworn', () => {
    const before = { ...p.state, events: [BIRTHDAY_EVENT], unlocked: { ...p.state.unlocked, accessories: ['bell', 'bandana', ...CODE_WEAR] } };
    const q = createProgression(fakeStorage({ [KEY]: JSON.stringify(before) }));
    expect(q.isUnlocked('accessories', 'birthdayhat')).toBe(true);
    expect(q.state.equipped.head).toBe(null);
    // and a save without the event never has it
    const r = createProgression(fakeStorage({ [KEY]: JSON.stringify({ ...before, events: [] }) }));
    expect(r.isUnlocked('accessories', 'birthdayhat')).toBe(false);
  });

  it('opening the event gives its own outfits at once and names them', () => {
    const r = p.redeemCode(H, { points: 0, accessories: CODE_WEAR, cats: [], events: [BIRTHDAY_EVENT] });
    expect(r.items.map((it) => it.id)).toEqual(BDAY_WEAR);
    expect(p.isUnlocked('accessories', 'birthdayhat')).toBe(true);
  });

  it('opening the birthday puts the Birthday Hat on her cat at once, in the same save', () => {
    p.equipAccessory('bell');
    p.redeemCode(H, { points: 0, accessories: CODE_WEAR, cats: [], events: [BIRTHDAY_EVENT] });
    expect(p.state.equipped.head).toBe('birthdayhat');
    // the rest of what she wears stays as it was
    expect(p.state.equipped.collar).toBe('bell');
    // and it is saved, not only in memory
    const q = createProgression(fakeStorage({ [KEY]: JSON.stringify(p.state) }));
    expect(q.state.equipped.head).toBe('birthdayhat');
  });

  it('only the opening puts it on: a hat she later takes off stays off', () => {
    p.redeemCode(H, { events: [BIRTHDAY_EVENT] });
    p.state.equipped.head = null;
    p.redeemCode(H2, { events: [BIRTHDAY_EVENT] });
    expect(p.state.equipped.head).toBe(null);
  });

  it('a code with no event never changes what the cat wears', () => {
    p.redeemCode(H, { points: 0, accessories: ['partyhat'], cats: [], confetti: true });
    expect(p.state.equipped.head).toBe(null);
  });

  it('a cloud load keeps this device\'s events', () => {
    p.redeemCode(H, { events: [BIRTHDAY_EVENT] });
    const older = JSON.parse(JSON.stringify(p.state));
    delete older.events;
    p.replaceFromPayload(older);
    expect(p.hasEvent(BIRTHDAY_EVENT)).toBe(true);
  });
});

describe('a save with the old spelling of the birthday', () => {
  const oldSave = (extra = {}) => {
    const p = createProgression(fakeStorage());
    return { ...JSON.parse(JSON.stringify(p.state)), events: [OLD], ...extra };
  };
  const load = (save) => { const storage = fakeStorage({ [KEY]: JSON.stringify(save) }); return { storage, p: createProgression(storage) }; };

  it('loads and saves back with the id unchanged', () => {
    const { storage, p } = load(oldSave());
    expect(p.state.events).toEqual([OLD]);
    p.equipAccessory('bell');
    expect(SAVE_KEY).toBe(KEY);
    expect(JSON.parse(storage.getItem(KEY)).events).toEqual([OLD]);
  });

  it('is the birthday: outfits owned, hat and present as before', () => {
    const { p } = load(oldSave());
    expect(p.hasEvent(BIRTHDAY_EVENT)).toBe(true);
    expect(p.hasEvent(OLD)).toBe(true);
    for (const id of BDAY_WEAR) expect(p.isUnlocked('accessories', id)).toBe(true);
    expect(eventWear(OLD)).toEqual(BDAY_WEAR);
    expect(eventWearOnOpen(OLD)).toBe('birthdayhat');
    expect(eventPresent(OLD)).toBe(BIRTHDAY_KITTEN);
    expect(p.presentWaiting(BIRTHDAY_EVENT)).toBe(true);
    expect(p.openPresent(BIRTHDAY_EVENT)).toBe(BIRTHDAY_KITTEN);
  });

  it('redeeming again adds no second party, puts no hat back and keeps the opened present', () => {
    const first = load(oldSave());
    first.p.openPresent(BIRTHDAY_EVENT);
    const { p } = load(first.p.state);
    p.redeemCode(H, { events: [BIRTHDAY_EVENT] });
    expect(p.state.events).toEqual([OLD]);
    expect(p.state.equipped.head).toBe(null);
    expect(p.isUnlocked('cats', BIRTHDAY_KITTEN)).toBe(true);
    expect(p.presentWaiting(BIRTHDAY_EVENT)).toBe(false);
    expect(p.openPresent(BIRTHDAY_EVENT)).toBe(null);
  });

  it('keeps the old spelling through a cloud load and a cloud merge, even against the new one', () => {
    const { p } = load(oldSave({ events: [BIRTHDAY_EVENT] }));
    p.replaceFromPayload(oldSave());
    expect(p.state.events).toEqual([OLD]);
    for (const [a, b] of [[[OLD], []], [[], [OLD]], [[OLD], [BIRTHDAY_EVENT]], [[BIRTHDAY_EVENT], [OLD]]]) {
      expect(mergeSaves({ local: oldSave({ events: a }), cloud: oldSave({ events: b }) }).save.events).toEqual([OLD]);
    }
  });

  it('drops malformed ids, and keeps one birthday out of many', () => {
    const bad = ['bday-', 'bday-2000', 'bday-2000-1-1', 'bday-2000-01-01x', ' bday-2000-01-01', 'bday-2000-01-01\n', 'BDAY-2000-01-01', 'bday-abcd-ef-gh', 'bday-party2', 7, null, [OLD]];
    expect(sanitizeEvents(bad)).toEqual([]);
    expect(load(oldSave({ events: bad })).p.hasEvent(BIRTHDAY_EVENT)).toBe(false);
    const many = Array.from({ length: EVENTS_MAX * 3 }, (_, i) => `bday-2000-01-${String((i % 28) + 1).padStart(2, '0')}`);
    expect(sanitizeEvents(many)).toEqual([OLD]);
  });
});

describe('the two birthday codes', () => {
  const byLabel = (label) => Object.values(REDEEM_CODES).filter((e) => e.label === label);
  const her = byLabel('Birthday (her)');
  const brother = byLabel('Birthday (brother)');
  const spare = byLabel('Birthday (her, spare)');

  it('each is in the table once', () => {
    expect(her).toHaveLength(1);
    expect(brother).toHaveLength(1);
    expect(spare).toHaveLength(1);
  });

  it('her spare gives exactly what hers gives', () => {
    const { label: _a, ...mine } = her[0];
    const { label: _b, ...theSpare } = spare[0];
    expect(theSpare).toEqual(mine);
  });

  it('hers: the birthday, 50 paw points and the four outfits', () => {
    expect(her[0].events).toEqual([BIRTHDAY_EVENT]);
    expect(her[0].points).toBe(50);
    expect([...her[0].accessories].sort()).toEqual([...CODE_WEAR].sort());
    expect(her[0].confetti).toBeFalsy();
  });

  it('his: the party hat and a confetti burst, no event', () => {
    expect(brother[0].accessories).toEqual(['partyhat']);
    expect(brother[0].confetti).toBe(true);
    expect(brother[0].events ?? []).toEqual([]);
    expect(brother[0].points ?? 0).toBe(0);
  });

  it('through the redeemer: her reward opens the party, his only the confetti', async () => {
    const hash = await hashCode(normalizeCode(TEST_CODE));
    const codes = { [hash]: her[0] };
    const p = createProgression(fakeStorage());
    const r = await createRedeemer({ progression: p, codes, storage: fakeStorage() }).redeem(TEST_CODE.toLowerCase());
    expect(r.kind).toBe('gift');
    expect(r.events).toEqual([BIRTHDAY_EVENT]);
    expect(r.points).toBe(50);
    expect(p.hasEvent(BIRTHDAY_EVENT)).toBe(true);
    expect(p.state.points).toBe(50);
    const msg = redeemMessage(r, CATALOG);
    expect(msg).toMatch(/50 🐾/);
    for (const id of BDAY_WEAR) expect(msg).toContain(CATALOG.accessories[id].name);

    const q = createProgression(fakeStorage());
    const s = await createRedeemer({ progression: q, codes: { [hash]: brother[0] }, storage: fakeStorage() }).redeem(TEST_CODE);
    expect(s.kind).toBe('gift');
    expect(s.confetti).toBe(true);
    expect(s.events).toEqual([]);
    expect(q.hasEvent(BIRTHDAY_EVENT)).toBe(false);
    expect(q.isUnlocked('accessories', 'partyhat')).toBe(true);
    expect(q.isUnlocked('accessories', 'birthdayhat')).toBe(false); // hers alone
    expect(redeemMessage(s, CATALOG)).toMatch(/Party time! 🎉/);
  });

  it('labels hold no code and no name', () => {
    for (const e of [...her, ...brother, ...spare]) expect(e.label).toMatch(/^Birthday \((her|brother|her, spare)\)$/);
  });
});
