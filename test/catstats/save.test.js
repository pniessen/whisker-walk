import { describe, it, expect } from 'vitest';
import { createProgression, sanitizeSave, CATALOG } from '../../src/progression.js';
import { mergeSaves, useSaveTools } from '../../src/catmerge.js';
import { mergeJobs } from '../../src/jobs/jobsave.js';
import { mergeColony } from '../../src/colony.js';
import { mergeUsage } from '../../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../../src/outfits.js';
import { SKILL_IDS, isTrialSkill } from '../../src/skills.js';
import { levelReached } from '../../src/catstats/held.js';
import { memoryStorage } from '../helpers/storage.js';
import { sanitizeCatStats, sanitizeRecord, mergeRecords, mergeSince, cleanSkills, skillsUnion, adoptCatStats, grantCatSkills } from '../../src/catstats/save.js';
import { GROW_MAX, STAT_IDS } from '../../src/catstats/stats.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const SAVE = 'whisker-walk-save';
const isPreset = (id) => Object.hasOwn(CATALOG.cats, id);
const grow = (over = {}) => ({ speed: 0, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0, ...over });
const rec = (g = {}, skills = []) => ({ grow: grow(g), skills });
const look = (coat) => ({ coat, marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 });
const cat = (id, name, coat = 'ginger') => ({ id, name, personality: 'keenNose', look: look(coat) });
// Her record's skills after a load: those listed, and the ones her stars give (step 0, src/skillwrites.js), in catalogue order.
const withStars = (state, id, listed) => SKILL_IDS.filter((sk) => listed.includes(sk) || (!isTrialSkill(sk) && levelReached(state, id, sk)));
const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
const merge = (local, cloud, extra = {}) => mergeSaves({ local: fresh(local), cloud: fresh(cloud), ...extra });

describe('the sanitiser', () => {
  it('clamps hostile growth and skills', () => {
    const r = sanitizeRecord({ grow: { speed: 1e99, agility: -4, stealth: NaN, senses: '3', courage: 2.5, heart: Infinity, extra: 9 }, skills: ['long-leap', 'nope', 7, 'long-leap', 'charmer'] });
    expect(r.grow).toEqual({ speed: GROW_MAX, agility: 0, stealth: 0, senses: 0, courage: 2.5, heart: 0 });
    expect(Object.keys(r.grow)).toEqual([...STAT_IDS]);
    expect(r.skills).toEqual(SKILL_IDS.filter((id) => id === 'long-leap' || id === 'charmer'));
  });
  it('any junk gives an empty record', () => {
    for (const j of [null, 5, 'x', [], { grow: 3, skills: 'a' }]) expect(sanitizeRecord(j)).toEqual(rec());
  });
  it('keeps only cats that exist, drops blank records, ignores a non-object', () => {
    const raw = { tabby: rec({ speed: 1 }), ghost: rec({ speed: 1 }), mine1: rec({ heart: 2 }), mine2: rec({ heart: 2 }), siamese: rec(), __proto__: rec({ speed: 1 }) };
    const out = sanitizeCatStats(raw, [{ id: 'mine1' }], isPreset);
    expect(Object.keys(out).sort()).toEqual(['mine1', 'tabby']);
    expect(sanitizeCatStats('x', [], isPreset)).toEqual({});
    expect(sanitizeCatStats([rec()], [], isPreset)).toEqual({});
  });
  it('a loaded save prunes the record of a cat that is gone, and state.skills holds the union', () => {
    const s = fresh({ skills: ['charmer'], customCats: [cat('mine1', 'Pip')], catStats: { tabby: rec({}, ['long-leap']), mine1: rec({ speed: 1 }), mine2: rec({ speed: 1 }) } });
    expect(Object.keys(s.catStats).sort()).toEqual(['mine1', 'tabby']);
    expect(s.skills).toEqual(SKILL_IDS.filter((id) => id === 'charmer' || id === 'long-leap'));
  });
  it('catStatsSince is a date or null', () => {
    expect(fresh({ catStatsSince: '2026-12-03' }).catStatsSince).toBe('2026-12-03');
    for (const j of ['yesterday', 5, {}, '2026-1-3']) expect(fresh({ catStatsSince: j }).catStatsSince).toBeNull();
  });
  it('cleanSkills and skillsUnion are in catalog order and unique', () => {
    expect(cleanSkills(['charmer', 'spring-paws', 'charmer'])).toEqual(SKILL_IDS.filter((x) => x === 'charmer' || x === 'spring-paws'));
    expect(skillsUnion(['charmer'], { a: rec({}, ['spring-paws']) })).toEqual(SKILL_IDS.filter((x) => x === 'charmer' || x === 'spring-paws'));
  });
});

