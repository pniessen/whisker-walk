// Role quests, milestone 1 (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 6): the per-cat record of earned
// special roles, the sanitizer and the fold of old walk-count picks, the sleeping cats' copy, the cloud merge, the format bump.
import { describe, it, expect } from 'vitest';
import { mergeSaves, MERGE_RULES, trimBase, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { sanitizeSave, createProgression, CATALOG, SAVE_KEY } from '../src/progression.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { PICK_ROLES } from '../src/catrole.js';
import { cleanRoles, foldCatRoles, withRoles, rolesOf, heldRoles, roleOn, openQuest, deedsDone, ceremonyWaits, DEFAULT_ROLES } from '../src/catroles.js';
import { setRoleOn, earnRole, chooseRole } from '../src/catrolewrites.js';
import { setRole } from '../src/ui/rolecard.js';
import { createChangeStamp, SAVE_FORMAT } from '../src/saveformat.js';
import { memoryStorage } from './helpers/storage.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const look = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 };
const cat = (over = {}, id = 'mine1') => ({ id, name: 'Pickles', personality: 'keenNose', look, ...over });
const R = (o = {}) => ({ held: [], on: null, quest: null, deeds: {}, ...o });
const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
const roles = (s, id = 'mine1') => s.catRoles[id];
const [MED, QUEEN, DEP, ELD, LEAD] = PICK_ROLES;
const isPreset = (id) => Object.hasOwn(CATALOG.cats, id);

describe('the record, cleaned', () => {
  it('junk of every kind gives the default', () => {
    for (const bad of [null, undefined, 5, 'x', [], [1], NaN, true, {}, { held: 'medicine' }, { held: [1, null] }]) expect(cleanRoles(bad)).toBe(DEFAULT_ROLES);
  });
  it('held keeps role ids only, drops repeats and sorts into PICK_ROLES order', () => {
    expect(cleanRoles({ held: [LEAD, 'warrior', MED, MED, 'kit', 7, ELD, '__proto__'] }).held).toEqual([MED, ELD, LEAD]);
  });
  it('on is kept only when held; quest only when it is a role she does not hold', () => {
    expect(cleanRoles({ held: [MED], on: MED })).toEqual(R({ held: [MED], on: MED }));
    expect(cleanRoles({ held: [MED], on: ELD })).toEqual(R({ held: [MED] }));
    expect(cleanRoles({ on: MED })).toBe(DEFAULT_ROLES);
    expect(cleanRoles({ quest: MED })).toEqual(R({ quest: MED }));
    expect(cleanRoles({ held: [MED], quest: MED })).toEqual(R({ held: [MED] }));
    expect(cleanRoles({ quest: 'warrior' })).toBe(DEFAULT_ROLES);
    expect(cleanRoles({ quest: { a: 1 } })).toBe(DEFAULT_ROLES);
  });
  it('deeds keep whole numbers 1 to 7 for roles not held, and nothing else', () => {
    const d = cleanRoles({ held: [QUEEN], deeds: { [MED]: 3, [QUEEN]: 7, [DEP]: 0, [ELD]: 8, [LEAD]: 1.5, warrior: 2 } }).deeds;
    expect(d).toEqual({ [MED]: 3 });
    expect(cleanRoles({ deeds: { [MED]: '3', [DEP]: -1, [ELD]: NaN, [LEAD]: 7 } }).deeds).toEqual({ [LEAD]: 7 });
    expect(cleanRoles({ deeds: [1, 2, 3] })).toBe(DEFAULT_ROLES);
  });
  it('an entry equal to the default is dropped, and unknown fields never ride along', () => {
    expect(cleanRoles({ held: [], on: null, quest: null, deeds: {} })).toBe(DEFAULT_ROLES);
    expect(cleanRoles({ held: [MED], extra: 1 })).toEqual(R({ held: [MED] }));
    expect(Object.keys(cleanRoles({ held: [MED], on: MED })).sort()).toEqual(['deeds', 'held', 'on', 'quest']);
  });
  it('a prototype-keyed deeds object does not leak', () => {
    const d = cleanRoles(JSON.parse('{"quest":"medicine","deeds":{"__proto__":{"medicine":7},"elder":2}}')).deeds;
    expect(d).toEqual({ [ELD]: 2 });
  });
  it('is idempotent', () => {
    const once = cleanRoles({ held: [LEAD, MED], on: LEAD, quest: ELD, deeds: { [ELD]: 5, [QUEEN]: 1 } });
    expect(cleanRoles(once)).toEqual(once);
  });
});

describe('the save key', () => {
  it('a fresh save has none, a hostile one is cleaned, and a cat that does not exist loses hers', () => {
    expect(fresh().catRoles).toEqual({});
    for (const bad of [null, 5, 'x', [], [R({ held: [MED] })]]) expect(fresh({ catRoles: bad }).catRoles).toEqual({});
    const s = fresh({ customCats: [cat()], catRoles: { mine1: R({ held: [MED], on: MED }), mine2: R({ held: [ELD] }), tabby: R({ held: [QUEEN] }), nobody: R({ held: [LEAD] }), mine3: 7 } });
    expect(Object.keys(s.catRoles).sort()).toEqual(['mine1', 'tabby']);
  });
  it('reads at most the first 64 keys', () => {
    const many = {};
    for (let i = 0; i < 70; i++) many[`k${i}`] = R({ held: [MED] });
    const late = { ...many, tabby: R({ held: [MED] }) };
    expect(fresh({ catRoles: late }).catRoles).toEqual({});
    const early = { tabby: R({ held: [MED] }), ...many };
    expect(Object.keys(fresh({ catRoles: early }).catRoles)).toEqual(['tabby']);
  });
  it('no gate is checked: a leader who never was a deputy, and a kit who holds a role, are kept', () => {
    const s = fresh({ customCats: [cat()], catRoles: { mine1: R({ held: [LEAD], on: LEAD }) } });
    expect(roles(s)).toEqual(R({ held: [LEAD], on: LEAD }));
  });
  it('a save round trip keeps it, and the sanitizer is idempotent', () => {
    const s = fresh({ customCats: [cat()], catRoles: { mine1: R({ held: [MED, ELD], on: ELD, quest: LEAD, deeds: { [LEAD]: 3 } }) } });
    expect(fresh(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('removing the other cats deletes their entries', () => {
    const p = createProgression(memoryStorage());
    const keep = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
    const gone = p.createCustomCat({ name: 'Mittens', personality: 'keenNose', look });
    p.state.equipped.custom = keep;
    p.state.catRoles = { [keep]: R({ held: [MED] }), [gone]: R({ held: [ELD] }) };
    expect(p.removeOtherCats()).toBe(1);
    expect(Object.keys(p.state.catRoles)).toEqual([keep]);
  });
});

describe('old walk-count picks are folded in', () => {
  it('a pick becomes held and worn, and catRole.pick is emptied; the rest of catRole stays', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 7, pick: ELD, stem: 4, seen: 1 } })] });
    expect(roles(s)).toEqual(R({ held: [ELD], on: ELD }));
    expect(s.customCats[0].catRole).toEqual({ born: 7, pick: null, stem: 4, seen: 1 });
  });
  it('a catRole that held only the pick is dropped entirely (the old save loads unchanged apart from the pick)', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 0, pick: LEAD, stem: null, seen: 0 } })] });
    expect(s.customCats[0]).toEqual(cat());
    expect(roles(s)).toEqual(R({ held: [LEAD], on: LEAD }));
  });
  it('a cat that picked and went back to warrior has nothing to fold', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 3, pick: null, stem: null, seen: 0 } })] });
    expect(s.catRoles).toEqual({});
  });
  it('an existing entry\'s `on` stands; the pick is added to held, and leaves quest and deeds', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 0, pick: ELD, stem: null, seen: 0 } })], catRoles: { mine1: R({ held: [MED], on: MED, quest: ELD, deeds: { [ELD]: 3, [LEAD]: 1 } }) } });
    expect(roles(s)).toEqual(R({ held: [MED, ELD], on: MED, deeds: { [LEAD]: 1 } }));
  });
  it('a pick with an existing entry that wears nothing keeps wearing nothing', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 0, pick: ELD, stem: null, seen: 0 } })], catRoles: { mine1: R({ held: [MED] }) } });
    expect(roles(s)).toEqual(R({ held: [MED, ELD], on: null }));
  });
  it('is idempotent over a load and over a merge result', () => {
    const s = fresh({ customCats: [cat({ catRole: { born: 5, pick: DEP, stem: 2, seen: 0 } })] });
    expect(fresh(s)).toEqual(s);
    expect(mergeSaves({ local: s, cloud: s }).save).toEqual(s);
  });
  it('every made cat folds, in any slot, and a junk pick is no pick', () => {
    const s = fresh({ moreCatSlots: true, customCats: [cat({ catRole: { pick: MED } }, 'mine1'), cat({ catRole: { pick: 'warrior' } }, 'mine2'), cat({ catRole: { pick: QUEEN } }, 'mine5')] });
    expect(Object.keys(s.catRoles).sort()).toEqual(['mine1', 'mine5']);
  });
  it('a sleeping cat\'s pick folds into her `roles`', () => {
    const s = fresh({ sleepingCats: [cat({ catRole: { born: 2, pick: ELD, stem: null, seen: 0 } })] });
    expect(s.sleepingCats[0].roles).toEqual(R({ held: [ELD], on: ELD }));
    expect(s.sleepingCats[0].catRole).toEqual({ born: 2, pick: null, stem: null, seen: 0 });
  });
  it('foldCatRoles is pure: its input is untouched', () => {
    const cc = [cat({ catRole: { born: 0, pick: ELD, stem: null, seen: 0 } })];
    const before = JSON.stringify(cc);
    foldCatRoles({}, cc, isPreset);
    expect(JSON.stringify(cc)).toBe(before);
  });
});

