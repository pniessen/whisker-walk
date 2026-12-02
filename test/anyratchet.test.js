import { describe, it, expect } from 'vitest';
import { countAnyInText, compare, summarize } from '../scripts/anyratchet.mjs';

describe('anyratchet', () => {
  it('counts any in JSDoc types', () => {
    const t = [
      '/** @type {any} */',
      '/** @param {any[]} a @param {Record<string, any>} b */',
      '// plain any word, not counted',
      'const any = 1;',
      '/** @type {Map<string, string>} */',
    ].join('\n');
    expect(countAnyInText(t)).toBe(3);
  });
  it('counts the JSDoc star type as any', () => {
    const t = [
      '/** @type {*} */',
      '/** @param {Array<*>} a @param {*[]} b @returns {string | *} */',
      '/** @type {{ a: number, b: string }} */',
      '/** a * b, not a type */ const x = 2 * 3;',
    ].join('\n');
    expect(countAnyInText(t)).toBe(4);
    expect(countAnyInText('declare const x: Array<*>;\n * not code\nimport type * as THREE from \'three\';', true)).toBe(1);
  });
  it('counts any in .d.ts code but not comments', () => {
    expect(countAnyInText('declare const x: any;\n// any\n * any\nlet y: Promise<any>;', true)).toBe(2);
  });
  it('compare fails on a rise in total or in a file', () => {
    const base = { total: 3, perFile: { a: 2, b: 1 } };
    expect(compare(base, { total: 3, perFile: { a: 2, b: 1 } })).toEqual([]);
    expect(compare(base, { total: 2, perFile: { a: 1, b: 1 } })).toEqual([]);
    expect(compare(base, { total: 4, perFile: { a: 3, b: 1 } })).toHaveLength(2);
    // a shift between files raises one file even if the total is flat
    expect(compare(base, { total: 3, perFile: { a: 1, b: 1, c: 1 } })).toEqual(['c: 0 -> 1']);
  });
  it('summarize drops zero files and totals', () => {
    expect(summarize({ b: 1, a: 2, c: 0 })).toEqual({ total: 3, perFile: { a: 2, b: 1 } });
  });
});
