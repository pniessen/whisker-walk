import { describe, it, expect } from 'vitest';
import { PERSONALITIES } from '../../src/cat/brain.js';
import { DOG_FEARLESS } from '../../src/dogs.js';
import { PRESET_PROFILES, madeCatProfile, startProfile, giftStat, paceOf, TOTAL } from '../../src/catstats/profiles.js';
import { STAT_IDS, total, starsAt, starsOf, costTo, GROW_MAX } from '../../src/catstats/stats.js';
import { CUSTOM_PERSONALITIES, COATS, EYES, FURS, SCARS } from '../../src/customcats.js';

const FAMILY = ['zeetoo', 'robbie', 'd2', 'digit', 'hagrid', 'ribbonkit'];

describe('the star curve', () => {
  it('each star costs 1.5 times the one before, and 5 is the top', () => {
    expect(costTo(1)).toBe(0);
    expect(costTo(2)).toBe(1);
    expect(costTo(3)).toBe(2.5);
    expect(costTo(4)).toBeCloseTo(4.75);
    expect(GROW_MAX).toBeCloseTo(8.125);
    expect(starsAt(costTo(3.4))).toBeCloseTo(3.4);
    expect(starsOf(5, 99)).toBe(5);
    expect(starsOf(1, -3)).toBe(1);
    expect(starsOf(2, 1.5)).toBeCloseTo(3);
  });
  it('never returns NaN for hostile input', () => {
    expect(starsAt(NaN)).toBe(1);
    expect(starsOf(NaN, NaN)).toBe(1);
  });
});

describe('preset profiles', () => {
  it('every breed in the game has a profile, and every profile is a breed', () => {
    expect(Object.keys(PRESET_PROFILES).sort()).toEqual(Object.keys(PERSONALITIES).sort());
  });
  it('every cat totals 12.5 stars, with 1 to 4 stars on each stat', () => {
    for (const [id, p] of Object.entries(PRESET_PROFILES)) {
      expect(Object.keys(p), id).toEqual([...STAT_IDS]);
      expect(total(p), id).toBeCloseTo(TOTAL, 9);
      for (const s of STAT_IDS) { expect(p[s], `${id} ${s}`).toBeGreaterThanOrEqual(1); expect(p[s], `${id} ${s}`).toBeLessThanOrEqual(4); }
    }
  });
  it('day-one pace is exactly today\'s 2.2 + speed x 0.8 for every preset', () => {
    for (const [id, b] of Object.entries(PERSONALITIES)) {
      expect(paceOf(PRESET_PROFILES[id].speed), id).toBeCloseTo(2.2 + b.speed * 0.8, 9);
    }
  });
  it('a Siamese starts faster than a Persian, as today', () => {
    expect(PRESET_PROFILES.siamese.speed).toBeGreaterThan(PRESET_PROFILES.persian.speed);
  });
  it('the breeds that are dog-proof today start at Courage 3 or more', () => {
    for (const [id, b] of Object.entries(PERSONALITIES)) {
      if (DOG_FEARLESS.includes(b.special)) expect(PRESET_PROFILES[id].courage, id).toBeGreaterThanOrEqual(3);
    }
  });
  it('follows the spec\'s table for the shop breeds', () => {
    const P = PRESET_PROFILES;
    expect([P.siamese.speed, P.siamese.agility]).toEqual([3, 3.5]);
    expect([P.siamese.stealth, P.siamese.heart]).toEqual([1, 1]);
    expect([P.persian.stealth, P.persian.heart, P.persian.speed, P.persian.agility]).toEqual([3.5, 3, 1, 1]);
    expect([P.mainecoon.courage, P.mainecoon.heart]).toEqual([3.5, 3]);
    expect([P.black.courage, P.black.stealth, P.black.heart, P.black.senses]).toEqual([3.5, 3, 1, 1]);
    expect([P.calico.agility, P.calico.senses, P.calico.courage, P.calico.stealth]).toEqual([3.5, 3, 1, 1]);
    expect(STAT_IDS.map((s) => P.tabby[s])).toEqual([2, 2, 2, 3.5, 2, 1]);
  });
  it('lists the family cats as drafts for the owner to check', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../../src/catstats/profiles.js', import.meta.url), 'utf8');
    for (const id of FAMILY) expect(src.match(new RegExp(`${id}: prof\\(.*DRAFT: owner checks`)), id).not.toBeNull();
  });
});

