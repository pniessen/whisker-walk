import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import {
  WATERLINE, WATER_FIT, SINK_RATE, BOB, SHAKE_ROLL, waterFit, sinkTarget, waterPose, applyWaterLook,
} from '../src/cat/waterlook.js';
import { createWaterState, SHAKE_TIME } from '../src/waterstate.js';
import { PRESETS, fingerprintCat } from './helpers/catfingerprint.js';

// The water look (swimming, Task 5): the opaque water hides everything below
// WATERLINE, so these tests pose a cat, sink it as the game does, and measure
// what pokes out.

const box = (o) => new THREE.Box3().setFromObject(o, true);

// Pose the cat and sink it by its target, as applyWaterLook settles it.
function posed(breed, state, mode, { t = 1.3, speed = 0 } = {}) {
  const cat = buildCat(breed);
  animateCat(cat, state, t, speed);
  cat.position.y = -sinkTarget(cat, mode);
  cat.updateMatrixWorld(true);
  return cat;
}

describe('wading is belly-deep (sketch C)', () => {
  for (const b of PRESETS) {
    for (const speed of [0, 1.5]) {
      it(`${b}, speed ${speed}`, () => {
        const cat = posed(b, 'wade', 'wade', { speed });
        const { body, legs } = cat.userData.parts;
        for (const leg of legs) expect(box(leg.userData.paw).min.y).toBeLessThan(WATERLINE);
        const tb = box(body);
        expect(tb.min.y).toBeLessThan(WATERLINE);
        expect((tb.min.y + tb.max.y) / 2).toBeGreaterThan(WATERLINE);
      });
    }
  }
});

describe('swimming: shoulders under, head and back up (sketch A)', () => {
  for (const b of [...PRESETS, 'hagrid']) {
    for (const speed of [0, 1.5]) {
      it(`${b}, speed ${speed}`, () => {
        const state = b === 'hagrid' ? 'follow' : 'swim';
        const cat = posed(b, state, 'swim', { speed });
        const { body, head } = cat.userData.parts;
        expect(box(head).min.y).toBeGreaterThan(WATERLINE + 0.02);
        const tb = box(body);
        expect(tb.max.y).toBeGreaterThan(WATERLINE + 0.1);
        expect((tb.min.y + tb.max.y) / 2).toBeLessThan(WATERLINE + 0.12 * cat.scale.y);
      });
    }
  }
});

describe('Hagrid sits lower and floats', () => {
  it('his torso dips below the waterline in both modes, and his head stays up in deep water', () => {
    for (const mode of ['wade', 'swim']) {
      const cat = posed('hagrid', 'follow', mode);
      expect(box(cat.userData.parts.body).min.y).toBeLessThan(WATERLINE);
    }
    const deep = posed('hagrid', 'follow', 'swim');
    expect(box(deep.userData.parts.head).min.y).toBeGreaterThan(WATERLINE + 0.02);
  });
});

describe('the tail floats while swimming', () => {
  for (const b of PRESETS) {
    it(b, () => {
      for (const t of [0, 0.7, 1.3, 2.9]) {
        const cat = posed(b, 'swim', 'swim', { t });
        const y = box(cat.userData.parts.tail).min.y;
        expect(y).toBeGreaterThan(WATERLINE);
        expect(y).toBeLessThan(WATERLINE + 0.1 * cat.scale.y);
      }
    });
  }
});

