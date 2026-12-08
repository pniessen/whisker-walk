import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { GAIT, trotShare, gaitBob } from '../src/cat/gait.js';

// The walk and the trot (cat walk and trot, round 1, src/cat/gait.js): the
// footfalls go from a walk's lateral sequence to a trot's diagonal pairs, the
// stride's phase runs on a clock (no spinning legs as she speeds up or slows
// down), the back stays level walking and bounces trotting, the paws track in
// and the legs settle when she stops. Look only: walkGait's stride (how far
// and how fast a paw goes) and everything a bump reads are as before.

const freqOf = (speed) => 4.5 + speed * 1.4; // walkGait
const ampOf = (speed) => Math.min(0.6, 0.25 + speed * 0.09); // walkGait
const GAIT_PHASE = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5]; // walkGait's FL FR BL BR
const FPS = 1 / 60;
const make = (breed = 'tabby') => buildCat(breed);
const legX = (cat) => cat.userData.parts.legs.map((l) => l.rotation.x);

// touchdowns over one stride, stepped at 60 fps: a leg lands when its swing turns from forward to back
function touchdowns(cat, speed, t0 = 10) {
  const n = Math.round((2 * Math.PI) / freqOf(speed) / FPS) * 2;
  const out = [];
  let prev = null, prev2 = null;
  for (let k = 0; k < n; k++) {
    animateCat(cat, 'follow', t0 + k * FPS, speed, false);
    const x = legX(cat);
    if (prev2) x.forEach((v, i) => { if (prev[i] >= prev2[i] && v < prev[i]) out.push({ k, leg: i }); });
    prev2 = prev; prev = x;
  }
  return out;
}

