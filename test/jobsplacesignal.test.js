// What the place itself does about a waiting job (a recipe's `signal`, published by jobs/notice.js on areaData.jobFlags): the Fairground's merry-go-round music stops
// while the tune is lost, and the Rooftops' own pigeons look up at the stuck kite. Both come back when the job is done, another job runs, or the walk ends.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { createJobSet, troubleAnchor } = await import('../src/jobs/notice.js');
const { RECIPES: FAIR } = await import('../src/jobs/places/fair.js');
const { RECIPES: ROOFS } = await import('../src/jobs/places/roofs.js');
const { KITE_STACK } = await import('../src/jobs/places/roofsdata.js');
const { build: buildFair } = await import('../src/world/fair.js');
const { createFairLive } = await import('../src/fairlive.js');
const { build: buildRoofs } = await import('../src/world/roofs.js');
const { ROOFS_BIRDS } = await import('../src/world/roofsflock.js');

// a job set whose troubles are never noticed by walking; `start(id)` notices one
function setFor(recipes, area) {
  const jobs = new Map(), want = { id: null };
  const set = createJobSet({ session: { areaData: area }, scene: new THREE.Scene() }, recipes, (r) => {
    const job = { active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} };
    jobs.set(r.id, job);
    return job;
  }, null, (r) => ({ update: () => (want.id === r.id ? 'noticed' : 'idle'), dispose() {} }));
  const tick = () => { set.update(0.1, 0, { x: 0, z: 0 }, null); set.update(0.1, 0, { x: 0, z: 0 }, null); };
  return { set, tick, start: (id) => { want.id = id; tick(); want.id = null; return jobs.get(id); } };
}

describe('the fair: the music stops while the tune is lost', () => {
  const cases = (name, run) => it(name, () => { const area = {}; const s = setFor(FAIR, area); s.tick(); expect(area.jobFlags.hush).toBe(true); run(s, area); });
  cases('stays off while the job runs, and comes back when it is fixed', (s, area) => {
    const job = s.start('fair-tune');
    expect(area.jobFlags.hush).toBe(true);
    job.done = true; s.tick();
    expect(area.jobFlags.hush).toBeFalsy();
  });
  cases('stays off while another job runs, the tune still lost', (s, area) => {
    const other = s.start('fair-fortune');
    expect(area.jobFlags.hush).toBe(true);
    other.done = true; other.over = true; s.tick();
    expect(area.jobFlags.hush).toBe(true);
  });
  cases('stays back once fixed, whatever runs next', (s, area) => {
    const job = s.start('fair-tune');
    job.done = true; job.over = true; s.tick();
    s.start('fair-fortune');
    expect(area.jobFlags.hush).toBeFalsy();
  });
  cases('comes back when the walk ends', (s, area) => { s.set.dispose(); expect(area.jobFlags.hush).toBeFalsy(); });

  it('the fairground plays no music-box note and no calliope while hushed, and plays both again after', () => {
    const scene = new THREE.Scene();
    const area = buildFair(scene);
    scene.updateMatrixWorld(true);
    const heard = [];
    let T = 3000;
    const live = createFairLive(scene, area, { now: () => T, onEvent: (e) => heard.push(e.type) });
    const cat = new THREE.Group();
    cat.position.set(live.sim.mgr.cx + 4, 0, live.sim.mgr.cz);
    const listen = () => { heard.length = 0; for (let i = 0; i < 300; i++) { T += 0.05; live.update(0.05, T, { cat, session: { perched: null }, player: null }); } return new Set(heard); };
    expect([...listen()]).toEqual(expect.arrayContaining(['note', 'calliope']));
    area.jobFlags = { ...area.jobFlags, hush: true };
    const quiet = listen();
    expect(quiet.has('note')).toBe(false);
    expect(quiet.has('calliope')).toBe(false);
    area.jobFlags.hush = null;
    expect([...listen()]).toEqual(expect.arrayContaining(['note', 'calliope']));
    live.dispose();
  });
});

describe('the Rooftops: the pigeons look up at the kite', () => {
  it('the kite itself flaps on its chimney while its trouble waits, and goes when another job begins', () => {
    const scene = new THREE.Scene(), jobs = [];
    const set = createJobSet({ session: { areaData: {} }, scene }, ROOFS, (r) => { const j = { active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} }; jobs.push(j); return j; });
    const kite = () => scene.children.find((o) => o.name === 'roofs-kite');
    set.update(0.1, 0, { x: -99, z: -99 }, null);
    expect(kite().position.x).toBeCloseTo(KITE_STACK.x);
    expect(kite().position.z).toBeCloseTo(KITE_STACK.z);
    expect(kite().position.y).toBeGreaterThan(KITE_STACK.y);
    const other = troubleAnchor(ROOFS.find((r) => r.id !== 'roofs-kite'));
    for (let i = 0; i < 15; i++) set.update(0.1, 0.1 * i, other, null); // (she stops by it)
    expect(jobs).toHaveLength(1);
    if (jobs[0].recipe.id !== 'roofs-kite') expect(kite()).toBeUndefined();
    set.dispose();
  });

  it('the flag is up while the kite waits or its job runs, and down once it is free', () => {
    const area = {};
    const s = setFor(ROOFS, area);
    s.tick();
    expect(area.jobFlags.lookUp).toEqual(KITE_STACK);
    const job = s.start('roofs-kite');
    expect(area.jobFlags.lookUp).toEqual(KITE_STACK);
    job.done = true; s.tick();
    expect(area.jobFlags.lookUp).toBeFalsy();
  });

  it('every sitting pigeon turns to the kite with its nose up; the sparrows and gulls do not; all go back after', () => {
    const area = buildRoofs(new THREE.Scene());
    const scene = new THREE.Scene();
    const life = area.life({ scene, sun: new THREE.DirectionalLight(), fill: new THREE.AmbientLight(), critters: null, visits: 3, reducedMotion: true, jobActive: true, jobSet: true, log: { awardOnce() {} }, progression: { state: {}, addPoints() {} }, audio: null });
    const flock = scene.children.find((o) => o.name === 'roofsFlock');
    const facing = (i) => {
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      flock.getMatrixAt(i, m); m.decompose(p, q, s);
      const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      const want = Math.atan2(KITE_STACK.x - p.x, KITE_STACK.z - p.z);
      return { off: Math.abs(Math.atan2(Math.sin(Math.atan2(nose.x, nose.z) - want), Math.cos(Math.atan2(nose.x, nose.z) - want))), up: nose.y };
    };
    const run = () => { for (let i = 0; i < 60; i++) life.update(0.1, i / 10, null, null, null); };
    const sitting = (kind) => ROOFS_BIRDS.map((b, i) => ({ ...b, i })).filter((b) => b.kind === kind && b.id !== 'pigeon-guide');
    area.jobFlags.lookUp = KITE_STACK;
    run();
    for (const b of sitting('pigeon')) { expect(facing(b.i).off, b.id).toBeLessThan(0.01); expect(facing(b.i).up, b.id).toBeGreaterThan(0.2); }
    for (const kind of ['sparrow', 'gull']) expect(sitting(kind).every((b) => facing(b.i).up > 0.2), kind).toBe(false);
    area.jobFlags.lookUp = null;
    run();
    expect(sitting('pigeon').every((b) => facing(b.i).off < 0.01)).toBe(false);
    for (const b of sitting('pigeon')) expect(facing(b.i).up, b.id).toBeLessThanOrEqual(0.01);
    life.dispose();
  });
});
