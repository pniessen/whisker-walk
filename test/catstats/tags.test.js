import { describe, it, expect } from 'vitest';
import { AWARDS } from '../../src/discoveries.js';
import { TAGS, GROWTH, growthFor } from '../../src/catstats/tags.js';
import { STAT_IDS } from '../../src/catstats/stats.js';

const EXTRA_FEAT_TYPES = ['perch', 'race', 'cross', 'leap']; // src/progression.js (the traversal tally and the daily race)

describe('the tag table', () => {
  it('has an entry for every award type, the traversal tally types and a passed trial', () => {
    for (const t of [...Object.keys(AWARDS), ...EXTRA_FEAT_TYPES, 'trial']) expect(Object.hasOwn(TAGS, t), `give "${t}" a tag in src/catstats/tags.js`).toBe(true);
  });
  it('has no entry for a type that does not exist', () => {
    const known = new Set([...Object.keys(AWARDS), ...EXTRA_FEAT_TYPES, 'trial', 'errand']); // (`errand`: reserved for the errands' award, tagged ahead of it)
    expect(Object.keys(TAGS).filter((t) => !known.has(t))).toEqual([]);
  });
  it('leans on one or two real stats, with a real size or none', () => {
    for (const [t, tag] of Object.entries(TAGS)) {
      expect(tag.stats.length, t).toBeLessThanOrEqual(2);
      for (const s of tag.stats) expect(STAT_IDS, t).toContain(s);
      if (tag.size !== null) expect(Object.keys(GROWTH), t).toContain(tag.size);
      if (tag.stats.length > 0) expect(tag.size, t).not.toBeNull();
    }
  });
  it('sizes follow the spec (moment .02, errand .1, job .25, story .5, trial .5)', () => {
    expect(GROWTH).toEqual({ moment: 0.02, errand: 0.1, job: 0.25, story: 0.5, trial: 0.5 });
    expect(growthFor('race')).toEqual({ speed: 0.1 });
    expect(growthFor('placejob')).toEqual({ agility: 0.125, courage: 0.125 });
    expect(growthFor('rainbow')).toEqual({});
    expect(growthFor('nonsense')).toEqual({});
    expect(growthFor('__proto__')).toEqual({});
  });
});