describe('the walk and the trot', () => {
  it('blends walk to trot between trotFrom and trotTo, and the bob with it', () => {
    expect(trotShare(1.4)).toBe(0);
    expect(trotShare(GAIT.trotFrom)).toBe(0);
    expect(trotShare(GAIT.trotTo)).toBe(1);
    expect(trotShare(3.5)).toBe(1);
    expect(trotShare((GAIT.trotFrom + GAIT.trotTo) / 2)).toBeCloseTo(0.5, 12);
    expect(gaitBob(0, 0)).toBeCloseTo(GAIT.walkBob, 12); // walking: highest as the front legs pass under the shoulders
    expect(gaitBob(Math.PI / 2, 0)).toBeCloseTo(0, 12);
    expect(gaitBob(0, 1)).toBeCloseTo(0, 12); // trotting: lowest as a diagonal pair takes her weight
    expect(gaitBob(Math.PI / 2, 1)).toBeCloseTo(GAIT.trotBob, 12);
  });

  it("at a stray's walk the legs are walkGait's own swing, in a lateral sequence: LH, LF, RH, RF", () => {
    const cat = make();
    const speed = 1.4, t = 7.3;
    animateCat(cat, 'follow', t, speed, false);
    legX(cat).forEach((x, i) => expect(x).toBeCloseTo(Math.sin(t * freqOf(speed) + GAIT_PHASE[i]) * ampOf(speed), 12));
    const order = touchdowns(make(), speed).map((d) => ['FL', 'FR', 'BL', 'BR'][d.leg]).join(' ');
    // a rotation of BL FL BR FR
    expect(`${order} ${order}`).toContain('BL FL BR FR');
  });

  it('at her pace the legs move in diagonal pairs (FL with BR, FR with BL)', () => {
    for (const breed of ['tabby', 'digit', 'persian']) {
      const cat = make(breed);
      for (const t of [3.1, 3.2, 3.37, 8]) {
        animateCat(cat, 'follow', t, 3.5, false);
        const [fl, fr, bl, br] = legX(cat);
        expect(br, breed).toBeCloseTo(fl, 12);
        expect(bl, breed).toBeCloseTo(fr, 12);
        expect(fr, breed).toBeCloseTo(-fl, 12);
      }
    }
  });

  it("the stride is walkGait's: the same reach and the same cadence at every steady speed", () => {
    for (const speed of [0.75, 1.4, 2.2, 3.5, 5.4]) {
      const cat = make();
      const period = (2 * Math.PI) / freqOf(speed);
      let most = 0;
      for (let k = 0; k <= 240; k++) {
        animateCat(cat, 'follow', 20 + (k * period) / 240, speed, false);
        most = Math.max(most, ...legX(cat).map(Math.abs));
      }
      expect(most, `speed ${speed}`).toBeCloseTo(ampOf(speed), 3);
      // one stride later, the same pose
      const a = make(), b = make();
      animateCat(a, 'follow', 30, speed, false);
      animateCat(b, 'follow', 30 + period, speed, false);
      legX(a).forEach((x, i) => expect(legX(b)[i]).toBeCloseTo(x, 9));
    }
  });

  it('speeding up and slowing down ten minutes into a walk, no leg jumps (the old clock spun them ~1 rad a frame)', () => {
    for (const [from, to] of [[0, 3.5], [3.5, 0], [1.4, 3.5], [3.5, 1.4]]) {
      const cat = make();
      let s = from, t = 600, worst = 0;
      animateCat(cat, 'follow', t, s, false);
      for (let k = 0; k < 60; k++) {
        const was = legX(cat);
        s += (to - s) * (1 - Math.pow(0.001, FPS)); // player.js eases her speed so
        t += FPS;
        animateCat(cat, 'follow', t, s, false);
        legX(cat).forEach((x, i) => { worst = Math.max(worst, Math.abs(x - was[i])); });
      }
      // a full trot's own swing moves a leg up to amp x freq / 60 = 0.09 rad a frame; the walk-to-trot slide adds a little
      expect(worst, `${from} -> ${to}`).toBeLessThan(0.22);
    }
  });

  it('stopping, the legs settle to standing over GAIT.settle s, then stand exactly as before', () => {
    const cat = make();
    let t = 50;
    animateCat(cat, 'follow', t, 3.5, false);
    const last = legX(cat);
    expect(last.some((x) => Math.abs(x) > 0.2)).toBe(true);
    t += FPS;
    animateCat(cat, 'follow', t, 0, false);
    legX(cat).forEach((x, i) => {
      expect(Math.abs(x)).toBeLessThanOrEqual(Math.abs(last[i]) + 1e-12);
      expect(Math.abs(x - last[i])).toBeLessThan(0.1);
    });
    animateCat(cat, 'follow', 50 + GAIT.settle + 1e-6, 0, false);
    for (const leg of cat.userData.parts.legs) { expect(leg.rotation.x).toBe(0); expect(leg.rotation.z).toBe(0); }
    // a cat that never walked stands as it always did
    const still = make();
    animateCat(still, 'follow', 50, 0, false);
    for (const leg of still.userData.parts.legs) { expect(leg.rotation.x).toBe(0); expect(leg.rotation.z).toBe(0); }
  });

  it('walking, the paws track in under her: every leg leans toward the midline', () => {
    const cat = make();
    animateCat(cat, 'follow', 4, 1.4, false);
    cat.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    cat.userData.parts.legs.forEach((leg, i) => {
      leg.userData.paw.getWorldPosition(p);
      expect(Math.abs(p.x), `leg ${i}`).toBeLessThan(Math.abs(leg.position.x));
      expect(Math.sign(leg.rotation.z)).toBe(leg.position.x < 0 ? 1 : -1);
    });
  });

  it('the back stays nearly level walking and bounces trotting', () => {
    for (const [speed, lo, hi] of [[1.4, 0, GAIT.walkBob], [3.5, 0, GAIT.trotBob]]) {
      const cat = make();
      const y0 = cat.userData.base.bodyY;
      let a = Infinity, b = -Infinity;
      for (let k = 0; k < 120; k++) {
        animateCat(cat, 'follow', 5 + k * FPS, speed, false);
        a = Math.min(a, cat.userData.parts.body.position.y - y0);
        b = Math.max(b, cat.userData.parts.body.position.y - y0);
      }
      expect(a).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(b).toBeLessThanOrEqual(hi + 1e-9);
      expect(b - a).toBeGreaterThan(hi * 0.9);
    }
  });

  it('nothing a bump, a carried thing or a person reads moves: the body keeps its x, z, turn and roll, the head its place', () => {
    for (const breed of ['tabby', 'digit', 'mainecoon']) {
      for (const speed of [0.75, 1.4, 2.3, 3.5, 5.4]) {
        const cat = make(breed);
        const { body, head } = cat.userData.parts;
        const [hx, hy, hz] = cat.userData.base.headPos;
        for (let k = 0; k < 30; k++) {
          const t = 12 + k * FPS;
          animateCat(cat, 'follow', t, speed, false);
          expect(body.position.x).toBe(0);
          expect(body.position.z).toBe(0);
          expect(body.rotation.x).toBe(0);
          expect(body.rotation.y).toBe(0);
          expect(body.rotation.z).toBe(Math.sin(t * freqOf(speed) * 0.5) * 0.03); // today's roll, exactly
          expect(head.position.toArray()).toEqual([hx, hy, hz]);
          expect(head.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
        }
      }
    }
  });

  it('Hagrid, the stalk and the wade keep their own legs', () => {
    const cases = [['hagrid', 'follow', 3.5], ['tabby', 'wade', 1], ['digit', 'stalk', 1.5]];
    for (const [breed, state, speed] of cases) {
      const a = make(breed);
      for (let k = 0; k < 20; k++) {
        animateCat(a, state, 1.1 + k * FPS, speed, false);
        for (const leg of a.userData.parts.legs) expect(leg.rotation.z).toBe(0);
      }
      expect(a.userData.gaitClock).toBeUndefined();
    }
  });

  it('two cats with the same walk pose alike', () => {
    const a = make(), b = make();
    for (let k = 0; k < 90; k++) {
      const s = 1 + k * 0.03;
      animateCat(a, 'follow', 9 + k * FPS, s, false);
      animateCat(b, 'follow', 9 + k * FPS, s, false);
    }
    expect(legX(b)).toEqual(legX(a));
    expect(b.userData.parts.body.position.y).toBe(a.userData.parts.body.position.y);
  });
});
