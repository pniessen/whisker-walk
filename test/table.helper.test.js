// The table helper (test/helpers/table.js) carries folded tests, so it must never swallow a failure.
import { describe, it, expect } from 'vitest';
import { failingRows, collectRows, runRows, report, rowLabel } from './helpers/table.js';

describe('failingRows', () => {
  it('runs every row and names each one that failed, sync or async', async () => {
    const seen = [];
    const bad = await failingRows(['a', 'b', 'c', 'd'], async (r) => { seen.push(r); expect(['a', 'c']).toContain(r); });
    expect(seen).toEqual(['a', 'b', 'c', 'd']);
    expect(bad.map((l) => l.slice(0, 3))).toEqual(['[b]', '[d]']);
    expect(report(bad, 4)).toContain('2 of 4 rows failed');
  });
  it('spreads an array row, and times a hanging row out', async () => {
    expect(await failingRows([[1, 2]], (a, b) => expect([a, b]).toEqual([1, 2]))).toEqual([]);
    expect((await failingRows(['slow'], () => new Promise(() => {}), 10))[0]).toContain('timed out');
    expect(rowLabel(['park', { x: 1 }, 3])).toBe('park 3');
  });
});

describe('collectRows and runRows', () => {
  const declare = (/** @type {any} */ { it: test, beforeAll, afterAll }, /** @type {string} */ place, /** @type {string[]} */ log) => {
    beforeAll(() => { log.push(`up ${place}`); if (place === 'nowhere') throw new Error('no world'); });
    afterAll(() => log.push(`down ${place}`));
    test('fine', () => log.push(`ran ${place}`));
    test('only the park', () => expect(place).toBe('park'));
  };
  it('runs row by row and files each failure under its test, a broken setup under all of them', async () => {
    const log = [];
    const failures = await runRows(collectRows([['park', log], ['docks', log], ['nowhere', log]], declare));
    expect(log).toEqual(['up park', 'ran park', 'down park', 'up docks', 'ran docks', 'down docks', 'up nowhere', 'down nowhere']);
    expect(failures.get('fine')).toEqual([expect.stringMatching(/^\[nowhere\] its beforeAll failed: no world/)]);
    expect(failures.get('only the park')?.map((l) => l.split(']')[0])).toEqual(['[docks', '[nowhere']);
  });
  it('refuses the same name twice in one row', () => {
    expect(() => collectRows(['x'], ({ it: test }) => { test('a', () => {}); test('a', () => {}); })).toThrow('declared twice');
  });
});
