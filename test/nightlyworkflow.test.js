import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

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
});
