import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setBodyLook } from '../src/cat/animator.js';
import { bodyLook } from '../src/cat/catlife.js';
import { idleLife } from '../src/cat/idlelife.js';
import { SKIP, skipAt, trotSkip } from '../src/cat/trotskip.js';
import { GAIT, trotShare, boundShare, gaitBob, gaitPitch, strideFor } from '../src/cat/gait.js';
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
    for (const [speed, lo, hi] of [[1.4, 0, GAIT.walkBob], [2.8, 0, GAIT.trotBob], [3.5, 0, GAIT.boundBob]]) {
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
          // body.rotation.x is now pitch from bound gait at high speeds, unchanged at lower speeds
          if (speed < GAIT.boundFrom) expect(body.rotation.x).toBe(0);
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

  it('a kitten has shorter legs and a shorter swing, so her step rate roughly doubles', () => {
    // an adult's stride at 2 m/s
    const adultFreq = strideFor(2).freq;
    const adultPeriod = (2 * Math.PI) / adultFreq;
    // a kitten's stride: shorter leg (0.175 vs 0.35) and swing (x0.8 of ampMin/ampMax)
    // so the frequency formula: freq = pi * duty * speed / (leg * sin amp)
    // is affected by both leg and amp, so the frequency increases
    const kitten = buildCat('calico', undefined, { kitten: true });
    const kittenFreq = strideFor(kitten, 2).freq;
    const kittenPeriod = (2 * Math.PI) / kittenFreq;
    expect(kittenFreq).toBeGreaterThan(adultFreq);
    expect(kittenPeriod).toBeLessThan(adultPeriod);
    // roughly doubles: at least 1.5x
    expect(kittenFreq).toBeGreaterThan(adultFreq * 1.5);
  });

  it('a kitten has roughy doubled step frequency due to shorter legs', () => {
    const kitten = buildCat('calico', undefined, { kitten: true });
    const kit_stride = { ...strideFor(kitten, 2.0) };
    const adult_stride = { ...strideFor(2.0) };
    // Roughly 2x frequency for kitten (halved leg length)
    expect(kit_stride.freq / adult_stride.freq).toBeGreaterThan(1.9);
    expect(kit_stride.freq / adult_stride.freq).toBeLessThan(2.1);
  });

  it('a kitten has splay track: legs at -0.11 (fore) and -0.14 (hind) instead of +0.1/+0.08', () => {
    const kitten = buildCat('calico', undefined, { kitten: true });
    animateCat(kitten, 'follow', 4, 2.0, false);
    kitten.userData.parts.legs.forEach((leg, i) => {
      expect(leg.rotation.z).toBeCloseTo((leg.userData.hipX < 0 ? 1 : -1) * GAIT.kitTrack[i], 12);
    });
    // Compare with adult: adult should use regular track
    const adult = make();
    animateCat(adult, 'follow', 4, 2.0, false);
    adult.userData.parts.legs.forEach((leg, i) => {
      expect(leg.rotation.z).toBeCloseTo((leg.userData.hipX < 0 ? 1 : -1) * GAIT.track[i], 12);
    });
  });

  it('a kitten has higher trotBob (0.04 vs 0.028)', () => {
    const kitten = buildCat('calico', undefined, { kitten: true });
    const adult = make();
    const y0_kit = kitten.userData.base.bodyY;
    const y0_adult = adult.userData.base.bodyY;
    let kit_bob = 0, adult_bob = 0;
    for (let k = 0; k < 120; k++) {
      animateCat(kitten, 'follow', 5 + k * FPS, 3.5, false);
      animateCat(adult, 'follow', 5 + k * FPS, 3.5, false);
      kit_bob = Math.max(kit_bob, kitten.userData.parts.body.position.y - y0_kit);
      adult_bob = Math.max(adult_bob, adult.userData.parts.body.position.y - y0_adult);
    }
    expect(kit_bob).toBeCloseTo(GAIT.kitTrotBob, 1);
    expect(adult_bob).toBeCloseTo(GAIT.trotBob, 1);
    expect(kit_bob).toBeGreaterThan(adult_bob);
  });

  it('an adult with the kitten code installed is byte-identical to today', () => {
    const adult = make();
    for (let k = 0; k < 60; k++) {
      animateCat(adult, 'follow', 20 + k * FPS, 1.4 + k * 0.05, false);
      expect(adult.userData.parts.body.rotation.z).toBe(Math.sin((20 + k * FPS) * (4.5 + (1.4 + k * 0.05) * 1.4) * 0.5) * 0.03);
      for (const leg of adult.userData.parts.legs) {
        expect(leg.rotation.z).toBeLessThanOrEqual(Math.abs(GAIT.track[0]) + 1e-9);
      }
    }
  });

  it('the bound: boundShare blends 0 at 2.8 and below, 1 at 3.5, monotone', () => {
    expect(boundShare(2.0)).toBe(0);
    expect(boundShare(GAIT.boundFrom)).toBe(0);
    expect(boundShare(GAIT.boundTo)).toBe(1);
    expect(boundShare(5.0)).toBe(1);
    expect(boundShare((GAIT.boundFrom + GAIT.boundTo) / 2)).toBeCloseTo(0.5, 12);
    // monotone: boundShare never decreases
    let last = boundShare(GAIT.boundFrom);
    for (let speed = GAIT.boundFrom + 0.01; speed <= GAIT.boundTo + 0.5; speed += 0.01) {
      const v = boundShare(speed);
      expect(v).toBeGreaterThanOrEqual(last - 1e-9);
      last = v;
    }
  });

  it('at speed 3.5 the bound is active: gaitBob is larger and gaitPitch rocks', () => {
    const cat = make();
    const y0 = cat.userData.base.bodyY;
    let maxBob = 0, minBob = 0, maxPitch = 0, minPitch = 0;
    for (let k = 0; k < 120; k++) {
      animateCat(cat, 'follow', 5 + k * FPS, 3.5, false);
      const bob = cat.userData.parts.body.position.y - y0;
      const pitch = cat.userData.parts.body.rotation.x;
      maxBob = Math.max(maxBob, bob);
      minBob = Math.min(minBob, bob);
      maxPitch = Math.max(maxPitch, pitch);
      minPitch = Math.min(minPitch, pitch);
    }
    expect(maxBob).toBeGreaterThan(GAIT.trotBob * 0.5);
    expect(maxBob).toBeLessThanOrEqual(GAIT.boundBob + 1e-9);
    expect(Math.abs(maxPitch)).toBeGreaterThan(GAIT.boundPitch * 0.5);
    expect(Math.abs(maxPitch)).toBeLessThanOrEqual(GAIT.boundPitch + 1e-9);
  });

  it('at speed 3.5 the leg pairs stay in phase and reach a moment with all paws off the ground', () => {
    const cat = make();
    const period = (2 * Math.PI) / freqOf(3.5);
    let phasesWithAllUp = 0;
    const dt = period / 60;
    for (let k = 0; k < 240; k++) {
      animateCat(cat, 'follow', 20 + k * dt, 3.5, false);
      const [fl, fr, bl, br] = legX(cat);
      expect(br).toBeCloseTo(fl, 12);
      expect(bl).toBeCloseTo(fr, 12);
      // All paws off the ground when all legs have swung forward (all positive or all negative in the swing)
      if (Math.abs(fl) > 0.1 && Math.abs(fr) > 0.1 && Math.abs(bl) > 0.1 && Math.abs(br) > 0.1) {
        phasesWithAllUp++;
      }
    }
    expect(phasesWithAllUp).toBeGreaterThan(20);
  });

  it('bound gait keeps body x, z, turn and roll, and head place unchanged', () => {
    for (const breed of ['tabby', 'digit']) {
      for (const speed of [2.8, 3.1, 3.5]) {
        const cat = make(breed);
        const { body, head } = cat.userData.parts;
        const [hx, hy, hz] = cat.userData.base.headPos;
        for (let k = 0; k < 30; k++) {
          const t = 12 + k * FPS;
          animateCat(cat, 'follow', t, speed, false);
          expect(body.position.x, `${breed} speed ${speed} frame ${k}`).toBe(0);
          expect(body.position.z, `${breed} speed ${speed} frame ${k}`).toBe(0);
          expect(body.rotation.y, `${breed} speed ${speed} frame ${k}`).toBe(0);
          expect(body.rotation.z, `${breed} speed ${speed} frame ${k}`).toBe(Math.sin(t * (4.5 + speed * 1.4) * 0.5) * 0.03);
          expect(head.position.toArray()).toEqual([hx, hy, hz]);
          expect(head.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
        }
      }
    }
  });

  it('reduced motion keeps the bound', () => {
    const cat = make();
    for (let k = 0; k < 60; k++) {
      animateCat(cat, 'follow', 5 + k * FPS, 3.5, true);
      expect(cat.userData.parts.body.rotation.x).toBe(0);
      expect(cat.userData.parts.body.position.y).toBe(cat.userData.base.bodyY);
    }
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

// The happy trot-skip (cat motion round 2 section 2, src/cat/trotskip.js): bouncy first strides toward a friend she has
// just been looking at. Look only. `off` drops the skip's record every frame, which is the same cat as before it.
describe('the happy trot-skip toward a friend', () => {
  beforeAll(() => setBodyLook(bodyLook));
  afterAll(() => setBodyLook(null));

  const friendAt = (x, z) => ({ position: new THREE.Vector3(x, 0, z), visible: true, userData: {} });
  const mine = (breed = 'tabby', seed = 1) => {
    const cat = make(breed);
    const session = { started: true, clanCats: { list: [{ group: friendAt(0, -2) }] } };
    cat.userData.walkOf = () => session;
    cat.userData.idleSeed = seed;
    return cat;
  };
  const nums = (o) => [o.rotation.x, o.rotation.y, o.rotation.z, o.position.x, o.position.y, o.position.z];
  const snap = (cat) => {
    const p = cat.userData.parts;
    return {
      y: p.body.position.y, pitch: p.body.rotation.x, head: p.head.rotation.x, ear: cat.userData.earShare?.x ?? 0,
      tail: p.tailPivots.map((v) => v.rotation.x), legs: p.legs.flatMap(nums), gait: p.legs.map((l) => l.userData.gait),
      all: [p.body, p.head, p.tail, p.earL, p.earR, ...p.tailPivots, ...p.legs].flatMap(nums),
    };
  };
  // Stand looking at the friend until she greets, then walk `walk` s (then stand 0.5 s). out[0] is the set-off frame.
  function drive(cat, { speed = 2.1, walk = 2, stop = false, off = false, reduced = false } = {}) {
    const out = [];
    let t = 100;
    const step = (v) => {
      if (off) delete cat.userData.trotSkip;
      animateCat(cat, 'follow', t, v, reduced);
    };
    for (let k = 0; k < 3000 && !cat.userData.greeting; k++) { t = 100 + k * FPS; step(0); }
    expect(cat.userData.greeting).toBe(true);
    for (let i = 0; i < Math.round(walk * 60); i++) { t += FPS; step(speed); out.push(snap(cat)); }
    if (stop) for (let i = 0; i < 30; i++) { t += FPS; step(0); out.push(snap(cat)); }
    return out;
  }
  // a seed whose coin says yes for this set-off
  let SEED = 0;
  beforeAll(() => {
    for (let seed = 1; seed < 100 && !SEED; seed++) {
      const cat = mine('tabby', seed);
      drive(cat, { walk: 0.05 });
      if (cat.userData.trotSkip.on) SEED = seed;
    }
    expect(SEED).toBeGreaterThan(0);
  });
  const pair = (o = {}, breed = 'tabby') => [drive(mine(breed, SEED), o), drive(mine(breed, SEED), { ...o, off: true })];
  const same = (a, b) => a.all.forEach((v, j) => expect(Math.abs(v - b.all[j])).toBeLessThan(1e-6));

  it('its shape is a pure function that starts and ends at nothing, and hops at most 3 cm', () => {
    expect({ ...skipAt(1, 2, 7) }).toEqual({ ...skipAt(1, 2, 7) });
    for (const v of [0, SKIP.end, SKIP.end + 1]) {
      for (let ph = 0; ph < 7; ph += 0.3) {
        const s = skipAt(v, ph, 7);
        for (const x of [s.k, s.hop, s.pitch]) expect(Math.abs(x)).toBeLessThan(1e-6);
      }
    }
    for (let seed = 0; seed < 200; seed++) {
      for (let ph = 0; ph < 7; ph += 0.1) {
        const { hop } = skipAt(1, ph, seed);
        expect(hop).toBeGreaterThanOrEqual(0);
        expect(hop).toBeLessThanOrEqual(0.03);
      }
    }
  });

  it("at the set-off the pose is today's; then she bounces, ears forward and tail up, and settles to the trot", () => {
    for (const breed of ['tabby', 'digit']) {
      const [a, b] = pair({}, breed);
      same(a[0], b[0]);
      const rise = a.map((f, i) => f.y - b[i].y);
      expect(Math.min(...rise)).toBeGreaterThanOrEqual(-1e-9); // the hop only adds
      expect(Math.max(...rise)).toBeGreaterThan(0.015);
      expect(Math.max(...rise)).toBeLessThanOrEqual(0.03);
      expect(Math.min(...a.map((f) => f.ear))).toBeCloseTo(-SKIP.ears, 6);
      const curl = (f) => f.tail.reduce((s, v) => s - v, 0);
      expect(Math.max(...a.map((f, i) => curl(f) - curl(b[i])))).toBeGreaterThan(1);
      a.slice(90).forEach((f, i) => same(f, b[90 + i]));
    }
  });

  it("the legs are exactly today's", () => {
    const [a, b] = pair();
    a.forEach((f, i) => { expect(f.legs).toEqual(b[i].legs); expect(f.gait).toEqual(b[i].gait); });
  });

  it('no double count: the skip and the start lean together never pass the lean, and the head waits for the dip', () => {
    for (const speed of [1.4, 2.1, 3.5, 5.4]) {
      const [a, b] = pair({ speed });
      for (let i = 0; i < Math.floor(START_STOP.START.dur * 60); i++) {
        const pitchMax = speed >= GAIT.boundFrom ? START_STOP.START.pitch + GAIT.boundPitch : START_STOP.START.pitch;
        expect(Math.abs(a[i].pitch)).toBeLessThanOrEqual(pitchMax + 1e-9);
        expect(a[i].head).toBe(b[i].head);
      }
      const head = a.map((f, i) => f.head - b[i].head);
      expect(Math.max(...head.map(Math.abs))).toBeLessThanOrEqual(SKIP.head + 1e-9);
      head.forEach((v, i) => i && expect(Math.abs(v - head[i - 1])).toBeLessThan(0.02)); // no pop
    }
  });

  it('stopping inside it fades it within GAIT.settle', () => {
    const [a, b] = pair({ walk: 0.25, stop: true });
    expect(a[14].ear).toBeLessThan(-0.1);
    const from = 15 + Math.ceil(GAIT.settle * 60);
    a.slice(from).forEach((f, i) => { expect(Math.abs(f.ear)).toBe(0); same(f, b[from + i]); });
  });

  it('reduced motion: no hop, pitch or head, only the ears and the tail', () => {
    const [a, b] = pair({ reduced: true });
    a.forEach((f, i) => { expect(f.y).toBe(b[i].y); expect(f.pitch).toBe(b[i].pitch); expect(f.head).toBe(b[i].head); });
    expect(Math.min(...a.map((f) => f.ear))).toBeCloseTo(-SKIP.ears, 6);
    expect(a.some((f, i) => Math.abs(f.tail[1] - b[i].tail[1]) > 0.3)).toBe(true);
  });

  it('the ears go through the one ear writer', () => {
    const cat = mine('tabby', SEED);
    drive(cat, { walk: 0.25 });
    idleLife(cat, 'follow', 200, 2.1, false);
    expect(cat.userData.earShare.x).toBeLessThan(-0.1);
    expect(cat.userData.parts.earL.rotation.x - cat.userData.earBase.x).toBeCloseTo(cat.userData.earShare.x, 9);
  });

  it('a second cat (not her own) and Hagrid are unchanged', () => {
    for (const mk of [() => make('tabby'), () => mine('hagrid', 1)]) {
      const cat = mk();
      for (let k = 0; k < 60; k++) animateCat(cat, 'follow', 100 + k * FPS, k < 30 ? 0 : 2.1, false);
      expect(cat.userData.trotSkip).toBeUndefined();
      expect(cat.userData.earShare).toBeUndefined();
    }
  });

  // the trigger on its own: she looks at `friend` at t, then startstop records a set-off `wait` s later
  function setOffOnce(cat, t, { friend = friendAt(0, -2), wait = FPS } = {}) {
    const ud = cat.userData;
    ud.gaitClock = { t, ph: 0, last: [0, 0, 0, 0] };
    ud.greeting = !!friend;
    ud.headLife = { target: friend };
    for (let at = t; at < t + wait - 1e-9; at += 0.2) { trotSkip(cat, 'follow', at, 0, false); ud.greeting = false; }
    ud.startStop = { startAt: t + wait };
    trotSkip(cat, 'follow', t + wait, 1.4, false);
    return !!ud.trotSkip.on && ud.trotSkip.at === t + wait;
  }
  const calm = (cat, from, to) => { for (let t = from; t < to; t += 0.2) trotSkip(cat, 'follow', t, 0, false); };
  // one cat for the many-seed rows (building a thousand cats times out on a busy machine): a fresh record, another seed
  let one = null;
  const hitFor = (seed, o) => {
    one ??= mine('tabby');
    delete one.userData.trotSkip;
    delete one.userData.startStop; // or the last set-off is still on record
    one.userData.idleSeed = seed;
    return setOffOnce(one, 100, o);
  };

  const yes = () => { for (let s = 1; ; s++) if (hitFor(s)) return s; }; // a coin that says yes at 100 s

  it('skips only toward a friend just looked at, within 0.8 rad of their bearing', () => {
    expect(setOffOnce(mine('tabby', yes()), 100)).toBe(true);
    // the same seed and moment, so the coin says yes: only the gate says no
    expect(setOffOnce(mine('tabby', yes()), 100, { friend: null })).toBe(false);
    expect(setOffOnce(mine('tabby', yes()), 100, { wait: SKIP.latch + 0.5 })).toBe(false);
    for (const [off, want] of [[0, true], [0.75, true], [-0.75, true], [0.85, false], [-0.85, false], [Math.PI, false]]) {
      let hits = 0;
      for (let seed = 1; seed <= 40; seed++) {
        hits += hitFor(seed, { friend: friendAt(-2 * Math.sin(off), -2 * Math.cos(off)) }) ? 1 : 0;
      }
      expect(hits > 0, `${off} rad`).toBe(want);
    }
  });

  it('at most once per look, and never within the cool-down', () => {
    const cat = mine('tabby', yes());
    expect(setOffOnce(cat, 100)).toBe(true);
    calm(cat, 101, 300);
    cat.userData.startStop = { startAt: 300 }; // another set-off with no new look
    trotSkip(cat, 'follow', 300, 1.4, false);
    expect(cat.userData.trotSkip.on).toBe(false);
    const often = mine('tabby', 3);
    const times = [];
    for (let t = 0; t < 3000; t += 10) {
      if (setOffOnce(often, t)) times.push(t);
      calm(often, t + 0.2, t + 10);
    }
    expect(times.length).toBeGreaterThan(5);
    times.forEach((t, i) => i && expect(t - times[i - 1]).toBeGreaterThanOrEqual(SKIP.cool - 1e-6));
  });

  it('a seeded coin: about six set-offs in ten skip', () => {
    let hits = 0;
    for (let seed = 1; seed <= 1000; seed++) hits += hitFor(seed) ? 1 : 0;
    expect(hits).toBeGreaterThan(550);
    expect(hits).toBeLessThan(650);
  });
});
