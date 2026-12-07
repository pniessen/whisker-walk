import { describe, it, expect, vi, afterEach } from 'vitest';
import { createProgression, sanitizeSave } from '../src/progression.js';
import { hasSkill, isTrialSkill, SKILL_IDS } from '../src/skills.js';
import { levelReached } from '../src/catstats/held.js';
import { DEFAULT_LOOK } from '../src/customcats.js';
import { costTo } from '../src/catstats/stats.js';
import { memoryStorage } from './helpers/storage.js';

// STEP 0 of the movement-skill trials (src/skillwrites.js keepEarnedSkills; the owner's decision D4, 2026-12-06): at each load every cat
// she owns, awake or asleep, has the skills her stars give written into her own record, with no new save field and no sanitiser
// change, so that when a skill later becomes a trial skill (src/trialswitch.js) no cat loses one she had.
const SAVE = 'whisker-walk-save';
// A converted save (the stats have effects) with one cat who has grown a long way and sleeps in the den, one who has not played, and
// a made cat asleep with no slot.
const sleeper = { id: 'mine2', name: 'Doze', personality: 'steady', look: { ...DEFAULT_LOOK, fur: 'fluffy' } };
const played = (over = {}) => ({
  version: 4, points: 500, lifetimePoints: 900, trialRule: 1, retired: ['rosa'], walks: { neighborhood: 20 },
  unlocked: { cats: ['tabby', 'siamese', 'persian'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' },
  catStatsSince: '2126-12-03', skills: [], feats: {}, sleepingCats: [sleeper],
  catStats: { siamese: { grow: { speed: 0, agility: costTo(5) - costTo(1), stealth: 0, senses: 0, courage: costTo(4) - costTo(1), heart: 0 }, skills: [] } },
  ...over,
});
const open = (save, storage = memoryStorage({ [SAVE]: JSON.stringify(save) })) => ({ storage, p: createProgression(storage) });
const byStars = (state, id) => SKILL_IDS.filter((sk) => !isTrialSkill(sk) && levelReached(state, id, sk));

afterEach(() => { vi.doUnmock('../src/trialswitch.js'); vi.resetModules(); });

describe('step 0: every cat she owns has what her stars give written on her own record', () => {
  it('a cat asleep in the den that has reached a star holds the skill on her record', () => {
    const { p } = open(played());
    const rec = p.state.catStats.siamese;
    for (const id of ['spring-paws', 'tightrope-tail', 'sure-claws', 'fence-runner', 'sea-legs', 'big-swat']) {
      if (id === 'tightrope-tail') continue; // (a trial skill's id is only written by its trial: long-leap)
      expect(rec.skills, id).toContain(id);
    }
    expect(rec.skills).toEqual(byStars(p.state, 'siamese'));
  });
  it('a cat that has never walked, with no record yet, gets one holding her stars\' skills and no growth', () => {
    const { p } = open(played());
    expect(p.state.catStats.tabby.skills).toEqual(byStars(p.state, 'tabby'));
    expect(p.state.catStats.tabby.skills).toEqual(['spring-paws', 'twitchy-nose', 'whisker-sense']); // the tabby is born with Agility 2 and Senses 3.5
    expect(Object.values(p.state.catStats.tabby.grow).every((g) => g === 0)).toBe(true);
  });
  it('a made cat asleep with no slot has them on her own stats', () => {
    const { p } = open(played());
    const asleep = p.state.sleepingCats[0];
    expect(asleep.stats.skills.length).toBeGreaterThan(0);
    expect(asleep.stats.skills).toEqual(SKILL_IDS.filter((id) => !isTrialSkill(id) && levelReached({ ...p.state, customCats: [asleep], catStats: { [asleep.id]: asleep.stats } }, asleep.id, id)));
  });
  it('state.skills (the union) holds every cat\'s, and load, write, reload changes nothing', () => {
    const { p, storage } = open(played());
    const union = SKILL_IDS.filter((id) => ['tabby', 'siamese', 'persian'].some((cat) => p.state.catStats[cat].skills.includes(id)));
    expect(p.state.skills).toEqual(union);
    p.addPoints(1); // any write carries the records out
    expect(createProgression(storage).state).toEqual(p.state);
  });
  it('writes the skill and not Long Leap: a trial skill is earned by its trial', () => {
    const { p } = open(played());
    for (const rec of Object.values(p.state.catStats)) expect(rec.skills).not.toContain('long-leap');
  });
  it('runs again to nothing: a second load, and a save that is already settled, change nothing', () => {
    const { p, storage } = open(played());
    p.addPoints(1); // the next write stores it
    const once = storage.getItem(SAVE);
    const again = createProgression(storage);
    again.addPoints(0);
    expect(JSON.parse(storage.getItem(SAVE)).catStats).toEqual(JSON.parse(once).catStats);
    expect(JSON.parse(once).catStats.siamese.skills).toEqual(p.state.catStats.siamese.skills);
  });
  it('a load alone writes nothing to storage; the skills go down with the next write', () => {
    const raw = JSON.stringify(played());
    const storage = memoryStorage({ [SAVE]: raw });
    const p = createProgression(storage);
    expect(storage.getItem(SAVE)).toBe(raw);
    p.addPoints(1);
    expect(JSON.parse(storage.getItem(SAVE)).catStats.siamese.skills).toContain('spring-paws');
  });
});

describe('step 0 changes no save field and no sanitiser', () => {
  it('the saved shape is the one it was: the same top-level keys, and each record only grow and skills', () => {
    const { p, storage } = open(played());
    const bare = sanitizeSave(JSON.parse(JSON.stringify(played())));
    p.addPoints(1);
    const disk = JSON.parse(storage.getItem(SAVE));
    expect(Object.keys(disk).sort()).toEqual(Object.keys(bare).filter((k) => k in disk).sort());
    for (const rec of Object.values(disk.catStats)) expect(Object.keys(rec).sort()).toEqual(['grow', 'skills']);
    expect(Object.keys(disk.sleepingCats[0])).toContain('stats'); // the cat's own, where the conversion has always put it
    expect(Object.keys(disk.sleepingCats[0].stats).sort()).toEqual(['grow', 'skills']);
  });
  it('the sanitiser still keeps only trialRule 1 (no trialRule 2)', () => {
    for (const junk of [2, 3, '2', true]) expect(sanitizeSave({ version: 4, trialRule: junk }).trialRule).toBe(0);
    expect(sanitizeSave({ version: 4, trialRule: 1 }).trialRule).toBe(1);
  });
  it('nothing outside the skills lists differs between a load and the same save loaded without the step', () => {
    const { p } = open(played());
    const bare = sanitizeSave(JSON.parse(JSON.stringify(played())));
    for (const k of ['points', 'lifetimePoints', 'walks', 'unlocked', 'equipped', 'retired', 'trialRule', 'catStatsSince', 'feats']) expect([k, p.state[k]]).toEqual([k, bare[k]]);
    for (const [cat, rec] of Object.entries(p.state.catStats)) expect([cat, rec.grow]).toEqual([cat, bare.catStats[cat]?.grow ?? rec.grow]); // growth untouched
  });
});

describe('with the slice-1 skills switched to trials, no sleeping cat loses one she had', () => {
  it('a cat at the star when the switch lands keeps the skill; one that reaches it after must pass the trial', async () => {
    // before the switch: the load writes down what each cat's stars give
    const before = open(played());
    before.p.addPoints(1);
    const stored = JSON.parse(before.storage.getItem(SAVE));
    // after the switch: the three skills are trial skills
    vi.resetModules();
    vi.doMock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['spring-paws', 'tightrope-tail', 'sure-claws'] }));
    const { createProgression: load } = await import('../src/progression.js');
    const skills = await import('../src/skills.js');
    expect(skills.TRIAL_SKILL_IDS).toEqual(['spring-paws', 'tightrope-tail', 'long-leap', 'sure-claws'].sort((a, b) => skills.SKILL_IDS.indexOf(a) - skills.SKILL_IDS.indexOf(b)));
    for (const cat of ['siamese', 'tabby']) {
      const storage = memoryStorage({ [SAVE]: JSON.stringify({ ...stored, equipped: { cat } }) });
      const now = load(storage);
      expect(skills.hasSkill(now.state, 'spring-paws'), `${cat} spring-paws`).toBe(true);
      if (cat === 'siamese') expect(skills.hasSkill(now.state, 'sure-claws'), 'siamese sure-claws').toBe(true);
    }
    // a cat who reaches a star later: it is a trial now, and the load does not hand it over
    const grown = { ...stored, catStats: { ...stored.catStats, tabby: { grow: { ...stored.catStats.tabby.grow, agility: costTo(4) - costTo(2) }, skills: stored.catStats.tabby.skills } }, equipped: { cat: 'tabby' } };
    const later = load(memoryStorage({ [SAVE]: JSON.stringify(grown) }));
    expect(skills.hasSkill(later.state, 'sure-claws')).toBe(false);
    expect(skills.trialReady(later.state, 'sure-claws')).toBe(true);
  });
  it('without step 0 the same switch would have taken the skill from a cat that had never been written: why step 0 comes first', async () => {
    vi.resetModules();
    vi.doMock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['spring-paws', 'tightrope-tail', 'sure-claws'] }));
    const skills = await import('../src/skills.js');
    const raw = { ...played(), equipped: { cat: 'tabby' }, catStats: {} };
    expect(skills.hasSkill(sanitizeSave(raw), 'spring-paws')).toBe(false); // read straight off the save, before any load wrote her record
    expect(hasSkill(sanitizeSave(raw), 'spring-paws')).toBe(true); // today's world: the stars say yes
  });
});
