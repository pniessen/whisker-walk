import { describe, it, expect, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setBodyLook } from '../src/cat/animator.js';
import { swimLook, strokeAt, STROKE } from '../src/cat/swimpose.js';
import { WATERLINE, WATER_FIT, BOB, SINK_RATE, RISE_RATE, sinkTarget, applyWaterLook } from '../src/cat/waterlook.js';
import { createWaterState } from '../src/waterstate.js';
import { PRESETS, fingerprintCat } from './helpers/catfingerprint.js';

// The swim at the surface (cat/swimpose.js), laid over the plain pose as the game lays it (cat/catlife.js).
setBodyLook(swimLook);
afterAll(() => setBodyLook(null));

const DT = 1 / 60;
const box = (o) => new THREE.Box3().setFromObject(o, true);
const parts = (cat) => cat.userData.parts;

// n frames of one state on a running clock; each(i) after each frame.
function run(cat, clock, state, n, { speed = 1.2, rm = false, each = () => {} } = {}) {
  for (let i = 0; i < n; i++) {
    clock.t += DT;
    animateCat(cat, state, clock.t, speed, rm);
    each(i);
  }
}

// Every drawn number of the pose, by name.
function sample(cat) {
  const { body, head, tail, tailPivots, legs } = parts(cat);
  const out = { bodyY: body.position.y, bodyPitch: body.rotation.x, roll: body.rotation.z, headY: head.position.y, headZ: head.position.z, headPitch: head.rotation.x, tailRoot: tail.rotation.x };
  legs.forEach((l, i) => { out[`leg${i}`] = l.rotation.x; out[`long${i}`] = l.scale.y; out[`bend${i}`] = l.userData.stride?.w ?? 0; });
  tailPivots.forEach((p, i) => { out[`link${i}x`] = p.rotation.x; out[`link${i}y`] = p.rotation.y; });
  return out;
}

describe('the stroke', () => {
  it('pulls back quickly and comes forward slowly, bent only coming forward', () => {
    const N = 1000;
    let back = 0, fastestBack = 0, fastestForward = 0, bentPulling = 0, bentRecovering = 0, prev = strokeAt(0).swing;
    for (let i = 1; i <= N; i++) {
      const { swing, bend } = strokeAt(i / N);
      const d = swing - prev;
      prev = swing;
      if (d < 0) { back += 1; fastestBack = Math.max(fastestBack, -d); bentPulling = Math.max(bentPulling, bend); }
      else { fastestForward = Math.max(fastestForward, d); bentRecovering = Math.max(bentRecovering, bend); }
    }
    expect(back / N).toBeCloseTo(STROKE.power, 2);
    expect(STROKE.power).toBeLessThan(0.42);
    expect(fastestBack).toBeGreaterThan(1.5 * fastestForward);
    expect(bentPulling).toBeLessThan(0.02);
    expect(bentRecovering).toBeGreaterThan(0.99);
  });

  it('on the cat: the drawn leg pulls for less time than it recovers, left and right alternate, hind offset from front', () => {
    const cat = buildCat('tabby'), clock = { t: 0 };
    const rows = [];
    run(cat, clock, 'swim', Math.round(60 / STROKE.swim.rate) * 5, { each: () => rows.push(parts(cat).legs.map((l) => l.rotation.x)) });
    const backShare = rows.slice(1).filter((r, i) => r[0] < rows[i][0]).length / (rows.length - 1);
    expect(backShare).toBeGreaterThan(0.3);
    expect(backShare).toBeLessThan(0.42);
    // when each leg is furthest forward within one cycle
    const frames = Math.round(60 / STROKE.swim.rate);
    const peak = (i) => { let at = 0; for (let k = 1; k < frames; k++) if (rows[k][i] > rows[at][i]) at = k; return at / frames; };
    const gap = (a, b) => { const d = Math.abs(peak(a) - peak(b)); return Math.min(d, 1 - d); };
    expect(gap(0, 1)).toBeCloseTo(0.5, 1);
    expect(gap(2, 3)).toBeCloseTo(0.5, 1);
    expect(gap(0, 2)).toBeGreaterThan(0.2);
    expect(gap(1, 3)).toBeGreaterThan(0.2);
  });

  it('treading when still is slower and smaller', () => {
    const swing = (speed) => {
      const cat = buildCat('tabby'), clock = { t: 0 };
      const xs = [];
      run(cat, clock, 'swim', 300, { speed, each: () => xs.push(parts(cat).legs[0].rotation.x) });
      let turns = 0;
      for (let i = 2; i < xs.length; i++) if ((xs[i] - xs[i - 1]) * (xs[i - 1] - xs[i - 2]) < 0) turns += 1;
      return { size: Math.max(...xs) - Math.min(...xs), turns };
    };
    const still = swing(0), going = swing(1.2);
    expect(still.size).toBeLessThan(0.6 * going.size);
    expect(still.turns).toBeLessThan(going.turns);
  });
});

