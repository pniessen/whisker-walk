import { describe, it, expect } from 'vitest';
import { contains, findCandidates, protectedReason } from '../scripts/testdup.mjs';

const mk = (lines, branches = [], seconds = 1) => ({ lines, branches, seconds });
const sets = (l, b) => ({ lines: new Set(l), branches: new Set(b) });

describe('testdup set containment', () => {
  it('contains: needs every line and branch', () => {
    expect(contains(sets(['a:1'], []), sets(['a:1', 'a:2'], []))).toBe(true);
    expect(contains(sets(['a:1', 'a:3'], []), sets(['a:1', 'a:2'], []))).toBe(false);
    expect(contains(sets(['a:1'], ['a:1:0:0']), sets(['a:1'], []))).toBe(false);
  });

  it('finds the smaller file inside the bigger one, not the reverse', () => {
    const data = {
      'test/small.test.js': mk(['x:1', 'x:2'], ['x:1:0:0']),
      'test/big.test.js': mk(['x:1', 'x:2', 'x:3'], ['x:1:0:0', 'x:3:0:1']),
      'test/other.test.js': mk(['y:1'], []),
    };
    const out = findCandidates(data);
    expect(out.map((c) => c.file)).toEqual(['test/small.test.js']);
    expect(out[0].coveredBy).toEqual(['test/big.test.js']);
  });

  it('identical coverage: only the later name is the candidate', () => {
    const data = { 'test/a.test.js': mk(['x:1']), 'test/b.test.js': mk(['x:1']) };
    expect(findCandidates(data).map((c) => c.file)).toEqual(['test/b.test.js']);
  });

  it('min leaves out tiny files; empty coverage is never a candidate', () => {
    const data = { 'test/a.test.js': mk(['x:1']), 'test/b.test.js': mk(['x:1', 'x:2']), 'test/c.test.js': mk([]) };
    expect(findCandidates(data, { min: 2 })).toEqual([]);
    expect(findCandidates(data).map((c) => c.file)).toEqual(['test/a.test.js']);
  });

  it('marks the diet-protected files', () => {
    expect(protectedReason('test/flattrace.test.js')).toBe('flat-trace');
    expect(protectedReason('test/savekeys.test.js')).toBeTruthy();
    expect(protectedReason('test/mochi.walk.test.js')).toBe('walk simulation');
    expect(protectedReason('test/budget.test.js')).toBe('size budget');
    expect(protectedReason('test/htmlsink.scan.test.js')).toBe('security scan');
    expect(protectedReason('test/catface.test.js')).toBeNull();
  });
});