describe('sleeping cats carry their roles', () => {
  it('kept when set, cleaned, absent when default', () => {
    const s = fresh({ sleepingCats: [cat({ roles: { held: [LEAD, MED], on: MED, quest: 'nope', deeds: { [ELD]: 9 } } }), cat({ roles: R() }, 'mine2'), cat({ roles: 7 }, 'mine3')] });
    expect(s.sleepingCats[0].roles).toEqual(R({ held: [MED, LEAD], on: MED }));
    expect(s.sleepingCats[1].roles).toBeUndefined();
    expect(s.sleepingCats[2].roles).toBeUndefined();
    expect(withRoles(cat(), null)).toEqual(cat());
  });
  it('a mover with no free slot goes to sleep with her entry on her', () => {
    const full = (n) => [cat({ name: `${n}A` }, 'mine1'), cat({ name: `${n}B` }, 'mine2'), cat({ name: `${n}C` }, 'mine3')];
    const local = fresh({ customCats: full('L'), catRoles: { mine2: R({ held: [QUEEN], on: QUEEN }) } });
    const r = mergeSaves({ local, cloud: fresh({ customCats: full('C') }) }).save;
    expect(r.sleepingCats.find((c) => c.name === 'LB').roles).toEqual(R({ held: [QUEEN], on: QUEEN }));
    expect(Object.keys(r.catRoles)).toEqual([]);
  });
  it('a sleeping cat wakes into a slot with her roles', () => {
    const r = mergeSaves({ local: fresh({ sleepingCats: [cat({ roles: R({ held: [DEP], on: DEP }) })] }), cloud: fresh() }).save;
    expect(r.customCats.map((c) => c.id)).toEqual(['mine1']);
    expect(r.catRoles.mine1).toEqual(R({ held: [DEP], on: DEP }));
    expect(r.customCats[0].roles).toBeUndefined();
  });
  it('the same sleeping cat on both sides gets her two records merged', () => {
    const three = [cat({ name: 'A' }, 'mine1'), cat({ name: 'B' }, 'mine2'), cat({ name: 'C' }, 'mine3')];
    const sl = (roles) => fresh({ sleepingCats: [cat({ name: 'Zz', roles })], customCats: three });
    const r = mergeSaves({ local: sl(R({ held: [MED] })), cloud: sl(R({ held: [ELD], deeds: { [LEAD]: 2 } })) }).save;
    expect(r.sleepingCats).toHaveLength(1);
    expect(r.sleepingCats[0].roles).toMatchObject({ held: [MED, ELD], deeds: { [LEAD]: 2 } });
  });
  it('removing the other cats takes the sleepers with their roles', () => {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
    p.state.equipped.custom = id;
    p.state.sleepingCats = [cat({ roles: R({ held: [MED] }) }, 'mine2')];
    expect(p.removeOtherCats()).toBe(1);
    expect(p.state.sleepingCats).toEqual([]);
  });
});

