import { describe, it, expect } from 'vitest';
import { createJobLog } from '../src/jobs/joblog.js';

const fake = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: (k) => { delete m[k]; }, m }; };
const KEY = 'whisker-walk-job-log';

describe('job log', () => {
  it('records steps and job ends', () => {
    const s = fake(); const l = createJobLog(s);
    l.stepEnd({ job: 'docks-a', step: 1, secs: 12, rung: 2, retries: 1 });
    l.jobEnd({ job: 'docks-a', outcome: 'done' });
    const e = l.entries();
    expect(e.length).toBe(2);
    expect(e[0]).toMatchObject({ job: 'docks-a', step: 1, secs: 12, rung: 2, retries: 1 });
    expect(e[1]).toMatchObject({ job: 'docks-a', outcome: 'done' });
  });
  it('caps at 200, oldest dropped', () => {
    const l = createJobLog(fake());
    for (let i = 0; i < 250; i++) l.stepEnd({ job: 'docks-a', step: i, secs: 1, rung: 0, retries: 0 });
    const e = l.entries();
    expect(e.length).toBe(200);
    expect(e[0].step).toBe(50);
  });
  it('survives corrupt stored data and non-array JSON', () => {
    for (const bad of ['{nope', '{"a":1}', 'null']) {
      const l = createJobLog(fake({ [KEY]: bad }));
      expect(l.entries()).toEqual([]);
      l.jobEnd({ job: 'docks-a', outcome: 'left' });
      expect(l.entries().length).toBe(1);
    }
  });
  it('tolerates missing storage and quota errors', () => {
    const none = createJobLog(null);
    expect(() => { none.stepEnd({ job: 'a-b', step: 0, secs: 1, rung: 0, retries: 0 }); none.clear(); }).not.toThrow();
    expect(none.entries()).toEqual([]);
    const full = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('x'); } };
    const l = createJobLog(full);
    expect(() => { l.jobEnd({ job: 'a-b', outcome: 'left' }); l.clear(); }).not.toThrow();
  });
  it('clear empties it', () => {
    const l = createJobLog(fake()); l.jobEnd({ job: 'a-b', outcome: 'done' }); l.clear();
    expect(l.entries()).toEqual([]);
  });
});
