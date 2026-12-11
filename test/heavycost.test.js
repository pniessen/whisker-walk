import { describe, it, expect } from 'vitest';
import { heavyRows, formatRows, parseCiLog, medianSeconds, buildTables, shardSums, replaceTable } from '../scripts/heavycost.mjs';

const file = (name, seconds) => ({ name: `/x/test/${name}`, startTime: 1000, endTime: 1000 + seconds * 1000 });

describe('heavycost', () => {
  it('keeps files over 20 s, longest first, rounded, with bare file names', () => {
    const rows = heavyRows({ testResults: [file('a.test.js', 21.4), file('b.test.js', 90.6), file('c.test.js', 19.9), file('d.test.js', 20)] });
    expect(rows).toEqual([['b.test.js', 91], ['a.test.js', 21]]);
  });
  it('prints rows in the heavy.js shape', () => {
    expect(formatRows([['b.test.js', 91]])).toBe("  ['b.test.js', 91],");
  });
  it('handles an empty report', () => {
    expect(heavyRows({})).toEqual([]);
  });
});

describe('heavycost --ci', () => {
  const ESC = String.fromCharCode(27);
  const log = [
    `test (1)\tRun\t2026-12-10T23:05:01Z  ${ESC}[32m✓${ESC}[39m test/gorge.test.js ${ESC}[2m(${ESC}[22m${ESC}[2m9 tests${ESC}[22m${ESC}[2m)${ESC}[22m${ESC}[33m 62000${ESC}[2mms${ESC}[22m${ESC}[39m`,
    ' ✓ test/a.test.js (3 tests | 1 skipped) 20000ms',
    ' ✓ test/b.test.js (1 test)',
    'stdout | test/c.test.js > a budget',
  ].join('\n');

  it("reads each file's time from a CI log, colours and all", () => {
    expect([...parseCiLog(log)]).toEqual([['test/gorge.test.js', 62000], ['test/a.test.js', 20000], ['test/b.test.js', 0]]);
  });

  it('takes the median over the runs a file appears in', () => {
    const runs = [new Map([['x', 1000], ['y', 4000]]), new Map([['x', 9000]]), new Map([['x', 2000], ['y', 6000]])];
    expect([...medianSeconds(runs)]).toEqual([['x', 2], ['y', 5]]);
  });

  it('re-costs both tables without moving a file between them', () => {
    const seconds = new Map([
      ['test/gorge.test.js', 62], ['test/quick.test.js', 2], ['test/slowmid.test.js', 80],
      ['test/new.test.js', 40], ['test/tiny.test.js', 1],
    ]);
    const heavy = [['quick.test.js', 50], ['gorge.test.js', 31], ['unseen.test.js', 20], ['gone.test.js', 99]];
    const mid = [['slowmid.test.js', 5]];
    const next = buildTables(seconds, heavy, mid, (f) => f !== 'gone.test.js');
    // gorge is the unit (31), so everything else is half its seconds here
    expect(next.heavy).toEqual([['gorge.test.js', 31], ['unseen.test.js', 20], ['quick.test.js', 1]]);
    expect(next.mid).toEqual([['slowmid.test.js', 40], ['new.test.js', 20]]);
  });

  it('refuses logs with no time for the unit file', () => {
    expect(() => buildTables(new Map([['test/a.test.js', 3]]), [], [])).toThrow(/no unit/);
  });

  it('predicts the seconds on each shard', () => {
    const seconds = new Map([['test/a.test.js', 10], ['test/b.test.js', 6], ['test/c.test.js', 5]]);
    expect(shardSums(seconds, [['a.test.js', 10], ['b.test.js', 6], ['c.test.js', 5]], 2)).toEqual([10, 11]);
  });

  it('rewrites one table and leaves the rest of the file', () => {
    const source = "// top\nexport const MID_COST = [\n  ['a.test.js', 5],\n];\nexport const X = 1;\n";
    expect(replaceTable(source, 'MID_COST', [['b.test.js', 7]])).toBe(
      "// top\nexport const MID_COST = [\n  ['b.test.js', 7],\n];\nexport const X = 1;\n",
    );
    expect(() => replaceTable(source, 'HEAVY_COST', [])).toThrow(/no HEAVY_COST/);
  });
});