describe('the merge', () => {
  const side = (r, over = {}) => fresh({ customCats: [cat()], ...(r ? { catRoles: { mine1: r } } : {}), ...over });
  const merge = (l, c, extra = {}) => mergeSaves({ local: l, cloud: c, ...extra }).save;

  it('has a rule, and the base keeps catRoles', () => {
    expect(Object.hasOwn(MERGE_RULES, 'catRoles')).toBe(true);
    expect(Object.hasOwn(trimBase(side(R({ held: [MED] }))), 'catRoles')).toBe(true);
  });
  it('held: a union in PICK_ROLES order, whichever side earned it', () => {
    expect(roles(merge(side(R({ held: [LEAD] })), side(R({ held: [MED, ELD] }))))).toMatchObject({ held: [MED, ELD, LEAD] });
    expect(roles(merge(side(R({ held: [MED, ELD] })), side(R({ held: [LEAD] }))))).toMatchObject({ held: [MED, ELD, LEAD] });
  });
  it('deeds: bits are OR-ed, both ways, and dropped for a role now held', () => {
    const l = side(R({ quest: MED, deeds: { [MED]: 1, [ELD]: 4 } }));
    const c = side(R({ quest: MED, deeds: { [MED]: 2 } }));
    expect(roles(merge(l, c)).deeds).toEqual({ [MED]: 3, [ELD]: 4 });
    expect(roles(merge(c, l)).deeds).toEqual({ [MED]: 3, [ELD]: 4 });
    const done = side(R({ held: [MED], on: MED }));
    expect(roles(merge(l, done)).deeds).toEqual({ [ELD]: 4 });
    expect(roles(merge(done, l)).held).toEqual([MED]);
  });
  it('all three deeds merged from two devices make the ceremony wait', () => {
    const m = merge(side(R({ quest: MED, deeds: { [MED]: 3 } })), side(R({ quest: MED, deeds: { [MED]: 4 } })));
    expect(m.catRoles.mine1.deeds[MED]).toBe(7);
    expect(ceremonyWaits(m, 'mine1')).toBe(true);
  });
  it('on: with a base, the side that changed it wins; with none, the later save', () => {
    const base = trimBase(side(R({ held: [MED, ELD], on: MED })));
    const l = side(R({ held: [MED, ELD], on: MED }));
    const c = side(R({ held: [MED, ELD], on: ELD }));
    expect(roles(merge(l, c, { base, cloudAt: 1, localAt: 9 })).on).toBe(ELD); // only the cloud changed it
    expect(roles(merge(c, l, { base, cloudAt: 9, localAt: 1 })).on).toBe(ELD); // only this device changed it
    expect(roles(merge(l, c, { cloudAt: 9, localAt: 1 })).on).toBe(ELD); // no base: the later save
    expect(roles(merge(l, c, { cloudAt: 1, localAt: 9 })).on).toBe(MED);
  });
  it('on: both changed it, the later change time wins', () => {
    const base = trimBase(side(R({ held: [MED, ELD], on: null })));
    const l = { ...side(R({ held: [MED, ELD], on: MED })), changedAt: Date.now() - 1000 };
    const c = { ...side(R({ held: [MED, ELD], on: ELD })), changedAt: Date.now() - 500 };
    expect(roles(merge(l, c, { base })).on).toBe(ELD);
    expect(roles(merge(c, l, { base })).on).toBe(ELD);
  });
  it('on is dropped when it is not in the merged held; quest when it is', () => {
    const base = trimBase(side(R({ quest: MED })));
    const earned = side(R({ held: [MED], on: MED }));
    const questing = side(R({ quest: MED }));
    expect(roles(merge(earned, questing, { base })).quest).toBeNull();
    expect(roles(merge(questing, earned, { base })).held).toEqual([MED]);
    expect(roles(merge(questing, earned, { base })).quest).toBeNull();
  });
  it('quest: the side that changed it wins; a base that said none lets the other side start one', () => {
    const base = trimBase(side(R({ held: [MED] })));
    const l = side(R({ held: [MED] }));
    const c = side(R({ held: [MED], quest: ELD, deeds: { [ELD]: 1 } }));
    expect(roles(merge(l, c, { base, cloudAt: 1, localAt: 9 }))).toMatchObject({ quest: ELD, deeds: { [ELD]: 1 } });
    expect(roles(merge(c, l, { base, cloudAt: 9, localAt: 1 }))).toMatchObject({ quest: ELD });
  });
  it('a cat on one side only keeps her whole record, whichever side is later', () => {
    const l = fresh();
    const c = side(R({ held: [MED], on: MED, quest: ELD, deeds: { [ELD]: 2 } }));
    expect(roles(merge(l, c, { cloudAt: 1, localAt: 9 }))).toEqual(R({ held: [MED], on: MED, quest: ELD, deeds: { [ELD]: 2 } }));
    expect(roles(merge(c, l, { cloudAt: 9, localAt: 1 }))).toEqual(roles(c));
  });
  it('a cloud from an older build (no catRoles at all) never wipes this device\'s', () => {
    const older = side();
    delete older.catRoles;
    const m = mergeSaves({ local: side(R({ held: [LEAD], on: LEAD })), cloud: older }).save;
    expect(roles(m)).toEqual(R({ held: [LEAD], on: LEAD }));
  });
  it('a base from an older build (no catRoles key) is no base: the later save decides', () => {
    const base = trimBase(side(R({ held: [MED], on: MED })));
    delete base.catRoles;
    expect(roles(merge(side(R({ held: [MED, ELD], on: ELD })), side(R({ held: [MED], on: MED })), { base, cloudAt: 1, localAt: 9 })).on).toBe(ELD);
  });
  it('never loses a held role, and merging again changes nothing (seeded pairs)', () => {
    let seed = 41;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const rec = () => {
      const held = PICK_ROLES.filter(() => rnd() < 0.4);
      return R({ held, on: held.length && rnd() < 0.5 ? held[0] : null, quest: rnd() < 0.3 ? PICK_ROLES[Math.floor(rnd() * 5)] : null, deeds: rnd() < 0.5 ? { [PICK_ROLES[Math.floor(rnd() * 5)]]: 1 + Math.floor(rnd() * 7) } : {} });
    };
    for (let i = 0; i < 100; i++) {
      const a = side(rec()); const b = side(rec());
      const m = merge(a, b);
      for (const x of [a, b]) for (const h of heldRoles(x, 'mine1')) expect(heldRoles(m, 'mine1')).toContain(h);
      expect(fresh(m)).toEqual(m);
      expect(merge(m, b)).toEqual(m);
      expect(merge(a, m)).toEqual(m);
    }
  });
});

