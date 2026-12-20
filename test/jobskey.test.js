import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { RECIPES_BY_PLACE } from '../src/jobs/index.js';
import { PLACE_LOADERS, loadPlace } from '../src/jobs/places/registry.js';
import { JOBS_KEY, JOBS_RULES } from '../src/jobs/jobflag.js';
import { jobsKeyOf, fnv1a } from '../src/jobs/jobskey.js';

// Co-walkers only get a job when their JOBS_KEY matches, so the key must move whenever ANY recipe moves. Each place has its own pin,
// src/jobs/pins/<place>.json: a hash of that place's recipes' whole content (ids, steps, texts, spots; functions by their source). JOBS_KEY is
// worked out from all the pins (src/jobs/jobskey.js), so a pull request that changes one place's jobs edits only that place's pin file and two
// such pull requests never conflict. To re-pin after a recipe change:  JOBPINS_WRITE=1 npx vitest run test/jobskey.test.js
for (const id of Object.keys(PLACE_LOADERS)) await loadPlace(id);
const stable = (/** @type {unknown} */ v) => JSON.stringify(v, (_k, x) => (typeof x === 'function' ? `fn:${x.toString()}` : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const pinOf = (/** @type {string} */ place) => createHash('sha256').update(stable([...(RECIPES_BY_PLACE[place] ?? [])].sort((a, b) => (a.id < b.id ? -1 : 1)))).digest('hex').slice(0, 8);
const DIR = new URL('../src/jobs/pins/', import.meta.url);
const pinFiles = () => readdirSync(DIR).filter((f) => f.endsWith('.json'));
const pinned = () => Object.fromEntries(pinFiles().map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))]));
const places = Object.keys(PLACE_LOADERS).sort();
if (process.env.JOBPINS_WRITE === '1') {
  for (const p of places) writeFileSync(new URL(`${p}.json`, DIR), `${JSON.stringify(pinOf(p))}\n`);
  for (const f of pinFiles()) if (!places.includes(f.slice(0, -5))) unlinkSync(new URL(f, DIR));
}

describe('the jobs key', () => {
  it('is a short string', () => { expect(JOBS_KEY).toMatch(/^j[0-9a-f]{8}$/); });
  it('has one pin per job place, and no pin for a place that has no jobs', () => {
    expect(Object.keys(pinned()).sort(), 'add or remove src/jobs/pins/<place>.json (JOBPINS_WRITE=1 npx vitest run test/jobskey.test.js)').toEqual(places);
  });
  it.each(places)('pins the recipes of %s (their whole content, not just their ids)', (place) => {
    expect(pinned()[place], `the ${place} recipes changed: re-pin with JOBPINS_WRITE=1 npx vitest run test/jobskey.test.js`).toBe(pinOf(place));
  });
  it('is worked out from every pin and the rules number', () => {
    const pins = Object.fromEntries(Object.entries(pinned()).map(([k, v]) => [`./pins/${k}.json`, v]));
    expect(JOBS_KEY).toBe(jobsKeyOf(pins, JOBS_RULES));
    const [first] = Object.keys(pins);
    expect(jobsKeyOf({ ...pins, [first]: '00000000' }, JOBS_RULES)).not.toBe(JOBS_KEY);
    expect(jobsKeyOf(pins, JOBS_RULES + 1)).not.toBe(JOBS_KEY);
  });
  it('hashes the same on every device (FNV-1a test vectors)', () => {
    expect(fnv1a('')).toBe('811c9dc5');
    expect(fnv1a('a')).toBe('e40c292c');
    expect(fnv1a('foobar')).toBe('bf9cf968');
  });
});