describe('waterPose', () => {
  const wet = (mode, shake = 0) => ({ ...createWaterState(), mode, shake });
  it('leaves pounce, scared and an unknown pose alone in water', () => {
    for (const mode of ['wade', 'swim']) {
      for (const p of ['pounce', 'scared', 'swipe']) expect(waterPose(p, wet(mode), {})).toBe(p);
    }
  });
  it('maps the resting and walking poses to the mode', () => {
    for (const mode of ['wade', 'swim']) {
      for (const p of ['nap', 'follow', 'stalk', 'groom', 'requestPet']) expect(waterPose(p, wet(mode), {})).toBe(mode);
    }
  });
  it('is the identity when dry', () => {
    for (const p of ['follow', 'nap', 'pounce', 'land']) expect(waterPose(p, wet('dry'), {})).toBe(p);
  });
  it("gives 'shake' while shaking, and 'follow' under reduced motion", () => {
    for (const p of ['follow', 'stalk', 'land']) {
      expect(waterPose(p, wet('dry', SHAKE_TIME), {})).toBe('shake');
      expect(waterPose(p, wet('dry', SHAKE_TIME), { reducedMotion: true })).toBe('follow');
    }
    expect(waterPose('pounce', wet('dry', SHAKE_TIME), {})).toBe('pounce');
  });
  it("never gives Hagrid 'wade' or 'swim'", () => {
    for (const mode of ['dry', 'wade', 'swim']) {
      for (const p of ['follow', 'stalk', 'groom', 'requestPet', 'nap', 'land', 'pounce']) {
        const got = waterPose(p, wet(mode), { hagrid: true });
        expect(got).not.toBe('wade');
        expect(got).not.toBe('swim');
      }
    }
    expect(waterPose('nap', wet('swim'), { hagrid: true })).toBe('follow');
    expect(waterPose('stalk', wet('swim'), { hagrid: true })).toBe('stalk');
  });
});

describe('applyWaterLook', () => {
  const settled = (breed, mode) => {
    const cat = buildCat(breed);
    animateCat(cat, mode === 'swim' ? 'swim' : 'follow', 0, 0);
    const st = { ...createWaterState(), mode };
    st.sink = sinkTarget(cat, mode);
    return { cat, st };
  };

  it('the bob is off under reduced motion, and on while swimming otherwise', () => {
    const { cat, st } = settled('tabby', 'swim');
    const ys = new Set();
    for (let i = 0; i < 60; i++) {
      applyWaterLook(cat, st, i / 60, 1 / 60, true, 0.5, 1);
      expect(cat.position.y).toBe(0.5 - st.sink);
    }
    for (let i = 0; i < 60; i++) {
      applyWaterLook(cat, st, i / 60, 1 / 60, false, 0.5, 1);
      expect(Math.abs(cat.position.y - (0.5 - st.sink))).toBeLessThanOrEqual(BOB.amp + 1e-12);
      ys.add(cat.position.y);
    }
    expect(ys.size).toBeGreaterThan(10);
    // ...and no bob while wading
    const w = settled('tabby', 'wade');
    applyWaterLook(w.cat, w.st, 0.4, 1 / 60, false, 0, 1);
    expect(w.cat.position.y).toBe(-w.st.sink);
  });

  it('y is set, never added', () => {
    const { cat, st } = settled('tabby', 'swim');
    applyWaterLook(cat, st, 1.1, 1 / 60, false, 0.3, 1);
    const y = cat.position.y;
    applyWaterLook(cat, st, 1.1, 1 / 60, false, 0.3, 1);
    expect(cat.position.y).toBe(y);
  });

  it('the shake rolls the whole group, then rolls it back', () => {
    for (const reducedMotion of [false, true]) {
      const cat = buildCat('tabby');
      const st = { ...createWaterState(), shake: SHAKE_TIME };
      let rolled = false;
      for (let i = 0; i < 48; i++) {
        st.shake = Math.max(0, SHAKE_TIME - i / 60);
        animateCat(cat, 'shake', i / 60, 0, reducedMotion, 1);
        applyWaterLook(cat, st, i / 60, 1 / 60, reducedMotion, 0, 1);
        if (cat.rotation.z !== 0) rolled = true;
        if (reducedMotion) expect(cat.rotation.z).toBe(0);
      }
      expect(rolled).toBe(!reducedMotion);
      st.shake = 0;
      applyWaterLook(cat, st, 2, 1 / 60, reducedMotion, 0, 1);
      expect(cat.rotation.z).toBe(0);
    }
  });

  it('Hagrid fluffs instead of rolling', () => {
    const cat = buildCat('hagrid');
    const st = { ...createWaterState(), shake: SHAKE_TIME };
    for (let i = 0; i < 30; i++) {
      applyWaterLook(cat, st, i / 60, 1 / 60, false, 0, 1);
      expect(cat.rotation.z).toBe(0);
    }
  });

  it('sink eases in, never pops', () => {
    const cat = buildCat('tabby');
    const st = { ...createWaterState(), mode: 'swim' };
    const target = sinkTarget(cat, 'swim');
    expect(target).toBeGreaterThan(0);
    let prev = st.sink;
    for (let i = 0; i < 120; i++) {
      applyWaterLook(cat, st, i / 60, 1 / 60, true, 0, 1);
      expect(Math.abs(st.sink - prev)).toBeLessThanOrEqual(target * (1 - Math.exp(-SINK_RATE / 60)) + 1e-9);
      prev = st.sink;
    }
    expect(st.sink).toBeCloseTo(target, 3);
    // ...and comes back up to dry
    st.mode = 'dry';
    for (let i = 0; i < 120; i++) applyWaterLook(cat, st, i / 60, 1 / 60, true, 0, 1);
    expect(st.sink).toBeCloseTo(0, 6);
  });
});

