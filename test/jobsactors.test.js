import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createCatActor, createPersonActor, createCritterActor } from '../src/jobs/actors.js';
import { createPeopleKit } from '../src/people/index.js';
import { CUE_VOICES } from '../src/jobs/cuesound.js';

const camera = () => { const c = new THREE.PerspectiveCamera(60, 1, 0.1, 200); c.updateMatrixWorld(true); return c; };
const tris = (g) => { let n = 0; g.traverse((o) => { const geo = o.geometry; if (o.isMesh && geo) n += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; }); return n; };
const meshes = (g) => { const l = []; g.traverse((o) => { if (o.isMesh) l.push(o); }); return l; };
const API = ['group', 'voice', 'lookAt', 'walkTo', 'sit', 'call', 'act', 'update', 'dispose'];

function watchDispose(group) {
  const hits = { geo: 0, mat: 0 };
  const seenG = new Set(), seenM = new Set();
  group.traverse((o) => {
    if (o.geometry && !seenG.has(o.geometry)) { seenG.add(o.geometry); o.geometry.addEventListener('dispose', () => hits.geo++); }
    for (const m of o.material ? [].concat(o.material) : []) if (!seenM.has(m)) { seenM.add(m); m.addEventListener('dispose', () => hits.mat++); }
  });
  return { hits, geos: seenG.size, mats: seenM.size };
}

function commonChecks(make) {
  const scene = new THREE.Scene();
  const a = make(scene);
  for (const k of API) expect(a[k], k).toBeDefined();
  expect(CUE_VOICES).toContain(a.voice);
  expect(a.group.userData.noMerge).toBe(true);
  expect(a.group.parent).toBe(scene);
  for (const m of meshes(a.group)) expect(m.castShadow).toBe(false);
  a.lookAt({ x: 3, z: 0 }); a.walkTo({ x: 2, z: 0 }, 2); a.call(); a.act('shoo'); a.sit();
  for (let i = 0; i < 20; i++) a.update(0.05);
  a.walkTo({ x: 1, z: 0 }, 2);
  for (let i = 0; i < 40; i++) a.update(0.05);
  expect(Number.isFinite(a.group.position.x)).toBe(true);
  const w = watchDispose(a.group);
  a.dispose();
  expect(a.group.parent).toBe(null);
  expect(w.hits.geo).toBe(w.geos);
  a.dispose(); // twice is fine
  a.update(0.1);
  return a;
}