describe('a worn role or open quest is a choice that stamps changedAt', () => {
  it('changing `on` or `quest` moves changedAt; held and deeds growing do not', () => {
    let clock = Date.now() - 100_000;
    const stamp = createChangeStamp(() => clock);
    const s = { equipped: { cat: 'a' }, catRoles: { mine1: R({ held: [MED], on: null }) }, changedAt: 0 };
    stamp.reset(s); stamp.stamp(s);
    s.catRoles = { mine1: R({ held: [MED, ELD], on: null, deeds: { [LEAD]: 1 } }) }; clock += 10; stamp.stamp(s);
    expect(s.changedAt).toBe(0);
    s.catRoles = { mine1: R({ held: [MED, ELD], on: ELD }) }; clock += 10; stamp.stamp(s);
    expect(s.changedAt).toBe(clock);
    const was = s.changedAt;
    s.catRoles = { mine1: R({ held: [MED, ELD], on: ELD, quest: LEAD }) }; clock += 10; stamp.stamp(s);
    expect(s.changedAt).toBeGreaterThan(was);
  });
  it('a save without catRoles (an older object) still stamps', () => {
    const stamp = createChangeStamp(() => 1_800_000_000_000);
    const s = { equipped: { cat: 'a' }, changedAt: 0 };
    stamp.reset(s);
    expect(() => stamp.stamp(s)).not.toThrow();
  });
});

