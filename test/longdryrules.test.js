// The Long Dry's rules (src/placestory/longdry/rules.js), pure: what is due on a walk, from the saved record, her clan now and
// the place. docs/superpowers/plans/2026-12-05-long-dry.md, M1.
import { describe, it, expect } from 'vitest';
import { TERRITORIES, readSaga, dueOn, trustBit, clueBit } from '../src/placestory/longdry/rules.js';
import { pickableClans } from '../src/clanhomes.js';

const rec = ({ step = 0, done = 0, trust = [], home = null } = {}) => ({
  step, done, flags: trust.reduce((n, t) => n | trustBit(t), 0), keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0],
  slot: [home ? TERRITORIES.indexOf(home) + 1 : 0, 0, 0, 0, 0, 0, 0, 0],
});
const kind = (area, r, mine) => dueOn(area, r, mine)?.kind ?? null;

describe('the saga record', () => {
  it('is the five territories she can pick, in the saved bit order', () => {
    expect(TERRITORIES).toEqual(['woods', 'river', 'moor', 'pines', 'gorge']);
    expect(pickableClans()).toEqual(TERRITORIES);
    expect(TERRITORIES.map(trustBit)).toEqual([1, 2, 4, 8, 16]);
    expect(TERRITORIES.map(clueBit)).toEqual([32, 64, 128, 256, 512]);
  });
  it('reads step, trust, clues and home, and a missing record as nothing', () => {
    expect(readSaga(undefined)).toEqual({ step: 0, done: false, home: null, trusted: [], clues: [] });
    const r = rec({ step: 1, trust: ['woods', 'gorge'], home: 'pines' });
    r.flags |= clueBit('moor');
    expect(readSaga(r)).toEqual({ step: 1, done: false, home: 'pines', trusted: ['woods', 'gorge'], clues: ['moor'] });
    expect(readSaga({ ...r, slot: [9] }).home).toBeNull();
    expect(readSaga({ ...r, step: 99 }).step).toBe(4);
  });
});

describe('what is due on a walk, for every home, step and territory', () => {
  const places = [...TERRITORIES, 'island', 'park'];
  it('nothing without a picked clan, whatever the record says', () => {
    for (const area of places) for (let step = 0; step <= 4; step++) for (const mine of [null, undefined, 'park']) {
      expect(dueOn(area, rec({ step, home: 'woods' }), mine)).toBeNull();
    }
  });
  for (const home of TERRITORIES) {
    const others = TERRITORIES.filter((t) => t !== home);
    it(`${home}: prologue at home, the other four as visits, the Gathering, the dam, the ceremony`, () => {
      for (const area of places) {
        const territory = TERRITORIES.includes(area);
        expect(kind(area, undefined, home), `step 0 in ${area}`).toBe(area === home ? 'prologue' : null);
        const one = rec({ step: 1, home, trust: [home] });
        expect(kind(area, one, home), `visits in ${area}`).toBe(territory && area !== home ? 'visit' : null);
        // a trusted territory has no visit left
        const two = rec({ step: 1, home, trust: [home, others[0]] });
        expect(kind(area, two, home)).toBe(territory && area !== home && area !== others[0] ? 'visit' : null);
        // all four others trust her: the Gathering, on a Pines walk (whichever her home is)
        expect(kind(area, rec({ step: 1, home, trust: others }), home)).toBe(area === 'pines' ? 'gathering' : null);
        expect(kind(area, rec({ step: 2, home, trust: TERRITORIES }), home)).toBe(area === 'moor' ? 'dam' : null);
        expect(kind(area, rec({ step: 3, home, trust: TERRITORIES }), home)).toBe(area === home ? 'ceremony' : null);
        expect(kind(area, rec({ step: 4, home, trust: TERRITORIES }), home)).toBeNull();
        expect(kind(area, rec({ step: 2, done: 1, home }), home)).toBeNull();
      }
    });
  }
  it('counts the clans that trust her, of five', () => {
    expect(dueOn('river', rec({ step: 1, home: 'woods', trust: ['woods'] }), 'woods')).toMatchObject({ trusted: 1, left: 4 });
    expect(dueOn('moor', rec({ step: 1, home: 'woods', trust: ['woods', 'river', 'gorge'] }), 'woods')).toMatchObject({ trusted: 3, left: 2 });
  });
  it('keeps the home the story started in when her clan changes; the ceremony is with her clan now', () => {
    const r = rec({ step: 1, home: 'woods', trust: ['woods'] });
    expect(dueOn('river', r, 'river')).toMatchObject({ kind: 'visit', home: 'woods' });
    expect(kind('woods', r, 'river')).toBeNull();
    const late = rec({ step: 3, home: 'woods', trust: TERRITORIES });
    expect(kind('woods', late, 'river')).toBeNull();
    expect(kind('river', late, 'river')).toBe('ceremony');
    // a home fixed before the prologue is finished still counts
    const started = rec({ step: 0, home: 'gorge' });
    expect(kind('gorge', started, 'woods')).toBe('prologue');
    expect(kind('woods', started, 'woods')).toBeNull();
  });
});
