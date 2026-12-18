import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { CREEP } from '../src/cat/stalkcreep.js';
import { aimNotice } from '../src/cat/headaim.js';

// Lifelike cat motion: the stalking creep (cat/stalkcreep.js). Look only.
const DT = 1 / 60;
const run = (breed, state, speed, seconds, { reduced = false, t0 = 100, cat = buildCat(breed) } = {}, each) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) { animateCat(cat, state, t0 + i * DT, speed, reduced); each?.(cat, i); }
  return cat;
};
const legAngles = (cat) => cat.userData.parts.legs.map((l) => l.rotation.x);

describe('the stalking creep', () => {
  it('sets each paw down slowly: the swing is the longer part of the stride, with a hover before it lands', () => {
    expect(CREEP.duty).toBeLessThan(0.5); // stance share: the swing (1 - duty) is longer
    const xs = [];
    run('tabby', 'stalk', 1.5, 4, {}, (cat) => xs.push(cat.userData.parts.legs[0].rotation.x));
    const top = Math.max(...xs), bot = Math.min(...xs), mid = (top + bot) / 2;
    const stance = xs.filter((x, i) => i > 0 && x < xs[i - 1] - 1e-9).length; // frames with the paw on the ground, running back
    expect(stance, 'stance is under half the stride: the swing, hover included, is longer').toBeLessThan(xs.length * 0.5);
    expect(top).toBeGreaterThan(mid); expect(bot).toBeLessThan(mid);
    const hover = xs.filter((x) => x > top - 0.02 * (top - bot)).length; // a pause near the forward limit
    expect(hover).toBeGreaterThan(4);
  });

  it('rolls the shoulders by a bounded amount, less in reduced motion, and keeps the back level', () => {
    for (const reduced of [false, true]) {
      let roll = 0, ymin = Infinity, ymax = -Infinity;
      run('tabby', 'stalk', 1.5, 4, { reduced }, (cat) => { roll = Math.max(roll, Math.abs(cat.userData.parts.body.rotation.z)); const y = cat.userData.parts.body.position.y; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); });
      expect(roll).toBeGreaterThan(0.005);
      expect(roll).toBeLessThanOrEqual(reduced ? CREEP.rollSoft : CREEP.roll);
      expect(ymax - ymin, 'level belly').toBeLessThan(1e-9);
    }
  });

  it('holds the head steady (no bob, no sway) while creeping', () => {
    let lo = Infinity, hi = -Infinity, rz = 0;
    const cat = buildCat('tabby');
    const home = cat.userData.parts.head.position.y;
    run('tabby', 'stalk', 1.5, 4, { cat }, () => { const h = cat.userData.parts.head; lo = Math.min(lo, h.position.y); hi = Math.max(hi, h.position.y); rz = Math.max(rz, Math.abs(h.rotation.z)); });
    expect(hi - lo).toBeLessThan(1e-9);
    expect(rz).toBeLessThan(1e-9);
    expect(hi).toBeLessThan(home - 0.1);
  });

  it('enters and leaves smoothly: a bounded change per frame', () => {
    const cat = buildCat('tabby'), parts = cat.userData.parts;
    const snap = () => [...parts.legs.map((l) => l.rotation.x), parts.body.rotation.z, parts.body.rotation.y, parts.earL.rotation.z, parts.head.rotation.x];
    let prev = null, within = 0, edge = 0, legEdge = 0;
    const seq = [['follow', 1.5, 2], ['stalk', 1.5, 3], ['stalk', 0, 3], ['stalk', 1.5, 2], ['follow', 1.5, 1]];
    let t = 100;
    for (const [state, speed, secs] of seq) for (let i = 0; i < secs * 60; i++, t += DT) {
      animateCat(cat, state, t, speed, false);
      const s = snap();
      if (prev) {
        const d = Math.max(...s.map((v, k) => Math.abs(v - prev.s[k])));
        if (state === 'stalk' && prev.state === 'stalk') within = Math.max(within, d);
        else { edge = Math.max(edge, ...s.slice(4).map((v, k) => Math.abs(v - prev.s[k + 4]))); legEdge = Math.max(legEdge, ...s.slice(0, 4).map((v, k) => Math.abs(v - prev.s[k]))); }
      }
      prev = { s, state };
    }
    expect(within, 'inside the stalk, start and stop included').toBeLessThan(0.05);
    expect(edge, 'the frame the pose changes: roll, rump, ears, head').toBeLessThan(0.2);
    expect(legEdge, 'the frame the pose changes: legs (one swing to the other)').toBeLessThan(0.9);
  });

  it('wiggles the hindquarters when stopped, not in reduced motion, and not while walking', () => {
    const hind = (reduced, speed) => { let m = 0; run('tabby', 'stalk', speed, 2.5, { reduced }, (cat, i) => { if (i > 80) m = Math.max(m, Math.abs(cat.userData.parts.legs[2].rotation.x)); }); return m; };
    expect(hind(false, 0)).toBeGreaterThan(0.05);
    expect(hind(false, 0)).toBeLessThanOrEqual(CREEP.wiggle.swing + 1e-9);
    expect(hind(true, 0)).toBeLessThan(1e-3);
  });

  it('is the same pose on a remote cat (animateCat is the one pose) and Hagrid keeps his own', () => {
    const a = run('tabby', 'stalk', 1.5, 2), b = run('tabby', 'stalk', 1.5, 2);
    expect(legAngles(a)).toEqual(legAngles(b));
    const h = buildCat('hagrid');
    animateCat(h, 'stalk', 5, 1.5, false);
    expect(h.userData.creep).toBeUndefined();
  });

  it('pricks the ears and leaves the stride size where it was', () => {
    const cat = run('tabby', 'stalk', 1.5, 2);
    expect(Math.abs(cat.userData.parts.earL.rotation.z)).toBeLessThan(0.1);
    let m = 0; run('tabby', 'stalk', 1.5, 3, {}, (c) => { for (const l of c.userData.parts.legs) m = Math.max(m, Math.abs(l.rotation.x)); });
    expect(m).toBeLessThanOrEqual(0.6 * 0.3 + 1e-9);
  });

  it('tracks the prey with the head while creeping (headaim.js aimNotice, as the stalk errand sets it)', () => {
    const cat = buildCat('tabby'); cat.position.set(0, 0, 0);
    const target = { x: -3, y: 0, z: -3 };
    let yaw = 0;
    run('tabby', 'stalk', 1.5, 1, { cat }, (c) => { aimNotice(c, target, DT, 1.5, { kind: 'look', pose: 'stalk' }); yaw = c.userData.parts.head.rotation.y; });
    expect(Math.abs(yaw)).toBeGreaterThan(0.2);
  });
});
