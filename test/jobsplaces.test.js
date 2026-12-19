// One lazy jobs chunk per place: the core (src/jobs/index.js) imports no place; src/jobs/places/registry.js loads each on demand.
import './helpers/jobtools.js';
import { describe, it, expect, vi } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { JOB_PLACES, DEV_JOB_PLACES } from '../src/jobs/jobflag.js';
import { PLACE_LOADERS, loadPlace, registerPlace, unregisterPlace, RECIPES_BY_PLACE } from '../src/jobs/places/registry.js';
import * as core from '../src/jobs/index.js';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { jobThreeMembers } from './helpers/jobtools.js';
import { phrase, addPhrases } from '../src/clanphrases.js';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { aimHead } from '../src/cat/headaim.js';
import { buildCritter } from '../src/critters.js';
import { litMaterial } from '../src/render/materials.js';
import { recordJobDone } from '../src/jobs/jobsave.js';
const jobThree = Object.fromEntries(jobThreeMembers().map((k) => [k, THREE[k]]));

const R = (id) => Object.freeze({ id, place: 'fakeland', steps: [] });

describe('jobs places are lazy', () => {
  it('no place module is imported statically by the jobs core', () => {
    const src = readSource('src/jobs/index.js');
    expect(src).not.toMatch(/from\s+['"]\.\/places\/(?!registry)/);
    expect(src).not.toMatch(/import\s+['"]\.\/places\/(?!registry)/);
    // the registry names each place only by a dynamic import()
    expect(readSource('src/jobs/places/registry.js')).not.toMatch(/^\s*import\s[^(]*from\s+['"]\.\/(docks|reef|woods)/m);
  });

  it('every JOB_PLACES (and dev job place) entry has a loader, and every loader a job place', () => {
    expect(Object.keys(PLACE_LOADERS).sort()).toEqual([...JOB_PLACES, ...DEV_JOB_PLACES].sort());
  });

  it('the core re-exports loadPlace and registerPlace', () => {
    expect(core.loadPlace).toBe(loadPlace);
    expect(core.registerPlace).toBe(registerPlace);
    expect(core.RECIPES_BY_PLACE).toBe(RECIPES_BY_PLACE);
  });

  it('loadPlace registers the recipes once and planJob deals only from loaded places', async () => {
    const recipes = [R('fake-a')];
    const loader = vi.fn(async () => ({ RECIPES: recipes }));
    const loaders = { fakeland: loader };
    expect(core.planJob('fakeland', { visits: 0, search: '' })).toBeNull();
    expect(await loadPlace('fakeland', loaders)).toBe(true);
    expect(await loadPlace('fakeland', loaders)).toBe(true);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(RECIPES_BY_PLACE.fakeland).toBe(recipes);
    expect(core.planJob('fakeland', { visits: 0, search: '' })?.id).toBe('fake-a');
    expect(core.devRecipe('?jobs=1&jobdev=fake-a')?.id).toBe('fake-a');
    unregisterPlace('fakeland');
  });

  it('a failed place import resolves false and the walk gets no job', async () => {
    const loaders = { brokenland: async () => { throw new Error('Failed to fetch dynamically imported module'); } };
    expect(await loadPlace('brokenland', loaders)).toBe(false);
    expect(core.planJob('brokenland', { visits: 0, search: '' })).toBeNull();
    // and a later try (back online) may succeed: a failure is not remembered
    loaders.brokenland = async () => ({ RECIPES: [R('b-1')] });
    expect(await loadPlace('brokenland', loaders)).toBe(true);
    unregisterPlace('brokenland');
  });

  it('a place that needs people whose kit import is rejected resolves false (never rejects) and is not left pending', async () => {
    const loaders = { needy: async () => ({ RECIPES: [R('n-1')], NEEDS_PEOPLE: true }) };
    vi.resetModules();
    vi.doMock('../src/people/index.js', () => { throw new Error('Failed to fetch dynamically imported module'); });
    try {
      const reg = await import('../src/jobs/places/registry.js');
      await expect(reg.loadPlace('needy', loaders)).resolves.toBe(false);
      expect(Object.hasOwn(reg.RECIPES_BY_PLACE, 'needy')).toBe(false);
      await expect(reg.loadPlace('needy', loaders)).resolves.toBe(false); // not stuck pending
      expect(reg.jobPeopleKit()).toBeNull();
    } finally { vi.doUnmock('../src/people/index.js'); vi.resetModules(); }
  });

  // Jobs keep their old columns of light when the cue marks do not come, and a later visit asks again. A job is started in each case, on a fresh copy of the modules.
  it('a cue chunk that does not come: jobs look as with ?cues=0, and a later visit to the place gets the marks', async () => {
    vi.resetModules();
    let offline = true, asked = 0;
    vi.doMock('../src/jobs/cuejob.js', async (original) => { asked += 1; if (offline) throw new Error('offline'); return original(); });
    stubCanvasDocument();
    const dom = makeDom();
    const cues = await import('../src/cues.js');
    try {
      const tools = await import('../src/jobs/tools.js');
      tools.useJobTools({ THREE: jobThree, phrase, addPhrases, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone });
      const reg = await import('../src/jobs/places/registry.js');
      // starts the job, walks it on to step `i` and returns what of the old marks is drawn there
      const look = (/** @type {string} */ place, /** @type {string} */ id, /** @type {number} */ i) => {
        const scene = new THREE.Scene();
        const recipe = reg.RECIPES_BY_PLACE[place].find((r) => r.id === id);
        const r = makeRig(reg.jobRunner().startJob, { dom, recipe, scene, audio: null });
        if (i > 0) r.job.credit({ v: 1, type: 'job-step', job: id, step: i - 1 });
        r.frames(2);
        const shafts = [], rings = [], beams = [];
        scene.traverse((o) => {
          if (o.name === 'job-shaft') shafts.push(o.children.every((m) => m.layers.mask === 1));
          if (o.material?.color?.getHex() === 0xfff2c8 && o.material.opacity > 0.5) rings.push(o.visible);
          if (o.material?.color?.getHex() === 0xa070ff) beams.push(o.visible);
        });
        r.job.dispose();
        return { shafts, rings, beams };
      };
      const all = () => ({ woods: look('woods', 'woods-border', 3), reef: look('reef', 'reef-camera', 2), shaft: look('woods', 'woods-kitten', 0) });

      cues.setCuesForced(false);
      expect(await reg.loadPlace('woods')).toBe(true);
      expect(await reg.loadPlace('reef')).toBe(true);
      const old = all();
      expect(old.shaft.shafts.length).toBeGreaterThan(0);
      expect(old.woods).toMatchObject({ shafts: [true, true], rings: [true, true] });
      expect(old.reef.beams).toEqual([true]);
      expect(asked).toBe(0); // ?cues=0 never asks

      cues.setCuesForced(true);
      await expect(reg.loadPlace('woods')).resolves.toBe(true);
      expect(asked).toBe(1);
      expect(reg.jobCueKit()).toBeNull();
      expect(all()).toEqual(old);

      offline = false;
      await expect(reg.loadPlace('woods')).resolves.toBe(true); // the same place again
      expect(asked).toBe(2);
      expect(reg.jobCueKit()).not.toBeNull();
      const cued = all();
      expect(cued.shaft.shafts.length).toBeGreaterThan(0);
      expect([...cued.shaft.shafts, ...cued.woods.shafts, ...cued.woods.rings, ...cued.reef.beams]).not.toContain(true);
    } finally { cues.setCuesForced(null); dom.restore(); delete globalThis.document; vi.doUnmock('../src/jobs/cuejob.js'); vi.resetModules(); }
  });

  // The cue chunk is only the marks: a flaky first visit must not lose the place's jobs over it (they look as they did before the cues).
  it('a cue chunk that does not come: the place still loads without marks, noted once', async () => {
    vi.resetModules();
    vi.doMock('../src/jobs/cuejob.js', () => { throw new Error('offline'); });
    const cues = await import('../src/cues.js');
    try {
      const reg = await import('../src/jobs/places/registry.js');
      const { diagnostics } = await import('../src/diagnostics.js');
      cues.setCuesForced(true);
      diagnostics.clear();
      const loaders = { softa: async () => ({ RECIPES: [R('s-1')] }), softb: async () => ({ RECIPES: [R('s-2')] }) };
      await expect(reg.loadPlace('softa', loaders)).resolves.toBe(true);
      await expect(reg.loadPlace('softb', loaders)).resolves.toBe(true);
      expect(reg.RECIPES_BY_PLACE.softa.map((r) => r.id)).toEqual(['s-1']);
      expect(reg.jobCueKit()).toBeNull();
      expect(diagnostics.entries().filter((e) => e.kind === 'area').map((e) => e.count)).toEqual([1]);
      // the PLACE's own chunk failing still fails the place
      await expect(reg.loadPlace('gone', { gone: async () => { throw new Error('offline'); } })).resolves.toBe(false);
      expect(Object.hasOwn(reg.RECIPES_BY_PLACE, 'gone')).toBe(false);
    } finally { cues.setCuesForced(null); vi.doUnmock('../src/jobs/cuejob.js'); vi.resetModules(); }
  });

  it('the registry is read-only and each registered list is frozen', async () => {
    expect(Reflect.set(RECIPES_BY_PLACE, 'hacked', [])).toBe(false);
    expect(Object.hasOwn(RECIPES_BY_PLACE, 'hacked')).toBe(false);
    expect(await loadPlace('docks')).toBe(true);
    expect(Object.isFrozen(RECIPES_BY_PLACE.docks)).toBe(true);
  });

  it('a place nobody knows resolves false', async () => {
    expect(await loadPlace('nowhere')).toBe(false);
  });

  it('the real loaders fill the real registry', async () => {
    for (const id of JOB_PLACES) expect(await loadPlace(id)).toBe(true);
    expect(Object.keys(RECIPES_BY_PLACE).sort()).toEqual([...JOB_PLACES].sort());
    expect(core.devRecipe('?jobs=1&jobdev=docks-sardine')?.id).toBe('docks-sardine');
  });
});