describe('the head, the roll and the tail', () => {
  it('the head is high, nose up, and does not move with the stroke', () => {
    for (const speed of [0, 1.2]) {
      const cat = buildCat('tabby'), clock = { t: 0 };
      const seen = new Set();
      run(cat, clock, 'swim', 200, { speed, each: () => seen.add([...parts(cat).head.position.toArray(), parts(cat).head.rotation.x, parts(cat).head.rotation.y, parts(cat).head.rotation.z].join()) });
      expect(seen.size).toBe(1);
      expect(parts(cat).head.rotation.x).toBe(STROKE.noseUp);
      expect(parts(cat).head.position.y).toBeGreaterThan(cat.userData.base.headPos[1]);
    }
  });

  it('the body rolls a little each way with the stroke', () => {
    const cat = buildCat('tabby'), clock = { t: 0 };
    const roll = [];
    run(cat, clock, 'swim', 120, { each: () => roll.push(parts(cat).body.rotation.z) });
    expect(Math.max(...roll)).toBeGreaterThan(0.03);
    expect(Math.min(...roll)).toBeLessThan(-0.03);
    expect(Math.max(...roll.map(Math.abs))).toBeLessThanOrEqual(0.1);
  });

  it('the tail bends into a turn', () => {
    const bend = (rate) => {
      const cat = buildCat('tabby'), clock = { t: 0 };
      let sum = 0, n = 0;
      run(cat, clock, 'swim', 240, { each: (i) => {
        cat.rotation.y += rate * DT; // + is a turn to the left
        if (i >= 60) { sum += parts(cat).tailPivots.reduce((a, p) => a + p.rotation.y, 0); n += 1; }
      } });
      return sum / n;
    };
    const straight = bend(0);
    expect(bend(2) - straight).toBeLessThan(-0.25); // a link's -rotation.y swings the rest to the left
    expect(bend(-2) - straight).toBeGreaterThan(0.25);
  });
});

describe('reduced motion', () => {
  it('smaller legs and tail, no roll, no lift', () => {
    const spread = (rm) => {
      const cat = buildCat('tabby'), clock = { t: 0 };
      const rows = [];
      run(cat, clock, 'swim', 200, { rm, each: () => rows.push(sample(cat)) });
      return (k) => Math.max(...rows.map((r) => r[k])) - Math.min(...rows.map((r) => r[k]));
    };
    const full = spread(false), soft = spread(true);
    for (const k of ['leg0', 'leg2', 'bend0', 'link4y']) {
      expect(soft(k), k).toBeGreaterThan(0);
      expect(soft(k), k).toBeLessThan(0.75 * full(k));
    }
    expect(soft('roll')).toBe(0);
    expect(soft('bodyY')).toBe(0);
    expect(soft('headY')).toBe(0);
  });
});

describe('wade -> swim -> wade is a blend, not a switch', () => {
  // the most any number may move in one frame; the tail's root swings ~0.9 rad over the blend
  const limit = (k) => (k.startsWith('body') || k === 'headY' || k === 'headZ' ? 0.008 : k === 'roll' ? 0.02 : k.startsWith('long') ? 0.03 : k.startsWith('bend') ? 0.15 : 0.13);
  for (const speed of [0, 1.2]) {
    for (const rm of [false, true]) {
      it(`speed ${speed}${rm ? ', reduced motion' : ''}`, () => {
        const cat = buildCat('tabby'), clock = { t: 3 };
        let prev = null;
        const worst = {};
        const watch = () => {
          const now = sample(cat);
          if (prev) for (const k in now) worst[k] = Math.max(worst[k] ?? 0, Math.abs(now[k] - prev[k]));
          prev = now;
        };
        for (const state of ['wade', 'swim', 'wade']) run(cat, clock, state, 90, { speed, rm, each: watch });
        for (const k in worst) expect(worst[k], k).toBeLessThanOrEqual(limit(k));
      });
    }
  }

  it('settles to exactly the plain wade, and to the full swim', () => {
    const cat = buildCat('tabby'), clock = { t: 0 };
    run(cat, clock, 'wade', 30);
    run(cat, clock, 'swim', 60);
    expect(parts(cat).head.rotation.x).toBe(STROKE.noseUp);
    run(cat, clock, 'wade', 60);
    const settled = fingerprintCat(cat);
    const plain = buildCat('tabby');
    setBodyLook(null);
    animateCat(plain, 'wade', clock.t, 1.2);
    setBodyLook(swimLook);
    expect(settled).toEqual(fingerprintCat(plain));
  });

  it('a clock jump, or a spell out of the water, starts fresh', () => {
    const a = buildCat('tabby'), b = buildCat('tabby');
    run(a, { t: 0 }, 'wade', 30);
    animateCat(a, 'swim', 40, 1.2);
    animateCat(b, 'swim', 40, 1.2);
    expect(sample(a)).toEqual(sample(b));
    const clock = { t: 40 };
    run(a, clock, 'follow', 5);
    run(a, clock, 'wade', 1);
    expect(parts(a).tail.rotation.x).toBe(-1.0);
  });
});