describe('createCatActor', () => {
  it('builds, acts, casts no shadow, disposes', () => {
    const a = commonChecks((scene) => createCatActor({ scene }, { breed: 'tabby', scale: 0.6, at: { x: 1, z: 2 }, yaw: 1, name: 'Mama' }));
    expect(a.group.position.x).toBeCloseTo(1);
  });
  it('walks toward its target at its speed and faces it', () => {
    const a = createCatActor({}, { at: { x: 0, z: 0 } });
    a.walkTo({ x: 4, z: 0 }, 2);
    for (let i = 0; i < 10; i++) a.update(0.1);
    expect(a.group.position.x).toBeCloseTo(2, 5);
    for (let i = 0; i < 15; i++) a.update(0.1);
    expect(a.group.position.x).toBe(4);
    expect(wrapNear(a.group.rotation.y, Math.atan2(4, 0) + Math.PI)).toBe(true);
    a.dispose();
  });
  it("'shoo' steps forward gently and ends", () => {
    const a = createCatActor({}, { at: { x: 0, z: 0 }, yaw: 0 });
    a.act('shoo');
    for (let i = 0; i < 30; i++) a.update(0.05);
    expect(a.group.position.z).toBeLessThan(0);
    expect(a.group.position.z).toBeGreaterThan(-0.5);
    a.dispose();
  });
  it('lookAt turns the head (aimHead)', () => {
    const a = createCatActor({}, { at: { x: 0, z: 0 }, yaw: 0 });
    a.update(0.05);
    const h0 = a.group.userData.parts.head.rotation.y;
    a.lookAt({ x: -3, y: 0.4, z: -2 });
    for (let i = 0; i < 20; i++) a.update(0.05);
    expect(a.group.userData.parts.head.rotation.y).not.toBe(h0);
    a.dispose();
  });
  it('triangle count', () => { const a = createCatActor({}, {}); console.log('cat actor triangles', tris(a.group)); a.dispose(); });
});
describe('faceTo turns the whole body', () => {
  it('cat, critter: a turn to yaw pi lands the group on it (reduced motion snaps, else eased)', () => {
    for (const make of [createCatActor, (c, o) => createCritterActor(c, { ...o, type: 'mouse' })]) {
      const snap = make({ reducedMotion: true }, { at: { x: 0, z: 0 } });
      snap.faceTo({ x: 0, z: 5 }); // watcher yaw pi: the model faces -z, so facing +z is rotation 2pi = 0
      snap.faceTo({ x: 0, z: -5 });
      expect(Math.abs(Math.sin(snap.group.rotation.y / 2))).toBeLessThan(0.01);
      snap.dispose();
      const eased = make({}, { at: { x: 0, z: 0 } });
      eased.faceTo({ x: 5, z: 0 });
      for (let i = 0; i < 60; i++) eased.update(0.05);
      expect(Math.abs(Math.sin((eased.group.rotation.y - (Math.atan2(5, 0) + Math.PI)) / 2))).toBeLessThan(0.01);
      eased.dispose();
    }
  });
  it('person: faceTo turns the group', () => {
    const crowd = createPeopleKit({ camera: camera() });
    const a = createPersonActor({ people: crowd, reducedMotion: true }, { kind: 'adult' });
    a.faceTo({ x: 4, z: 0 });
    expect(Math.abs(Math.sin((a.group.rotation.y - (Math.PI / 2 + Math.PI)) / 2))).toBeLessThan(0.01);
    a.dispose(); crowd.dispose();
  });
});
const wrapNear = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.01;

describe('createPersonActor', () => {
  for (const kind of ['adult', 'child', 'older']) {
    it(`builds a ${kind}, acts, disposes (kit stays)`, () => {
      const kit = createPeopleKit({ camera: camera() });
      const a = commonChecks((scene) => createPersonActor({ scene, people: kit }, { kind, at: { x: 2, z: 3 }, yaw: 0.5 }));
      expect(kit.people).toHaveLength(0);
      expect(kit.material.userData).toBeDefined();
      kit.dispose();
    });
  }
  it('triangle count', () => {
    const kit = createPeopleKit({ camera: camera() });
    const a = createPersonActor({ people: kit }, { kind: 'adult' });
    console.log('person actor triangles (far/near)', a.person.stats.farTris, a.person.stats.nearTris);
    a.dispose(); kit.dispose();
  });
  it('accepts a kit factory', () => {
    const kit = createPeopleKit({ camera: camera() });
    const a = createPersonActor({ people: () => kit }, { kind: 'adult' });
    expect(kit.people).toHaveLength(1);
    a.dispose(); kit.dispose();
  });
});

describe('createCritterActor', () => {
  for (const type of ['mouse', 'rat', 'seagull', 'squirrel']) {
    it(`builds a ${type}, acts, disposes`, () => {
      commonChecks((scene) => createCritterActor({ scene }, { type, at: { x: 1, z: 1 } }));
    });
  }
  it('triangle count', () => {
    for (const type of ['mouse', 'rat', 'seagull']) { const a = createCritterActor({}, { type }); console.log(`critter ${type} triangles`, tris(a.group)); a.dispose(); }
  });
});

