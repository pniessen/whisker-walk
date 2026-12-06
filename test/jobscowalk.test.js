import './helpers/jobtools.js';
// The job, live (place jobs Task 10): src/jobs/live.js with the real core and stub machinery edges.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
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

const moverSeen = [];
vi.mock('../src/jobs/movers.js', () => ({
  followMover: () => ({ init: () => ({ x: 50, z: 0, mode: 'walk', done: false }), step: (st, cat) => { moverSeen.push({ x: cat.x, z: cat.z, running: cat.running, stalking: cat.stalking }); return st; } }),
  leadMover: () => null, fleeMover: () => null,
}));

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPE } = await import('../src/jobs/testrecipes.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { LADDER } = await import('../src/jobs/ladder.js');
const tools = await import('../src/jobs/tools.js');

class FakeEl {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parent = null; this.id = ''; this.className = ''; this.text = '';
    const self = this;
    this.classList = {
      _s() { return new Set(self.className.split(/\s+/).filter(Boolean)); },
      add(c) { const s = this._s(); s.add(c); self.className = [...s].join(' '); },
      remove(c) { const s = this._s(); s.delete(c); self.className = [...s].join(' '); },
      contains(c) { return this._s().has(c); },
    };
  }
  set textContent(t) { this.text = String(t); this.children = []; }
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
  setAttribute() {}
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

const { jobsAgreed, jobsApply, setJobsForced, JOBS_KEY, storyField, storyDone } = await import('../src/jobs/jobflag.js');
const { pickJob } = await import('../src/jobs/pick.js');
const { createNetEvents } = await import('../src/game/netevents.js');

function rig(extra = {}) {
  const hud = { toast: vi.fn(), setHint: vi.fn(), setObjective: vi.fn() };
  const sent = [];
  const session = {
    cat: { position: new THREE.Vector3(0, 0, 0) }, notice: null, autoTrot: null, pounceTime: 0, playerId: 'me',
    carry: { mouth: { held: null }, items: { take: vi.fn() } }, scent: { trailTo: vi.fn() },
    net: { sendEvent: (e) => sent.push(e) }, remotes: { list: [{ playerId: 'pal', group: { position: new THREE.Vector3(200, 0, 200), visible: true } }] },
    ...extra.session,
  };
  const player = { speed: 0, stalking: false, zooming: false, water: 'dry', inputActive: false };
  const progression = { state: {}, addPoints: vi.fn() };
  const awarded = [];
  const log = { awardOnce: (key) => { awarded.push(key); return 20; } };
  const jobLog = { stepEnd: vi.fn(), jobEnd: vi.fn() };
  const watch = watchedNote(); // (a job error fails the test)
  const { note } = watch;
  const { session: _s, ...rest } = extra;
  const job = startJob({ session, hud, scene, player, recipe: TEST_RECIPE, saved: null, roomSeed: 7, hudRoot, progression, log, jobLog, note, reducedMotion: false, skipGlimpse: true, ...rest });
  session.job = job;
  return { hud, session, player, sent, awarded, note, job, expectJobErrors: watch.expectErrors };
}
const frame = (r, dt = 0.1) => { tNow += dt; r.job.update(dt, tNow, r.session.cat.position, null, r.session); };
const frames = (r, n, dt = 0.1) => { for (let i = 0; i < n; i++) frame(r, dt); };
const at = (r, x, y, z) => r.session.cat.position.set(x, y, z);

describe('the capability and the pick', () => {
  afterEach(() => setJobsForced(null));
  it('same roomSeed -> same job on both devices', () => {
    const recipes = [{ id: 'a-1' }, { id: 'b-2' }, { id: 'c-3' }, { id: 'd-4' }];
    for (const seed of [1, 77, 4242, 99999]) expect(pickJob(recipes, { roomSeed: seed, visits: 3 })).toBe(pickJob(recipes, { roomSeed: seed, visits: 11 }));
  });
  it('a member without jobs makes jobsApply false for everyone', () => {
    setJobsForced(true);
    const ok = [{ playerId: 'pal', jobs: JOBS_KEY }, { playerId: 'me', jobs: JOBS_KEY }];
    const old = [{ playerId: 'pal' }, { playerId: 'me', jobs: JOBS_KEY }];
    const base = { areaId: 'docks', isDen: false, lesson: null, roomSeed: 5 };
    expect(jobsApply({ ...base, roomCaps: jobsAgreed(ok, 'me') })).toBe(true);
    expect(jobsApply({ ...base, roomCaps: jobsAgreed(old, 'me') })).toBe(false);
    expect(jobsApply({ ...base, roomCaps: jobsAgreed([{ playerId: 'pal', jobs: 'j0' }], 'me') })).toBe(false);
    expect(jobsAgreed(ok, 'me', true)).toBe(false); // grow on here, off there: different lists
    expect(jobsAgreed([{ playerId: 'pal', jobs: `${JOBS_KEY}g` }], 'me', true)).toBe(true);
    setJobsForced(false);
    expect(jobsAgreed(ok, 'me')).toBe(false); // my own build has jobs off
  });
  it('the Reef job in a room needs every member to have finished the story (sd list), and a member mid-lesson on one device never blocks it on that device alone', () => {
    setJobsForced(true);
    const mk = (pal, me = {}) => [{ playerId: 'pal', jobs: JOBS_KEY, ...pal }, { playerId: 'me', jobs: JOBS_KEY, ...me }];
    const reef = { areaId: 'reef', isDen: false, lesson: null, roomSeed: 5, storyDone: true };
    expect(jobsApply({ ...reef, roomCaps: jobsAgreed(mk({ sd: ['reef'] }), 'me', false, 'reef') })).toBe(true);
    expect(jobsApply({ ...reef, roomCaps: jobsAgreed(mk({}), 'me', false, 'reef') })).toBe(false); // her friend has not finished the Reef story
    expect(jobsAgreed(mk({}), 'me', false, 'docks')).toBe(true); // the other places do not care
    expect(storyField({ reef: { step: 7 } })).toEqual({ sd: ['reef'] });
    expect(storyField({ reef: { step: 6 } })).toEqual({ sd: [] });
    setJobsForced(false);
    expect(storyField({ reef: { step: 7 } })).toEqual({}); // flag off: the profile is as before
    setJobsForced(true);
    const unfinished = { kind: 'camp', finished: false };
    const room = { areaId: 'docks', isDen: false, roomSeed: 5, roomCaps: true };
    expect(jobsApply({ ...room, lesson: unfinished })).toBe(true); // the same on every device: in a room the lesson does not block
    expect(jobsApply({ ...room, roomSeed: undefined, lesson: unfinished })).toBe(false); // solo it still does
  });
  it('in a room the goals are exactly today (no job: jobsApply false without the caps)', () => {
    setJobsForced(true);
    expect(jobsApply({ areaId: 'docks', isDen: false, lesson: null, roomSeed: 5, roomCaps: false })).toBe(false);
  });
});

describe('a job on a walk together', () => {
  it('my own step sends one event; a credited one sends none', () => {
    const r = rig();
    frame(r);
    at(r, 10, 0, 0); frame(r);
    expect(r.sent).toEqual([{ v: 1, id: 'me', type: 'job-step', job: 'test-ball', step: 0 }]);
    frames(r, 3);
    expect(r.sent.length).toBe(1);
    r.job.credit({ job: 'test-ball', step: 1 });
    expect(r.job.run.index).toBe(2);
    expect(r.sent.length).toBe(1);
  });
  it('credit catches up through a gap, and the partner finishing it finishes mine and pays', async () => {
    const r = rig();
    frame(r);
    r.job.credit({ job: 'test-ball', step: 2 });
    expect(r.job.run.done).toBe(true);
    expect(r.job.run.stamps()).toEqual(['🐾', '🐾', '🐾']);
    frames(r, 40, 0.5);
    await new Promise((res) => setTimeout(res, 0));
    expect(r.awarded).toContain('placejob');
    expect(r.sent).toEqual([]);
  });
  it('a repeat, an earlier step, another job and garbage are ignored', () => {
    const r = rig();
    frame(r);
    r.job.credit({ job: 'test-ball', step: 0 });
    expect(r.job.run.index).toBe(1);
    r.job.credit({ job: 'test-ball', step: 0 });
    r.job.credit({ job: 'other-job', step: 1 });
    r.job.credit({ job: 'test-ball', step: -1 });
    r.job.credit({ job: 'test-ball', step: 1.5 });
    r.job.credit({ job: 'test-ball', step: '1' });
    r.job.credit(null);
    expect(r.job.run.index).toBe(1);
  });
  it('a credited carry step takes the item off this device: mouth and world', () => {
    const r = rig();
    frame(r);
    at(r, 10, 0, 0); frame(r); // listen done, now on the carry step
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    r.job.credit({ job: 'test-ball', step: 1 });
    expect(r.session.carry.mouth.held).toBeNull();
    expect(r.session.carry.items.take).toHaveBeenCalledWith('test-ball');
    expect(r.job.run.index).toBe(2);
  });
  it('a step crediting while the glimpse still runs is kept for when it ends', () => {
    const r = rig({ skipGlimpse: false, camera: new THREE.PerspectiveCamera() });
    r.job.credit({ job: 'test-ball', step: 0 });
    expect(r.job.run.index).toBe(1);
    r.job.afterCamera(10);
    frame(r);
    expect(r.job.run.index).toBe(1);
    r.job.dispose();
  });
  it('the mover sees the nearest cat, mine or the partner\'s (a partner never runs or stalks)', () => {
    const recipe = JSON.parse(JSON.stringify(TEST_RECIPE));
    recipe.steps[0] = { ...recipe.steps[0], kind: 'follow', retry: { x: 1, z: 1 }, mover: { type: 'follow' } };
    const r = rig({ recipe });
    r.player.stalking = true; r.player.inputActive = true;
    moverSeen.length = 0;
    frame(r); // enters the step
    frame(r);
    expect(moverSeen.at(-1)).toMatchObject({ x: 0, z: 0, stalking: true }); // mine is nearer (partner at 200,200)
    r.session.remotes.list[0].group.position.set(48, 0, 3);
    frame(r);
    expect(moverSeen.at(-1)).toEqual({ x: 48, z: 3, running: false, stalking: false });
    r.session.remotes.list[0].group.visible = false; // not placed yet: ignored
    frame(r);
    expect(moverSeen.at(-1)).toMatchObject({ x: 0, z: 0 });
    r.job.dispose();
  });
});

describe('a non-capable joiner mid-walk', () => {
  it('leaves no job box, sparkle or live cue behind once the job is disposed', () => {
    const r = rig();
    frame(r);
    expect(cueState.live.size).toBeGreaterThan(0);
    expect(scene.children.length).toBeGreaterThan(base);
    r.job.dispose(); // what walk.js does when the roster no longer agrees
    expect(scene.children.length).toBe(base);
    expect(cueState.live.size).toBe(0);
    expect(hudRoot.children.some((c) => c.classList.contains('hud-job') || c.classList.contains('job-on'))).toBe(false);
    expect(hudRoot.classList.contains('job-on')).toBe(false);
  });
});

describe('the wire', () => {
  const mk = () => { const { applyRemoteEvent } = createNetEvents({ MP: 1, getCloud: () => null, getPsecret: () => null, log: {}, hud: {}, audio: {}, samples: { has: () => false }, catVoice() {}, applyGoalResult() {}, getPartner: () => null }); return applyRemoteEvent; };
  it('a good job-step from a co-walker credits; malformed ones do not', () => {
    const r = rig();
    frame(r);
    const apply = mk();
    const credit = vi.spyOn(r.job, 'credit');
    const s = { ...r.session, isBlocked: () => false };
    for (const bad of [
      { job: 'x'.repeat(25), step: 0 }, { job: 'Bad Id', step: 0 }, { job: 5, step: 0 }, { job: 'test-ball', step: 5 }, { job: 'test-ball', step: -1 },
      { job: 'test-ball', step: 0.5 }, { job: 'test-ball', step: '0' }, { job: 'test-ball' },
    ]) apply(s, { v: 1, id: 'pal', type: 'job-step', ...bad });
    apply(s, { v: 1, id: 'stranger', type: 'job-step', job: 'test-ball', step: 0 });
    expect(credit).not.toHaveBeenCalled();
    apply(s, { v: 1, id: 'pal', type: 'job-step', job: 'test-ball', step: 0 });
    expect(credit).toHaveBeenCalledWith({ job: 'test-ball', step: 0 });
    expect(r.job.run.index).toBe(1);
    expect(r.sent).toEqual([]); // never echoed
    apply({ ...s, job: null }, { v: 1, id: 'pal', type: 'job-step', job: 'test-ball', step: 0 }); // no job here: nothing
  });
});