describe('waterFit', () => {
  it('is the same wherever the cat stands', () => {
    const here = waterFit(buildCat('tabby'));
    const cat = buildCat('tabby');
    cat.position.set(10, 0, -5);
    cat.rotation.y = 1.2;
    const there = waterFit(cat);
    expect(there.torsoMin).toBeCloseTo(here.torsoMin, 9);
    expect(there.torsoH).toBeCloseTo(here.torsoH, 9);
    expect(cat.position.toArray()).toEqual([10, 0, -5]);
    expect(cat.rotation.y).toBe(1.2);
    expect(cat.userData.waterFit).toBe(there);
  });

  it('leaves the pose it found', () => {
    const a = buildCat('calico');
    const b = buildCat('calico');
    animateCat(a, 'swim', 0.9, 1.2);
    animateCat(b, 'swim', 0.9, 1.2);
    waterFit(a);
    expect(fingerprintCat(a)).toEqual(fingerprintCat(b));
  });

  it('is measured in rig units, so the sink scales with the cat', () => {
    for (const b of ['tabby', 'mainecoon', 'hagrid']) {
      const cat = buildCat(b);
      const fit = waterFit(cat);
      const k = WATER_FIT[b === 'hagrid' ? 'hagrid' : 'cat'];
      expect(sinkTarget(cat, 'dry')).toBe(0);
      for (const mode of ['wade', 'swim']) {
        expect(sinkTarget(cat, mode)).toBeCloseTo(Math.max(0, cat.scale.y * (fit.torsoMin + k[mode] * fit.torsoH) - WATERLINE), 12);
      }
    }
  });
});

describe('the new poses', () => {
  it('a cat shaking as it walks keeps its gait', () => {
    for (const b of ['tabby', 'digit']) {
      const shake = buildCat(b);
      const walk = buildCat(b);
      for (const t of [0.2, 1.3, 2.7]) {
        animateCat(shake, 'shake', t, 2, false, 1);
        animateCat(walk, 'follow', t, 2, false);
        const ls = shake.userData.parts.legs, lw = walk.userData.parts.legs;
        for (let i = 0; i < 4; i++) {
          expect(ls[i].rotation.x).toBe(lw[i].rotation.x);
          expect(ls[i].scale.y).toBe(lw[i].scale.y);
        }
      }
    }
  });

  it('the shake reads amount; zero amount is a still head and ears', () => {
    const cat = buildCat('tabby');
    animateCat(cat, 'shake', 0.3, 0, false, 0);
    const { head, earL, earR } = cat.userData.parts;
    expect(head.rotation.z).toBe(0);
    expect(earL.rotation.z).toBe(0.22);
    expect(earR.rotation.z).toBe(-0.22);
    animateCat(cat, 'shake', 0.3, 0, false, 1);
    expect(head.rotation.z).not.toBe(0);
  });

  it('Hagrid fluffs his feathers', () => {
    const cat = buildCat('hagrid');
    const [bsx, bsy] = cat.userData.base.bodyScale;
    animateCat(cat, 'shake', 0.1, 0, false, 1);
    const { body, head } = cat.userData.parts;
    expect(body.scale.x).toBeGreaterThan(bsx);
    expect(body.scale.y).toBeGreaterThan(bsy);
    expect(head.rotation.x).toBeCloseTo(0.1, 9);
  });

  it('the wading tail is held up out of the water', () => {
    const cat = buildCat('tabby');
    animateCat(cat, 'wade', 1.3, 1.5);
    expect(cat.userData.parts.tail.rotation.x).toBe(-1.0);
  });

  it('wading and swimming have no body bob under reduced motion', () => {
    for (const s of ['wade', 'swim']) {
      const cat = buildCat('tabby');
      const ys = new Set();
      for (let i = 0; i < 30; i++) {
        animateCat(cat, s, i / 30, 1.5, true);
        ys.add(cat.userData.parts.body.position.y);
      }
      expect(ys.size).toBe(1);
    }
  });

  it('the new states are deterministic', () => {
    for (const b of ['tabby', 'persian', 'hagrid']) {
      for (const s of ['wade', 'swim', 'shake']) {
        for (const speed of [0, 1.5]) {
          const a = buildCat(b), c = buildCat(b);
          animateCat(a, s, 1.7, speed, false, 0.6);
          animateCat(c, s, 1.7, speed, false, 0.6);
          expect(fingerprintCat(a)).toEqual(fingerprintCat(c));
        }
      }
    }
  });
});

