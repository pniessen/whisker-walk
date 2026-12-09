import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setJumpPose } from '../src/cat/animator.js';
import { poseJump, AIR, LAND, at } from '../src/cat/jumppose.js';
import { jumpProgress, loadJumpPoses } from '../src/game/jumpclock.js';
import { BASE_POUNCE_HOP, hopOffset, BASE_POUNCE_ARC } from '../src/player.js';
import { PRESETS, DRESSED, triangles, fingerprintCat } from './helpers/catfingerprint.js';

// Cat jump round 1 (docs/superpowers/specs/2026-12-07-cat-jump-design.md): the pounce's air and its
// landing as a sequence of poses (cat/jumppose.js), driven by her own cat's jump clock (game/jumpclock.js).

beforeAll(async () => { await loadJumpPoses(); setJumpPose(poseJump); });
afterAll(() => setJumpPose(null));

const lowest = (obj) => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj).min.y; };
const posed = (breed, state, u, acc) => {
  const cat = buildCat(breed, acc);
  animateCat(cat, state, 1.3, 0, false, 1, u);
  return cat;
};

describe('the jump curves', () => {
  it('ease through every key and never leave the span between two keys', () => {
    for (const K of [AIR, LAND]) {
      for (const [name, keys] of Object.entries(K)) {
        if (!Array.isArray(keys)) continue;
        for (const [x, y] of keys) expect(at(keys, x), name).toBeCloseTo(y, 12);
        for (let i = 0; i + 1 < keys.length; i++) {
          const lo = Math.min(keys[i][1], keys[i + 1][1]), hi = Math.max(keys[i][1], keys[i + 1][1]);
          for (let s = 0; s <= 1; s += 0.1) {
            const v = at(keys, keys[i][0] + s * (keys[i + 1][0] - keys[i][0]));
            expect(v, name).toBeGreaterThanOrEqual(lo - 1e-12);
            expect(v, name).toBeLessThanOrEqual(hi + 1e-12);
          }
        }
      }
    }
  });
  it('never shortens a leg in the air (a shortened leg would read as a crouch and drop the body)', () => {
    for (let u = 0; u <= 1; u += 0.01) expect(at(AIR.hindLen, u)).toBeGreaterThanOrEqual(1);
  });
});

describe('the pounce in the air', () => {
  it('takes off nose-up with the hind legs back and straight and the forelegs folded; comes down nose-down, forelegs reaching, hind legs tucked', () => {
    const off = posed('tabby', 'pounce', 0.05).userData.parts;
    const down = posed('tabby', 'pounce', 0.9).userData.parts;
    expect(off.body.rotation.x).toBeGreaterThan(0.2);
    expect(down.body.rotation.x).toBeLessThan(-0.1);
    expect(off.legs[2].rotation.x).toBeLessThan(-0.6); // hind back
    expect(down.legs[2].rotation.x).toBeGreaterThan(0.1); // hind forward under the belly
    expect(off.legs[0].userData.stride.w).toBeGreaterThan(0.8); // forelegs folded
    expect(down.legs[0].userData.stride.w).toBe(0); // forelegs straight for the ground
    expect(down.legs[2].userData.stride.w).toBeGreaterThan(0.7); // hind legs folded
    expect(down.tail.rotation.x).toBeLessThan(off.tail.rotation.x); // the tail lifts as the nose goes down
  });
  it('keeps every paw out of the ground on the unskilled arc, dressed and bare, every preset', () => {
    for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) {
      for (let u = 0.03; u < 0.98; u += 0.05) {
        const lift = hopOffset(u * BASE_POUNCE_ARC.time, BASE_POUNCE_ARC);
        expect(lowest(posed(breed, 'pounce', u, acc)) + lift, `${breed} u ${u.toFixed(2)}`).toBeGreaterThanOrEqual(-0.01);
      }
    }
    expect(BASE_POUNCE_HOP).toBeGreaterThan(0.3);
  });
  it('with no clock holds the reach, the body where the old pounce held it (catpose.test.js)', () => {
    for (const breed of PRESETS) {
      const cat = buildCat(breed);
      animateCat(cat, 'pounce', 1.3, 0, false);
      expect(Math.abs(cat.userData.parts.body.position.y - (cat.userData.base.bodyY + 0.02))).toBeLessThanOrEqual(0.02);
      expect(lowest(cat)).toBeGreaterThanOrEqual(-0.01);
    }
  });
});

