// ONE JOB AT A TIME, IN EVERY SOURCE (jobgate.js). The hand-built jobs (Farm, Market, Lighthouse, Greenhouse) and the story places' errands of the day ask the walk's job set (session.job,
// jobs/notice.js) before they start or go on. Driven here: the real job modules against the real set. While a recipe's job runs they do nothing; while one of them is under way noticing a
// trouble does nothing; finishing frees the gate, and so do the walk's end and a long while with nothing done (so no abandoned job keeps it shut).
import './helpers/jobtools.js';
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';
import { fakePage } from './helpers/moonpage.js';

// what each job's own code reports when it is finished (jobs/jobsave.js noteFinish: the place's `last`), watched here; the real one is kept for its own test
const finished = vi.hoisted(() => /** @type {string[][]} */ ([]));
vi.mock('../src/jobs/jobsave.js', async (original) => { const m = await original(); return { ...m, noteFinish: (p, place, id, source) => { finished.push([place, id, source]); m.noteFinish(p, place, id, source); } }; });

stubCanvasDocument();
const { JOB_SET } = await import('../src/jobs/jobset.js');
const { bus } = await import('../src/events.js');
bus.on('job:finished', (e) => finished.push([e.place, e.id, e.source])); // (the Moon says it on the bus)
const { setJobsForced } = await import('../src/jobs/jobflag.js');
const { noteFinish, freshJobs } = await import('../src/jobs/jobsave.js');
const { payFarmJob } = await import('../src/game/farmplay.js');
const { createJobSet, OWN_IDLE, NOTICE_R } =await import('../src/jobs/notice.js');
const { createProgression } = await import('../src/progression.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { lightRig, mem } = await import('./helpers/lighthouselife.js');
const { build: buildFarm } = await import('../src/world/farm.js');
const { createFarmSim } = await import('../src/farmsim.js');
const { createFarmJobs } = await import('../src/farmjobs.js');
const { createErrands } = await import('../src/world/marketerrandlive.js');
const { ERRAND } = await import('../src/world/marketerrands.js');
const GP = await import('../src/world/greenhouseplan.js');
const { build: buildGreenhouse } = await import('../src/world/greenhouse.js');
const LP = await import('../src/world/lighthouseplan.js');
const { kittenSpotIndex } = await import('../src/world/lighthousecats.js');
const { createErrandLive } = await import('../src/world/reeferrandlive.js');
const RE = await import('../src/world/reeferrand.js');
const { reefY } = await import('../src/world/reefplan.js');
const { createCaveErrandLive } = await import('../src/world/crystalerrandlive.js');
const CE = await import('../src/world/crystalerrand.js');
const { createDeepErrand } = await import('../src/world/crystaldeeperrandlive.js');
const DE = await import('../src/world/crystaldeeperrand.js');
const DP = await import('../src/world/crystaldeepplan.js');
const { createJungleErrandLive } = await import('../src/world/junglejoblive.js');
const JE = await import('../src/world/junglejob.js');
const { createSnowErrandLive } = await import('../src/world/snowvillejoblive.js');
const SE = await import('../src/world/snowvillejob.js');
const { createTreeErrandLive } = await import('../src/world/treehousejoblive.js');
const TE = await import('../src/world/treehousejob.js');
const { build: buildMoon } = await import('../src/world/moon.js');
const MP = await import('../src/world/moonplan.js');
const MJ = await import('../src/world/moonjob.js');

describe('a noticed trouble that has to wait says so', () => {
  // the real cue, at the origin; the claim stands for any hand-built job's
  function rig(ids = ['r']) {
    const session = {}, toast = vi.fn(), started = [];
    const set = createJobSet({ session, scene: new THREE.Scene(), onBlockedTrouble: toast }, ids.map((id) => ({ id, steps: [{ where: { x: 0, z: 0 } }] })), (recipe) => {
      started.push(recipe.id);
      return { active: true, done: false, over: false, recipe, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} };
    });
    session.job = set;
    const at = (x, frames = 20) => { for (let i = 0; i < frames; i++) set.update(0.1, 0, new THREE.Vector3(x, 0, 0), null); };
    return { set, toast, started, at };
  }
  it('says one line an approach, again only after she has left, and starts the job once the claim goes', () => {
    const r = rig();
    expect(r.set.claim('lighthouse-kitten')).toBe(true);
    r.at(20);
    expect(r.toast).not.toHaveBeenCalled();
    r.at(3);
    expect(r.toast.mock.calls).toEqual([['Finish what you are doing first. ⏳']]);
    r.at(NOTICE_R + 1); r.at(3); // (a step outside the zone's edge is still the same approach)
    expect(r.toast).toHaveBeenCalledTimes(1);
    r.at(20); r.at(3);
    expect(r.toast).toHaveBeenCalledTimes(2);
    expect(r.started).toEqual([]);
    r.set.release('lighthouse-kitten');
    r.at(3, 1);
    expect(r.started).toEqual(['r']);
    expect(r.toast).toHaveBeenCalledTimes(2);
    r.set.dispose();
  });
  it('two troubles side by side are one line, and a job that starts says nothing', () => {
    const two = rig(['a', 'b']);
    two.set.claim('x');
    two.at(3);
    expect(two.toast).toHaveBeenCalledTimes(1);
    two.set.dispose();
    const free = rig();
    free.at(3);
    expect(free.started).toEqual(['r']);
    expect(free.toast).not.toHaveBeenCalled();
    free.set.dispose();
  });
});