describe('the readers and writers', () => {
  const st = (r) => ({ catRoles: { mine1: r } });
  it('read the record, and a cat with none reads the default', () => {
    const s = st(R({ held: [MED], on: MED, quest: ELD, deeds: { [ELD]: 7 } }));
    expect(heldRoles(s, 'mine1')).toEqual([MED]);
    expect(roleOn(s, 'mine1')).toBe(MED);
    expect(openQuest(s, 'mine1')).toBe(ELD);
    expect(deedsDone(s, 'mine1', ELD)).toBe(7);
    expect(deedsDone(s, 'mine1', LEAD)).toBe(0);
    expect(ceremonyWaits(s, 'mine1')).toBe(true);
    expect(ceremonyWaits(st(R({ quest: ELD, deeds: { [ELD]: 3 } })), 'mine1')).toBe(false);
    expect(rolesOf(s, 'other')).toBe(DEFAULT_ROLES);
    expect(rolesOf(null, 'x')).toBe(DEFAULT_ROLES);
    expect(rolesOf({ catRoles: JSON.parse('{"__proto__":{"held":["elder"]}}') }, 'held')).toBe(DEFAULT_ROLES);
  });
  it('setRoleOn wears only a held role; earnRole holds and wears it and ends its quest; chooseRole picks the right one', () => {
    const s = { catRoles: {} };
    expect(setRoleOn(s, 'mine1', MED)).toBe(false);
    expect(earnRole(s, 'mine1', MED)).toBe(true);
    expect(s.catRoles.mine1).toEqual(R({ held: [MED], on: MED }));
    expect(earnRole(s, 'mine1', MED)).toBe(false);
    expect(earnRole(s, 'mine1', 'warrior')).toBe(false);
    expect(setRoleOn(s, 'mine1', null)).toBe(true);
    expect(s.catRoles.mine1).toEqual(R({ held: [MED] }));
    expect(chooseRole(s, 'mine1', MED, [])).toBe(true); // held: a switch
    expect(chooseRole(s, 'mine1', ELD, [])).toBe(false); // neither held nor offered
    expect(chooseRole(s, 'mine1', ELD, [ELD])).toBe(true); // offered: earned
    expect(s.catRoles.mine1).toEqual(R({ held: [MED, ELD], on: ELD }));
    expect(chooseRole(s, 'mine1', null, [])).toBe(true);
    expect(chooseRole(s, 'mine1', 5, [])).toBe(false);
    s.catRoles.mine1 = R({ quest: LEAD, deeds: { [LEAD]: 3 }, held: [MED] });
    earnRole(s, 'mine1', LEAD);
    expect(s.catRoles.mine1).toEqual(R({ held: [MED, LEAD], on: LEAD }));
  });
});

