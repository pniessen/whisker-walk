import './helpers/jobtools.js';
// The hardest rule of place jobs: no text between a job's premise and its finish. The world, the cat's body and sound guide the child.
// (a) no job file but the finish and the glimpse may call a text surface; (b) every recipe, run through to the end with scripted facts, makes
// the HUD say nothing until the finish; (c) with sound off every test recipe still completes.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { makeDom, makeRig } from './helpers/joblive.js';

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPE, TEST_RECIPES } = await import('../src/jobs/testrecipes.js');
const { RECIPES_BY_PLACE } = await import('../src/jobs/index.js');
const { repeatPoints, REPEAT } = await import('../src/jobs/kindslive.js');
const { jobText } = await import('../src/jobs/jobtext.js');

// ---- (a) static ---------------------------------------------------------------------------------
const ROOT = new URL('../src/jobs/', import.meta.url).pathname;
const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith('.js') ? [join(dir, n)] : []));
const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const TEXT_SURFACES = ['hud.toast', 'toast(', 'setHint', 'setObjective', 'guide(', "'discovery'", '"discovery"', '`discovery`', 'showDiscovery', 'innerText'];
const ALLOWED = new Set(['finish.js', 'glimpselive.js', 'jobbox.js']); // the finish says the one line; the glimpse shows the premise

describe('no text: static', () => {
  const all = files(ROOT);
  it('there are job files to check', () => { expect(all.length).toBeGreaterThan(15); });
  it('no job file but finish.js and glimpselive.js touches a text surface', () => {
    for (const f of all) {
      if (ALLOWED.has(f.split('/').pop())) continue;
      const src = noComments(readFileSync(f, 'utf8'));
      for (const bad of TEXT_SURFACES) expect(src.includes(bad), `${relative(ROOT, f)} contains ${bad}`).toBe(false);
    }
  });
  it('a step carries no words: the recipe schema bans every text key', async () => {
    const { BANNED_STEP_KEYS, validateJob } = await import('../src/jobs/recipe.js');
    for (const k of BANNED_STEP_KEYS) {
      const rcp = JSON.parse(JSON.stringify(TEST_RECIPE));
      rcp.steps[0][k] = 'words';
      expect(validateJob(rcp).length, k).toBeGreaterThan(0);
    }
  });
});

// ---- (b) runtime: every recipe, played through with scripted facts ----------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); registerEnding('test-ending', () => ({ update: () => false, dispose() {} })); });
afterEach(() => dom.restore());

const stillFor = (r, secs = 0.8) => r.frames(Math.ceil(secs / 0.1) + 1);
// Play the current step with the facts its kind needs; returns when the step has moved on (the caller fails the test if it never does).
function playStep(r, step) {
  const i = r.job.run.index;
  const to = step.where;
  const stepped = () => r.job.run.index !== i || r.job.done;
  // walk the cat along a polyline, one frame per 0.1 m, until the step moves on
  const track = (pts) => {
    for (let k = 0; k < pts.length - 1 && !stepped(); k++) {
      const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1));
      for (let s = 0; s <= n && !stepped(); s++) { r.at(a.x + ((b.x - a.x) * s) / n, 0, a.z + ((b.z - a.z) * s) / n); r.frame(); }
    }
  };
  r.player.stalking = false;
  switch (step.kind) {
    case 'carry':
      r.at(step.itemAt?.x ?? step.handoff.at.x, 0, step.itemAt?.z ?? step.handoff.at.z); r.frame();
      r.session.carry.mouth.held = { id: step.item, job: true };
      r.at(to.x, to.y ?? 0, to.z); r.frames(3); if (!step.grab) r.session.carry.mouth.held = null; r.frames(2); break; // (a delivery at height: on the perch; a grab stays in her mouth for the step after it)
    case 'search': for (const p of step.items) { r.at(p.x, 0, p.z); stillFor(r, 0.7); } break;
    case 'repeat': {
      const pts = repeatPoints(step);
      r.at(to.x, 0, to.z); stillFor(r, step.order.length * (REPEAT.LIT + REPEAT.GAP) + REPEAT.PAUSE + 0.5);
      for (const n of step.order) { r.at(pts[n].x, 0, pts[n].z); stillFor(r, REPEAT.STILL + 0.1); r.at(pts[n].x + 50, 0, pts[n].z); r.frame(); }
      break;
    }
    case 'follow': track([...step.mover.path, { x: step.mover.path.at(-1).x + 2, z: step.mover.path.at(-1).z }]); break;
    case 'lead': track([step.mover.start, ...(step.mover.way ?? []), step.mover.home, { x: step.mover.home.x + 3, z: step.mover.home.z }]); break; // (a lead that must go round water names its way)
    case 'hunt': { // the critter sits at its first spot: a stalking cat pounces on it
      const s = step.mover.spots[0];
      r.player.stalking = true; r.at(s.x, 0, s.z); r.frame(); r.session.pounceTime = 1; r.frame(); r.session.pounceTime = 0; r.player.stalking = false; break;
    }
    case 'wade': r.player.water = 'wading'; r.at(to.x, 0, to.z); r.frames(2); r.player.water = 'dry'; break;
    case 'reach': if (step.holding) r.session.carry.mouth.held = { id: step.holding, job: true }; r.at(to.x, to.y ?? 0, to.z); r.frames(2); break; // (a reach with the item in her mouth)
    case 'sneak': r.player.stalking = true; r.at(to.x, 0, to.z); r.frames(3); r.player.stalking = false; break; // (a recipe's watcher must let a stalking cat reach the goal)
    default: r.at(to.x, 0, to.z); r.frames(2);
  }
  for (let k = 0; k < 20 && !stepped(); k++) r.frames(5);
}

