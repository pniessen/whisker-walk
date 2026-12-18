import './helpers/jobtools.js';
// WHOEVER WAS HELPED STAYS (owner, play-testing 2026-12-10: "Mom Cat kind of disappeared once she received her missing kit"). Every job in every place: when it is done its
// characters stay in the world for the rest of the walk (job.keep()), a held shot shows them (any key skips), and the mothers do something motherly.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { createPeopleKit } from '../src/people/index.js';

stubCanvasDocument();
const { startJob } = await import('../src/jobs/live.js');
const { createJobSet } = await import('../src/jobs/notice.js');
const { shotView } = await import('../src/jobs/stay.js');
const { RECIPES_BY_PLACE } = await import('../src/jobs/index.js');
const { loadPlace } = await import('../src/jobs/places/registry.js');
await loadPlace('fair'); // (jobtools loads every other place)
await loadPlace('neighborhood');

const ALL = Object.entries(RECIPES_BY_PLACE).filter(([place]) => !place.startsWith('test')).flatMap(([, list]) => list);
const byId = (id) => ALL.find((r) => r.id === id);

let dom;
beforeEach(() => { dom = makeDom(); });
afterEach(() => { dom.restore(); });

// a walk whose job is finished by a partner's last step: the ending runs exactly as on the child's own screen
function finish(recipe, { reducedMotion = false, extra = {} } = {}) {
  const scene = new THREE.Scene();
  const r = makeRig(startJob, { dom, recipe, scene, reducedMotion, people: createPeopleKit, ...extra });
  const steps = (typeof recipe.resolve === 'function' ? recipe.resolve(1) : recipe).steps ?? recipe.steps;
  const last = steps[steps.length - 1].where;
  r.at(last.x + 1.2, last.y ?? 0, last.z + 0.6);
  r.job.credit({ job: recipe.id, step: steps.length - 1 });
  return r;
}
const drawn = (scene) => scene.children.filter((o) => o.visible && o.name !== 'job-sparkle' && o.name !== 'job-hearts');

const WORLDS_OWN = new Set(['reef-hatchling', 'woods-elders', 'house-toymouse', 'house-cheese']);

describe('every job leaves its helped characters in sight', () => {
  it('there are jobs to check', () => { expect(ALL.length).toBeGreaterThanOrEqual(45); });
  for (const reducedMotion of [false, true]) {
    it.each(ALL.map((r) => [r.id, r]))(`%s stays after its finish (${reducedMotion ? 'reduced motion' : 'full motion'})`, async (id, recipe) => {
      const r = finish(recipe, { reducedMotion });
      for (let i = 0; i < 20 && !r.job.over; i++) { r.frames(10); await new Promise((done) => setTimeout(done)); } // the shot (7 s at most) and the finish box (6 s)
      expect(r.job.over).toBe(true);
      const kept = r.job.keep();
      expect(kept, `${id} keeps nobody`).toBeTruthy();
      r.job.dispose();
      for (let i = 0; i < 300; i++) kept.update(0.1, r.session.cat.position, r.camera);
      // (some jobs' characters are the world's own cats and creatures, which this empty scene has none of: only the keeping is checked)
      if (!WORLDS_OWN.has(id)) expect(drawn(r.scene).length, `${id}: nothing left to see`).toBeGreaterThan(0);
      // she walks right up to them: nothing breaks
      const near = drawn(r.scene)[0]?.position;
      if (near) r.session.cat.position.set(near.x, near.y, near.z);
      for (let i = 0; i < 100; i++) kept.update(0.1, r.session.cat.position, r.camera);
      kept.dispose();
      expect(drawn(r.scene).length, `${id}: something is left after the walk ends`).toBe(0);
    });
  }
});

const cats = (scene, ...names) => names.map((n) => scene.children.find((o) => o.name === n));