describe('a sync base written before the update still has the pick', () => {
  const pick = { born: 0, pick: ELD, stem: null, seen: 0 };
  const old = (over = {}) => cat({ catRole: pick, ...over }); // as the old build wrote it
  const oldBase = (cats) => ({ customCats: cats, sleepingCats: [] });
  const sv = (cats) => fresh({ customCats: cats }); // folded by the sanitizer
  const merge = (l, c, base) => mergeSaves({ local: l, cloud: c, base }).save;
  const names = (m) => m.customCats.map((x) => x.name).sort();
  for (const withPick of [true, false]) {
    const tag = withPick ? 'with a pick' : 'without a pick';
    const mk = (over = {}) => (withPick ? old(over) : cat(over));
    it(`deleted here: stays deleted (${tag})`, () => {
      const base = oldBase([mk()]);
      expect(names(merge(fresh({}), sv([mk()]), base))).toEqual([]);
    });
    it(`deleted there: stays deleted (${tag})`, () => {
      const base = oldBase([mk()]);
      expect(names(merge(sv([mk()]), fresh({}), base))).toEqual([]);
    });
    it(`renamed here: one cat, the new name (${tag})`, () => {
      const base = oldBase([mk()]);
      expect(names(merge(sv([mk({ name: 'Pickles Two' })]), sv([mk()]), base))).toEqual(['Pickles Two']);
    });
    it(`re-looked there: one cat, the new look (${tag})`, () => {
      const base = oldBase([mk()]);
      const m = merge(sv([mk()]), sv([mk({ look: { ...look, coat: 'black' } })]), base);
      expect(m.customCats.map((x) => x.look.coat)).toEqual(['black']);
    });
  }
  it('the caller\'s base is not changed', () => {
    const base = oldBase([old()]);
    const before = JSON.stringify(base);
    merge(fresh({}), sv([old()]), base);
    expect(JSON.stringify(base)).toBe(before);
  });
});

describe('the format', () => {
  it('records the current format, and a save written by this build says so', () => {
    expect(SAVE_FORMAT).toBeGreaterThanOrEqual(4); // catRoles arrived in 4
    expect(fresh().format).toBe(SAVE_FORMAT);
  });
  it('setRole from the card, through the game: a pick is held and worn, never catRole.pick, and the save on disk says so', () => {
    const raw = memoryStorage({}, { removeItem: true, expose: 'm' });
    const p = createProgression(raw);
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
    p.state.walks.park = 40;
    expect(setRole(p, p.state, id, ELD)).toBe(true);
    const disk = JSON.parse(raw.getItem(SAVE_KEY));
    expect(disk.catRoles[id]).toEqual(R({ held: [ELD], on: ELD }));
    expect(disk.customCats[0].catRole?.pick ?? null).toBeNull();
    expect(setRole(p, p.state, id, ELD)).toBe(false); // already worn: nothing to do
  });
});
