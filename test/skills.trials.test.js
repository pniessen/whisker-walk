import { describe, it, expect } from 'vitest';
import { hasSkill, trialReady, grandfatheredTrialSkills, isTrialSkill, unlockedSkills, TRIAL_SKILL_IDS } from '../src/skills.js';

// The trial-skill rule (docs/superpowers/specs/2026-12-03-skill-trials-design.md §6.1):
// a trial skill's counter only makes its trial READY; the skill is HELD only
// once state.skills lists it (written by passing the trial, or by the one-time
// grandfathering migration).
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
