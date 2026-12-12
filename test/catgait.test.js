import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { GAIT, trotShare, gaitBob, strideFor } from '../src/cat/gait.js';
import { START_STOP } from '../src/cat/startstop.js';

// The walk and the trot (cat walk and trot, round 1, src/cat/gait.js): the
// footfalls go from a walk's lateral sequence to a trot's diagonal pairs, the
// stride's phase runs on a clock (no spinning legs as she speeds up or slows
// down), the back stays level walking and bounces trotting, the paws track in
// and the legs settle when she stops. Look only: walkGait's stride (how far
// and how fast a paw goes) and everything a bump reads are as before.

const freqOf = (speed) => strideFor(speed).freq; // the planted-paw stride (round 2); walkGait's was 4.5 + speed x 1.4, and its roll still runs on it
const ampOf = (speed) => strideFor(speed).amp;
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

  it('strideFor answers in one reused object, its values those of the planted-paw formula at every speed', () => {
    const first = strideFor(0);
    for (let k = 0; k <= 120; k++) {
      const speed = k * 0.05; // 0 .. 6 m/s
      const duty = GAIT.duty[0] + (GAIT.duty[1] - GAIT.duty[0]) * trotShare(speed);
      const amp = Math.min(GAIT.ampMax, GAIT.ampMin + speed * GAIT.ampRate);
      const freq = (Math.PI * duty * Math.max(speed, GAIT.minSpeed)) / (GAIT.leg * Math.sin(amp));
      const got = strideFor(speed);
      expect(got, `speed ${speed}`).toBe(first);
      expect(got, `speed ${speed}`).toEqual({ amp, duty, freq });
    }
  });

  it("at a stray's walk the legs swing in a lateral sequence: LH, LF, RH, RF", () => {
    const cat = make();
    const speed = 1.4, t = 7.3;
    animateCat(cat, 'follow', t, speed, false);
    legX(cat).forEach((x) => expect(Math.abs(x)).toBeLessThanOrEqual(ampOf(speed) + 1e-12));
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
        expect(Math.sign(fr) * Math.sign(fl), breed).toBeLessThanOrEqual(0); // the pairs swing against each other (a stance and a swing are not mirror images now)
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
      // a planted-paw trot's own swing moves a leg up to 0.26 rad a frame (the paw must keep up with the ground); the
      // walk-to-trot slide of the hind legs adds up to 0.2 more. The old clock spun them ~1 rad a frame.
      expect(worst, `${from} -> ${to}`).toBeLessThan(0.5);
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
          expect(body.rotation.z).toBe(Math.sin(t * (4.5 + speed * 1.4) * 0.5) * 0.03); // today's roll, exactly (on walkGait's own clock)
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

  it('planted paws: on the ground a paw runs back at the ground speed, and the stance is longer than the swing', () => {
    const p = new THREE.Vector3();
    for (const [speed, share] of [[0.8, 0.65], [1.4, 0.65], [3.5, 0.5]]) {
      const cat = make();
      const leg = cat.userData.parts.legs[0];
      const period = (2 * Math.PI) / freqOf(speed), dt = period / 400;
      let back = 0, time = 0, was = null, prevX = null;
      for (let k = 0; k <= 800; k++) {
        animateCat(cat, 'follow', 20 + k * dt, speed, false);
        cat.updateMatrixWorld(true);
        leg.userData.paw.getWorldPosition(p);
        const x = leg.rotation.x;
        if (k >= 400 && prevX !== null && x < prevX) { back += p.z - was; time += dt; } // the leg is going back: on the ground
        was = p.z; prevX = x;
      }
      expect(back / time, `foot speed at ${speed}`).toBeGreaterThan(speed * 0.9);
      expect(back / time, `foot speed at ${speed}`).toBeLessThan(speed * 1.1);
      expect(time / period, `stance share at ${speed}`).toBeCloseTo(share, 1);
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

// Starting and stopping (cat gait round 2 item 5, src/cat/startstop.js): a short damped pitch and a
// head dip on a start, a rock back and a fore-leg brace on a stop. Look only. `off` drops the
// record every frame, which is the same cat as before this layer.
describe('starting and stopping a walk', () => {
  const crowd = () => buildCat('tabby', undefined, { simple: true });
  const num = (o) => [o.rotation.x, o.rotation.y, o.rotation.z, o.position.x, o.position.y, o.position.z];
  // speedAt(t) for t seconds from 0 (the clock runs from -1 s, so a cat stands 1 s first); one entry per frame
  function drive(cat, speedAt, { secs = 2, off = false, reduced = false } = {}) {
    const out = [];
    for (let k = 0; k < Math.round(secs * 60); k++) {
      const t = k * FPS - 1;
      if (off) delete cat.userData.startStop;
      animateCat(cat, 'follow', 100 + t, speedAt(t), reduced);
      const p = cat.userData.parts;
      out.push({ t, pitch: p.body.rotation.x, head: p.head.rotation.x, fore: p.legs[0].rotation.x, snap: [p.body, p.head, p.tail, ...p.legs].flatMap(num) });
    }
    return out;
  }
  const pair = (mk, f, o = {}) => [drive(mk(), f, o), drive(mk(), f, { ...o, off: true })];
  const gap = (a, b, key = 'pitch') => a.map((r, i) => r[key] - b[i][key]);
  const same = (a, b) => a.forEach((f, i) => f.snap.forEach((v, j) => expect(Math.abs(v - b[i].snap[j])).toBeLessThan(1e-9)));
  // her speed as player.js eases it: a start from 0 at t = 0.5, a stop from 1.4 at t = 1.5
  const startF = (t) => (t < 0.5 ? 0 : 1.4 * (1 - Math.pow(0.001, t - 0.5)));
  const walkStopF = (t) => (t < 0 ? 0 : t < 1.5 ? 1.4 : 1.4 * Math.pow(0.001, t - 1.5));
  const startMax = START_STOP.START.pitch, stopMax = START_STOP.STOP.pitch;

  it('at a standstill nothing changes', () => {
    const [a, b] = pair(make, () => 0);
    same(a, b);
  });

  it('a start pitches the body nose-down by at most the stated maximum, and it is level again by 0.5 s', () => {
    const [a, b] = pair(make, startF, { secs: 3 });
    const d = gap(a, b), at = a.findIndex((f) => f.t >= 0.5);
    expect(Math.max(...d.slice(at, at + 18))).toBeGreaterThan(startMax * 0.9);
    expect(Math.max(...d)).toBeLessThanOrEqual(startMax + 1e-9);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(-1e-9); // never the wrong way
    d.slice(at + 30).forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-9));
    expect(Math.max(...gap(a, b, 'head'))).toBeGreaterThan(0.01); // the head dips
    expect(Math.max(...gap(a, b, 'head'))).toBeLessThanOrEqual(START_STOP.START.head + 1e-9);
  });

  it('a stop rocks back (nose-up) by at most the stated maximum and braces the fore legs, level by 0.5 s', () => {
    const a = make();
    const A = drive(a, walkStopF, { secs: 5 }), B = drive(make(), walkStopF, { secs: 5, off: true });
    const stopAt = a.userData.startStop.stopAt, d = gap(A, B), fore = gap(A, B, 'fore');
    expect(stopAt).toBeGreaterThan(0);
    expect(Math.min(...d)).toBeLessThan(-stopMax * 0.9);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(-stopMax - 1e-9);
    expect(Math.max(...fore)).toBeGreaterThan(START_STOP.STOP.brace * 0.9); // + is ahead: the fore legs brace forward
    expect(Math.max(...fore)).toBeLessThanOrEqual(START_STOP.STOP.brace + 1e-9);
    const late = A.map((f, i) => i).filter((i) => A[i].t + 100 > stopAt + 0.5);
    expect(late.length).toBeGreaterThan(60);
    late.forEach((i) => { expect(Math.abs(d[i])).toBeLessThan(1e-9); expect(Math.abs(fore[i])).toBeLessThan(1e-9); });
    same(late.map((i) => A[i]), late.map((i) => B[i]));
  });

  it('at a steady speed the pose is exactly today\'s', () => {
    for (const speed of [0.8, 1.4, 3.5]) {
      const [a, b] = pair(make, () => speed);
      same(a.slice(60), b.slice(60));
    }
  });

  it('reduced motion adds nothing', () => {
    const [a, b] = pair(make, (t) => (t < 0.5 ? 0 : t < 1.5 ? 1.4 : 0), { secs: 3, reduced: true });
    same(a, b);
  });

  it('a crowd cat gets half of it; Hagrid none', () => {
    const half = Math.max(...gap(...pair(crowd, startF, { secs: 2 })));
    expect(half).toBeGreaterThan(startMax * 0.45);
    expect(half).toBeLessThan(startMax * 0.55);
    const hen = make('hagrid');
    drive(hen, startF, { secs: 2 });
    expect(hen.userData.startStop).toBeUndefined();
  });

  it('never moves the group, its heading, or the body\'s cached box', () => {
    const cat = make();
    cat.position.set(3, 0, -2); cat.rotation.y = 0.7;
    const g = cat.userData.parts.body.geometry;
    g.computeBoundingBox();
    const box = g.boundingBox.clone();
    for (let k = 0; k < 300; k++) {
      animateCat(cat, 'follow', 100 + k * FPS, walkStopF(k * FPS - 1), false);
      expect(cat.position.toArray()).toEqual([3, 0, -2]);
      expect(cat.rotation.y).toBe(0.7);
    }
    expect(cat.userData.startStop.startAt).toBeGreaterThan(0); // it did fire
    expect(cat.userData.startStop.stopAt).toBeGreaterThan(0);
    expect(g.boundingBox.equals(box)).toBe(true);
  });

  it('a cat that starts and stops every frame never builds up or flutters', () => {
    for (const mk of [crowd, make]) {
      for (const run of [1, 2, 3, 7, 17]) {
        const f = (t) => (Math.floor(Math.round((t + 1) * 60) / run) % 2 ? 0.12 : 0); // a square wave around 0.1 m/s
        const [a, b] = pair(mk, f, { secs: 4 });
        // a cat that had stood a while leans once on the first step; after that each flip is under the hold: no more
        const d = gap(a, b);
        expect(Math.max(...d)).toBeLessThanOrEqual(startMax + 1e-9);
        expect(Math.min(...d)).toBeGreaterThanOrEqual(-1e-9);
        d.slice(run + 30).forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-9));
      }
      // a faster flip between standing and a real walk: bounded by the stated maxima, whatever the period
      for (const run of [5, 12, 20, 30]) {
        const f = (t) => (Math.floor(Math.round((t + 1) * 60) / run) % 2 ? 1.4 : 0);
        const [a, b] = pair(mk, f, { secs: 6 });
        const d = gap(a, b);
        expect(Math.max(...d)).toBeLessThanOrEqual(startMax + 1e-9);
        expect(Math.min(...d)).toBeGreaterThanOrEqual(-stopMax - 1e-9);
        d.forEach((v, i) => i && expect(Math.abs(v - d[i - 1])).toBeLessThan(0.02)); // no jump from one frame to the next
      }
    }
  });

  it('two calls with the same inputs give the same pose', () => {
    const f = (t) => (t < 0.5 ? 0 : t < 1.5 ? 1.4 : 0);
    const a = drive(make(), f, { secs: 3 }), b = drive(make(), f, { secs: 3 });
    expect(b.map((x) => x.snap)).toEqual(a.map((x) => x.snap));
    const cat = make();
    for (let k = 0; k < 90; k++) animateCat(cat, 'follow', 100 + k * FPS, f(k * FPS), false);
    const once = cat.userData.parts.body.rotation.x;
    animateCat(cat, 'follow', 100 + 89 * FPS, f(89 * FPS), false);
    expect(cat.userData.parts.body.rotation.x).toBe(once);
  });
});