async function playThrough(recipe, extra = {}) {
  const r = makeRig(startJob, { dom, recipe, scene, ...extra });
  expect(r.job, `${recipe.id} did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.frame();
  for (let guard = 0; guard < recipe.steps.length * 4 && !r.job.done; guard++) {
    expect(r.hudCalls(), `${recipe.id}: the HUD spoke before the finish`).toBe(0);
    playStep(r, r.job.recipe.steps[r.job.run.index]); // (the recipe as this walk resolved it: a seeded one plays its own order)
  }
  expect(r.job.done, `${recipe.id} did not complete`).toBe(true);
  // the job is paid at its last step, so the one finish toast may already be up; nothing else is
  expect(r.hudCalls(), `${recipe.id}: the HUD spoke before the finish`).toBeLessThanOrEqual(1);
  for (const [line] of r.hud.toast.mock.calls) expect(line).toBe(jobText(recipe, 'finish'));
  r.frames(60, 0.5); // the ending scene, then the finish
  await new Promise((res) => setTimeout(res, 0));
  return r;
}

const everyRecipe = () => [...Object.values(TEST_RECIPES), TEST_RECIPE, ...Object.values(RECIPES_BY_PLACE).flat()];

describe('no text: runtime', () => {
  it('every recipe (the real ones as they are added, and one test recipe per kind) runs through with the HUD silent until the finish', async () => {
    for (const recipe of everyRecipe()) {
      const r = await playThrough(recipe);
      expect(r.hud.toast, recipe.id).toHaveBeenCalledTimes(1);
      expect(r.hud.toast).toHaveBeenCalledWith(jobText(recipe, 'finish'));
      expect(r.hud.setHint).not.toHaveBeenCalled();
      expect(r.hud.setObjective).not.toHaveBeenCalled();
      expect(r.hud.guide).not.toHaveBeenCalled();
      expect(r.hud.showDiscovery).not.toHaveBeenCalled();
      expect(r.jobLog.jobEnd).toHaveBeenCalledWith({ job: recipe.id, outcome: 'done' });
      r.job.dispose();
      expect(dom.listenerCount(), `${recipe.id} left a key listener`).toBe(0);
      expect(scene.children.length, `${recipe.id} left things in the scene`).toBe(0);
    }
  });

  it('the same under reduced motion', async () => {
    for (const recipe of Object.values(TEST_RECIPES)) {
      const r = await playThrough(recipe, { reducedMotion: true });
      expect(r.hud.toast, recipe.id).toHaveBeenCalledTimes(1);
      r.job.dispose();
    }
  });
});

// ---- (c) muted ------------------------------------------------------------------------------------------------
describe('no text: muted', () => {
  it('with no audio context every test recipe still completes (a sound is never the only way)', async () => {
    const audio = { isMuted: () => false, getContext: () => null, getMaster: () => null };
    for (const recipe of Object.values(TEST_RECIPES)) {
      const r = await playThrough(recipe, { audio });
      expect(r.job.done, recipe.id).toBe(true);
      r.job.dispose();
    }
  });
});
