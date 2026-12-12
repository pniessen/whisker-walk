import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { RECIPES_BY_PLACE } from '../src/jobs/index.js';
import { JOBS_KEY } from '../src/jobs/jobflag.js';

// Co-walkers only get a job when their JOBS_KEY matches, so the key must change whenever ANY recipe changes: the hash covers each recipe's whole content
// (ids, steps, texts, spots; functions by their source), pinned together with the key it belongs to.
const PINNED = 'j36:f0f15116';
const stable = (v) => JSON.stringify(v, (_k, x) => (typeof x === 'function' ? `fn:${x.toString()}` : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const hashOf = () => {
  const all = Object.values(RECIPES_BY_PLACE).flat().sort((a, b) => (a.id < b.id ? -1 : 1));
  return `${JOBS_KEY}:${createHash('sha256').update(stable(all)).digest('hex').slice(0, 8)}`;
};
describe('the jobs key', () => {
  it('is a short string', () => { expect(JOBS_KEY).toMatch(/^j\d+$/); });
  it('moves with the recipes themselves, not just their ids', () => {
    expect(hashOf(), 'a recipe changed (or the key did): bump JOBS_KEY in src/jobs/jobflag.js and pin the new value here').toBe(PINNED);
  });
});
