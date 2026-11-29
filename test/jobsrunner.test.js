import { describe, it, expect } from 'vitest';
import { createJobRun } from '../src/jobs/runner.js';

const W = { x: 10, z: 10, r: 2 };
const cat = (o = {}) => ({ x: 10, y: 0, z: 10, speed: 0, running: false, water: 'dry', carrying: null, ...o });
const facts = (o = {}) => ({ dt: 0.016, cat: cat(), seen: false, mover: null, items: { found: [] }, repeat: { pressed: null, shown: false }, ...o });
const far = facts({ cat: cat({ x: 99 }) });
const recipe = () => ({
  id: 'farm-test',
  steps: [
    { kind: 'listen', where: W, stamp: 'A' },
    { kind: 'sneak', where: W, stamp: 'B', retry: { x: 1, z: 2 } },
    { kind: 'search', items: [{}, {}], stamp: 'C' },
  ],
});

describe('runner', () => {
  it('advances one step at a time and fills stamps', () => {
    const r = createJobRun(recipe());
    expect(r.stamps()).toEqual([null, null, null]);
    expect(r.tick(far)).toEqual({});
    expect(r.tick(facts())).toEqual({ stepDone: 0 });
    expect(r.index).toBe(1);
    expect(r.stamps()).toEqual(['A', null, null]);
    expect(r.current().kind).toBe('sneak');
  });
  it('jobDone exactly once, then tick returns {}', () => {
    const r = createJobRun(recipe());
    r.tick(facts()); r.tick(facts());
    expect(r.tick(facts({ items: { found: [0] } }))).toEqual({});
    expect(r.tick(facts({ items: { found: [1] } }))).toEqual({ stepDone: 2, jobDone: true });
    expect(r.done).toBe(true);
    expect(r.current()).toBe(null);
    expect(r.stamps()).toEqual(['A', 'B', 'C']);
    expect(r.tick(facts())).toEqual({});
    expect(r.tick(facts())).toEqual({});
  });
  it('failed returns retry, keeps index, re-inits', () => {
    const r = createJobRun(recipe());
    r.tick(facts());
    expect(r.tick(facts({ seen: true }))).toEqual({ failed: { retry: { x: 1, z: 2 } } });
    expect(r.index).toBe(1);
    expect(r.tick(facts())).toEqual({ stepDone: 1 });
  });
  it('credit the current step, or a later one (catch-up through the gap); never an earlier one', () => {
    const r = createJobRun(recipe());
    expect(r.credit(-1)).toBe(false);
    expect(r.credit(3)).toBe(false);
    expect(r.credit(1.5)).toBe(false);
    expect(r.index).toBe(0);
    expect(r.credit(0)).toBe(true);
    expect(r.index).toBe(1);
    expect(r.credit(0)).toBe(false);
    expect(r.stamps()).toEqual(['A', null, null]);
    expect(r.credit(2)).toBe(true); // step 1 was dropped on the wire: 1 and 2 both done
    expect(r.done).toBe(true);
    expect(r.stamps()).toEqual(['A', 'B', 'C']);
    expect(r.credit(2)).toBe(false);
    expect(r.tick(facts())).toEqual({});
  });
  it('snapshot resumes at same index and state', () => {
    const r = createJobRun(recipe());
    r.credit(0); r.credit(1);
    r.tick(facts({ items: { found: [1] } }));
    const snap = JSON.parse(JSON.stringify(r.snapshot()));
    expect(snap).toEqual({ id: 'farm-test', index: 2, state: { found: [1] } });
    const r2 = createJobRun(recipe(), snap);
    expect(r2.index).toBe(2);
    expect(r2.tick(facts({ items: { found: [0] } }))).toEqual({ stepDone: 2, jobDone: true });
  });
  it('bad snapshots start fresh at 0', () => {
    for (const s of [null, 'x', { id: 'other', index: 1, state: {} }, { id: 'farm-test', index: 3, state: {} }, { id: 'farm-test', index: -1 }, { id: 'farm-test', index: 1.5 }]) {
      expect(createJobRun(recipe(), s).index).toBe(0);
    }
  });
  it('non-object state falls back to fresh init', () => {
    const r = createJobRun(recipe(), { id: 'farm-test', index: 2, state: 5 });
    expect(r.index).toBe(2);
    expect(r.snapshot().state).toEqual({ found: [] });
  });
  it('does not mutate the recipe', () => {
    const rec = recipe(); const copy = JSON.stringify(rec);
    const r = createJobRun(rec); r.tick(facts()); r.credit(1);
    expect(JSON.stringify(rec)).toBe(copy);
  });
  it('damaged saved state is repaired over a fresh init', () => {
    for (const bad of [{}, { found: 'x' }, { found: null }]) {
      const r = createJobRun(recipe(), { id: 'farm-test', index: 2, state: bad });
      expect(() => r.tick(facts({ items: { found: [0] } }))).not.toThrow();
      expect(r.snapshot().state).toEqual({ found: [0] });
    }
  });
  it('saved state is copied, not shared', () => {
    const saved = { id: 'farm-test', index: 2, state: { found: [0] } };
    const r = createJobRun(recipe(), saved);
    saved.state.found.push(1);
    expect(r.snapshot().state).toEqual({ found: [0] });
  });
});