// the walk's job set with one recipe, noticed only when the test says so; `session` is what the walk hands every job each frame
function walkSet() {
  const session = {}, jobs = [], want = { on: false };
  const set = createJobSet({ session, scene: new THREE.Scene() }, [{ id: 'r' }].map((r) => ({ ...r, steps: [{ where: { x: 0, z: 0 } }] })), (recipe) => {
    const job = { active: true, done: false, over: false, recipe, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} };
    jobs.push(job);
    return job;
  }, null, () => ({ update: () => (want.on ? 'noticed' : 'idle'), dispose() {} }));
  session.job = set;
  const tick = (dt = 0.1) => set.update(dt, 0, { x: 0, z: 0 }, null);
  return {
    set, session, jobs, tick,
    notice() { want.on = true; tick(); want.on = false; return set.active; },
    finish() { const j = jobs[jobs.length - 1]; j.active = false; j.done = true; j.over = true; tick(); },
  };
}

const quietLog = () => { const seen = new Set(); return { awardOnce: (_t, k) => (seen.has(k) ? 0 : (seen.add(k), 25)), count: (k) => (seen.has(k) ? 1 : 0), mark() {} }; };
const story = (key, extra) => { const progression = createProgression(memoryStorage()); progression.state[key] = { step: 7, album: 0, ...extra }; return progression; };
const seedFor = (plan, kind) => { let s = 1; while (plan(s * 31, 0).kind !== kind) s++; return s * 31; };

// a story place's carried errand: `begin` picks the thing up where it lies, `end` gives it where it goes
function carried(w, live, from, to) {
  const session = Object.assign(w.session, { cat: { rotation: { y: 0 } }, collectibleMeshes: new Map() });
  const press = (p) => { live.update(0.05, 0, p, null, session); const line = live.promptAt(p); if (line) live.interact(); };
  return { begin: () => press(from), end: () => press(to), begun: () => live.state.item === 'carried', home: () => live.update(0.05, 0, { x: 999, z: 999, y: 0 }, null, session), state: () => live.state };
}

