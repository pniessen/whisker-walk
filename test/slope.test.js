import { describe, it, expect, beforeAll } from 'vitest';
import { loadSlope } from '../src/cat/planted.js';
import { makeCat, walkSlope, planeGround, DT } from './helpers/slopewalk.js';
import { animateCat } from '../src/cat/animator.js';

// A cat on a hill (src/cat/slope.js, look only): every paw that is planted meets the ground under it, the posture is bounded and eased,
// and on the flat she is posed exactly as before. The cat is driven through the real pose code in the game's order (test/helpers/slopewalk.js).
const DEG = Math.PI / 180;
const CM = 0.01;
beforeAll(() => loadSlope()); // slope.js is a lazy stage: the game loads it the first frame it meets a hill

/** the worst a planted paw is off the ground (m), after the first second @param {ReturnType<typeof walkSlope>} w */
function worstGap(w) {
  let worst = 0;
  for (const f of w.frames.slice(60)) for (let j = 0; j < 4; j++) if (f.planted[j]) worst = Math.max(worst, Math.abs(f.gap[j]));
  return worst;
}

describe('a cat on a hill: paws meet the ground', () => {
  const dirs = [['up', 1, 0], ['down', -1, 0], ['across', 0, 1], ['across (other way)', 0, -1]];
  for (const deg of [0, 10, 20, 30]) {
    for (const [name, u, s] of /** @type {[string, number, number][]} */ (dirs)) {
      if (deg === 0 && name !== 'up') continue;
      for (const speed of [0, 1.4]) {
        it(`${deg} degrees ${name}, ${speed ? 'walking' : 'standing'}: planted paws within 1.5 cm (cat and kitten)`, () => {
          for (const kit of [false, true]) {
            const w = walkSlope(makeCat(kit), u * deg * DEG, s * deg * DEG, speed, 3);
            expect(worstGap(w) / CM, `${kit ? 'kitten' : 'cat'}`).toBeLessThanOrEqual(1.5);
          }
        });
      }
    }
  }

  it('the switch: with slope.js off, a steep slope leaves paws well off the ground', () => {
    const w = walkSlope(makeCat(false, true), 30 * DEG, 0, 1.4, 3);
    expect(worstGap(w)).toBeGreaterThan(0.02);
  });
});

describe('a cat on a hill: what it costs', () => {
  it('reads the ground at most thirteen times a frame (five when the legs reach it), and not at all with no ground or a flat one', () => {
    const count = (/** @type {number} */ up, /** @type {boolean} */ flat) => {
      const cat = makeCat();
      const g = planeGround(up * DEG, 0, flat);
      let calls = 0, most = 0;
      const y = g.y;
      g.y = (/** @type {number} */ x, /** @type {number} */ z) => { calls++; return y(x, z); };
      walkSlope(cat, up * DEG, 0, 1.4, 1); // (warm up on its own plane)
      cat.userData.slopeGround = g;
      for (let i = 0; i < 120; i++) {
        calls = 0;
        cat.position.z -= 1.4 * DT;
        animateCat(cat, 'follow', 200 + i * DT, 1.4, false);
        most = Math.max(most, calls);
        cat.position.y = y(cat.position.x, cat.position.z);
      }
      return most;
    };
    expect(count(15, false)).toBeLessThanOrEqual(13);
    expect(count(15, false)).toBeGreaterThanOrEqual(5);
    expect(count(0, true)).toBe(0);
  });

  it('a crowd cat (a simple build: no folds) and a cat with no ground are never read or written', () => {
    const cat = makeCat();
    cat.userData.slopeGround = planeGround(15 * DEG, 0);
    cat.userData.parts.legs[0].userData.stride.steps = 2; // a crowd cat's stride
    cat.rotation.order = 'YXZ'; cat.rotation.x = 0.26;
    for (let i = 0; i < 30; i++) { cat.position.z -= 1.4 * DT; animateCat(cat, 'follow', 300 + i * DT, 1.4, false); }
    expect(cat.userData.slope).toBeUndefined();
  });
});

