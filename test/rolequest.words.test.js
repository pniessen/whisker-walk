// The medicine cat's words (src/rolequest/words.js): every line is there, short, and says nothing only the family's set may say, in
// both word sets.
import { describe, it, expect } from 'vitest';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const { lineFor, ceremonyWords } = await import('../src/rolequest/words.js');
const { inEachWordSet } = await import('../src/wordset.js');

const IDS = [
  ['rq.med.ask.0', 'Mentor'], ['rq.med.ask.1', 'Mentor', 'Birch'], ['rq.med.ask.2', 'Mentor'], ['rq.med.done.0'], ['rq.med.done.1', 'Birch'],
  ['rq.med.done.2', 'Mentor'], ['rq.med.wait', 'Mentor'], ['rq.med.award'], ['rq.duty.ask', 'Fern'], ['rq.duty.done'], ['rq.hello', 'Fern'], ['rq.guest', 'Fern'],
];
const all = () => [
  ...IDS.map(([id, ...a]) => lineFor(id, ...a)),
  ...['woods', 'river', 'moor', 'pines', 'gorge'].flatMap((t) => [{ mentor: 'Mentor', name: 'Pip' }, { mentor: 'Mentor', name: null }].flatMap((w) => Object.values(ceremonyWords(t, w)))),
];

describe('the medicine cat words', () => {
  it('every line is a real, short sentence in each set', () => {
    inEachWordSet(() => {
      for (const l of all()) {
        expect(typeof l).toBe('string');
        expect(l.length).toBeGreaterThan(3);
        expect(l.length).toBeLessThan(160);
        expect(l).not.toMatch(/undefined|\[object|rq\./);
      }
    });
  });
  it('the everyday set says nothing only the family may say', () => {
    withOffWords(() => { for (const l of all()) expect(bannedIn(l), l).toBeNull(); });
  });
  it('the role is named by the set in use', () => {
    const lines = inEachWordSet(() => lineFor('rq.med.award'));
    expect(new Set(lines).size).toBe(lines.length);
  });
});
