// The role quests' words (src/rolequest/words.js), all five roles: the medicine cat, the elder, the queen, the deputy and the leader.
// Every line is there, short, and says nothing only the family's set may say, in both word sets. A broken id is caught here, in one place.
import { describe, it, expect } from 'vitest';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const { lineFor, ceremonyWords, storyFor } = await import('../src/rolequest/words.js');
const { inEachWordSet } = await import('../src/wordset.js');

const ROLES = ['med', 'el', 'qu', 'de', 'le'];
const TERRITORIES = ['woods', 'river', 'moor', 'pines', 'gorge'];

// Every role's own id family, with the arguments its line takes (a missing one would print "undefined", which the test catches).
const IDS = [
  // the medicine cat
  ['rq.med.ask.0', 'Mentor'], ['rq.med.ask.1', 'Mentor', 'Birch'], ['rq.med.ask.2', 'Mentor'], ['rq.med.done.0'], ['rq.med.done.1', 'Birch'],
  ['rq.med.done.2', 'Mentor'], ['rq.med.wait', 'Mentor'], ['rq.med.award'], ['rq.duty.ask', 'Fern'], ['rq.duty.done'], ['rq.hello', 'Fern'], ['rq.guest', 'Fern'],
  // the elder
  ['rq.el.ask.0', 'Mentor'], ['rq.el.ask.1', 'Mentor'], ['rq.el.ask.2', 'Mentor'], ['rq.el.done.0'], ['rq.el.done.1'], ['rq.el.done.2', 'Mentor'],
  ['rq.el.award'], ['rq.el.hello', 'Fern'], ['rq.el.guest', 'Fern'], ['rq.el.duty.ask', 'Fern'], ['rq.el.share', 'Fern'],
  // the queen
  ['rq.qu.ask.0', 'Mentor'], ['rq.qu.ask.1', 'Mentor'], ['rq.qu.ask.2', 'Mentor'], ['rq.qu.done.0'], ['rq.qu.done.1'], ['rq.qu.done.2', 'Mentor'],
  ['rq.qu.award'], ['rq.qu.hello', 'Fern'], ['rq.qu.guest', 'Fern'], ['rq.qu.duty.ask', 'Fern'], ['rq.qu.duty.done'],
  // the deputy
  ['rq.de.ask.0', 'Mentor'], ['rq.de.ask.1', 'Mentor'], ['rq.de.ask.2', 'Mentor'], ['rq.de.done.0'], ['rq.de.done.1'], ['rq.de.done.2', 'Mentor'],
  ['rq.de.award'], ['rq.de.hello', 'Fern'], ['rq.de.guest', 'Fern'], ['rq.de.duty.ask', 'Fern'], ['rq.de.duty.done'], ['rq.de.duty.more'],
  // the leader
  ['rq.le.ask.0', 'Mentor'], ['rq.le.ask.1', 'Mentor'], ['rq.le.ask.2', 'Mentor'], ['rq.le.done.0'], ['rq.le.done.1'], ['rq.le.done.2', 'Mentor'],
  ['rq.le.meow'], ['rq.le.gathered'], ['rq.le.peace', 'Mentor'], ['rq.le.gathering'], ['rq.le.award'], ['rq.le.hello', 'Fern'], ['rq.le.guest', 'Fern'],
  ['rq.le.duty.ask', 'Fern'], ['rq.le.duty.done'],
];
const all = () => [
  ...IDS.map(([id, ...a]) => lineFor(id, ...a)),
  // the eight stories a duty tells, one per seed (read when called: the set in use)
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => storyFor('woods', n)),
  // each role's ceremony, named and unnamed cat, in every territory
  ...ROLES.flatMap((kind) => TERRITORIES.flatMap((t) => [{ mentor: 'Mentor', name: 'Pip' }, { mentor: 'Mentor', name: null }]
    .flatMap((w) => Object.values(ceremonyWords(t, w, kind))))),
];

describe('the role quests words, all five roles', () => {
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
  it("the five roles' award lines differ from each other, in each set", () => {
    const sets = inEachWordSet(() => ROLES.map((kind) => lineFor(`rq.${kind}.award`)));
    for (const lines of sets) expect(new Set(lines).size).toBe(ROLES.length);
  });
});