describe('job actor idle animations', () => {
  it('two persons started at different positions have different idle gaze phases', () => {
    const kit = createPeopleKit({ camera: camera() });
    const a1 = createPersonActor({ people: kit }, { kind: 'adult', at: { x: 0, z: 0 } });
    const a2 = createPersonActor({ people: kit }, { kind: 'adult', at: { x: 10, z: 20 } });
    // run both for extended duration in stand mode to let gaze idle through cycles
    for (let i = 0; i < 100; i++) { a1.update(0.1); a2.update(0.1); }
    // in stand mode, idle gaze should cycle through directions
    // even if eye rotation is small, the chest/neck rotation should be different at the same time
    const chest1Y = a1.person.bones.chest.rotation.y;
    const chest2Y = a2.person.bones.chest.rotation.y;
    // different phases should result in different head/chest angles
    expect(Math.abs(chest1Y - chest2Y)).toBeGreaterThan(0.01);
    a1.dispose(); a2.dispose(); kit.dispose();
  });
  it('idle gaze does not happen in walk, kneel, wave, juggle or shoo modes', () => {
    const kit = createPeopleKit({ camera: camera() });
    const checkMode = (mode) => {
      const a = createPersonActor({ people: kit }, { kind: 'adult', at: { x: 0, z: 0 } });
      let maxEyeY = 0;
      // run for a longer duration to let gaze ease toward target
      for (let i = 0; i < 80; i++) {
        // keep the mode active throughout the test
        if (mode === 'walk') {
          if (i === 0) a.walkTo({ x: 10, z: 0 }, 2);
        } else if (mode === 'kneel') {
          if (i === 0) a.sit();
        } else if (mode === 'wave') {
          if (i % 25 === 0) a.call(); // renew periodically to keep callT > 0
        } else if (mode === 'juggle') {
          if (i === 0) a.act('juggle');
        } else if (mode === 'shoo') {
          if (i % 25 === 0) a.act('shoo'); // renew periodically to keep shooT > 0
        }
        a.update(0.05);
        maxEyeY = Math.max(maxEyeY, Math.abs(a.person.bones.eyeL.rotation.y));
      }
      a.dispose();
      return maxEyeY;
    };
    // in stand mode, idle gaze should move eyes
    const standMaxEyeY = checkMode('stand');
    expect(standMaxEyeY).toBeGreaterThan(0.001);
    // in other modes, eyes should stay still (at rest)
    for (const mode of ['walk', 'kneel', 'wave', 'juggle', 'shoo']) {
      const maxEyeY = checkMode(mode);
      expect(maxEyeY, `${mode} should not have idle gaze`).toBeLessThan(0.001);
    }
    kit.dispose();
  });
  it('idle gaze stops under reduced motion', () => {
    const kit = createPeopleKit({ camera: camera() });
    const a = createPersonActor({ people: kit, reducedMotion: true }, { kind: 'adult', at: { x: 0, z: 0 } });
    // run in stand mode
    for (let i = 0; i < 50; i++) a.update(0.05);
    // eyes should not move (reduced motion disables idle gaze)
    const eyeY = a.person.bones.eyeL.rotation.y;
    expect(Math.abs(eyeY)).toBeLessThan(0.01);
    a.dispose(); kit.dispose();
  });
});

describe('reduced motion (place jobs Task 19)', () => {
  const lift = (reducedMotion, act) => {
    const a = createCritterActor({ reducedMotion }, { type: 'mouse', at: { x: 0, z: 0 } });
    let max = 0;
    if (act) a.act(act);
    a.walkTo({ x: 5, z: 0 }, 1.5);
    for (let i = 0; i < 20; i++) { a.update(0.02); max = Math.max(max, a.group.userData.lift ?? 0); }
    a.dispose();
    return max;
  };
  it('a critter\'s bob, hop and call lift are gated', () => {
    expect(lift(false, 'hop')).toBeGreaterThan(0);
    expect(lift(true, 'hop')).toBe(0);
    expect(lift(true, 'call')).toBe(0);
  });
  it('a cat\'s shoo is an arch without the step forward', () => {
    const run = (reducedMotion) => {
      const a = createCatActor({ reducedMotion }, { at: { x: 0, z: 0 } });
      a.act('shoo'); for (let i = 0; i < 40; i++) a.update(0.02);
      const d = Math.hypot(a.group.position.x, a.group.position.z);
      a.dispose();
      return d;
    };
    expect(run(false)).toBeGreaterThan(0.1);
    expect(run(true)).toBe(0);
  });
});
