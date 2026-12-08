// Every top-level key of a save must survive the sanitiser (and so a load and the cloud path)
// when it holds a value that is not its default. catmerge.test.js already makes every key
// have a merge rule; this makes every key have a line in the sanitiser too. A new key
// needs one entry in SENTINELS: a valid, non-default value of that key's shape.
import { describe, it, expect } from 'vitest';
import { sanitizeSave, freshStateKeys, CATALOG, JOURNAL_TYPES, isPrizeAccessory } from '../src/progression.js';
import { SAVE_FORMAT } from '../src/saveformat.js';
import { CUSTOM_IDS, CUSTOM_PERSONALITIES } from '../src/customcats.js';
import { OUTFIT_IDS } from '../src/outfits.js';
import { USAGE_IDS } from '../src/usage.js';
import { DEN_ITEMS } from '../src/den.js';
import { SKILL_IDS } from '../src/skills.js';
import { FIGHT_MOVE_IDS } from '../src/fightmoves.js';
import { KEPT_OFFERS } from '../src/areaoffer.js';
import { EVENT_IDS } from '../src/giftevents.js';
import { clanCast } from '../src/clancast.js';
import { RANK_KEYS } from '../src/wordset.js';
import { PICK_ROLES } from '../src/catrole.js';

const fresh = sanitizeSave({});

const some = (o) => Object.keys(o)[0];
const DEN_ITEM = some(DEN_ITEMS);
const FIND_ACC = Object.entries(CATALOG.accessories).find(([, a]) => a.find)[0];
const PRIZE = Object.keys(CATALOG.accessories).find((id) => isPrizeAccessory(id));
const PLAYER = 'pl-abcdef1234';
const LOOK = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 };

// A valid, non-default value for each key.
// Keys that only stay when something else in the payload says they may.
const ALSO = { area: { unlocked: { cats: [], accessories: [], areas: ['neighborhood', 'park'] } } };

