import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { countLines, compare, shrunk, toBaseline, largest, scan, main, MAX_LINES } from '../scripts/filesize.mjs';

const lines = (n) => '// x\n'.repeat(n);
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'filesize-'));
  mkdirSync(join(root, 'scripts'));
  for (const [f, n] of Object.entries(files)) {
    mkdirSync(join(root, f, '..'), { recursive: true });
    writeFileSync(join(root, f), lines(n));
  }
  return root;
}
const quiet = () => {};

describe('filesize pure functions', () => {
  it('counts newlines', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('a')).toBe(0);
    expect(countLines('a\nb\n')).toBe(2);
  });
  it('baselined file may stay or shrink, not grow by one', () => {
    expect(compare({ a: 900 }, { a: 900 })).toEqual([]);
    expect(compare({ a: 900 }, { a: 850 })).toEqual([]);
    expect(compare({ a: 900 }, { a: 901 })).toHaveLength(1);
  });
  it('non-baselined file is capped at 800', () => {
    expect(compare({}, { b: MAX_LINES })).toEqual([]);
    expect(compare({}, { b: MAX_LINES + 1 })).toHaveLength(1);
  });
  it('shrunk lists files that got smaller or vanished', () => {
    expect(shrunk({ a: 900, b: 900, c: 900 }, { a: 900, b: 800 })).toEqual(['b', 'c']);
  });
  it('toBaseline keeps only files over the cap, sorted', () => {
    expect(toBaseline({ z: 801, a: 5000, m: 800 })).toEqual({ a: 5000, z: 801 });
    expect(Object.keys(toBaseline({ z: 801, a: 5000 }))).toEqual(['a', 'z']);
  });
  it('largest sorts by size', () => {
    expect(largest({ a: 1, b: 3, c: 2 }, 2)).toEqual([['b', 3], ['c', 2]]);
  });
});

describe('filesize CLI on a scratch tree', () => {
  it('scans js and css under src only', () => {
    const root = tree({ 'src/a.js': 3, 'src/sub/b.css': 2, 'src/c.txt': 9, 'other/d.js': 9 });
    try { expect(scan(root)).toEqual({ 'src/a.js': 3, 'src/sub/b.css': 2 }); } finally { rmSync(root, { recursive: true }); }
  });
  it('--write, then pass, then fail when a file grows by one line', () => {
    const root = tree({ 'src/big.js': 900, 'src/small.js': 10 });
    try {
      expect(main([], root, quiet, quiet)).toBe(1); // no baseline yet
      expect(main(['--write'], root, quiet, quiet)).toBe(0);
      expect(JSON.parse(readFileSync(join(root, 'scripts/filesize-baseline.json'), 'utf8'))).toEqual({ 'src/big.js': 900 });
      expect(main([], root, quiet, quiet)).toBe(0);
      appendFileSync(join(root, 'src/big.js'), '// one more\n');
      const errs = [];
      expect(main([], root, quiet, (m) => errs.push(m))).toBe(1);
      expect(errs.join()).toContain('src/big.js: grew 900 -> 901');
    } finally { rmSync(root, { recursive: true }); }
  });
  it('fails a new file over 800 and passes at 800', () => {
    const root = tree({ 'src/a.js': 5 });
    try {
      main(['--write'], root, quiet, quiet);
      writeFileSync(join(root, 'src/new.js'), lines(800));
      expect(main([], root, quiet, quiet)).toBe(0);
      appendFileSync(join(root, 'src/new.js'), '// x\n');
      expect(main([], root, quiet, quiet)).toBe(1);
    } finally { rmSync(root, { recursive: true }); }
  });
  it('shrinking prints the --write hint and exits 0', () => {
    const root = tree({ 'src/big.js': 900 });
    try {
      main(['--write'], root, quiet, quiet);
      writeFileSync(join(root, 'src/big.js'), lines(899));
      const out = [];
      expect(main([], root, (m) => out.push(m), quiet)).toBe(0);
      expect(out.join('\n')).toContain('run with --write to lower the baseline');
    } finally { rmSync(root, { recursive: true }); }
  });
});