describe('the landing', () => {
  it('dips the chest first, then settles back toward standing', () => {
    const base = buildCat('tabby').userData.base;
    const early = posed('tabby', 'land', 0.25).userData.parts, late = posed('tabby', 'land', 1).userData.parts;
    expect(early.body.rotation.x).toBeLessThan(-0.05);
    expect(early.body.position.y).toBeLessThan(base.bodyY - 0.03);
    expect(Math.abs(late.body.rotation.x)).toBeLessThan(0.01);
    expect(Math.abs(late.body.position.y - base.bodyY)).toBeLessThanOrEqual(0.015);
    expect(early.legs[2].userData.stride.w).toBeGreaterThan(early.legs[0].userData.stride.w); // hind legs still folding in
  });
  it('stands on the ground, never in it, all the way through', () => {
    for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) {
      for (let v = 0; v <= 1; v += 0.1) expect(lowest(posed(breed, 'land', v, acc)), `${breed} v ${v.toFixed(1)}`).toBeGreaterThanOrEqual(-0.01);
    }
  });
});

describe('a jump leaves nothing behind', () => {
  it('standing after a jump is standing as built (hips, bends, legs, tail)', () => {
    for (const breed of ['tabby', 'digit']) {
      const fresh = buildCat(breed, DRESSED);
      animateCat(fresh, 'follow', 2, 0, false);
      const cat = buildCat(breed, DRESSED);
      for (let u = 0; u <= 1; u += 0.1) animateCat(cat, 'pounce', 1.3 + u, 0, false, 1, u);
      for (let v = 0; v <= 1; v += 0.25) animateCat(cat, 'land', 1.7 + v, 0, false, 1, v);
      animateCat(cat, 'follow', 2, 0, false);
      expect(fingerprintCat(cat)).toEqual(fingerprintCat(fresh));
    }
  });
  it('adds no triangles', () => {
    const cat = buildCat('tabby', DRESSED), n = triangles(cat);
    animateCat(cat, 'pounce', 1.3, 0, false, 1, 0.5);
    expect(triangles(cat)).toBe(n);
  });
  it("leaves Hagrid's pounce and landing as they were", () => {
    for (const state of ['pounce', 'land']) {
      const a = buildCat('hagrid'), b = buildCat('hagrid');
      animateCat(a, state, 1.3, 0, false, 1, 0.5);
      setJumpPose(null);
      animateCat(b, state, 1.3, 0, false, 1, 0.5);
      setJumpPose(poseJump);
      expect(fingerprintCat(a)).toEqual(fingerprintCat(b));
    }
  });
});

describe('the jump clock (game/jumpclock.js)', () => {
  it('runs a pounce from 0 to 1 over its window, then the landing beat, and says nothing outside a jump', () => {
    const cat = new THREE.Group(), dt = 1 / 60;
    const s = { pounceTime: 0.3 - dt, climbT: 0, landTime: 0, traversal: null };
    expect(jumpProgress(cat, s, 'follow', dt)).toBeUndefined();
    const us = [];
    while (s.pounceTime > 0) { us.push(jumpProgress(cat, s, 'pounce', dt)); s.pounceTime -= dt; }
    expect(us[0]).toBe(0);
    for (let i = 1; i < us.length; i++) expect(us[i]).toBeGreaterThan(us[i - 1]);
    expect(us[us.length - 1]).toBeLessThan(1);
    expect(us[us.length - 1]).toBeGreaterThan(0.9);
    s.landTime = 0.12 - dt;
    expect(jumpProgress(cat, s, 'land', dt)).toBe(0);
    // landing round 1: the landing runs over its whole span (cat/jumppose.js landStep), the beat its first part (catland.test.js)
    expect(jumpProgress(cat, s, 'land', dt)).toBeCloseTo(dt / cat.userData.jumpClock.T, 9);
    expect(cat.userData.jumpClock.T).toBeGreaterThan(0.12);
    expect(jumpProgress(cat, s, 'follow', dt)).toBeUndefined();
  });
  it("takes a perch climb's window and a traversal hop's own progress", () => {
    const cat = new THREE.Group(), dt = 1 / 60;
    expect(jumpProgress(cat, { climbT: 0.5 - dt }, 'pounce', dt)).toBe(0);
    expect(jumpProgress(cat, { climbT: 0.5 - 2 * dt }, 'pounce', dt)).toBeCloseTo(dt / 0.5, 9);
    const hop = { traversal: { pose: 'pounce', progress: 0.37 } };
    expect(jumpProgress(new THREE.Group(), hop, 'pounce', dt)).toBe(0.37);
    const landing = new THREE.Group();
    hop.traversal.pose = 'land';
    expect(jumpProgress(landing, hop, 'land', dt)).toBe(0);
    expect(jumpProgress(landing, hop, 'land', dt)).toBeCloseTo(dt / landing.userData.jumpClock.T, 9); // its span (landing round 1)
  });
});
