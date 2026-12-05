import './helpers/jobtools.js';
// The five steps that still failed the blind test after round 2 (docs/jobs-blindtest.md): park-feathers 2 and 3, house-robin 1 and 3, house-cheese 1. Each now shows, with no word, what is
// wanted: a great feather over each spot with little ones drifting to it; the bird drawn big and side on, motes up the stair to it; a thought over the bird (a window, an arrow down) and one
// over Mochi (the cheese, an arrow down). Read from the live job's scene; everything is put away with the step.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';

stubCanvasDocument();
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
await loadPlace('park');
await loadPlace('house');
const { startJob } = await import('../src/jobs/live.js');
const PD = await import('../src/jobs/places/parkdata.js');
const { ROBIN_BIG } = await import('../src/jobs/places/houseacts.js');

const job = (place, id) => RECIPES_BY_PLACE[place].find((r) => r.id === id);
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());

// the job at step i (earlier steps credited, as a partner's would be); she stands out of every step's way (from) unless the test moves her
function at(recipe, i, from = { x: 0, z: 2.4 }) {
  const r = makeRig((c) => { c.session.kittenEnc = null; return startJob(c); }, { dom, recipe, scene, ground: { y: () => 0 } }); // (no Mochi on this walk: her stand-in)
  r.at(from.x, 0, from.z);
  r.frame();
  for (let k = 0; k < i; k++) r.job.credit({ job: recipe.id, step: k });
  r.frames(3);
  return r;
}
const named = (n) => scene.children.filter((o) => o.name === n && o.visible);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('park-feathers: a feather is wanted there', () => {
  const R = job('park', 'park-feathers');
  it('step 2: a great feather in the air over each of the two spots, little ones drifting to them from the girl', () => {
    const r = at(R, 1);
    const big = named('park-plume');
    expect(big).toHaveLength(2);
    PD.FEATHERS.forEach((p, n) => { expect(flat(big[n].position, p)).toBeLessThan(0.1); expect(big[n].position.y).toBeGreaterThan(1.2); expect(big[n].scale.x).toBeGreaterThan(4); });
    const drift = named('park-plume-drift');
    expect(drift.length).toBeGreaterThanOrEqual(10);
    expect(drift.some((m) => flat(m.position, PD.GIRL) < 4), 'some are just leaving the girl').toBe(true);
    expect(drift.some((m) => PD.FEATHERS.some((p) => flat(m.position, p) < 4)), 'some are just arriving').toBe(true);
    const before = drift[0].position.clone();
    r.frames(5);
    expect(drift[0].position.distanceTo(before)).toBeGreaterThan(0.1);
    r.job.credit({ job: R.id, step: 1 });
    r.frames(2);
    expect(named('park-plume'), 'the next step has its own one').toHaveLength(1);
  });
  it('step 3: a great feather over the fountain rim, the little ones coming from where she is', () => {
    const r = at(R, 2);
    r.at(PD.FEATHER_B.x, 0, PD.FEATHER_B.z);
    r.frames(3);
    const [big] = named('park-plume');
    expect(flat(big.position, PD.RIM)).toBeLessThan(0.1);
    expect(big.position.y).toBeGreaterThan(PD.RIM.y + 1);
    expect(named('park-plume-drift').some((m) => flat(m.position, PD.FEATHER_B) < 3)).toBe(true);
    r.job.dispose();
    expect(named('park-plume')).toEqual([]);
    expect(named('park-plume-drift')).toEqual([]);
  });
});

describe('house-robin', () => {
  const R = job('house', 'house-robin');
  const bird = () => scene.getObjectByName('critter-bird');
  it('steps 1 and 2: the bird is drawn big, side on to her and fluttering, with motes up the stair to it', () => {
    const r = at(R, 0);
    expect(bird().scale.x).toBeCloseTo(ROBIN_BIG);
    const eye = r.camera.position, p = bird().position;
    const face = new THREE.Vector3(0, 0, -1).applyQuaternion(bird().children[0].getWorldQuaternion(new THREE.Quaternion()));
    const toEye = new THREE.Vector3(eye.x - p.x, 0, eye.z - p.z).normalize();
    expect(Math.abs(face.dot(toEye)), 'side on, not head on').toBeLessThan(0.2);
    let high = 0;
    for (let i = 0; i < 15; i++) { r.frame(); high = Math.max(high, bird().position.y); }
    expect(high).toBeGreaterThan(0.2);
    expect(named('job-wisp').length).toBeGreaterThan(0);
    const [sign] = named('job-thought-bird');
    expect(flat(sign.position, bird().position)).toBeLessThan(0.1);
    expect(sign.position.y).toBeGreaterThan(bird().position.y + 0.5);
    r.job.credit({ job: R.id, step: 0 });
    r.frames(2);
    expect(bird().scale.x).toBeCloseTo(ROBIN_BIG);
    const there = new THREE.Vector3(0, 0, -1).applyQuaternion(bird().children[0].getWorldQuaternion(new THREE.Quaternion()));
    expect(Math.abs(there.dot(toEye)), 'still side on when it looks down at her').toBeLessThan(0.3);
    r.job.credit({ job: R.id, step: 1 });
    r.frames(2);
    expect(bird().scale.x, 'its own size once it comes down to her').toBeCloseTo(1);
    expect(named('job-thought-bird')).toEqual([]);
  });
  it('step 3: a thought over the bird, facing her; gone with the step', () => {
    const r = at(R, 2);
    const [wish] = named('job-thought-window');
    expect(flat(wish.position, bird().position)).toBeLessThan(0.1);
    expect(wish.position.y).toBeGreaterThan(bird().position.y + 0.8);
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(wish.quaternion);
    expect(front.dot(r.camera.position.clone().sub(wish.position).normalize())).toBeGreaterThan(0.9);
    r.job.credit({ job: R.id, step: 2 });
    r.frames(2);
    expect(named('job-thought-window')).toEqual([]);
  });
});

describe('house-cheese step 1', () => {
  const R = job('house', 'house-cheese');
  it('Mochi calls her over, with the cheese and an arrow down in a thought over her head', () => {
    const r = at(R, 0, { x: 8.5, z: 0.4 });
    const mochi = R.cast.find((a) => a.who === 'mochi').at;
    const [thought] = named('job-thought-cheese');
    expect(flat(thought.position, mochi)).toBeLessThan(0.3);
    expect(thought.position.y).toBeGreaterThan(0.9);
    r.job.credit({ job: R.id, step: 0 });
    r.frames(2);
    expect(named('job-thought-cheese')).toEqual([]);
  });
});
