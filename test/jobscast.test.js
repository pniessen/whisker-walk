import './helpers/jobtools.js';
// recipe.cast: job-wide characters, built at job start (before the glimpse), one instance through every step, freed on leave and when the ending starts.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPES } = await import('../src/jobs/testrecipes.js');
const { validateJob } = await import('../src/jobs/recipe.js');

let dom, scene, adoptedWho;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); adoptedWho = null; registerEnding('test-ending', (ctx) => { const a = adoptedWho ? ctx.cast.adopt(adoptedWho) : null; return { update: () => false, dispose() { a?.dispose(); } }; }); });
afterEach(() => dom.restore());

const withCast = () => {
  const r = JSON.parse(JSON.stringify(TEST_RECIPES.listen));
  r.cast = [{ type: 'cat', who: 'pal', at: { x: 5, z: 5 } }, { type: 'critter', critter: 'mouse', who: 'mini', at: { x: 6, z: 6 } }];
  r.steps[0].beacon.actor = { who: 'pal', act: 'look' }; // a step may name a cast member
  return r;
};
const rig = (recipe) => makeRig(startJob, { dom, recipe, scene });
const cats = () => scene.children.filter((o) => o.userData?.breed);

describe('recipe.cast', () => {
  it('is validated and checkRecipeHooks accepts its names and types', () => {
    const r = withCast();
    expect(validateJob(r)).toEqual([]);
    expect(checkRecipeHooks(r)).toEqual([]);
    expect(validateJob({ ...r, cast: [{ type: 'cat' }] }).join()).toMatch(/cast/);
    r.cast[0].type = 'nope';
    expect(checkRecipeHooks(r).join()).toMatch(/cast: unknown actor type/);
  });
  it('is built when the job starts, before any frame (so before the glimpse)', () => {
    const r = rig(withCast());
    expect(cats()).toHaveLength(1);
    expect(scene.children.some((o) => o.name === 'critter-mouse')).toBe(true);
    r.job.dispose();
  });
  it('is one instance through every step: no rebuild, no pop', () => {
    const r = rig(withCast());
    const before = cats()[0];
    r.frames(3);
    for (let i = 0; i < 2; i++) { r.job.credit({ job: 'test-listen', step: i }); r.frames(3); expect(cats()[0]).toBe(before); expect(cats()).toHaveLength(1); }
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('is freed when the job is left, and when the ending starts unless the ending adopts it', () => {
    const left = rig(withCast());
    left.frames(2);
    left.job.dispose();
    expect(scene.children).toHaveLength(0);
    const done = rig(withCast());
    done.frames(2);
    for (let i = 0; i < 3; i++) { done.job.credit({ job: 'test-listen', step: i }); done.frames(2); }
    done.frames(2);
    expect(scene.children.filter((o) => o.userData?.breed || o.name?.startsWith('critter'))).toHaveLength(0);
    done.job.dispose();
    adoptedWho = 'pal';
    const kept = rig(withCast());
    kept.frames(2);
    for (let i = 0; i < 3; i++) { kept.job.credit({ job: 'test-listen', step: i }); kept.frames(2); }
    expect(cats()).toHaveLength(1); // adopted: still there during the ending
    expect(scene.children.some((o) => o.name?.startsWith('critter'))).toBe(false);
    kept.frames(40);
    expect(cats()).toHaveLength(0); // freed with the ending
    kept.job.dispose();
  });
});
