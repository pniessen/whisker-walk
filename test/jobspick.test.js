import { describe, it, expect } from 'vitest';
import { pickJob, JOB_SALT } from '../src/jobs/pick.js';

const R3 = [{ id: 'a-one' }, { id: 'b-two' }, { id: 'c-three' }];

describe('pickJob', () => {
  it('is pure', () => {
    for (let i = 0; i < 50; i++) {
      expect(pickJob(R3, { visits: 7, last: 'a-one' }).id).toBe(pickJob(R3, { visits: 7, last: 'a-one' }).id);
      expect(pickJob(R3, { roomSeed: 99, visits: 1 }).id).toBe(pickJob(R3, { roomSeed: 99, visits: 1 }).id);
    }
    expect(JOB_SALT).toBe(0x6a0b5);
  });
  it('solo never repeats last', () => {
    for (const n of [2, 3]) {
      const rs = R3.slice(0, n);
      let last;
      for (let v = 0; v <= 200; v++) {
        const j = pickJob(rs, { visits: v, last });
        expect(j.id).not.toBe(last);
        last = j.id;
      }
    }
  });
  it('room ignores last and visits', () => {
    expect(pickJob(R3, { roomSeed: 12345, visits: 3, last: 'a-one' })).toBe(pickJob(R3, { roomSeed: 12345, visits: 9, last: 'b-two' }));
  });
  it('room spreads', () => {
    const c = {};
    for (let s = 1; s <= 300; s++) { const j = pickJob(R3, { roomSeed: s }); c[j.id] = (c[j.id] || 0) + 1; }
    for (const r of R3) expect(c[r.id]).toBeGreaterThanOrEqual(60);
  });
  it('can filters', () => {
    const rs = [{ id: 'a-one', needs: ['grow'] }, { id: 'b-two' }, { id: 'c-three' }];
    const can = (j) => !j.needs?.includes('grow');
    for (let v = 0; v < 100; v++) expect(pickJob(rs, { visits: v, can }).id).not.toBe('a-one');
    for (let s = 1; s < 100; s++) expect(pickJob(rs, { roomSeed: s, can }).id).not.toBe('a-one');
  });
  it('none allowed gives null', () => {
    expect(pickJob([], { visits: 1 })).toBeNull();
    expect(pickJob(R3, { visits: 1, can: () => false })).toBeNull();
  });
  it('single allowed recipe is returned even if it was last', () => {
    expect(pickJob([R3[0]], { visits: 4, last: 'a-one' }).id).toBe('a-one');
  });
});
