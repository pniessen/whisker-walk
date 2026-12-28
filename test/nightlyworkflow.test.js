import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { blobName, partsProblem } from '../scripts/testdiet-parts.mjs';

const read = (f) => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), 'utf8');
const nodeOf = (yml) => [...yml.matchAll(/node-version: (\S+)/g)].map((m) => m[1]);

describe('nightly-full.yml', () => {
  const nightly = read('nightly-full.yml');
  it('uses the same Node as ci.yml', () => {
    const ci = new Set(nodeOf(read('ci.yml')));
    expect(ci.size).toBe(1);
    expect(new Set(nodeOf(nightly))).toEqual(ci);
  });
  it('runs the full grid, reads only and deploys nothing', () => {
    expect(nightly).toContain('WW_TEST_GRID: full');
    expect(nightly).toMatch(/permissions:\n  contents: read/);
    expect(nightly).not.toMatch(/pages: write|id-token|\$\{\{ *secrets/);
  });
  it('checks coverage only after every part, merged from all of them', () => {
    expect(nightly).toMatch(/^  coverage-check:\n    needs: coverage-part\n/m);
    expect(nightly).toContain('run: node scripts/testdiet.mjs --merge=coverage-blobs');
  });
});

describe('the parts of a split coverage run', () => {
  const all = [1, 2, 3].map((i) => blobName(`${i}/3`));
  it('accepts exactly 1..N, in any order', () => {
    expect(partsProblem([all[2], all[0], all[1]])).toBe('');
  });
  it('refuses a missing, extra or mixed part, or none at all', () => {
    for (const names of [[], all.slice(0, 2), all.slice(1), [...all, 'x.json'], [...all, blobName('1/4')]]) expect(partsProblem(names), names.join()).not.toBe('');
    expect(() => blobName('4/3')).toThrow();
    expect(() => blobName('3')).toThrow();
  });
});