// one rig a job: begin() does what starts it, begun() says whether it did, end() finishes it
const JOBS = {
  'farm mice': (w) => {
    const area = buildFarm(new THREE.Scene());
    const sim = createFarmSim(area, { seed: 'x' });
    const jobs = createFarmJobs(area, sim, { seed: 'x' });
    const at = (p) => ({ x: p.x, z: p.z, y: 0 });
    jobs.see(w.session);
    return {
      begin: () => jobs.act({ kind: 'offer', job: 'mice' }, at(area.anchors.grainStoreDoor)),
      begun: () => jobs.state.mice !== 'offer',
      end: () => { for (let i = 0; i < 400 && jobs.state.mice !== 'done'; i++) { const m = jobs.mice.find((x) => x.mode === 'idle') ?? jobs.mice[0]; jobs.step(0.1, at(m)); jobs.takeEvents(); } },
    };
  },
  'market pigeons': (w) => {
    const errands = createErrands({ scene: new THREE.Scene(), ground: null, log: quietLog(), progression: { recordSighting() {} } });
    const go = (i) => errands.update(0.1, 0, { x: ERRAND.TABLES[i].x, y: 0, z: ERRAND.TABLES[i].z }, w.session);
    return { begin: () => go(0), begun: () => errands.state.pigeons.bits !== 0, end: () => { go(1); go(2); } };
  },
  'lighthouse kitten': (w) => {
    const visits = [...Array(200).keys()].find((v) => kittenSpotIndex(undefined, v) === 0);
    const r = lightRig({ visits });
    const spot = LP.KITTEN_SPOTS[0];
    const at = { x: spot.x + 0.5, z: spot.z, y: r.placed.ground.y(spot.x + 0.5, spot.z) };
    const frame = (p) => r.life.update(1 / 30, 0, p, r.camera, Object.assign(w.session, { tippables: r.tippables }));
    return {
      begin: () => { frame(at); r.life.promptAt(at); r.life.interact(); },
      begun: () => r.life.cats.state !== 'hidden',
      // (home: the kitten is set down at the door beside her)
      end: () => { const d = LP.KEEPER_DOOR, p = { x: d.x, z: d.z, y: r.placed.ground.y(d.x, d.z) }; r.life.cats.meshes.kitten.position.set(p.x, p.y, p.z); for (let i = 0; i < 5; i++) frame(p); },
    };
  },
  'greenhouse water': (w) => {
    const area = buildGreenhouse(new THREE.Scene());
    const life = area.life({ reducedMotion: false, visits: 0, jobActive: true, jobSet: true });
    const frame = (p) => life.update(0.05, 0, p, null, Object.assign(w.session, { cat: { rotation: { y: 0 } } }));
    const press = (p) => { frame(p); if (life.promptAt(p)) life.interact(); };
    const can = { x: life.meshes.can.position.x, z: life.meshes.can.position.z, y: 0 };
    return {
      begin: () => press(can),
      begun: () => life.state.held,
      end: () => { for (const cloud of life.meshes.clouds) { if (!cloud) continue; const c = cloud.position; press({ x: c.x, z: c.z, y: 0 }); } },
    };
  },
  'greenhouse seeds': (w) => {
    const area = buildGreenhouse(new THREE.Scene());
    const life = area.life({ reducedMotion: false, visits: 0, jobActive: true, jobSet: true });
    const frame = (p) => life.update(0.05, 0, { x: p.x, z: p.z, y: 0 }, null, Object.assign(w.session, { cat: { rotation: { y: 0 } } }));
    const set = life.state.set;
    return {
      begin: () => frame(set[0]),
      begun: () => life.state.seeds > 0,
      end: () => { set.slice(1).forEach(frame); const t = { x: GP.POTTING.tray.x, z: GP.POTTING.tray.z + 1.5, y: 0 }; frame(t); if (life.promptAt(t)) life.interact(); },
    };
  },
  'reef glove': (w) => {
    const live = createErrandLive({ scene: new THREE.Scene(), progression: story('reef', { shells: 7 }), log: quietLog(), roomSeed: seedFor(RE.planReefErrand, 'glove'), visits: 0, marlo: { marlo: { x: -4, z: 30 } }, lift: () => 0, jobSet: true });
    const g = RE.GLOVE_SPOTS[live.plan.glove], at = (x, z) => ({ x, z, y: reefY(x, z) });
    return carried(w, live, at(g.x, g.z), at(-4, 28.5));
  },
  'crystal glove': (w) => {
    const lumi = { lumi: { x: 0, z: 28 } };
    const live = createCaveErrandLive({ scene: new THREE.Scene(), progression: story('crystal', { sparks: 7 }), log: quietLog(), roomSeed: seedFor(CE.planCaveErrand, 'glove'), visits: 0, lumi, jobSet: true });
    const g = CE.SPOTS[live.plan.spot];
    return carried(w, live, { x: g.x, z: g.z, y: 0 }, { x: lumi.lumi.x + 1, z: lumi.lumi.z, y: 0 });
  },
  'crystal deep moss': (w) => {
    const visits = [...Array(400).keys()].find((v) => DE.planDeepErrand(undefined, v).kind === 'moss');
    const progression = { state: { crystal: { step: 7, songs: 7, album: 3, deep: 15, chimes: 0 } }, addPoints() {}, recordSighting() {} };
    const live = createDeepErrand({ scene: new THREE.Scene(), progression, log: quietLog(), visits, jobSet: true });
    const s = DE.SPOTS[live.plan.spot];
    const press = (p) => { live.update(0.05, 0, p, w.session); if (live.promptAt(p)) live.interact(); };
    return { begin: () => press({ x: s.x + 0.5, z: s.z, y: 0 }), begun: () => live.state.item === 'carried', end: () => press({ x: DP.NEST.x + 1, z: DP.NEST.z + 0.5, y: 0 }) };
  },
  'jungle umbrella': (w) => {
    const live = createJungleErrandLive({ scene: new THREE.Scene(), progression: story('jungle', { fruit: 7 }), log: quietLog(), roomSeed: seedFor(JE.planJungleErrand, 'umbrella'), visits: 0, jobSet: true });
    const C = JE.CARRIES.umbrella;
    return carried(w, live, { ...C.home }, { ...C.dest });
  },
  'snowville button': (w) => {
    const live = createSnowErrandLive({ scene: new THREE.Scene(), progression: story('snowville', { candles: 7 }), log: quietLog(), roomSeed: seedFor(SE.planSnowErrand, 'button'), visits: 0, tilly: { tilly: { x: 0, z: 22 } }, jobSet: true });
    const g = SE.SPOTS[live.plan.spot];
    return carried(w, live, { x: g.x, z: g.z, y: 0 }, { x: SE.SNOWMAN.x, z: SE.SNOWMAN.z + 1.5, y: 0 });
  },
  'treehouse parcel': (w) => {
    const live = createTreeErrandLive({ scene: new THREE.Scene(), progression: story('treehouse', { letters: 7 }), log: quietLog(), roomSeed: seedFor(TE.planTreeErrand, 'parcel'), visits: 0, jobSet: true });
    return carried(w, live, { ...TE.PARCEL }, { ...TE.BELL_DOOR });
  },
  'moon glove': (w) => {
    const progression = createProgression(mem());
    progression.state.moon = { ...progression.state.moon, step: 8, cells: 3, stamp: 0, scope: 3 };
    const scene = new THREE.Scene(), area = buildMoon(scene), log = createDiscoveryLog(progression), page = fakePage();
    log.startWalk();
    const visits = [...Array(500).keys()].find((v) => MJ.planMoonJob(undefined, v, { bound: true }).kind === 'glove');
    const life = area.life({ scene, ground: area.ground, audio: null, log, progression, reducedMotion: false, tier: { name: 'high' }, doc: page.doc, win: page.win, clock: () => 250, visits });
    const cat = new THREE.Object3D();
    Object.assign(w.session, { goals: null, pounceTime: 0, perched: null, fx: { burst() {} }, cat, idleTime: 0, collectibleMeshes: new Map() });
    const press = (p) => { cat.position.set(p.x, p.y, p.z); life.update(1 / 30, 0, p, new THREE.PerspectiveCamera(), w.session); if (life.promptAt(p)) life.interact(); };
    const g = MJ.GLOVE_SPOTS[life.job.plan.glove];
    return {
      begin: () => press({ x: g.x + 1, z: g.z, y: 0 }),
      begun: () => life.job.state.glove === 'carried',
      end: () => { const pip = life.base.pip.position; press({ x: pip.x + 1.2, z: pip.z, y: MP.moonY(pip.x, pip.z) }); },
    };
  },
};