const SENTINELS = {
  version: null, // stamped by the sanitiser, checked in its own test below
  format: SAVE_FORMAT + 1, // a higher format than this build's is kept (it holds what a newer build wrote)
  changedAt: Date.now() - 1000, // a sane recent time is kept
  points: 7,
  walks: { park: 3 },
  unlocked: { cats: ['tabby', 'siamese', 'persian'], accessories: ['bell', 'bandana'], areas: ['neighborhood', 'park'] },
  equipped: { cat: 'siamese' },
  customCats: [{ id: CUSTOM_IDS[0], name: 'Pip', personality: Object.keys(CUSTOM_PERSONALITIES)[0], look: LOOK }],
  moreCatSlots: true,
  outfits: [{ id: OUTFIT_IDS[0], wear: { collar: 'bell' } }],
  usage: { [USAGE_IDS[0]]: { n: 2, last: 1 } },
  area: 'park',
  lifetimePoints: 9,
  bestWalk: 4,
  friends: { Pickles: { breed: 'tabby', greets: 2, lastWalk: null } },
  petName: 'Mittens',
  journal: { [JOURNAL_TYPES[0]]: 1 },
  golden: ['gm-park-1'],
  streak: { last: '2026-01-01', count: 2 },
  kitten: { stage: 1 },
  race: { date: '2026-01-01', area: 'park', bestMs: 5000 },
  moon: { step: 1 },
  reef: { step: 1 },
  jobs: { done: { 'docks-lost-kitten': 2 } },
  crystal: { step: 1, deep: 1, chimes: 1 },
  snowville: { step: 2, candles: 1 },
  treehouse: { step: 2, letters: 1 },
  jungle: { step: 2, fruit: 1 },
  placeStories: { market: { step: 1 } },
  den: { owned: [DEN_ITEM], placed: {} },
  skills: [SKILL_IDS[0]],
  feats: { intruder: 2 },
  duskWalks: 2,
  fightsWon: 3,
  fightMoves: [FIGHT_MOVE_IDS[FIGHT_MOVE_IDS.length - 1]],
  scars: { tabby: [{ site: 'face', left: 2 }] },
  scarredIntruders: [{ id: clanCast('woods')[0].id, scars: [{ site: 'face', left: 2 }] }],
  gifts: [{ area: 'park', spot: 'bench' }],
  grudges: ['Pickles'],
  colony: { id: 'col-abcdef1234', cats: [{ name: 'Pickles', finder: PLAYER, area: 'park', x: 1, z: 1, wear: null, tamedBy: null, tamedWalk: null }] },
  clanRoles: { [RANK_KEYS.medicine]: 'Pickles' },
  clan: { word: 0 },
  marks: { park: [{ kind: 'dig', id: null, x: 1, z: 2, at: 5, contested: false, item: null }] },
  retired: ['rosa'],
  redeemed: ['a'.repeat(64)],
  visits: 5,
  visitPrizesSeen: 1,
  visitPrizePending: PRIZE,
  mapMode: 'turn',
  edition: 'legacy',
  wordSet: 'on',
  clanPick: { mine: 'woods' },
  keptOffers: [Object.keys(KEPT_OFFERS)[0]],
  tutorial: { first: 'part' },
  foundWear: [FIND_ACC],
  events: [EVENT_IDS[0]],
  holidays: { winter2026: 3 },
  holidayFinds: { christmas2026: 2 },
  garden: { seeds: { rose: 2 }, beds: [{ kind: 'sunflower', planted: '2026-12-01', watered: '2026-12-02' }, null, null, null] },
  monthly: { month: '2027-02', found: ['mf-2027-02-0', 'mf-2027-02-3'] },
  sleepingCats: [{ id: CUSTOM_IDS[1], name: 'Zzz', personality: Object.keys(CUSTOM_PERSONALITIES)[0], look: LOOK }],
  trialRule: 1,
  catStats: { tabby: { grow: { speed: 1, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: [SKILL_IDS[0]] } },
  catStatsSince: '2026-12-03',
  catRanks: { tabby: 2 },
  catRanksSince: '2026-12-05',
  catRoles: { tabby: { held: [PICK_ROLES[0]], on: PICK_ROLES[0], quest: null, deeds: {} } },
  denWishes: { granted: { Biscuit: 2 }, at: { Biscuit: 5 }, feasts: [3] },
};


describe('the builder scar sub-key of a custom cat look', () => {
  it('is kept, and a bad one is dropped', () => {
    const cats = (scar) => [{ id: CUSTOM_IDS[0], name: 'Pip', personality: Object.keys(CUSTOM_PERSONALITIES)[0], look: { ...LOOK, scar } }];
    expect(sanitizeSave({ version: 4, customCats: cats('nick') }).customCats[0].look.scar).toBe('nick');
    expect(sanitizeSave({ version: 4, customCats: cats('x') }).customCats[0].look.scar).toBeUndefined();
  });
});

describe('every save key survives the sanitiser', () => {
  const keys = freshStateKeys();
  it('every key has a sentinel, and no sentinel is for a missing key', () => {
    for (const k of keys) expect(Object.hasOwn(SENTINELS, k), `add a sentinel for "${k}" in test/savekeys.test.js`).toBe(true);
    expect(Object.keys(SENTINELS).filter((k) => !keys.includes(k))).toEqual([]);
  });
  for (const k of keys) {
    it(`${k} keeps a non-default value`, () => {
      if (SENTINELS[k] === null) { expect(sanitizeSave({ version: 4 })[k]).toBe(4); return; }
      // Legacy Edition is retired: the key stays in the save (older builds read it) but has only the one value now.
      if (k === 'edition') { expect(sanitizeSave({ version: 4, edition: SENTINELS[k] })[k]).toBe('canon'); return; }
      const out = sanitizeSave({ version: 4, ...ALSO[k], [k]: SENTINELS[k] });
      expect(out[k], `"${k}" was dropped or reset by sanitizeState`).not.toEqual(fresh[k]);
    });
  }
});

// Each numeric sub-key of a plain-object default, on its own: a sub-key the sanitiser drops or
// zeroes would lose a child's progress without any top-level key going missing.
// CLAMPED: sub-keys the sanitiser derives or caps, so they are checked for "not dropped" only.
const CLAMPED = new Set(['snowville.candles', 'snowville.album', 'treehouse.album', 'jungle.album']);
const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v);
describe('every numeric sub-key of a plain-object default survives on its own', () => {
  for (const k of freshStateKeys()) {
    if (!isPlain(fresh[k])) continue;
    for (const [sub, dv] of Object.entries(fresh[k])) {
      if (typeof dv !== 'number') continue;
      it(`${k}.${sub}`, () => {
        const val = 1;
        const out = sanitizeSave({ version: 4, ...ALSO[k], [k]: { ...fresh[k], [sub]: val } });
        if (CLAMPED.has(`${k}.${sub}`)) expect(out[k][sub]).toBeGreaterThanOrEqual(0);
        else expect(out[k][sub], `${k}.${sub} was dropped or reset`).toBe(val);
      });
    }
  }
});
