import { describe, it, expect, afterEach } from 'vitest';
import { nameIdeas, namePool, EVERYDAY_NAMES, IDEA_COUNT } from '../src/ui/nameideas.js';
import { validPetName } from '../src/net.js';
import { newPicker } from '../src/tv/letterpicker.js';
import { renderBuilderHtml, buildBuilderModel, newBuilder } from '../src/ui/catbuilder.js';
import { addWordSet, setSeriesMode, removeWordSet, SERIES_OFF } from '../src/wordset.js';
import * as off from '../src/offclanwords.js';

afterEach(() => { setSeriesMode(SERIES_OFF); removeWordSet('test-on'); });

describe('name ideas', () => {
  it('about 60 everyday names, each valid and typeable on the picker, none repeated', () => {
    expect(EVERYDAY_NAMES.length).toBeGreaterThanOrEqual(55);
    expect(new Set(EVERYDAY_NAMES.map((n) => n.toLowerCase())).size).toBe(EVERYDAY_NAMES.length);
    const p = newPicker();
    for (const n of EVERYDAY_NAMES) {
      expect(validPetName(n), n).toBe(true);
      expect([...n].every((c) => p.allow.test(c)), n).toBe(true);
    }
  });
  it('gives six, "more ideas" gives a different six, and it wraps', () => {
    const a = nameIdeas({ round: 0 });
    const b = nameIdeas({ round: 1 });
    expect(a).toHaveLength(IDEA_COUNT);
    expect(a.filter((n) => b.includes(n))).toEqual([]);
    expect(nameIdeas({ round: 0 })).toEqual(a);
    expect(nameIdeas({ round: 100 })).toHaveLength(IDEA_COUNT);
  });
  it('never offers a name the player already has (any case)', () => {
    const first = nameIdeas({ round: 0 });
    const left = nameIdeas({ round: 0, taken: [first[0].toUpperCase(), first[1]] });
    expect(left).not.toContain(first[0]);
    expect(left).not.toContain(first[1]);
    expect(left).toHaveLength(IDEA_COUNT);
  });
  it('series off: only everyday names', () => {
    for (const n of namePool()) expect(EVERYDAY_NAMES).toContain(n);
  });
  it('series on (a set with an apprentice ending): warrior-style names are mixed in and still valid', () => {
    addWordSet('test-on', { ...off, RANK_SUFFIX: { ...off.RANK_SUFFIX, apprentice: 'paw' }, RULES: {} });
    setSeriesMode('test-on');
    const pool = namePool();
    expect(pool.some((n) => n.endsWith('paw'))).toBe(true);
    for (const n of pool) expect(validPetName(n), n).toBe(true);
  });
  it('the builder shows chips escaped, and none when there are no ideas', () => {
    const model = { ...buildBuilderModel(newBuilder()) };
    expect(renderBuilderHtml(model)).not.toContain('data-cb-idea');
    const html = renderBuilderHtml({ ...model, ideas: ['Mochi', '"><b>x'] });
    expect(html).toContain('data-cb-idea="Mochi"');
    expect(html).toContain('data-cb-more-ideas');
    expect(html).not.toContain('<b>x');
  });
});