describe('the one-time conversion (spec 15.5)', () => {
  const owned = (over = {}) => ({ version: 4, unlocked: { cats: ['tabby', 'siamese', 'persian'], accessories: [], areas: [] }, equipped: { cat: 'tabby' }, retired: ['rosa'], customCats: [cat('mine1', 'Pip')], ...over });
  const open = (save) => createProgression(memoryStorage({ [SAVE]: JSON.stringify(save) }));

  it('every cat she owns gets every skill the save held, and what her own stars give; the marker is set', () => {
    const p = open(owned({ skills: ['charmer', 'long-leap'] }));
    expect(p.state.catStatsSince).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const id of ['tabby', 'siamese', 'mine1']) expect(p.state.catStats[id], id).toEqual(rec({}, withStars(p.state, id, ['long-leap', 'charmer'])));
    expect(p.state.catStats.calico).toBeUndefined();
  });
  it('a cat she gets later starts with no skills, and the skills list stays the union', () => {
    const storage = memoryStorage({ [SAVE]: JSON.stringify(owned({ skills: ['charmer'] })) });
    const p = createProgression(storage);
    p.state.unlocked.cats.push('calico');
    p.state.equipped.cat = 'calico';
    p.recordSkillUnlocks(['spring-paws']);
    expect(p.state.catStats.calico.skills).toEqual(['spring-paws']);
    expect(p.state.catStats.tabby.skills).toEqual(withStars(p.state, 'tabby', ['charmer']));
    expect(createProgression(storage).state.skills.sort()).toEqual(SKILL_IDS.filter((sk) => ['charmer', 'spring-paws'].includes(sk) || [...p.state.unlocked.cats, 'mine1'].some((c) => p.state.catStats[c] && withStars(p.state, c, []).includes(sk))).sort());
  });
  it('a skill earned walking a made cat goes on her record, not the preset', () => {
    const p = open(owned({ skills: [], equipped: { cat: 'tabby', custom: 'mine1' } }));
    p.recordSkillUnlocks(['sea-legs']);
    expect(p.state.catStats.mine1.skills).toEqual(withStars(p.state, 'mine1', ['sea-legs'])); // and what her stars give
    expect(p.state.catStats.tabby.skills).not.toContain('sea-legs'); // hers only, the preset keeps just what her own stars give
  });
  it('a fresh save has no growth, only the marker (and the skills her stars give in memory), and a load writes nothing', () => {
    const storage = memoryStorage({ [SAVE]: JSON.stringify(owned({ catStatsSince: undefined })) });
    const before = storage.getItem(SAVE);
    const p = createProgression(storage);
    expect(p.state.catStats).toEqual(Object.fromEntries(Object.keys(p.state.catStats).map((id) => [id, rec({}, withStars(p.state, id, []))]))); // no growth, only her stars' skills
    expect(p.state.catStatsSince).not.toBeNull();
    expect(storage.getItem(SAVE)).toBe(before);
  });
  it('runs once: a converted save is left alone', () => {
    const s = fresh({ skills: ['charmer'], catStatsSince: '2126-01-01', unlocked: { cats: ['tabby'], accessories: [], areas: [] } });
    adoptCatStats(s);
    expect(s.catStatsSince).toBe('2126-01-01');
    expect(s.catStats).toEqual({});
  });
  it('before the conversion a granted skill is not written to a record', () => {
    const s = fresh({ skills: [] });
    grantCatSkills(s, ['charmer']);
    expect(s.catStats).toEqual({});
  });
  it('removing or replacing a made cat deletes her record', () => {
    const p = open(owned({ skills: ['charmer'], moreCatSlots: true, customCats: [cat('mine1', 'Pip'), cat('mine2', 'Bo')], equipped: { cat: 'tabby', custom: 'mine1' } }));
    expect(p.state.catStats.mine2).toBeDefined();
    p.removeOtherCats();
    expect(p.state.catStats.mine2).toBeUndefined();
    expect(p.state.catStats.mine1).toBeDefined();
    const id = p.createCustomCat({ name: 'New', personality: 'chaser', look: look('cream') });
    expect(id).toBe('mine2');
    expect(p.state.catStats.mine2).toBeUndefined(); // a new cat on a reused slot starts fresh
  });
});

