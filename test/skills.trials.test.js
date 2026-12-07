import { describe, it, expect } from 'vitest';
import { hasSkill, trialReady, grandfatheredTrialSkills, isTrialSkill, unlockedSkills, TRIAL_SKILL_IDS, SKILL_IDS } from '../src/skills.js';
import { createProgression, sanitizeSave } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { levelReached } from '../src/catstats/held.js';

// The trial-skill rule (docs/superpowers/specs/2026-12-03-skill-trials-design.md §6.1):
// a trial skill's counter only makes its trial READY; the skill is HELD only
// once state.skills lists it (written by passing the trial, or by the one-time
// grandfathering migration).
// That counter rule is the first block below, over raw saves. A loaded save is converted: the walked cat's Agility
// opens the trial, and the counter is read once, by the conversion (test/catstats/ready.test.js).
// The tabby's Agility starts at 2 stars: 1.5 points of growth is her third.
// What her stars give her (step 0 writes it into her record at every load): every skill without a trial that she has reached.
const byStars = (state, cat) => SKILL_IDS.filter((id) => !isTrialSkill(id) && levelReached(state, cat, id));
const anyCatStars = (state) => SKILL_IDS.filter((id) => Object.keys(state.catStats).some((cat) => byStars(state, cat).includes(id))); // state.skills is every cat's, joined
const growToThree = (state) => { state.catStats.tabby = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: [] }; };

