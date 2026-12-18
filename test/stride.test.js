import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { STRIDE, strideLift, applyStride, setCrowdStride } from '../src/cat/stride.js';
import { strideFor } from '../src/cat/gait.js';
import { readSource } from './helpers/readsrc.js';

// Bending legs (cat realism round 4, src/cat/stride.js): a walking leg bends at
// the elbow and wrist, or the knee and hock, while it swings forward, and is
// the standing leg again in stance and at rest.

const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
const make = (breed, opts = {}, acc = {}) => {
  const cat = buildCat(breed, { ...BARE, ...acc }, opts);
  cat.scale.setScalar(1);
  return cat;
};
const pose = (cat, state, t = 1.3, speed = 0) => {
  animateCat(cat, state, t, speed, false);
  cat.updateMatrixWorld(true);
  return cat;
};
const box = (obj) => new THREE.Box3().setFromObject(obj, true);
const limbArray = (leg) => Array.from(leg.children[0].geometry.attributes.position.array);
// One stride at speed 1.5, in 16 steps (the planted-paw stride, gait.js strideFor)
const PERIOD = (2 * Math.PI) / strideFor(1.5).freq;
const STEPS = Array.from({ length: 16 }, (_, k) => 1 + (k * PERIOD) / 16);

describe('the stride', () => {
  it('lifts only on the forward swing, most just before the leg passes under the hip, and less in a slow amble', () => {
    expect(strideLift(Math.PI, 0.4)).toBe(0); // swinging back: on the ground
    expect(strideLift(-STRIDE.lead, 0.4)).toBeCloseTo(1, 9);
    expect(strideLift(-STRIDE.lead, 0.2)).toBeCloseTo(0.5, 9);
    for (let p = 0; p < 2 * Math.PI; p += 0.1) expect(strideLift(p, 1)).toBeLessThanOrEqual(1);
  });

  it('a detailed cat bends its legs walking; Hagrid keeps stiff ones', () => {
    for (const breed of ['tabby', 'digit', 'persian']) {
      const cat = make(breed);
      for (const leg of cat.userData.parts.legs) expect(leg.userData.stride, breed).toBeTruthy();
      const bent = new Set();
      for (const t of STEPS) {
        pose(cat, 'follow', t, 1.5);
        cat.userData.parts.legs.forEach((leg, i) => { if (leg.userData.stride.w > 0.5) bent.add(i); });
      }
      expect([...bent].sort(), breed).toEqual([0, 1, 2, 3]);
    }
    for (const leg of make('hagrid').userData.parts.legs) expect(leg.userData.stride).toBeUndefined();
  });

  // Cat look, round 2 (2026-12-06): the crowd bends too, in STRIDE.crowd steps,
  // so its legs are written only a few times a stride; setCrowdStride(false)
  // (the walk's low quality rungs) keeps them straight.
  it('a crowd cat bends in steps, every leg in turn, and stands straight when the crowd bend is off', () => {
    for (const breed of ['tabby', 'digit', 'd2']) {
      const cat = make(breed, { simple: true });
      const ref = pose(make(breed, { simple: true }), 'follow');
      const standing = ref.userData.parts.legs.map(limbArray);
      const seen = new Set(), bent = new Set();
      let changes = 0, last = cat.userData.parts.legs.map(() => 0);
      // count the writes after the first frame: the window may open with a leg already mid-bend (that is no write)
      pose(cat, 'follow', STEPS[0], 1.5);
      last = cat.userData.parts.legs.map((leg) => leg.userData.stride.w);
      for (const t of STEPS) {
        pose(cat, 'follow', t, 1.5);
        cat.userData.parts.legs.forEach((leg, i) => {
          const { w } = leg.userData.stride;
          seen.add(w);
          if (w === 1) bent.add(i);
          if (w !== last[i]) changes++;
          last[i] = w;
          expect(box(leg).min.y, `${breed} t ${t} leg ${i}`).toBeGreaterThanOrEqual(-0.01);
        });
      }
      expect([...seen].sort(), breed).toEqual([0, 0.5, 1]);
      expect([...bent].sort(), breed).toEqual([0, 1, 2, 3]);
      expect(changes, `${breed}: written a few times a stride, not every frame`).toBeLessThanOrEqual(4 * 4);
      setCrowdStride(false);
      try {
        for (const t of STEPS) {
          pose(cat, 'follow', t, 1.5);
          cat.userData.parts.legs.forEach((leg, i) => expect(limbArray(leg), `${breed} off t ${t} leg ${i}`).toEqual(standing[i]));
        }
        const full = pose(make(breed), 'follow', STEPS[3], 1.5);
        expect(full.userData.parts.legs.some((leg) => leg.userData.stride.w > 0), `${breed}: a detailed cat still bends`).toBe(true);
      } finally {
        setCrowdStride(true);
      }
    }
  });

  it('a bent leg lifts its paw off the ground and stays out of it, bare and shod', () => {
    for (const [breed, feet] of [['tabby', null], ['digit', null], ['tabby', 'rainboots'], ['tabby', 'sneakers'], ['tabby', 'socks']]) {
      const cat = make(breed, {}, { feet });
      const still = pose(make(breed, {}, { feet }), 'follow');
      const restSole = still.userData.parts.legs.map((leg) => box(leg.userData.paw).min.y);
      let lifted = 0;
      for (const t of STEPS) {
        pose(cat, 'follow', t, 1.5);
        cat.userData.parts.legs.forEach((leg, i) => {
          expect(box(leg).min.y, `${breed} ${feet} t ${t} leg ${i}`).toBeGreaterThanOrEqual(-0.01);
          if (leg.userData.stride.w > 0.9) lifted = Math.max(lifted, box(leg.userData.paw).min.y - restSole[i]);
        });
      }
      expect(lifted, `${breed} ${feet}`).toBeGreaterThan(0.015);
    }
  });

  it('standing still, folding or stopping puts back the standing leg exactly', () => {
    const cat = make('tabby');
    const ref = make('tabby');
    pose(ref, 'follow');
    const standing = ref.userData.parts.legs.map(limbArray);
    const paws = ref.userData.parts.legs.map((leg) => leg.userData.paw.position.toArray().concat(leg.userData.paw.rotation.x));
    const check = (why) => cat.userData.parts.legs.forEach((leg, i) => {
      expect(leg.userData.stride.w, `${why} ${i}`).toBe(0);
      expect(limbArray(leg), `${why} ${i}`).toEqual(standing[i]);
      expect(leg.userData.paw.position.toArray().concat(leg.userData.paw.rotation.x), `${why} ${i}`).toEqual(paws[i]);
    });
    pose(cat, 'follow', STEPS[3], 1.5);
    pose(cat, 'follow');
    check('stopped');
    pose(cat, 'follow', STEPS[3], 1.5);
    pose(cat, 'nap');
    pose(cat, 'follow');
    check('after a nap');
    pose(cat, 'follow', STEPS[3], 1.5);
    pose(cat, 'stalk', STEPS[3], 1.5); // the crouch fold replaces the bend
    for (const leg of cat.userData.parts.legs) expect(leg.userData.stride.w).toBe(0);
    pose(cat, 'follow');
    check('after a stalk');
  });

  it('a boot or sock rides the bent paw', () => {
    const cat = make('tabby', {}, { feet: 'sneakers' });
    const leg = cat.userData.parts.legs[0];
    const { paw } = leg.userData;
    const hung = leg.children.slice(leg.children.indexOf(paw) + 1);
    const before = hung.map((c) => c.position.clone().sub(paw.position).length());
    applyStride(leg, 1);
    hung.forEach((c, i) => expect(c.position.clone().sub(paw.position).length()).toBeCloseTo(before[i], 9));
    expect(paw.rotation.x).toBeCloseTo(STRIDE.front.pawRotX * STRIDE.shod, 9); // a shoe tips less than a bare paw
    applyStride(leg, 0);
    expect(paw.rotation.x).toBe(0);
  });

  it("napping, a tall boot or sock on a front paw lies along the forearm; a hind one keeps its shape", () => {
    const cat = make('tabby', {}, { feet: 'rainboots' });
    const [front, , hind] = cat.userData.parts.legs;
    expect(front.userData.folds.loaf.lie).toBe(true);
    expect(hind.userData.folds.loaf.lie).toBe(false);
    const built = front.userData.paw.scale.clone();
    expect(built.y).toBeGreaterThan(built.x); // a tall shell
    pose(cat, 'nap');
    expect(front.userData.paw.scale.y).toBeCloseTo(built.x, 9);
    expect(hind.userData.paw.scale.equals(hind.userData.rest.pawScale)).toBe(true);
    pose(cat, 'follow');
    expect(front.userData.paw.scale.equals(built)).toBe(true);
  });

  it('the bounding box holds the bent leg', () => {
    const cat = make('tabby');
    for (const leg of cat.userData.parts.legs) {
      applyStride(leg, 1);
      const geo = leg.children[0].geometry;
      const own = new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
      expect(geo.boundingBox.containsBox(own)).toBe(true);
      const v = new THREE.Vector3(), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) expect(geo.boundingSphere.distanceToPoint(v.fromBufferAttribute(p, i))).toBeLessThanOrEqual(1e-6);
    }
  });

  it('the per-vertex normal loops do not call Math.hypot (it allocates in V8, every frame, every cat)', () => {
    for (const f of ['src/cat/stride.js', 'src/cat/landgive.js', 'src/cat/stretchease.js']) expect(readSource(f), f).not.toContain('Math.hypot(');
  });

  it('a half-way stride leaves every normal unit length, equal to the old hypot formula (to float32 rounding)', () => {
    const leg = make('tabby').userData.parts.legs[0];
    const st = leg.userData.folds.stand, s = leg.userData.stride;
    applyStride(leg, 0.5);
    const N = leg.children[0].geometry.attributes.normal.array;
    for (let i = 0; i < N.length; i += 3) {
      const x = st.nor[i] + (s.nor[i] - st.nor[i]) * 0.5, y = st.nor[i + 1] + (s.nor[i + 1] - st.nor[i + 1]) * 0.5, z = st.nor[i + 2] + (s.nor[i + 2] - st.nor[i + 2]) * 0.5;
      const L = Math.hypot(x, y, z) || 1;
      expect(Math.hypot(N[i], N[i + 1], N[i + 2])).toBeCloseTo(1, 6);
      expect(Math.abs(N[i] - x / L)).toBeLessThan(1e-7);
      expect(Math.abs(N[i + 1] - y / L)).toBeLessThan(1e-7);
      expect(Math.abs(N[i + 2] - z / L)).toBeLessThan(1e-7);
    }
  });
});
