import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setIdleLife } from '../src/cat/animator.js';
import { installIdleLife, idleClock, IDLE } from '../src/cat/idlelife.js';
import { PRESETS } from './helpers/catfingerprint.js';
import { closeDiffs } from './helpers/closeto.js';

// polish-pose Task 1 (2026-11-02): the napping tail lies flush and curls
// round. Before, the nap lowered the body 10 cm and squashed it, but the tail
// root stayed where the standing cat carries it (~12 cm over the lowered rump)
// and the chain stuck straight out sideways in the air. Now the root rides the
// posed torso at the rump (torso.js NAP_TAIL, as the sit's SIT_TAIL), the
// chain lies low on the ground and curls round the cat's side toward the head,
// nose to tail. Cats with folds only: Hagrid's fan rides his body already
// (rideTail) and keeps his nap tail. The nap breathes (body.scale.y) and the
// tip may sway, so every check sweeps t 0..3 by 0.25. Every measure is in the
// cat's own frame (world / cat.scale.x), so Digit (scale 0.82) is judged by
// her own size.

const BREEDS = PRESETS.filter((b) => b !== 'hagrid');
const CASES = BREEDS.flatMap((b) => [false, true].map((simple) => [b, simple]));
const TS = Array.from({ length: 13 }, (_, i) => i * 0.25);

const v = new THREE.Vector3();
const world = (o, s) => o.getWorldPosition(new THREE.Vector3()).divideScalar(s);
// Every vertex of tail link i, cat frame.
const linkVerts = (cat, i) => {
  const seg = cat.userData.parts.tailPivots[i].children[0], p = seg.geometry.attributes.position, out = [];
  for (let k = 0; k < p.count; k++) out.push(v.fromBufferAttribute(p, k).applyMatrix4(seg.matrixWorld).divideScalar(cat.scale.x).clone());
  return out;
};
// The torso's top (body + underside vertices), cat frame.
const torsoTop = (cat) => {
  const { body, underside } = cat.userData.parts, s = cat.scale.x;
  let top = -Infinity;
  for (const m of [body, underside]) {
    const p = m.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) top = Math.max(top, v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).y / s);
  }
  return top;
};
// How far a cat-frame point P lies outside (+) or inside (-) the torso
// (body + underside), along the line from the torso's centre through P
// (test/catsitupright.test.js): a ray cast from 1 m out back toward the
// centre meets the outer surface first (the faces are one-sided).
const ray = new THREE.Raycaster();
const outside = (cat, P) => {
  const { body, underside } = cat.userData.parts, s = cat.scale.x;
  const C = body.getWorldPosition(new THREE.Vector3());
  const Pw = P.clone().multiplyScalar(s), dir = Pw.clone().sub(C).normalize();
  const F = Pw.clone().addScaledVector(dir, 1);
  ray.set(F, dir.clone().negate());
  const hit = ray.intersectObjects([body, underside], false)[0];
  if (!hit) return Infinity;
  return (hit.distance - F.distanceTo(Pw)) / s; // + : the surface lies beyond P, so P is outside
};
const napAt = (cat, t) => {
  animateCat(cat, 'nap', t, 0, false);
  cat.updateMatrixWorld(true);
};