describe('applyWaterLook amount default', () => {
  it('shaking without an amount leaves rotation.z finite', () => {
    const cat = buildCat('tabby');
    const st = createWaterState();
    st.mode = 'wade';
    st.shake = SHAKE_TIME;
    applyWaterLook(cat, st, 0.37, 1 / 60, false, 0);
    expect(Number.isFinite(cat.rotation.z)).toBe(true);
    expect(cat.rotation.z).not.toBe(0);
  });
});

// Fight moves and scars (Task 6): a fight's pitch and roll reach the group
// here, after the fight has placed the cat (R20); nothing else writes them.
describe('applyWaterLook fight tilt', () => {
  it('sets the fight\'s pitch and roll with yaw outermost, the shake added to the roll', () => {
    const cat = buildCat('tabby');
    const st = createWaterState();
    applyWaterLook(cat, st, 0.5, 1 / 60, false, 0, 1, { pitch: 0.7, roll: -1.2 });
    expect(cat.rotation.order).toBe('YXZ');
    expect(cat.rotation.x).toBe(0.7);
    expect(cat.rotation.z).toBe(-1.2);
    st.shake = SHAKE_TIME;
    applyWaterLook(cat, st, 0.37, 1 / 60, false, 0, 1, { pitch: 0, roll: 0.5 });
    expect(cat.rotation.z).toBeCloseTo(0.5 + SHAKE_ROLL * Math.sin(0.37 * 30), 12);
  });

  it('with no tilt, x is 0 and z is today\'s', () => {
    const cat = buildCat('tabby');
    const st = createWaterState();
    applyWaterLook(cat, st, 0.5, 1 / 60, false, 0, 1, { pitch: 0.7, roll: 1 });
    applyWaterLook(cat, st, 0.5, 1 / 60, false, 0, 1);
    expect(cat.rotation.x).toBe(0);
    expect(cat.rotation.z).toBe(0);
    applyWaterLook(cat, st, 0.5, 1 / 60, false, 0, 1, null);
    expect(cat.rotation.x).toBe(0);
    st.shake = SHAKE_TIME;
    applyWaterLook(cat, st, 0.37, 1 / 60, false, 0, 1, null);
    expect(cat.rotation.z).toBeCloseTo(SHAKE_ROLL * Math.sin(0.37 * 30), 12);
  });
});