describe('made cats (spec 15.6)', () => {
  const look = (over = {}) => ({ coat: 'cream', marks: 'chocolate', pattern: 'solid', fur: 'short', eyes: 'gold', size: 1, ...over });
  it('a Chaser with short fur and gold eyes', () => {
    // 2 each; Chaser +Speed -Stealth; short fur +Speed -Heart; gold eyes +0.5 Courage
    expect(madeCatProfile('chaser', look())).toEqual({ speed: 4, agility: 2, stealth: 1, senses: 2, courage: 2.5, heart: 1 });
  });
  it('small bodies lean Agility, large ones Courage, fur decides in between', () => {
    expect(madeCatProfile('keenNose', look({ size: 0.9, eyes: 'green' }))).toMatchObject({ senses: 3.5, agility: 3, courage: 1 });
    expect(madeCatProfile('napper', look({ size: 1.1, eyes: 'blue' })).courage).toBe(3);
    expect(madeCatProfile('steady', look({ fur: 'long', eyes: 'green' })).heart).toBe(4);
  });
  it('the looks gift is one half star, the first match wins, and nothing matches goes to Heart', () => {
    expect(giftStat({ scar: 'nick', eyes: 'blue' })).toBe('courage');
    expect(giftStat({ eyes: 'blue', coat: 'ginger' })).toBe('stealth');
    expect(giftStat({ eyes: 'green', coat: 'black' })).toBe('senses');
    expect(giftStat({ eyes: 'copper' })).toBe('courage');
    expect(giftStat({ eyes: 'x', coat: 'ginger', pattern: 'patches' })).toBe('courage');
    expect(giftStat({ eyes: 'x', coat: 'black' })).toBe('stealth');
    expect(giftStat({ eyes: 'x', coat: 'cream', pattern: 'patches' })).toBe('senses');
    expect(giftStat({ eyes: 'x', coat: 'cream', pattern: 'solid' })).toBe('heart');
    expect(giftStat(undefined)).toBe('heart');
  });
  it('every combination totals 12.5 with 1 to 4.5 stars, none lower than 1', () => {
    for (const personality of Object.keys(CUSTOM_PERSONALITIES)) {
      for (const size of [0.85, 0.95, 1, 1.05, 1.15]) {
        for (const fur of FURS.map((f) => f[0])) {
          for (const eyes of Object.keys(EYES)) {
            for (const coat of Object.keys(COATS)) {
              for (const scar of [undefined, ...SCARS.map((s) => s[0]).filter((x) => x !== 'none').slice(0, 1)]) {
                const p = madeCatProfile(personality, { coat, eyes, fur, size, pattern: 'patches', ...(scar ? { scar } : {}) });
                const tag = `${personality} ${size} ${fur} ${eyes} ${coat} ${scar}`;
                expect(total(p), tag).toBeCloseTo(TOTAL, 9);
                for (const s of STAT_IDS) { expect(p[s], tag).toBeGreaterThanOrEqual(1); expect(p[s], tag).toBeLessThanOrEqual(4.5); }
              }
            }
          }
        }
      }
    }
  });
  it('the worst clash (Napper with fluffy fur) clamps at 1 star and the made point is taken back, total stays 12.5', () => {
    const p = madeCatProfile('napper', look({ fur: 'fluffy', eyes: 'x' }));
    expect(p.speed).toBe(1);
    expect(total(p)).toBeCloseTo(12.5, 9);
  });
  it('a hostile personality or look still gives a whole profile', () => {
    expect(total(madeCatProfile(null, null))).toBeCloseTo(12.5, 9);
    expect(total(madeCatProfile('__proto__', { size: 'x' }))).toBeCloseTo(12.5, 9);
  });
  it('startProfile finds presets, made cats and nothing else', () => {
    expect(startProfile('tabby')).toEqual({ ...PRESET_PROFILES.tabby });
    expect(startProfile('mine1', [{ id: 'mine1', personality: 'chaser', look: look() }])).toEqual(madeCatProfile('chaser', look()));
    expect(startProfile('nobody')).toBeNull();
    expect(startProfile('__proto__')).toBeNull();
  });
});