describe('one job at a time, whoever runs it', () => {
  for (const [name, make] of Object.entries(JOBS)) {
    describe(name, () => {
      it('does not start while a recipe job runs, and does once that one is over', () => {
        const w = walkSet(), job = make(w);
        expect(w.notice()).toBe(true);
        job.begin();
        expect(job.begun()).toBe(false);
        w.finish();
        job.begin();
        expect(job.begun()).toBe(true);
      });
      it('while it is under way noticing a trouble does nothing; finishing it frees the gate', () => {
        const w = walkSet(), job = make(w);
        job.begin();
        expect(job.begun()).toBe(true);
        expect(w.set.busyOwn).toBe(true);
        expect(w.notice()).toBe(false);
        job.end();
        expect(w.set.busyOwn).toBe(false);
        expect(w.notice()).toBe(true);
      });
      it('left alone it gives the gate up, and the walk\'s end frees it at once', () => {
        const w = walkSet(), job = make(w);
        job.begin();
        for (let i = 0; i * 1 <= OWN_IDLE; i++) w.tick(1);
        expect(w.set.busyOwn).toBe(false);
        expect(w.notice()).toBe(true);
        const w2 = walkSet(), job2 = make(w2);
        job2.begin();
        w2.set.dispose();
        expect(w2.set.busyOwn).toBe(false);
      });
    });
  }

  it('a thing carried for an errand given up goes back to its place when another job begins', () => {
    const w = walkSet(), job = JOBS['treehouse parcel'](w);
    job.begin();
    for (let i = 0; i <= OWN_IDLE; i++) w.tick(1);
    w.notice();
    job.home();
    expect(job.state().item).toBe('home');
  });

  it('the lighthouse lamp\'s lever springs back while another job runs, and lights the lamp once it is over', () => {
    const w = walkSet(), r = lightRig();
    const lever = r.tipOf('lever');
    const frame = () => r.life.update(1 / 30, 0, { x: 0, y: 0, z: 0 }, r.camera, Object.assign(w.session, { tippables: r.tippables }));
    w.notice();
    r.tippables.tip(lever); frame();
    expect(r.life.lit).toBe(false);
    expect(lever.tipped).toBe(false);
    w.finish();
    r.tippables.tip(lever); frame();
    expect(r.life.lit).toBe(true);
    r.dispose();
  });

  it('on a job set walk the Farm\'s own jobs are open (they wait their turn), and laid down only while a job runs', () => {
    const area = buildFarm(new THREE.Scene());
    const life = area.life({ jobActive: true, jobSet: true });
    expect(area.jobFlags.quiet).toBe(false);
    life.jobQuiet(true);
    expect(area.jobFlags.quiet).toBe(true);
    life.jobQuiet(false);
    expect(area.jobFlags.quiet).toBe(false);
  });

  it('with no job set (the jobs off) nothing is held back', async () => {
    const { claimOwn, canOwn, releaseOwn } = await import('../src/jobgate.js');
    for (const session of [null, {}, { job: null }, { job: { active: true } }]) { expect(claimOwn(session, 'a')).toBe(true); expect(canOwn(session, 'a')).toBe(true); releaseOwn(session, 'a'); }
  });
});