// Gorge part 1, Task 9 (R7): applyWaterLook's 9th argument, a slope tilt
// (after the fight's tilt, which wins).
// Without it (or with null) it does exactly what it did before: y and
// rotation.z only, never rotation.x or the order.
describe('applyWaterLook slope tilt', () => {
  const run = (breed, { mode = 'dry', shake = 0, rm = false, pass = false, tilt = null } = {}) => {
    const cat = buildCat(breed);
    const st = createWaterState();
    st.mode = mode;
    st.shake = shake;
    const out = [];
    for (let i = 0; i < 20; i++) {
      const t = 0.37 + i / 60;
      if (pass) applyWaterLook(cat, st, t, 1 / 60, rm, 0.3, 0.7, null, tilt);
      else applyWaterLook(cat, st, t, 1 / 60, rm, 0.3, 0.7);
      out.push([cat.position.y, cat.rotation.x, cat.rotation.y, cat.rotation.z, cat.rotation.order]);
    }
    return out;
  };

  it('with no slope tilt nothing changes', () => {
    for (const breed of ['tabby', 'hagrid']) {
      for (const mode of ['dry', 'wade', 'swim']) {
        for (const shake of [0, SHAKE_TIME]) {
          for (const rm of [false, true]) {
            const today = run(breed, { mode, shake, rm });
            expect(run(breed, { mode, shake, rm, pass: true, tilt: null })).toEqual(today);
            for (const row of today) {
              expect(row[1]).toBe(0);
              expect(row[4]).toBe('XYZ');
            }
          }
        }
      }
    }
  });

  it('with a slope tilt: order YXZ, x is the pitch, z is the roll plus the shake', () => {
    const tilt = { pitch: 0.3, roll: -0.1 };
    for (const shake of [0, SHAKE_TIME]) {
      const today = run('tabby', { mode: 'wade', shake });
      const leaned = run('tabby', { mode: 'wade', shake, pass: true, tilt });
      leaned.forEach((row, i) => {
        expect(row[0]).toBe(today[i][0]); // y is untouched by the tilt
        expect(row[1]).toBe(0.3);
        expect(row[3]).toBe(-0.1 + today[i][3]);
        expect(row[4]).toBe('YXZ');
      });
    }
  });

  it('the slope tilt yields to a fight\'s tilt; with neither it is the fight build\'s look', () => {
    const slope = { pitch: 0.3, roll: -0.1 };
    const fight = { pitch: 0.7, roll: -1.2 };
    for (const shake of [0, SHAKE_TIME]) {
      const a = buildCat('tabby');
      const b = buildCat('tabby');
      const sa = createWaterState();
      const sb = createWaterState();
      sa.shake = sb.shake = shake;
      for (let i = 0; i < 10; i++) {
        const t = 0.37 + i / 60;
        applyWaterLook(a, sa, t, 1 / 60, false, 0.3, 0.7, fight, slope);
        applyWaterLook(b, sb, t, 1 / 60, false, 0.3, 0.7, fight);
        expect([a.position.y, a.rotation.x, a.rotation.y, a.rotation.z, a.rotation.order])
          .toEqual([b.position.y, b.rotation.x, b.rotation.y, b.rotation.z, b.rotation.order]);
      }
      // with neither, exactly the fight build's no-tilt look (x 0, z the shake)
      applyWaterLook(a, sa, 0.5, 1 / 60, false, 0.3, 0.7, null, null);
      applyWaterLook(b, sb, 0.5, 1 / 60, false, 0.3, 0.7);
      expect([a.position.y, a.rotation.x, a.rotation.z, a.rotation.order])
        .toEqual([b.position.y, b.rotation.x, b.rotation.z, b.rotation.order]);
      expect(a.rotation.x).toBe(0);
    }
  });
});