describe('the Woods kitten and its mother', () => {
  const dist = (a, b) => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);

  it('she licks it with head movement the eye can see, it wriggles, hearts rise, and both are still there long after', () => {
    const r = finish(byId('woods-kitten'));
    r.frames(18);
    const [mother, kitten] = cats(r.scene, 'Mother cat', 'Kitten');
    const head = mother.userData.parts.head;
    const dips = [], rolls = [];
    for (let i = 0; i < 60; i++) { r.frame(1 / 30); dips.push(head.rotation.x); rolls.push(kitten.rotation.z); }
    expect(Math.max(...dips) - Math.min(...dips), 'licking').toBeGreaterThan(0.2);
    for (let i = 0; i < 40; i++) { r.frame(1 / 30); rolls.push(kitten.rotation.z); }
    expect(Math.max(...rolls) - Math.min(...rolls), 'wriggling').toBeGreaterThan(0.15);
    expect(r.scene.getObjectByName('job-hearts')).toBeTruthy();
    r.frames(150);
    const kept = r.job.keep();
    r.job.dispose();
    for (let i = 0; i < 600; i++) kept.update(0.1, r.session.cat.position, r.camera);
    expect(mother.parent).toBe(r.scene);
    expect(kitten.parent).toBe(r.scene);
    expect(mother.visible && kitten.visible).toBe(true);
    expect(dist(mother, kitten), 'curled round it').toBeLessThan(0.7);
    kept.dispose();
  });

  it('under reduced motion they are a calm still pose', () => {
    const r = finish(byId('woods-kitten'), { reducedMotion: true });
    r.frames(10);
    const [mother, kitten] = cats(r.scene, 'Mother cat', 'Kitten');
    const was = [mother.position.x, mother.rotation.y, mother.userData.parts.head.rotation.x, kitten.rotation.z];
    r.frames(40);
    expect([mother.position.x, mother.rotation.y, mother.userData.parts.head.rotation.x, kitten.rotation.z]).toEqual(was);
    expect(dist(mother, kitten)).toBeLessThan(0.7);
  });

  it('the camera holds on them for a few seconds, and any key gives it back', () => {
    for (const press of [false, true]) {
      const r = finish(byId('woods-kitten'), { extra: { skipGlimpse: false, saved: null } });
      const camera = r.camera;
      const kitten = () => r.scene.children.find((o) => o.name === 'Kitten').position;
      const shot = () => { r.job.afterCamera(0.1); return Math.hypot(camera.position.x - kitten().x, camera.position.z - kitten().z); };
      for (let i = 0; i < 25; i++) { r.frame(); shot(); }
      expect(r.session.glimpseHold).toBe(true);
      expect(shot()).toBeLessThan(3.5);
      if (press) { dom.press('KeyW'); r.frame(); r.job.afterCamera(0.1); expect(r.session.glimpseHold).toBe(false); } else {
        for (let i = 0; i < 60; i++) { r.frame(); r.job.afterCamera(0.1); }
        expect(r.session.glimpseHold).toBe(false);
      }
      r.job.dispose();
    }
  });
});

describe('the shot is not taken from behind a wall', () => {
  it('with rock where the camera would stand, it stands on another side; job things are no wall', () => {
    const at = { x: 0, y: 0, z: 0 }, session = { cat: { position: { x: 0, y: 0, z: 1 } } };
    const scene = new THREE.Scene(), ctx = { scene, session, camera: new THREE.PerspectiveCamera() };
    scene.add(new THREE.Group());
    const usual = shotView(ctx, at);
    const rock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4, 1.2), new THREE.MeshBasicMaterial());
    rock.position.set(usual.x * 1.6, 0, usual.z * 1.6);
    scene.add(rock);
    scene.updateMatrixWorld();
    const moved = shotView(ctx, at);
    expect(Math.hypot(moved.x - usual.x, moved.z - usual.z)).toBeGreaterThan(0.5);
    rock.userData.noMerge = true;
    expect(shotView(ctx, at)).toEqual(usual);
  });
});

describe('the Pines egg', () => {
  it('the duck settles on the egg, it hatches, and the duckling follows her', () => {
    const r = finish(byId('pines-egg'));
    r.frames(150);
    const kept = r.job.keep();
    r.job.dispose();
    for (let i = 0; i < 100; i++) kept.update(0.1, r.session.cat.position, r.camera);
    const duckling = r.scene.getObjectByName('job-duckling'), mum = r.scene.getObjectByName('critter-duck');
    expect(duckling?.visible).toBe(true);
    const spots = [];
    for (let i = 0; i < 200; i++) {
      kept.update(0.1, r.session.cat.position, r.camera);
      if (i % 50 === 49) { expect(Math.hypot(duckling.position.x - mum.position.x, duckling.position.z - mum.position.z)).toBeLessThan(1.2); spots.push(duckling.position.x); }
    }
    expect(Math.max(...spots) - Math.min(...spots), 'it walks about after her').toBeGreaterThan(0.05);
    kept.dispose();
  });
});

describe('a walk with a job set', () => {
  it('the characters outlive the finished job and go with the walk', () => {
    const scene = new THREE.Scene();
    const recipe = byId('docks-kitten');
    const session = { cat: { position: new THREE.Vector3(0, 0, 0) }, areaData: null };
    let job = null;
    const set = createJobSet({ session, scene, audio: null }, [recipe], () => {
      let over = false;
      const kept = { update: vi.fn(), dispose: vi.fn() };
      job = { recipe, kept, get active() { return !over; }, get done() { return over; }, get over() { return over; }, update() { over = true; }, keep: () => kept, dispose: vi.fn() };
      return job;
    }, { id: recipe.id });
    set.update(0.1, 0, session.cat.position, null, session);
    set.update(0.1, 0.1, session.cat.position, null, session);
    expect(job.dispose).toHaveBeenCalled();
    expect(job.kept.update).toHaveBeenCalled();
    expect(job.kept.dispose).not.toHaveBeenCalled();
    set.dispose();
    expect(job.kept.dispose).toHaveBeenCalled();
  });
});