describe('a finished hand-built job or errand is the place\'s last (recordFinish)', () => {
  const rowFor = ([place, id, source]) => JOB_SET.find((r) => r.id === id && r.place === place && r.source === source);
  for (const [name, make] of Object.entries(JOBS)) {
    if (name.startsWith('farm')) continue; // (the farm's pay is farmplay's, below)
    it(name, () => {
      const job = make(walkSet());
      finished.length = 0;
      job.begin();
      expect(finished, 'not before it is finished').toEqual([]);
      job.end();
      expect(finished).toHaveLength(1);
      expect(rowFor(finished[0]), finished[0].join(' ')).toBeTruthy();
    });
  }
  it('the four farm jobs, as they are paid', () => {
    for (const id of ['chicks', 'cow', 'goat', 'mice']) {
      finished.length = 0;
      payFarmJob(id, { log: quietLog(), progression: { recordSighting() {} } });
      expect(rowFor(finished[0]), id).toBeTruthy();
    }
  });
  it('the lighthouse lamp, when it pays', () => {
    const r = lightRig();
    finished.length = 0;
    r.tippables.tip(r.tipOf('lever'));
    const at = { x: LP.LEVER.x, y: LP.GALLERY_Y, z: LP.LEVER.z };
    for (let i = 0; i < 300; i++) r.life.update(1 / 30, 0, at, r.camera, { tippables: r.tippables });
    expect(finished).toEqual([['lighthouse', 'lighthouse-lamp', 'lighthouse']]);
    r.dispose();
  });
  it('what the Moon says on the bus is written too', () => {
    setJobsForced(true);
    try {
      const progression = { state: { jobs: freshJobs() }, addPoints() {} };
      bus.emit('job:finished', { progression, place: 'moon', id: 'moon-glove', source: 'errand-of-day' });
      expect(progression.state.jobs.last.moon).toBe('moon-glove');
    } finally { setJobsForced(null); }
  });
  it('with jobs on it is written to the save and persisted; with jobs off nothing is written', () => {
    for (const on of [true, false]) {
      setJobsForced(on);
      try {
        let saved = 0;
        const progression = { state: { jobs: freshJobs() }, addPoints: (n) => { expect(n).toBe(0); saved++; } };
        noteFinish(progression, 'market', 'market-bell', 'market');
        expect(progression.state.jobs.last.market ?? '').toBe(on ? 'market-bell' : '');
        expect(saved).toBe(on ? 1 : 0);
      } finally { setJobsForced(null); }
    }
  });
});