// The wet shake runs head to tail (cat/shakewave.js): look only.
describe('the shake travels down the body', () => {
  const N = 48; // one whole shake at 60 fps
  const frame = (/** @type {THREE.Object3D} */ cat, /** @type {number} */ i, amountOf = (/** @type {number} */ p) => Math.sin(Math.PI * p)) => {
    const p = i / N;
    cat.userData.shakeP = p > 0 ? p : undefined;
    animateCat(cat, 'shake', i / 60, 0, false, amountOf(p));
    const { head, earL, tailPivots } = cat.userData.parts;
    return { head: head.rotation.z, ear: earL.rotation.z, tail: tailPivots.map((/** @type {THREE.Object3D} */ q) => q.rotation.y) };
  };
  const run = () => { const cat = buildCat('tabby'); const rows = []; for (let i = 0; i <= N; i++) rows.push(frame(cat, i)); return rows; };
  // the swing's size around each frame: the largest |angle| within one beat (13 frames)
  const swing = (/** @type {number[]} */ a) => a.map((_, i) => Math.max(...a.slice(Math.max(0, i - 6), i + 7).map(Math.abs)));
  const peakAt = (/** @type {number[]} */ a) => swing(a).indexOf(Math.max(...swing(a)));

  it('the head peaks before the tail, by a fixed number of frames', () => {
    const rows = run();
    const head = rows.map((r) => r.head), tail = rows.map((r) => r.tail[r.tail.length - 1]);
    const delay = peakAt(tail) - peakAt(head);
    expect(delay).toBeGreaterThanOrEqual(3);
    expect(delay).toBeLessThanOrEqual(10);
    expect(run().map((r) => r.head)).toEqual(head); // the same t gives the same pose
  });

  it('the tail end swings wider than the head', () => {
    const widest = (/** @type {number[]} */ a) => Math.max(...a.map(Math.abs));
    const rows = run();
    expect(widest(rows.map((r) => r.tail[r.tail.length - 1]))).toBeGreaterThan(widest(rows.map((r) => r.head)));
  });

  it('at amount 0 every joint is at rest, and the shake ends at rest', () => {
    const cat = buildCat('tabby');
    const { body, head, earL, earR, tailPivots } = cat.userData.parts;
    for (const p of [undefined, 0.3, 0.6]) {
      cat.userData.shakeP = p;
      animateCat(cat, 'shake', 0.37, 0, false, 0);
      expect([head.rotation.z, earL.rotation.z, earR.rotation.z, body.rotation.z, ...tailPivots.map((/** @type {THREE.Object3D} */ q) => q.rotation.y)]).toEqual([0, 0.22, -0.22, 0, ...tailPivots.map(() => 0)]);
    }
    const end = frame(cat, N, () => 0.5); // progress 1: the wave is over whatever amount says
    expect([end.head, end.ear, ...end.tail]).toEqual([0, 0.22, ...end.tail.map(() => 0)]);
  });

  it('reduced motion still draws no shake, and Hagrid keeps his fluff', () => {
    expect(waterPose('follow', { ...createWaterState(), shake: SHAKE_TIME }, { reducedMotion: true })).toBe('follow');
    const hen = buildCat('hagrid');
    hen.userData.shakeP = 0.5;
    animateCat(hen, 'shake', 0.1, 0, false, 1);
    const { body, head } = hen.userData.parts;
    const [bsx, bsy, bsz] = hen.userData.base.bodyScale;
    const fluff = 1 + 0.12 * (0.5 + 0.5 * Math.sin(0.1 * 18));
    expect([body.scale.x, body.scale.y, body.scale.z, head.rotation.x]).toEqual([bsx * fluff, bsy * fluff, bsz, 0.1]);
  });
});

