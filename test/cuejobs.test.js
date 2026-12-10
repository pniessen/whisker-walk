// The cue language on every place job (?cues=1, src/jobs/cuejob.js): each step of each recipe names a goal; the things to take carry Twinkles; the old sparkle,
// columns and three-rung ladder are not used; a finished step answers in the world; with the switch off nothing of it is there.
import './helpers/jobtools.js';
import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { createPeopleKit } from '../src/people/index.js';
import { setCuesForced } from '../src/cues.js';
import { WAITS } from '../src/cueladder.js';
import { burst, BURST_SECONDS } from '../src/cuemarks.js';
stubCanvasDocument();
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { loadPlace, loadCueKit, jobCueKit, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { enterKind, exitKind } = await import('../src/jobs/kindslive.js');
const { stepTargets, callerOf, TAKE_HERE } = await import('../src/jobs/cuejob.js');
const { startJob } = await import('../src/jobs/live.js');
const { buildShaft } = await import('../src/jobs/fx.js');
for (const p of JOB_PLACES) await loadPlace(p);
const RECIPES = JOB_PLACES.flatMap((p) => (RECIPES_BY_PLACE[p] ?? []).map((r) => (r.resolve ? r.resolve(1) : r)));

beforeAll(() => loadCueKit());
afterAll(() => setCuesForced(null));

const jobCueKitForced = () => { setCuesForced(true); return jobCueKit(); };
const named = (scene, name) => { const out = []; scene.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

function kit() {
  const session = { cat: { position: new THREE.Vector3(1e4, 0, 1e4) }, notice: null, carry: { mouth: { held: null }, items: { addHidden: (c) => c, placeAt() {}, showAt() {}, take() {}, list: [] } }, remotes: { list: [] } };
  const sparkle = { show() {}, hide() {}, pulse() {}, update() {}, dispose() {} };
  const cues = { play: () => ({ stop() {} }), update() {}, dispose() {} };
  const scene = new THREE.Scene();
  return { session, cues, sparkle, scene, reduced: true, cue: true, groundY: () => 0, actorCtx: { scene, people: createPeopleKit, groundY: () => 0 }, note() {}, now: () => 0, seed: 1, saved: () => ({}), cast: { actors: new Map() } };
}

describe('every step of every job names its target', () => {
  beforeEach(() => setCuesForced(true));
  it('there are the jobs of all the places', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(48);
    for (const id of Object.keys(TAKE_HERE)) expect(RECIPES.find((r) => r.id === id)?.steps[TAKE_HERE[id]]?.kind, id).toBe('reach');
  });
  it.each(RECIPES.map((r) => [r.id, r]))('%s', (_id, recipe) => {
    recipe.steps.forEach((step, i) => {
      const k = kit();
      const h = enterKind(k, step, i);
      const t = stepTargets(k, recipe, i, h);
      expect([t.goal.x, t.goal.y, t.goal.z].every(Number.isFinite), `step ${i + 1} goal`).toBe(true);
      for (const p of t.take) expect([p.x, p.y, p.z].every(Number.isFinite), `step ${i + 1} take`).toBe(true);
      // what can be picked up is always twinkled
      if (step.kind === 'search' || step.kind === 'carry' && step.grab) expect(t.take.length, `step ${i + 1}`).toBeGreaterThan(0);
      expect(() => callerOf(k, step, h)).not.toThrow();
      exitKind(h, 'done');
    });
  });
});

describe('one job, live', () => {
  let dom, r;
  const juggle = () => RECIPES.find((x) => x.id === 'fair-juggler');
  beforeEach(() => { dom = makeDom(); });
  afterEach(() => { r?.job?.dispose(); r = null; dom.restore(); });
  const start = (scene) => makeRig(startJob, { dom, recipe: juggle(), scene, people: createPeopleKit });

  it('with the switch off there is no cue mark at all, and no cue chunk', () => {
    setCuesForced(false);
    expect(jobCueKit()).toBeNull();
    const scene = new THREE.Scene();
    r = start(scene);
    r.at(0, 0, 48); r.frames(5);
    for (const n of ['cue:twinkle', 'cue:pillar', 'cue:rings', 'cue:trail', 'cue:burst']) expect(named(scene, n), n).toEqual([]);
    expect(named(scene, 'job-sparkle').length).toBe(1);
    expect(r.session.cuePin ?? null).toBeNull();
  });

  it('Twinkles and rings from the start, the Pillar after the job wait, no job sparkle', () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    r = start(scene);
    r.at(0, 0, 48); r.frames(3);
    expect(named(scene, 'job-sparkle')).toEqual([]);
    expect(named(scene, 'cue:twinkle').length).toBe(2); // both pins, which the listen leads straight to
    expect(named(scene, 'cue:rings').length).toBe(1);
    expect(r.session.cuePin).toMatchObject({ place: 'fair' });
    expect(named(scene, 'cue:pillar')).toEqual([]);
    r.frames((WAITS.job + 1) * 10);
    expect(named(scene, 'cue:pillar').length).toBe(1);
    expect(r.session.autoTrot).toBeNull(); // the old second rung is not used
  });

  it('asking climbs to the Pillar and then the paw trail; a finished step bursts', () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    r = start(scene);
    r.at(0, 0, 48); r.frames(2);
    r.job.ask(); r.job.ask();
    expect(named(scene, 'cue:pillar').length).toBe(1);
    expect(named(scene, 'cue:trail').length).toBe(1);
    expect(r.job.rung).toBe(3);
    const w = juggle().steps[0].where;
    r.at(w.x, 0, w.z); r.frames(3);
    expect(r.job.run.index).toBeGreaterThan(0);
    expect(named(scene, 'cue:burst').length).toBe(1);
    r.frames(Math.ceil(BURST_SECONDS * 10) + 2);
    expect(named(scene, 'cue:burst')).toEqual([]);
    r.job.dispose();
    for (const n of ['cue:twinkle', 'cue:pillar', 'cue:rings', 'cue:trail', 'cue:burst']) expect(named(scene, n), n).toEqual([]);
    expect(r.session.cuePin).toBeNull();
  });
});

