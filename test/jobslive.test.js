import { installJobTools } from './helpers/jobtools.js';
// The job, live (place jobs Task 10): src/jobs/live.js with the real core and stub machinery edges.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { watchedNote } from './helpers/joblive.js';

const cueState = { live: new Set(), disposed: 0, plays: [] };
vi.mock('../src/jobs/cuesound.js', () => ({
  createCueSounds: () => ({
    play(voice, at, opts = {}) {
      const h = { voice, at, opts, stopped: false, stop() { h.stopped = true; cueState.live.delete(h); }, setLoud() {} };
      cueState.live.add(h); cueState.plays.push(h);
      return h;
    },
    update() {},
    dispose() { cueState.disposed += 1; for (const h of [...cueState.live]) h.stop(); },
  }),
}));

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPE } = await import('../src/jobs/testrecipes.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { LADDER } = await import('../src/jobs/ladder.js');
const tools = await import('../src/jobs/tools.js');

class FakeEl {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parent = null; this.id = ''; this.className = ''; this.text = ''; this.attrs = {}; this.writes = [];
    const self = this;
    this.classList = {
      _s() { return new Set(self.className.split(/\s+/).filter(Boolean)); },
      add(c) { const s = this._s(); s.add(c); self.className = [...s].join(' '); },
      remove(c) { const s = this._s(); s.delete(c); self.className = [...s].join(' '); },
      contains(c) { return this._s().has(c); },
    };
  }
  set textContent(t) { this.text = String(t); this.writes.push(this.text); this.children = []; }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; this.text = ''; cs.forEach((c) => this.appendChild(c)); }
  after(n) { const p = this.parent; n.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  querySelector(sel) {
    for (const c of this.children) {
      if (sel === `#${c.id}` || c.tag === sel) return c;
      const r = c.querySelector(sel); if (r) return r;
    }
    return null;
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
  get offsetWidth() { return 0; }
}

let prevDoc, listeners, hudRoot, doc, scene, base, tNow;
beforeEach(() => {
  prevDoc = globalThis.document;
  listeners = new Map();
  const styles = [];
  doc = {
    createElement: (t) => {
      if (t !== 'canvas') return new FakeEl(t);
      const g = new Proxy({}, { get: (o, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
      return { width: 0, height: 0, getContext: () => g };
    },
    getElementById: (id) => styles.find((s) => s.id === id) ?? null,
    head: { appendChild: (s) => styles.push(s) },
    addEventListener: (e, f) => listeners.set(e, (listeners.get(e) ?? 0) + 1),
    removeEventListener: (e) => listeners.set(e, (listeners.get(e) ?? 0) - 1),
  };
  hudRoot = new FakeEl(); hudRoot.id = 'hud'; hudRoot.ownerDocument = doc;
  const goals = new FakeEl(); goals.id = 'hud-goals'; hudRoot.appendChild(goals);
  globalThis.document = doc;
  scene = new THREE.Scene();
  base = scene.children.length;
  tNow = 0;
  cueState.live.clear(); cueState.disposed = 0; cueState.plays = [];
  registerEnding('test-ending', () => ({ update: () => false, dispose() {} }));
});
afterEach(() => { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; });

function rig(extra = {}, from = [0, 0]) {
  const hud = { toast: vi.fn(), setHint: vi.fn(), setObjective: vi.fn() };
  const session = {
    cat: { position: new THREE.Vector3(from[0], 0, from[1]) }, notice: null, autoTrot: null, pounceTime: 0,
    carry: { mouth: { held: null } }, scent: { trailTo: vi.fn() },
  };
  const player = { speed: 0, stalking: false, zooming: false, water: 'dry', inputActive: false };
  const progression = { state: {}, addPoints: vi.fn() };
  const awarded = [];
  const log = { awardOnce: (key, id, line) => { awarded.push(key); if (key === 'placejob') hud.toast(line); return key === 'placejob' ? 60 : 20; } };
  const jobLog = { stepEnd: vi.fn(), jobEnd: vi.fn() };
  const watch = watchedNote(); // (a job error fails the test)
  const { note } = watch;
  const job = startJob({ session, hud, scene, player, recipe: TEST_RECIPE, saved: null, roomSeed: undefined, hudRoot, progression, log, jobLog, note, reducedMotion: false, skipGlimpse: true, ...extra });
  return { hud, session, player, progression, awarded, jobLog, note, job, expectJobErrors: watch.expectErrors };
}
const frame = (r, dt = 0.1) => { tNow += dt; r.job.update(dt, tNow, r.session.cat.position, null, r.session); };
const frames = (r, n, dt = 0.1) => { for (let i = 0; i < n; i++) frame(r, dt); };
const at = (r, x, y, z) => r.session.cat.position.set(x, y, z);

describe('one throw inside a job never takes the walk with it', () => {
  it('a throw in the step loop: the job ends quietly, is noted, the cue sounds are freed and the next frames do nothing', () => {
    const r = rig();
    r.expectJobErrors(); // (broken on purpose)
    frame(r);
    const pos = r.session.cat.position;
    Object.defineProperty(r.session.cat, 'position', { configurable: true, get() { throw new Error('boom'); } });
    expect(() => { for (let i = 0; i < 3; i++) r.job.update(0.1, 1 + i, pos, null, r.session); }).not.toThrow();
    expect(r.job.active).toBe(false);
    expect(r.note).toHaveBeenCalledWith('job', expect.any(Error));
    expect(r.session.glimpseHold).not.toBe(true);
    Object.defineProperty(r.session.cat, 'position', { configurable: true, value: pos });
    expect(() => frames(r, 3)).not.toThrow();
    expect(cueState.live.size).toBe(0);
  });
  it('a throw while the glimpse runs (afterCamera) releases the cat and the camera', () => {
    const camera = new THREE.PerspectiveCamera();
    const r = rig({ skipGlimpse: false, camera });
    r.expectJobErrors(); // (broken on purpose)
    frame(r);
    expect(r.session.glimpseHold).toBe(true);
    camera.position.set = () => { throw new Error('camera'); };
    expect(() => r.job.afterCamera(0.1)).not.toThrow();
    expect(r.job.active).toBe(false);
    expect(r.session.glimpseHold).toBe(false);
    expect(r.note).toHaveBeenCalledWith('job', expect.any(Error));
  });
});

// A screen reader is told what the trouble is (docs/reviews/2026-12-10-a11y-new-screens.md, row 6): createPremiseVoice in src/jobs/jobtext.js.
describe('the premise is said once to a screen reader', () => {
  const regions = () => hudRoot.children.filter((c) => c.className === 'job-announce');
  const said = () => regions().flatMap((c) => c.writes);
  const premise = jobText(TEST_RECIPE, 'premise');
  it.each([
    ['with the glimpse', () => ({ skipGlimpse: false, camera: new THREE.PerspectiveCamera() })],
    ['with the glimpse, reduced motion', () => ({ skipGlimpse: false, reducedMotion: true, camera: new THREE.PerspectiveCamera() })],
    ['with no glimpse', () => ({})],
    ['resumed', () => ({ saved: { id: 'test-ball', index: 1, state: {} } })],
  ])('%s', (_name, extra) => {
    const r = rig(extra());
    const [el] = regions();
    expect(el.attrs).toMatchObject({ role: 'status', 'aria-live': 'polite' });
    expect(said()).toEqual([]); // the region is there, empty, before the words
    frames(r, 3);
    expect(said()).toEqual([premise]);
    r.job.afterCamera(10);
    frames(r, 20);
    r.job.credit({ job: 'test-ball', step: r.job.run.index });
    frames(r, 5);
    expect(said()).toEqual([premise]);
    expect(regions()).toHaveLength(1);
    r.job.dispose();
    expect(regions()).toHaveLength(0);
  });
});

// Step 1 is done by the player after the job card appears: a job noticed where it would already count waits for a step of her own.
describe('the first step is not counted by the noticing itself', () => {
  const noticedAt = (x, z) => rig({}, [x, z]); // where she stands as the card comes
  it('noticed inside the listen’s own circle: it waits until she has walked a metre', () => {
    const r = noticedAt(9, 0);
    frames(r, 20);
    expect(r.job.run.index).toBe(0);
    at(r, 9.5, 0, 0); frame(r); // (a shuffle is not it)
    expect(r.job.run.index).toBe(0);
    at(r, 10.1, 0, 0); frame(r);
    expect(r.job.run.index).toBe(1);
  });
  it('noticed already at what the listen points at: no skip ahead until she has walked', () => {
    const r = noticedAt(20, 0); // (the second step's zone)
    frames(r, 20);
    expect(r.job.run.index).toBe(0);
    at(r, 21.2, 0, 0); frame(r);
    expect(r.job.run.index).toBe(1);
  });
});

describe('the big premise caption', () => {
  it('shows over the opening glimpse on every device: neither the walk nor the job asks what she plays on', () => {
    const r = rig({ skipGlimpse: false, camera: new THREE.PerspectiveCamera(), cardShowedPremise: true }); // (what a keyboard walk used to say)
    expect(hudRoot.querySelector('#hud-job-caption')?.textContent).toBe(jobText(TEST_RECIPE, 'premise'));
    r.job.dispose();
  });
});

describe('startJob', () => {
  it('a scripted series of facts completes the job; the HUD hears nothing until the one finish toast', async () => {
    const r = rig();
    expect(r.job.active).toBe(true);
    frame(r);
    at(r, 10, 0, 0); frame(r); // listen done
    expect(r.job.run.index).toBe(1);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    at(r, 20, 0, 0); frame(r); // carry done
    expect(r.job.run.index).toBe(2);
    at(r, 30, 2, 0); frame(r); // reach done
    expect(r.job.done).toBe(true);
    expect(r.job.active).toBe(false);
    for (const spy of [r.hud.setHint, r.hud.setObjective]) expect(spy).not.toHaveBeenCalled();
    expect(r.hud.toast).toHaveBeenCalledTimes(1); // paid at the last step: the one finish toast, then the ending scene and the finish box
    expect(r.jobLog.stepEnd).toHaveBeenCalledTimes(3);
    frames(r, 40, 0.5); // the ending scene, then the finish
    await new Promise((res) => setTimeout(res, 0));
    expect(r.hud.toast).toHaveBeenCalledTimes(1);
    expect(r.hud.toast).toHaveBeenCalledWith(jobText(TEST_RECIPE, 'finish'));
    expect(r.hud.setHint).not.toHaveBeenCalled();
    expect(r.hud.setObjective).not.toHaveBeenCalled();
    expect(r.jobLog.jobEnd).toHaveBeenCalledWith({ job: 'test-ball', outcome: 'done' });
    expect(r.progression.state.jobs.done['test-ball']).toBe(1);
  });

  it('dispose mid-job pays nothing and leaves no scene children, listeners or audio handles', () => {
    const r = rig({ skipGlimpse: false, camera: new THREE.PerspectiveCamera() });
    expect(listeners.get('keydown') ?? 0).toBe(0); // the glimpse listens only once the walk is engaged (its first update)
    r.job.afterCamera(0.016);
    expect(listeners.get('keydown')).toBe(1);
    r.job.afterCamera(10); // the glimpse ends
    frame(r);
    expect(scene.children.length).toBeGreaterThan(base);
    expect(cueState.live.size).toBeGreaterThan(0);
    r.job.dispose();
    expect(scene.children.length).toBe(base);
    expect(cueState.live.size).toBe(0);
    expect(cueState.disposed).toBe(1);
    for (const n of listeners.values()) expect(n).toBe(0);
    expect(r.awarded).toEqual([]);
    expect(r.hud.toast).not.toHaveBeenCalled();
    expect(r.progression.state.jobs).toBeUndefined();
    expect(r.session.notice).toBeNull();
    expect(r.session.autoTrot).toBeNull();
    expect(hudRoot.querySelector('div') === null || !hudRoot.children.some((c) => c.classList.contains('hud-job'))).toBe(true);
    expect(r.jobLog.jobEnd).toHaveBeenCalledWith({ job: 'test-ball', outcome: 'left' });
    r.job.dispose(); // idempotent
  });

  it('the glimpse holds the walk (and the job clock) until it ends', () => {
    const r = rig({ skipGlimpse: false, camera: new THREE.PerspectiveCamera() });
    at(r, 10, 0, 0); frame(r);
    expect(r.job.run.index).toBe(0);
    r.job.afterCamera(10);
    frame(r);
    expect(r.job.run.index).toBe(1);
  });

  it('ask() raises the ask counter and lays one trail each time', () => {
    const r = rig();
    frame(r);
    r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenCalledTimes(1);
    expect(r.job.rung).toBe(3);
    r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenCalledTimes(2);
    expect(r.hud.toast).not.toHaveBeenCalled();
  });

  it('by a thing to find, ask() is her interact; ask(true) is only ever a clue and does nothing for her', async () => {
    const { TEST_RECIPES } = await import('../src/jobs/testrecipes.js');
    const recipe = TEST_RECIPES.search;
    const first = recipe.steps[1].items[0];
    const r = rig({ recipe });
    frame(r);
    at(r, recipe.steps[0].where.x, 0, recipe.steps[0].where.z); // through the first step, to the search
    for (let i = 0; i < 80 && r.job.run.index < 1; i++) frame(r);
    expect(r.job.run.index).toBe(1);
    at(r, first.x, 0, first.z);
    r.job.ask(); // the press by it
    expect(r.session.scent.trailTo).not.toHaveBeenCalled();
    r.job.ask(true);
    expect(r.session.scent.trailTo).toHaveBeenCalledTimes(1);
    expect(r.job.rung).toBe(3);
  });

  it('the ladder applies rung 1 and 2, and a step event undoes them', () => {
    const r = rig();
    frame(r);
    r.session.notice = null;
    frames(r, 41, 1);
    expect(r.job.rung).toBe(1);
    expect(r.session.notice?.kind).toBe('perk');
    frames(r, 50, 1);
    expect(r.job.rung).toBe(2);
    expect(r.session.autoTrot).toMatchObject({ to: { x: 10, z: 0 } });
    at(r, 10, 0, 0); frame(r); // the step is done
    expect(r.job.rung).toBe(0);
    expect(r.session.autoTrot).toBeNull();
  });

  it('getting 3 m closer is progress; the auto-trot\'s distance is not', () => {
    const r = rig();
    frame(r);
    frames(r, 41, 1);
    expect(r.job.rung).toBe(1);
    at(r, LADDER.closer + 0.5, 0, 0); frame(r); // 6.5 m left: 3.5 m closer
    expect(r.job.rung).toBe(0);
    frames(r, 130, 1);
    expect(r.job.rung).toBe(2);
    r.session.autoTrot = { to: { x: 10, z: 0 }, left: 3.5 };
    at(r, 7, 0, 0); frame(r); // the trot moves her 3.5 m (to 3 m from the target)
    r.session.autoTrot = null; // avatar.js ends it
    frame(r);
    expect(r.job.rung).toBe(2);
  });

  it('failed puts the cat back at retry, keeps the carried item and re-inits the watcher', () => {
    const recipe = JSON.parse(JSON.stringify(TEST_RECIPE));
    recipe.steps[2] = { ...recipe.steps[2], kind: 'sneak', retry: { x: 40, z: -10 }, where: { x: 30, z: 0, r: 2 }, watcher: { at: { x: 30, z: 6 }, yaws: [Math.PI] } };
    const r = rig({ recipe });
    const held = { id: 'test-ball', job: true };
    r.session.carry.mouth.held = held;
    frame(r); at(r, 10, 0, 0); frame(r); at(r, 20, 0, 0); frame(r);
    expect(r.job.run.index).toBe(2);
    const kids = scene.children.length;
    at(r, 27, 0, 0);
    frames(r, 10);
    expect(r.session.cat.position.x).toBe(40);
    expect(r.session.cat.position.z).toBe(-10);
    expect(r.session.carry.mouth.held).toBe(held);
    expect(r.job.run.index).toBe(2);
    expect(r.job.done).toBe(false);
    expect(scene.children.length).toBe(kids);
    r.job.dispose();
    expect(scene.children.length).toBe(base);
  });

  it('credit(ev) from a co-walker steps the job on', () => {
    const r = rig();
    frame(r);
    r.job.credit({ job: 'test-ball', step: 5 }); // past the end: ignored
    expect(r.job.run.index).toBe(0);
    r.job.credit({ job: 'test-ball', step: 0 });
    expect(r.job.run.index).toBe(1);
  });

  it('a bad recipe makes no job (and says why)', () => {
    const note = vi.fn();
    const r = rig({ recipe: { ...TEST_RECIPE, steps: [] }, note });
    expect(r.job).toBeNull();
    expect(note).toHaveBeenCalled();
  });

  it('jobText reads only premise and finish', () => {
    expect(() => jobText(TEST_RECIPE, 'premise')).not.toThrow();
    for (const w of ['text', 'hint', 'kidSays', 'steps']) expect(() => jobText(TEST_RECIPE, w)).toThrow();
  });

  it('a recipe whose premise text is not registered makes no job and leaves nothing behind', () => {
    const r = rig({ recipe: { ...TEST_RECIPE, premise: 'nope.premise' } });
    r.expectJobErrors(); // (broken on purpose)
    expect(r.job).toBeNull();
    expect(r.note).toHaveBeenCalled();
    expect(scene.children.length).toBe(base);
  });

  it('dispose while the finish waits logs the job as done (it was paid), once, and never as left', async () => {
    const r = rig();
    frame(r); at(r, 10, 0, 0); frame(r);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    at(r, 20, 0, 0); frame(r); at(r, 30, 2, 0); frame(r);
    frames(r, 8, 0.5); // the ending is over, the finish is waiting
    r.job.dispose();
    await new Promise((res) => setTimeout(res, 0));
    const ends = r.jobLog.jobEnd.mock.calls.map((c) => c[0].outcome);
    expect(ends).toEqual(['done']);
  });

  it('the pay happens at the last step; leaving during the ending is leaving a finished job', () => {
    const r = rig();
    frame(r); at(r, 10, 0, 0); frame(r);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    at(r, 20, 0, 0); frame(r); at(r, 30, 2, 0); frame(r);
    expect(r.job.done).toBe(true);
    expect(r.awarded.length).toBeGreaterThan(0);
    expect(r.progression.state.jobs.done['test-ball']).toBe(1);
    frame(r, 0.3); // mid-ending
    r.job.dispose();
    expect(r.jobLog.jobEnd.mock.calls.map((c) => c[0].outcome)).toEqual(['done']);
    expect(r.progression.state.jobs.done['test-ball']).toBe(1); // once
  });

  it('a finished job snapshots as { id, done: true }, and a walk resumed with that has no job and pays nothing', () => {
    const r = rig();
    expect(r.job.snapshot()).toMatchObject({ id: 'test-ball', index: 0 });
    frame(r); at(r, 10, 0, 0); frame(r);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    at(r, 20, 0, 0); frame(r); at(r, 30, 2, 0); frame(r);
    expect(r.job.snapshot()).toEqual({ id: 'test-ball', done: true });
    r.job.dispose();
    const again = rig({ saved: { id: 'test-ball', done: true } });
    expect(again.job.active).toBe(false); // a finished stand-in, not a job
    expect(again.job.snapshot()).toEqual({ id: 'test-ball', done: true }); // a second interruption keeps it finished
    again.job.update(0.1, 1); again.job.dispose();
    expect(again.awarded).toEqual([]);
    expect(scene.children.length).toBe(base);
  });
});

describe('resume (Task 12)', () => {
  const saved = (over = {}) => ({ id: 'test-ball', index: 1, state: {}, ...over });

  it('starts at the saved step with its stamps, no glimpse, and the ladder clock at 0', () => {
    const r = rig({ saved: saved(), skipGlimpse: false, camera: new THREE.PerspectiveCamera() });
    expect(r.job.run.index).toBe(1);
    expect(r.job.run.stamps()).toEqual(['🐾', null, null]);
    expect(hudRoot.textContent).toContain('🐾');
    at(r, 20, 0, 0);
    frame(r); // no glimpse holds the walk: the step is entered at once
    expect(r.job.rung).toBe(0);
    expect(r.session.notice?.kind).toBe('perk');
    frames(r, 39, 1);
    expect(r.job.rung).toBe(0);
    frames(r, 3, 1);
    expect(r.job.rung).toBe(1);
  });

  it('the carried item is back at its spot: nothing in the mouth, and a stale carrying flag is dropped', () => {
    const r = rig({ saved: saved({ state: { carrying: true, held: true, keep: 3 } }) });
    frame(r);
    expect(r.session.carry.mouth.held).toBeNull();
    expect(r.job.snapshot().state).toEqual({ keep: 3 });
    // it needs picking up again: standing at the spot without the item does not finish the step
    at(r, 20, 0, 0); frames(r, 3);
    expect(r.job.run.index).toBe(1);
  });

  it('a saved job of another id starts the recipe fresh', () => {
    const r = rig({ saved: saved({ id: 'test-other' }) });
    expect(r.job.run.index).toBe(0);
  });

  it('snapshot then resume lands on the same step', () => {
    const a = rig();
    frame(a); at(a, 10, 0, 0); frame(a);
    const snap = a.job.snapshot();
    expect(snap).toMatchObject({ id: 'test-ball', index: 1 });
    a.job.dispose();
    const b = rig({ saved: snap });
    expect(b.job.run.index).toBe(1);
  });
});

describe('tools cleared', () => {
  // It clears the injected tools and puts them back, whatever the order.
  it('a job that cannot be built (no tools, or unregistered text) makes no job, says why, and leaves nothing behind', () => {
    const { clearJobTools } = tools;
    clearJobTools();
    let a;
    try { a = rig(); } finally { installJobTools(); }
    a.expectJobErrors(); // (broken on purpose)
    expect(a.job).toBeNull();
    expect(a.note).toHaveBeenCalled();
    expect(scene.children.length).toBe(base);
    expect(hudRoot.children.some((c) => c.classList.contains('hud-job'))).toBe(false);
  });
});