describe('wading steps: paws lift one at a time (cat motion)', () => {
  const SPEED = 1.5, N = 48, period = (2 * Math.PI) / ((4.5 + SPEED * 1.4) * 0.55);
  const v = new THREE.Vector3();
  const pawY = (cat) => { cat.updateMatrixWorld(true); return cat.userData.parts.legs.map((l) => l.userData.paw.getWorldPosition(v).y); };
  const stride = (breed = 'tabby', reducedMotion = false) => {
    const cat = buildCat(breed), rows = [];
    for (let k = 0; k < N; k++) {
      animateCat(cat, 'wade', 3 + (k / N) * period, SPEED, reducedMotion);
      const { head, body } = cat.userData.parts;
      rows.push({ paws: pawY(cat), head: head.position.y, body: body.position.y });
    }
    return rows;
  };
  const standing = () => { const cat = buildCat('tabby'); animateCat(cat, 'wade', 1.3, 0); return pawY(cat); };

  it('the four paws peak at four different phases', () => {
    const rows = stride();
    const peaks = [0, 1, 2, 3].map((i) => rows.reduce((best, r, k) => (r.paws[i] > rows[best].paws[i] ? k : best), 0));
    expect(new Set(peaks).size).toBe(4);
  });

  it('each paw rises above its planted height and comes back to it exactly', () => {
    const rows = stride(), planted = standing();
    for (let i = 0; i < 4; i++) {
      const ys = rows.map((r) => r.paws[i]);
      expect(Math.max(...ys) - planted[i]).toBeGreaterThan(0.05);
      expect(Math.min(...ys)).toBeCloseTo(planted[i], 9);
      expect(ys.filter((y) => Math.abs(y - planted[i]) < 1e-9).length).toBeGreaterThan(N / 2); // down for more than half the stride
    }
  });

  it("the head's height does not follow the body's bob", () => {
    const rows = stride();
    const span = (k) => Math.max(...rows.map((r) => r[k])) - Math.min(...rows.map((r) => r[k]));
    expect(span('body')).toBeGreaterThan(0.005);
    expect(span('head')).toBeLessThan(1e-9);
    const still = buildCat('tabby'); animateCat(still, 'wade', 1.3, 0);
    expect(rows[0].head).toBeLessThan(still.userData.parts.head.position.y); // a touch lower than standing in the water
  });

  it('is deterministic for the same t', () => {
    const a = buildCat('tabby'), b = buildCat('tabby');
    animateCat(a, 'wade', 2.7, SPEED); animateCat(b, 'wade', 9.9, SPEED); animateCat(b, 'wade', 2.7, SPEED);
    expect(pawY(a)).toEqual(pawY(b));
    expect(a.userData.parts.body.position.toArray()).toEqual(b.userData.parts.body.position.toArray());
    expect(a.userData.parts.head.position.toArray()).toEqual(b.userData.parts.head.position.toArray());
  });

  it('reducedMotion keeps the legs still and the body inside today\'s wade limits', () => {
    const rows = stride('tabby', true), planted = standing(), cat = buildCat('tabby');
    for (const r of rows) r.paws.forEach((y, i) => expect(y).toBeCloseTo(planted[i], 9));
    expect(new Set(rows.map((r) => r.body)).size).toBe(1);
    expect(rows[0].body).toBeLessThanOrEqual(cat.userData.base.bodyY + 0.028);
  });

  it('standing still in water is today\'s pose', () => {
    const cat = buildCat('tabby'), { legs, head, tail, body } = cat.userData.parts, base = cat.userData.base;
    animateCat(cat, 'wade', 1.3, 0);
    expect(head.position.y).toBeCloseTo(base.headPos[1] + 0.03, 3);
    expect(head.position.z).toBeCloseTo(base.headPos[2], 3);
    expect(head.rotation.x).toBeCloseTo(-0.08, 3);
    expect(tail.rotation.x).toBeCloseTo(-1.0, 3);
    expect(body.position.y).toBeCloseTo(base.bodyY, 3);
    expect(body.rotation.z).toBeCloseTo(0, 3);
    for (const l of legs) expect(l.rotation.x).toBeCloseTo(0, 3);
  });

  it('the stepping tail sways quicker than the standing one', () => {
    const swing = (speed) => {
      const cat = buildCat('tabby'); let crossings = 0, last = 0;
      for (let k = 0; k < 400; k++) { animateCat(cat, 'wade', k * 0.01, speed); const y = cat.userData.parts.tailPivots[2].rotation.y; if (last < 0 !== y < 0) crossings++; last = y; }
      return crossings;
    };
    expect(swing(SPEED)).toBeGreaterThan(swing(0));
  });

  it('Hagrid wades exactly as before: the ordinary walk gait, a bigger step, one hop', () => {
    const hen = buildCat('hagrid'), { legs, body, head } = hen.userData.parts, base = hen.userData.base;
    const t = 2.3, freq = (4.5 + SPEED * 1.4) * 0.7, amp = Math.min(0.75, (0.25 + SPEED * 0.09) * 1.5);
    animateCat(hen, 'wade', t, SPEED);
    const phase = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
    legs.forEach((l, i) => expect(l.rotation.x).toBe(Math.sin(t * freq + phase[i]) * amp));
    expect(body.position.y).toBe(base.bodyY + Math.abs(Math.sin(t * freq)) * 0.028);
    expect(body.rotation.z).toBe(Math.sin(t * freq * 0.5) * 0.03);
    expect(head.position.y).toBe(base.headPos[1] + 0.03);
    expect(head.rotation.x).toBe(-0.08);
  });
});
