import { describe, it, expect, afterEach } from 'vitest';
import { grid, cover } from './helpers/grid.js';

const items = Array.from({ length: 100 }, (_, i) => i);
const saved = process.env.WW_TEST_GRID;
afterEach(() => { if (saved === undefined) delete process.env.WW_TEST_GRID; else process.env.WW_TEST_GRID = saved; });

describe('grid()', () => {
  it('is deterministic for the same seed and differs between seeds', () => {
    delete process.env.WW_TEST_GRID;
    expect(grid(items, { seed: 'a' })).toEqual(grid(items, { seed: 'a' }));
    expect(grid(items, { seed: 'a' })).not.toEqual(grid(items, { seed: 'b' }));
  });
  it('keeps the keep items and samples the requested count of the rest, in order', () => {
    delete process.env.WW_TEST_GRID;
    const out = grid(items, { keep: [0, 99], sample: 5, seed: 'k' });
    expect(out).toHaveLength(7);
    expect(out[0]).toBe(0);
    expect(out[out.length - 1]).toBe(99);
    expect([...out].sort((a, b) => a - b)).toEqual(out);
  });
  it('returns everything in full mode', () => {
    process.env.WW_TEST_GRID = 'full';
    expect(grid(items, { keep: [0], sample: 1 })).toEqual(items);
  });
  it('is never empty for a non-empty list, and copes with short lists', () => {
    delete process.env.WW_TEST_GRID;
    expect(grid(items, { sample: 0 }).length).toBeGreaterThan(0);
    expect(grid([1, 2], { sample: 12 })).toEqual([1, 2]);
    expect(grid([])).toEqual([]);
  });
  it('cover() keeps a few tuples that show every value of every position', () => {
    const t = [];
    for (const a of ['x', 'y', 'z']) for (const b of [1, 2]) for (const c of [false, true]) t.push([a, b, c]);
    const k = cover(t);
    expect(k.length).toBeLessThan(t.length / 2);
    for (let pos = 0; pos < 3; pos++) expect(new Set(k.map((r) => r[pos]))).toEqual(new Set(t.map((r) => r[pos])));
    expect(cover([])).toEqual([]);
  });
});
