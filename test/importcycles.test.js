import { describe, it, expect } from 'vitest';
import { cycles, newCycleFiles, check } from '../scripts/importcycles.mjs';

const graph = (edges) => {
  const g = {};
  for (const [a, b] of edges) { (g[a] ??= new Set()).add(b); g[b] ??= new Set(); }
  return g;
};

describe('import cycle ratchet', () => {
  it('finds a group of files that import each other, and ignores a plain chain', () => {
    const g = graph([['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e']]);
    expect(cycles(g)).toEqual([['a', 'b', 'c']]);
  });

  it('finds two separate groups, sorted', () => {
    const g = graph([['x', 'y'], ['y', 'x'], ['a', 'b'], ['b', 'a']]);
    expect(cycles(g)).toEqual([['a', 'b'], ['x', 'y']]);
  });

  it('lets a baselined group stay or shrink, and flags a new one or a group that took a file in', () => {
    const baseline = [['a', 'b', 'c']];
    expect(newCycleFiles([['a', 'b', 'c']], baseline)).toEqual([]);
    expect(newCycleFiles([['a', 'b']], baseline)).toEqual([]);
    expect(newCycleFiles([['x', 'y']], baseline)).toEqual(['x', 'y']);
    expect(newCycleFiles([['a', 'b', 'c', 'd']], baseline)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('the tree has no cycle beyond the baseline', () => {
    expect(check().bad).toEqual([]);
  });
});