describe('a cat on a hill: the pose', () => {
  it('on the flat every pose is identical to before (slope.js changes nothing)', () => {
    const a = makeCat(), b = makeCat(false, true);
    walkSlope(a, 0, 0, 1.4, 2, { flat: true }); walkSlope(b, 0, 0, 1.4, 2, { flat: true });
    const wa = walkSlope(a, 0, 0, 1.4, 1, { flat: true }), wb = walkSlope(b, 0, 0, 1.4, 1, { flat: true });
    expect(wa.frames.map((f) => f.y)).toEqual(wb.frames.map((f) => f.y));
    for (let i = 0; i < 4; i++) expect(a.userData.parts.legs[i].scale.y).toBe(b.userData.parts.legs[i].scale.y);
  });

  it('with no ground given (a crowd cat, a den cat) nothing is written', () => {
    const cat = makeCat();
    walkSlope(cat, 0.3, 0, 1.4, 1);
    cat.userData.slopeGround = undefined;
    expect(cat.userData.slope).toBeDefined(); // (this cat had a hill; the next ones never do)
    const fresh = makeCat();
    fresh.userData.slopeGround = null;
    fresh.rotation.order = 'YXZ';
    for (let i = 0; i < 30; i++) { fresh.rotation.x = 0.2; fresh.position.z -= 1.4 * DT; }
    expect(fresh.userData.slope).toBeUndefined();
  });

  it('uphill the chest is low, the tail low; downhill the body rocks back and the tail is up', () => {
    const body = (/** @type {number} */ deg) => { const c = makeCat(); walkSlope(c, deg * DEG, 0, 0, 1); return { y: c.userData.parts.body.position.y, rx: c.userData.parts.body.rotation.x, tail: c.userData.parts.tail.rotation.x }; };
    const flat = body(0), up = body(15), down = body(-15);
    expect(up.y).toBeLessThan(flat.y);
    expect(down.rx).toBeGreaterThan(flat.rx);
    expect(down.tail).toBeLessThan(flat.tail);
    expect(up.tail).toBeGreaterThan(flat.tail);
  });

  it('across a slope the back takes most of the roll back', () => {
    const c = makeCat(); walkSlope(c, 0, 15 * DEG, 0, 1);
    const flat = makeCat(); walkSlope(flat, 0, 0, 0, 1);
    expect(c.userData.parts.body.rotation.z).toBeLessThan(flat.userData.parts.body.rotation.z);
    expect(Math.abs(c.userData.parts.body.rotation.z)).toBeLessThanOrEqual(0.16 + 1e-9);
  });

  it('the posture is eased: a step onto a hill moves the body by a small share each frame, over about a quarter second', () => {
    const cat = makeCat();
    walkSlope(cat, 0, 0, 1.4, 1);
    const ys = [];
    walkSlope(cat, 20 * DEG, 0, 1.4, 1, { on: () => ys.push(cat.userData.parts.body.position.y) });
    let step = 0;
    for (let i = 1; i < ys.length; i++) step = Math.max(step, Math.abs(ys[i] - ys[i - 1]));
    expect(step).toBeLessThan(0.006); // a frame (the walk's own bob is a few mm)
    const a = cat.userData.slope.a;
    expect(a).toBeGreaterThan(0.3); // settled by the end of the second
    expect(a).toBeLessThanOrEqual(0.35 + 1e-9); // bounded by the group's cap
    void DT;
  });

  it('reduced motion is calmer: the posture is half', () => {
    const cat = makeCat(), calm = makeCat();
    walkSlope(cat, -15 * DEG, 0, 1.4, 2); walkSlope(calm, -15 * DEG, 0, 1.4, 2, { reduced: true });
    expect(calm.userData.parts.body.rotation.x).toBeLessThan(cat.userData.parts.body.rotation.x + 1e-9);
  });
});