describe('what stays as it was', () => {
  it('the waterline, the sink and the bob', () => {
    expect(WATERLINE).toBe(0.04);
    expect(WATER_FIT.cat).toEqual({ wade: 0.2, swim: 0.5 });
    expect([SINK_RATE, RISE_RATE, BOB.amp, BOB.freq]).toEqual([8, 16, 0.012, 2.2]);
    // the group is drawn at the very same height, whichever pose it wears
    const heights = (look) => {
      setBodyLook(look);
      const cat = buildCat('tabby'), st = createWaterState(), out = [];
      let t = 0;
      for (const mode of ['wade', 'swim', 'wade']) {
        st.mode = mode;
        for (let i = 0; i < 40; i++) {
          t += DT;
          animateCat(cat, mode, t, 1.2);
          applyWaterLook(cat, st, t, DT, false, 0);
          out.push([cat.position.x, cat.position.y, cat.position.z, cat.rotation.y, st.sink, sinkTarget(cat, mode)]);
        }
      }
      setBodyLook(swimLook);
      return out;
    };
    expect(heights(swimLook)).toEqual(heights(null));
  });

  it('Hagrid, and the Reef (userData.swimDo), keep the plain pose', () => {
    for (const [breed, mark] of [['hagrid', false], ['tabby', true]]) {
      const a = buildCat(breed), b = buildCat(breed);
      if (mark) a.userData.swimDo = () => {};
      animateCat(a, 'swim', 1.7, 1.2);
      setBodyLook(null);
      animateCat(b, 'swim', 1.7, 1.2);
      setBodyLook(swimLook);
      expect(fingerprintCat(a), breed).toEqual(fingerprintCat(b));
    }
  });

  it('two cats swimming alike pose alike (a co-walker sees the same swim)', () => {
    const a = buildCat('tabby'), b = buildCat('tabby');
    for (const cat of [a, b]) { const c = { t: 10 }; run(cat, c, 'wade', 20); run(cat, c, 'swim', 47); }
    expect(sample(a)).toEqual(sample(b));
  });
});

describe('what shows above the water', () => {
  for (const b of PRESETS) {
    it(`${b}: head and back up, tail afloat, paws well under, no leg higher than before`, () => {
      // the highest each leg reaches in a whole cycle of the plain pose, still and paddling
      const plain = buildCat(b), plainTop = [0, 0, 0, 0].map(() => -Infinity);
      plain.position.y = -sinkTarget(plain, 'swim');
      setBodyLook(null);
      for (const speed of [0, 1.2]) for (let t = 0; t < 2.2; t += 0.05) {
        animateCat(plain, 'swim', t, speed);
        plain.updateMatrixWorld(true);
        parts(plain).legs.forEach((l, k) => { plainTop[k] = Math.max(plainTop[k], box(l).max.y); });
      }
      setBodyLook(swimLook);
      for (const speed of [0, 1.2]) {
        for (const turn of [0, 3, -3]) {
          const cat = buildCat(b), clock = { t: 0 };
          const y = -sinkTarget(cat, 'swim');
          run(cat, clock, 'swim', 100, { speed, each: (i) => {
            cat.rotation.y += turn * DT;
            if (i % 5) return;
            cat.position.y = y;
            cat.updateMatrixWorld(true);
            const { body, head, tail, legs } = parts(cat);
            const at = `${b} speed ${speed} turn ${turn} frame ${i}`;
            expect(box(head).min.y, at).toBeGreaterThan(WATERLINE + 0.02);
            expect(box(body).max.y, at).toBeGreaterThan(WATERLINE + 0.1);
            const low = box(tail).min.y;
            expect(low, at).toBeGreaterThan(WATERLINE);
            expect(low, at).toBeLessThan(WATERLINE + 0.1 * cat.scale.y);
            legs.forEach((leg, k) => {
              expect(box(leg.userData.paw).max.y, at).toBeLessThan(WATERLINE - 0.1);
              // the shoulder and thigh tops lie in the torso: no higher than in the plain pose
              expect(box(leg).max.y, at).toBeLessThanOrEqual(plainTop[k] + 0.005);
            });
          } });
        }
      }
    });
  }
});