describe('the napping tail lies flush and curls round (polish-pose Task 1)', () => {
  it.each(CASES)('%s (simple %s): the root sits in the rump, within 3 cm of its surface', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    for (const t of TS) {
      napAt(cat, t);
      const root = world(cat.userData.parts.tail, cat.scale.x);
      expect(root.z, `t ${t}: at the rump, behind the torso centre`).toBeGreaterThan(world(cat.userData.parts.body, cat.scale.x).z);
      const d = outside(cat, root);
      expect(d, `t ${t}: not more than 3 cm out of the fur`).toBeLessThanOrEqual(0.03);
      expect(d, `t ${t}: not more than 3 cm under it`).toBeGreaterThanOrEqual(-0.03);
    }
  }, 120_000);

  it.each(CASES)('%s (simple %s): the tail lies low, on the ground and never over the back', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    for (const t of TS) {
      napAt(cat, t);
      const top = torsoTop(cat);
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < 5; i++) for (const p of linkVerts(cat, i)) { low = Math.min(low, p.y); high = Math.max(high, p.y); }
      expect(low, `t ${t}: no tail in the ground`).toBeGreaterThanOrEqual(-0.005);
      expect(high, `t ${t}: no tail over the torso's top`).toBeLessThanOrEqual(top);
      const tip = world(cat.userData.parts.tailPivots[4], cat.scale.x);
      expect(tip.y, `t ${t}: the tip lies low`).toBeLessThanOrEqual(0.10);
    }
  }, 120_000);

  it.each(CASES)('%s (simple %s): the tip curls round the side toward the head', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    for (const t of TS) {
      napAt(cat, t);
      const { tail, tailPivots } = cat.userData.parts;
      const root = world(tail, cat.scale.x), tip = world(tailPivots[4], cat.scale.x);
      expect(tip.z, `t ${t}: the tip forward of the root`).toBeLessThan(root.z - 0.15);
      expect(Math.abs(tip.x), `t ${t}: the tip beside the cat`).toBeGreaterThanOrEqual(0.12);
    }
  }, 120_000);

  // Cat look, round 2 (2026-12-06): nose to tail. The lying tail is longer
  // (torso.js NAP_TAIL.stretch) and the head turned round to it (NAP), so the
  // tail's end lies under the nose seen from above: within 13 cm of it, a
  // plume's (it keeps further off the flank) within 23 cm (it was 57 cm away,
  // at the middle of the flank), on the head's side.
  it.each(CASES)('%s (simple %s): the tail reaches round to the nose', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    for (const t of TS) {
      napAt(cat, t);
      const { head, tailPivots } = cat.userData.parts, s = cat.scale.x;
      const nose = new THREE.Vector3(0, -0.022, -0.232).applyMatrix4(head.matrixWorld).divideScalar(s);
      const end = new THREE.Vector3(0, 0, 0.14).applyMatrix4(tailPivots[4].matrixWorld).divideScalar(s);
      expect(Math.hypot(end.x - nose.x, end.z - nose.z), `t ${t}`).toBeLessThanOrEqual(cat.userData.base.tailPlume ? 0.23 : 0.13);
      expect(end.x, `t ${t}: on the left, under the turned face`).toBeLessThan(-0.25);
    }
  }, 120_000);

  it.each(CASES)('%s (simple %s): past the root, the tail stays 1.5 cm clear of the torso', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    for (const t of TS) {
      napAt(cat, t);
      for (let i = 1; i < 5; i++) {
        let worst = Infinity;
        for (const p of linkVerts(cat, i)) worst = Math.min(worst, outside(cat, p));
        expect(worst, `t ${t}: link ${i} outside the torso`).toBeGreaterThanOrEqual(0.015);
      }
    }
  }, 120_000);

  it.each(CASES)('%s (simple %s): nap → follow puts the tail back exactly', (b, simple) => {
    const cat = buildCat(b, undefined, { simple });
    animateCat(cat, 'nap', 1.0, 0, false);
    animateCat(cat, 'follow', 2.1, 0, false);
    const fresh = buildCat(b, undefined, { simple });
    animateCat(fresh, 'follow', 2.1, 0, false);
    const P = cat.userData.parts, F = fresh.userData.parts;
    expect(P.tail.position.toArray()).toEqual(F.tail.position.toArray());
    expect(P.tail.rotation.toArray()).toEqual(F.tail.rotation.toArray());
    P.tailPivots.forEach((p, i) => expect(p.rotation.toArray(), `pivot ${i}`).toEqual(F.tailPivots[i].rotation.toArray()));
  });

  // Ruling P1: Hagrid's fan rides his body (rideTail) and keeps his nap tail.
  // Read from the tree before this change (a6f7971). The root's y comes
  // through sin() and the body's matrix, so it is compared within 1e-9
  // (closeDiffs): Linux CI can round its last digit differently.
  it('Hagrid keeps his nap tail', () => {
    const cat = buildCat('hagrid');
    animateCat(cat, 'nap', 1.3, 0, false);
    const { tail, tailPivots } = cat.userData.parts;
    expect(closeDiffs(tail.position.toArray(), [0, 0.3872391733223395, 0.2848])).toEqual([]);
    expect(tail.rotation.toArray().slice(0, 3)).toEqual([-0.12, 0, 0]);
    expect(tailPivots.map((p) => p.rotation.toArray().slice(0, 3))).toEqual([[0, 0.55, 0], [0, 0.55, 0], [0, 0.55, 0], [0, 0.55, 0], [0, 0.55, 0]]);
  });
});