describe('what is asked every frame', () => {
  const reach = { kind: 'reach', where: { x: 30, z: 0, r: 2 }, handoff: { at: { x: 1, z: 1 } }, beacon: { at: { x: 30, y: 0, z: 0 } } };

  it('under a pause card the clock waits, and the page is not searched on every frame', () => {
    const was = globalThis.document;
    let up = true, looks = 0;
    globalThis.document = { ...was, createElement: (t) => was.createElement(t), querySelector: (q) => { looks++; return up && q === '#overlay:not(.hidden) .pause-card' ? {} : null; } };
    try {
      const session = { cat: { position: new THREE.Vector3() }, notice: null };
      const job = jobCueKitForced().createCueJob({ scene: new THREE.Scene() });
      job.open({ session, scene: new THREE.Scene(), cues: { play() {} }, now: () => 0 }, { id: 'x', place: 'fair', steps: [reach] }, 0, null, true);
      for (let i = 0; i < 600; i++) job.update(1 / 60, session.cat.position, false);
      expect(session.notice).toBeNull();
      for (let i = 0; i < 6000; i++) job.update(1 / 60, session.cat.position, false); // 110 s under the card: no head turn
      expect(session.notice).toBeNull();
      expect(looks).toBeGreaterThan(0);
      expect(looks).toBeLessThan(6600 / 10);
      up = false;
      for (let i = 0; i < 25 * 60; i++) job.update(1 / 60, session.cat.position, false);
      expect(session.notice).not.toBeNull();
      job.dispose();
    } finally { globalThis.document = was; }
  });

  it('an answer written over an earlier one is the same as a new one, in the same points', () => {
    const recipe = { id: 'a-b', steps: [{ ...reach, kind: 'search', items: [{ x: 8, z: 0 }, { x: 2, z: 0 }] }] };
    const k = kit();
    k.session.cat.position.set(0, 0, 0);
    const h = { actors: new Map(), s: { found: new Set(), carry: -1 } };
    const first = stepTargets(k, recipe, 0, h);
    const goal = first.goal;
    expect(stepTargets(k, recipe, 0, h, first)).toBe(first);
    expect(first.goal).toBe(goal);
    h.s.found.add(1);
    stepTargets(k, recipe, 0, h, first);
    const fresh = stepTargets(k, recipe, 0, h);
    expect([first.goal, first.take, first.phase]).toEqual([fresh.goal, fresh.take, fresh.phase]);
    expect(first.phase).toBe('search1');
  });
});

describe('what she carries', () => {
  it('is drawn big enough to see, never from the size it lay at, and put back after', () => {
    const scene = new THREE.Scene();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05));
    const held = { id: 'x', job: true };
    const session = { cat: { position: new THREE.Vector3() }, carry: { mouth: { held }, items: { list: [{ id: 'x', mesh, holder: {} }] } } };
    const job = jobCueKitForced().createCueJob({ scene });
    const recipe = { id: 'a-b', steps: [{ kind: 'reach', where: { x: 9, z: 9, r: 1 }, handoff: { at: { x: 9, z: 9 } }, beacon: { at: { x: 9, z: 9 } } }] };
    job.open({ session, scene, cues: { play() {} }, now: () => 0 }, recipe, 0, null, true);
    job.update(0.1, session.cat.position, false);
    job.update(0.1, session.cat.position, false);
    expect(mesh.scale.x).toBeCloseTo(2.4);
    job.close('left');
    expect(mesh.scale.x).toBe(1);
    job.dispose();
  });
});

describe('the old columns and the celebration', () => {
  it('a job column is never drawn with the switch on', () => {
    const layersOf = () => { const s = buildShaft({ x: 0, z: 0 }); const m = s.group.children[0].layers.mask; s.dispose(); return m; };
    setCuesForced(true); expect(layersOf()).toBe(0);
    setCuesForced(false); expect(layersOf()).toBe(1);
  });
  it('the burst is white and many colours, never the take-me gold, and ends', () => {
    const b = burst({ x: 0, z: 0 });
    const colours = new Set(b.obj.children.map((c) => c.material.color.getHex()));
    expect(colours.size).toBeGreaterThan(3);
    for (const c of colours) expect([0xffc83c, 0xffd466]).not.toContain(c);
    expect(b.update(0.5)).toBe(true);
    expect(b.update(2)).toBe(false);
    b.dispose();
  });
});