describe('trial skills', () => {
  it('Long Leap is the only trial skill', () => {
    expect(TRIAL_SKILL_IDS).toEqual(['long-leap']);
    expect(isTrialSkill('long-leap')).toBe(true);
    expect(isTrialSkill('spring-paws')).toBe(false);
  });

  it('a full counter makes the trial ready, not the skill held', () => {
    const s = { feats: { leap: 15 }, skills: [] };
    expect(hasSkill(s, 'long-leap')).toBe(false);
    expect(trialReady(s, 'long-leap')).toBe(true);
    expect(unlockedSkills(s)).not.toContain('long-leap');
  });

  it('14 leaps: neither ready nor held', () => {
    const s = { feats: { leap: 14 }, skills: [] };
    expect(trialReady(s, 'long-leap')).toBe(false);
    expect(hasSkill(s, 'long-leap')).toBe(false);
  });

  it('in state.skills: held, and no longer ready', () => {
    const s = { feats: { leap: 15 }, skills: ['long-leap'] };
    expect(hasSkill(s, 'long-leap')).toBe(true);
    expect(trialReady(s, 'long-leap')).toBe(false);
    expect(unlockedSkills(s)).toContain('long-leap');
  });

  it('held through state.skills even with no leaps counted', () => {
    expect(hasSkill({ skills: ['long-leap'] }, 'long-leap')).toBe(true);
  });

  it('non-trial skills keep the union rule', () => {
    expect(hasSkill({ feats: { perch: 10 }, skills: [] }, 'spring-paws')).toBe(true);
    expect(trialReady({ feats: { perch: 10 }, skills: [] }, 'spring-paws')).toBe(false);
  });

  it('grandfathered lists only met, unheld trial skills', () => {
    expect(grandfatheredTrialSkills({ feats: { leap: 20 }, skills: [] })).toEqual(['long-leap']);
    expect(grandfatheredTrialSkills({ feats: { leap: 20 }, skills: ['long-leap'] })).toEqual([]);
    expect(grandfatheredTrialSkills({ feats: { leap: 14 }, skills: [] })).toEqual([]);
    expect(grandfatheredTrialSkills('junk')).toEqual([]);
  });

  it('never throws on hostile state or ids', () => {
    for (const junk of [null, undefined, 'x', 7, [], { feats: 'x' }, { feats: { leap: '99' } }, { skills: 'long-leap' }]) {
      expect(trialReady(junk, 'long-leap')).toBe(false);
      expect(hasSkill(junk, 'long-leap')).toBe(false);
      expect(grandfatheredTrialSkills(junk)).toEqual([]);
    }
    expect(trialReady({ feats: { leap: 15 } }, 'nope')).toBe(false);
    expect(trialReady({ feats: { leap: 15 } }, undefined)).toBe(false);
    expect(isTrialSkill(null)).toBe(false);
    expect(isTrialSkill('toString')).toBe(false);
  });

  it('an inherited leap tally never readies the trial', () => {
    const feats = Object.create({ leap: 99 });
    expect(trialReady({ feats, skills: [] }, 'long-leap')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Task 2: grandfathering and the trialRule marker (spec §6.2 and §7).
// A save from before the trial rule (no trialRule) that already met Long
// Leap's counter held the skill through the predicate; on its first load under
// the new rule it gets `long-leap` written into state.skills, once. The marker
// stops a counter that fills LATER from being granted the same way.
// ---------------------------------------------------------------------------
const SAVE = 'whisker-walk-save';
const oldSave = (over = {}) => ({
  version: 4, points: 10, lifetimePoints: 200, walks: { neighborhood: 3, roofs: 2 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'roofs'] },
  equipped: { cat: 'tabby' }, skills: [], feats: {}, retired: ['rosa'], ...over, // retired: so retirement has nothing to write
});
const storageWith = (save) => memoryStorage(save === null ? {} : { [SAVE]: JSON.stringify(save) });
const stored = (storage) => JSON.parse(storage.getItem(SAVE));

describe('trialRule: the one-time grandfathering after load', () => {
  it('an old save with 15 leaps keeps Long Leap on first load, and it is written to storage', () => {
    const storage = storageWith(oldSave({ feats: { leap: 15 } }));
    const p = createProgression(storage);
    expect(p.state.skills).toContain('long-leap');
    expect(hasSkill(p.state, 'long-leap')).toBe(true);
    expect(p.state.trialRule).toBe(1);
    const disk = stored(storage);
    expect(disk.skills).toContain('long-leap');
    expect(disk.trialRule).toBe(1);
    // and a reload is unchanged
    expect(createProgression(storage).state.skills).toEqual(expect.arrayContaining(p.state.skills)); // (a reload also unions the records)
  });

  it('the grant keeps the skills the save already held, in catalogue order', () => {
    const p = createProgression(storageWith(oldSave({ feats: { leap: 30 }, skills: ['tightrope-tail', 'big-swat'] })));
    expect(p.state.skills).toEqual(SKILL_IDS.filter((id) => ['tightrope-tail', 'big-swat', 'long-leap'].includes(id))); // (the stars' own are on the records; the union comes back on a reload)
  });

  it('a fresh save is already migrated: filling the old bar later neither grants Long Leap nor opens the trial (Agility does)', () => {
    const storage = storageWith(null);
    const p = createProgression(storage);
    expect(p.state.trialRule).toBe(1);
    for (let i = 0; i < 15; i++) p.recordFeat('leap');
    expect(p.state.feats.leap).toBe(15);
    expect(p.state.skills).not.toContain('long-leap');
    expect(trialReady(p.state, 'long-leap')).toBe(false);
    const again = createProgression(storage);
    expect(again.state.skills).not.toContain('long-leap');
    expect(again.state.trialRule).toBe(1);
    expect(trialReady(again.state, 'long-leap')).toBe(false);
    growToThree(again.state);
    expect(trialReady(again.state, 'long-leap')).toBe(true);
    expect(hasSkill(again.state, 'long-leap')).toBe(false);
  });

  it('an old save with 14 leaps is not granted; the bar filling afterwards neither grants nor opens the trial', () => {
    const storage = storageWith(oldSave({ feats: { leap: 14 } }));
    const p = createProgression(storage);
    expect(p.state.skills).not.toContain('long-leap');
    expect(p.state.trialRule).toBe(1);
    // nothing granted, so the load writes nothing; the marker rides with the next write
    expect(stored(storage).trialRule).toBeUndefined();
    p.recordFeat('leap');
    expect(p.state.feats.leap).toBe(15);
    expect(p.state.skills).not.toContain('long-leap');
    expect(stored(storage).trialRule).toBe(1);
    expect(stored(storage).skills).not.toContain('long-leap');
    const again = createProgression(storage);
    expect(again.state.skills).not.toContain('long-leap');
    expect(trialReady(again.state, 'long-leap')).toBe(false);
  });

  it('an old save that already lists Long Leap keeps it, and only gains the marker', () => {
    const p = createProgression(storageWith(oldSave({ feats: { leap: 40 }, skills: ['long-leap'] })));
    expect(p.state.skills).toEqual(['long-leap']); // hers (what her stars give is on the records)
    expect(p.state.trialRule).toBe(1);
  });

  it('a migrated save is never migrated again (trialRule 1 with a full bar stays only ready)', () => {
    const p = createProgression(storageWith(oldSave({ feats: { leap: 20 }, trialRule: 1 })));
    expect(p.state.skills).not.toContain('long-leap');
    expect(hasSkill(p.state, 'long-leap')).toBe(false);
    expect(trialReady(p.state, 'long-leap')).toBe(true); // the per-cat conversion grew her Agility to keep it
  });

  it('the sanitiser keeps only the number 1; anything else reads as not yet migrated', () => {
    for (const junk of ['x', 2, -1, null, true, '1', 0.5, {}, [], undefined]) {
      expect(sanitizeSave({ version: 4, trialRule: junk }).trialRule).toBe(0);
    }
    expect(sanitizeSave({ version: 4, trialRule: 1 }).trialRule).toBe(1);
    expect(sanitizeSave({ version: 4 }).trialRule).toBe(0);
  });

  it('a junk marker is treated as an old save: the counter is granted once, then the marker is 1', () => {
    for (const junk of ['x', 2, -1, null, true, '1']) {
      const p = createProgression(storageWith(oldSave({ feats: { leap: 15 }, trialRule: junk })));
      expect(p.state.skills).toContain('long-leap');
      expect(p.state.trialRule).toBe(1);
    }
  });

  it('a newer version\'s save is left untouched (keepMain): the fresh default already carries the marker, nothing is written', () => {
    const newer = JSON.stringify({ version: 99, feats: { leap: 20 } });
    const storage = memoryStorage({ [SAVE]: newer });
    const p = createProgression(storage);
    expect(p.state.trialRule).toBe(1);
    expect(storage.getItem(SAVE)).toBe(newer);
  });
});

// Review Focus #3: an old-client save arriving with Long Leap held only by the
// predicate (no trialRule, the bar full, state.skills without it) is granted,
// never taken away, whichever load path brings it in.
describe('Review Focus #3: an old-client save arriving through a load path is granted', () => {
  it('Load from cloud (replaceFromPayload) grants it', () => {
    const storage = storageWith(null);
    const p = createProgression(storage);
    expect(p.replaceFromPayload(oldSave({ feats: { leap: 15 } }))).toBe(true);
    expect(p.state.skills).toContain('long-leap');
    expect(p.state.trialRule).toBe(1);
    expect(stored(storage).skills).toContain('long-leap');
  });

  it('a catch-up (applyMerged) of an unmigrated save grants it', () => {
    const storage = storageWith(null);
    const p = createProgression(storage);
    expect(p.applyMerged(oldSave({ feats: { leap: 15 } }))).toBe(true);
    expect(p.state.skills).toContain('long-leap');
    expect(p.state.trialRule).toBe(1);
    expect(stored(storage).skills).toContain('long-leap');
  });

  it('restoring a kept copy from before the rule grants it', () => {
    const storage = memoryStorage({}, { removeItem: true });
    const p = createProgression(storage);
    // an old-client save sits in the kept Start-over copy, and is put back
    storage.setItem(`${SAVE}.before-reset`, JSON.stringify({ at: Date.now(), raw: JSON.stringify(oldSave({ feats: { leap: 16 } })) }));
    expect(p.backupInfo().find((b) => b.kind === 'reset')?.restorable).toBe(true);
    expect(p.restoreBackup('reset')).toBe(true);
    expect(p.state.skills).toContain('long-leap');
    expect(p.state.trialRule).toBe(1);
  });
});