// The napping cat dreams (look only, src/cat/idlelife.js dream): paw twitches, an ear flick,
// a tail-tip flick and a deeper breath that settles as a sigh, on the cat's own seeded timers.
// The idle life is installed for these rows only (the rows above pin the plain nap). "Plain"
// is today's nap: the same animator and cat clock, with no idle life.
describe('the napping cat dreams', () => {
  beforeAll(() => installIdleLife());
  afterAll(() => setIdleLife(null, (_c, t) => t));
  const DT = Array.from({ length: 801 }, (_, i) => i * 0.05); // 0..40 s
  const seeded = (seed, b = 'tabby') => { const c = buildCat(b); c.userData.idleSeed = seed; return c; };
  const snap = (cat) => {
    const { body, head, legs, earL, earR, tailPivots } = cat.userData.parts;
    return [...body.position.toArray(), ...body.rotation.toArray().slice(0, 3), ...body.scale.toArray(), ...head.position.toArray(), ...head.rotation.toArray().slice(0, 3),
      legs[0].rotation.x, legs[1].rotation.x, earL.rotation.x, earL.rotation.z, earR.rotation.x, earR.rotation.z, ...tailPivots.map((p) => p.rotation.y)];
  };
  const PAW = 15, EAR = 17, TIP = (cat) => 21 + cat.userData.parts.tailPivots.length - 1, SCALE = 6;
  const run = (cat, t, rm = false) => { animateCat(cat, 'nap', t, 0, rm); return snap(cat); };
  const plain = (cat, t) => { setIdleLife(null, idleClock); const out = run(cat, t); installIdleLife(); return out; };
  const maxDiff = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

  it('is a pure function of (seed, t): the same seed and t pose alike, other seeds differ', () => {
    for (const t of [0, 3.3, 11.7, 25.2]) expect(run(seeded(5), t)).toEqual(run(seeded(5), t));
    const a = seeded(5), b = seeded(6);
    expect(DT.some((t) => maxDiff(run(a, t), run(b, t)) > 1e-3)).toBe(true);
  });

  it('at t 0 the nap pose is exactly the plain one, and reducedMotion keeps the plain loaf', () => {
    expect(run(seeded(5), 0)).toEqual(plain(seeded(5), 0));
    for (const t of DT.filter((_, i) => i % 7 === 0)) expect(run(seeded(5), t, true), `t ${t}`).toEqual(plain(seeded(5), t));
  });

  it('dreams for real: paws, an ear, the tail tip and the sigh all show within 40 s', () => {
    const cat = seeded(5), ref = seeded(5);
    let paw = 0, ear = 0, tip = 0, sigh = 0;
    for (const t of DT) {
      const a = run(cat, t), b = plain(ref, t);
      paw = Math.max(paw, Math.abs(a[PAW] - b[PAW]), Math.abs(a[PAW + 1] - b[PAW + 1]));
      ear = Math.max(ear, Math.abs(a[EAR + 1] - b[EAR + 1]), Math.abs(a[EAR + 3] - b[EAR + 3]));
      tip = Math.max(tip, Math.abs(a[TIP(cat)] - b[TIP(cat)]));
      sigh = Math.max(sigh, a[SCALE + 1] - b[SCALE + 1]);
    }
    expect(paw).toBeGreaterThan(0.05);
    expect(ear).toBeGreaterThan(0.02);
    expect(tip).toBeGreaterThan(0.02);
    expect(sigh).toBeGreaterThan(0.01);
  });

  it("keeps the body and head where today's loaf has them (place, turn, head exact; scale within 0.02)", () => {
    for (const seed of [1, 2, 3]) {
      const cat = seeded(seed), ref = seeded(seed);
      for (const t of DT) {
        const a = run(cat, t), b = plain(ref, t);
        expect(maxDiff(a.slice(0, 6), b.slice(0, 6)), `body place/turn, t ${t}`).toBeLessThan(1e-9);
        expect(maxDiff(a.slice(6, 9), b.slice(6, 9)), `body scale, t ${t}`).toBeLessThanOrEqual(0.02);
        expect(maxDiff(a.slice(9, 15), b.slice(9, 15)), `head, t ${t}`).toBeLessThan(1e-9);
      }
    }
  });

  it('the paw twitch is bounded (under 0.25 rad) and a run lasts under 1.5 s', () => {
    const cat = seeded(9), ref = seeded(9);
    let peak = 0, runStart = -1, longest = 0;
    for (let t = 0; t <= 80; t += 0.05) {
      const a = run(cat, t), b = plain(ref, t);
      const d = Math.max(Math.abs(a[PAW] - b[PAW]), Math.abs(a[PAW + 1] - b[PAW + 1]));
      peak = Math.max(peak, d);
      if (d > 1e-12) { if (runStart < 0) runStart = t; longest = Math.max(longest, t - runStart); } else if (d === 0) runStart = -1;
    }
    expect(peak).toBeGreaterThan(0.05);
    expect(peak).toBeLessThan(0.25);
    expect(longest).toBeLessThan(1.5);
    expect(IDLE.dream.paw.dur[1]).toBeLessThan(1.5);
  });

  it('Hagrid (no folds) keeps his nap exactly', () => {
    const h = seeded(5, 'hagrid'), ref = seeded(5, 'hagrid');
    for (const t of DT.filter((_, i) => i % 5 === 0)) expect(run(h, t), `t ${t}`).toEqual(plain(ref, t));
  });
});
