import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { RECIPES_BY_PLACE } from '../src/jobs/index.js';
import { JOBS_KEY } from '../src/jobs/jobflag.js';

// Co-walkers only get a job when their JOBS_KEY matches, so the key must change with the recipe list.
const RECIPE_HASH = '169d5b48';
const hashOf = () => {
  const ids = Object.values(RECIPES_BY_PLACE).flat().map((r) => r.id).sort();
  return createHash('sha256').update(JSON.stringify(ids)).digest('hex').slice(0, 8);
};
describe('the jobs key', () => {
  it('is a short string', () => { expect(JOBS_KEY).toMatch(/^j\d+$/); });
  it('moves with the recipe list', () => {
    expect(hashOf(), 'recipes changed: bump JOBS_KEY in src/jobs/jobflag.js and update this hash').toBe(RECIPE_HASH);
  });
});