describe('the merge', () => {
  it('takes the larger of each growth number and the union of skills, per cat', () => {
    const r = merge({ catStats: { tabby: rec({ speed: 2, heart: 1 }, ['charmer']) }, catStatsSince: '2026-12-03' }, { catStats: { tabby: rec({ speed: 1, heart: 3 }, ['spring-paws']), siamese: rec({ agility: 1 }) }, catStatsSince: '2026-12-01' });
    expect(r.save.catStats.tabby.grow).toEqual(grow({ speed: 2, heart: 3 }));
    expect(r.save.catStats.tabby.skills).toEqual(SKILL_IDS.filter((x) => x === 'charmer' || x === 'spring-paws'));
    expect(r.save.catStats.siamese.grow.agility).toBe(1);
    expect(r.save.catStatsSince).toBe('2026-12-01');
  });
  it('a side that has not converted keeps the merge unconverted', () => {
    expect(merge({ catStatsSince: '2026-12-03' }, {}).save.catStatsSince).toBeNull();
    expect(mergeSince('2026-12-03', null)).toBeNull();
  });
  it('mergeRecords never throws on junk', () => {
    expect(mergeRecords(null, undefined)).toEqual(rec());
  });
  it('a made cat that moves slot takes her record with her', () => {
    const r = merge(
      { customCats: [cat('mine1', 'Pip', 'cream')], catStats: { mine1: rec({ speed: 2 }) } },
      { customCats: [cat('mine1', 'Bo', 'black')], catStats: { mine1: rec({ heart: 3 }) } },
    );
    const by = Object.fromEntries(r.save.customCats.map((c) => [c.name, c.id]));
    expect(r.save.catStats[by.Pip].grow.speed).toBe(2);
    expect(r.save.catStats[by.Bo].grow.heart).toBe(3);
    expect(r.save.catStats[by.Pip].grow.heart).toBe(0);
  });
  it('a cat with no free slot sleeps with her record, and wakes with it', () => {
    const full = (tag) => [cat('mine1', `${tag}Aa`, 'cream'), cat('mine2', `${tag}Bb`, 'black'), cat('mine3', `${tag}Cc`, 'silver')];
    const r = merge({ customCats: full('L'), catStats: { mine1: rec({ speed: 2 }) } }, { customCats: full('C') });
    expect(r.save.sleepingCats.length).toBeGreaterThan(0);
    const sleeper = r.save.sleepingCats.find((c) => c.name === 'LAa');
    expect(sleeper.stats.grow.speed).toBe(2);
    // she wakes into a slot once one is free
    const woke = merge({ customCats: [], sleepingCats: [r.save.sleepingCats.find((c) => c.name === 'LAa')] }, {});
    const id = woke.save.customCats.find((c) => c.name === 'LAa').id;
    expect(woke.save.catStats[id].grow.speed).toBe(2);
    expect(woke.save.sleepingCats.find((c) => c.name === 'LAa')).toBeUndefined();
  });
  it('merging a save with itself changes nothing', () => {
    const s = { catStats: { tabby: rec({ speed: 2 }, ['charmer']) }, catStatsSince: '2026-12-03' };
    const r = merge(s, s);
    expect(r.changed).toEqual({ local: false, cloud: false });
  });
});
