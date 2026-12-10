import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { setStretchEase, setBodyLook } from '../src/cat/animator.js';
import { napEase, napRoot } from '../src/cat/napease.js';
import { bodyLook } from '../src/cat/catlife.js';
import { stretchEase, stretchShare } from '../src/cat/stretchease.js';
import { purrFlutter, purrFreq, PURR } from '../src/cat/purrflutter.js';
import { purrStep } from '../src/rests.js';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { PRESETS } from './helpers/catfingerprint.js';
import { closeDiffs } from './helpers/closeto.js';
import { gridCover } from './helpers/grid.js';
import { rowsIt } from './helpers/table.js';
import { ready } from './helpers/bvh.js';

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
const CASES = gridCover(BREEDS.flatMap((b) => [false, true].map((simple) => [b, simple])), { seed: 'catnap' }); // PRs: first, last, every breed and both builds, a seeded sample; WW_TEST_GRID=full runs all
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
  const hit = ray.intersectObjects([ready(body), ready(underside)], false)[0];
  if (!hit) return Infinity;
  return (hit.distance - F.distanceTo(Pw)) / s; // + : the surface lies beyond P, so P is outside
};
const napAt = (cat, t) => {
  animateCat(cat, 'nap', t, 0, false);
  cat.updateMatrixWorld(true);
};

describe('the napping tail lies flush and curls round (polish-pose Task 1)', () => {
  rowsIt('every row: the root sits in the rump, within 3 cm of its surface', CASES, (b, simple) => {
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

  rowsIt('every row: the tail lies low, on the ground and never over the back', CASES, (b, simple) => {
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

  rowsIt('every row: the tip curls round the side toward the head', CASES, (b, simple) => {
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
  rowsIt('every row: the tail reaches round to the nose', CASES, (b, simple) => {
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

  rowsIt('every row: past the root, the tail stays 1.5 cm clear of the torso', CASES, (b, simple) => {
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

  rowsIt('every row: nap → follow puts the tail back exactly', CASES, (b, simple) => {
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

// THE WAKE-UP STRETCH EASES IN AND OUT (cat motion, look only; cat/stretchease.js). Her own cat is told how far through
// the second she is (userData.stretchT, set by game/avatar.js); the pose is the standing cat at 0 and 1, today's play
// bow in the hold, and eases between. A cat with no stretchT, and Hagrid, keep the full bow.
describe('the wake-up stretch eases in and out', () => {
  const posed = (b, T, reducedMotion = false, state = 'stretch') => {
    const cat = buildCat(b);
    cat.userData.stretchT = T;
    animateCat(cat, state, 1.3, 0, reducedMotion);
    cat.updateMatrixWorld(true);
    return cat;
  };
  // every joint the pose writes, plus the legs' own limb vertices
  const joints = (cat) => {
    const { body, head, tail, tailPivots, legs } = cat.userData.parts;
    return [
      ...[body, head, tail, ...tailPivots, ...legs].flatMap((o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]),
      ...legs.flatMap((l) => [...(l.children[0]?.geometry?.attributes.position.array ?? [])]),
    ];
  };
  // (the follow pose breathes the torso 1.2%, which the stretch leaves to the idle life: its y scale is not compared)
  const noBreath = (j) => j.map((x, i) => (i === 7 ? 0 : x));
  const maxDiff = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
  const bows = (b) => joints(posed(b, undefined));
  beforeAll(() => setStretchEase(stretchEase));
  afterAll(() => setStretchEase(null));

  rowsIt('every row: at progress 0 and 1 she stands as the idle pose does', BREEDS, (b) => {
    const stand = noBreath(joints(posed(b, undefined, false, 'follow')));
    expect(maxDiff(noBreath(joints(posed(b, 0))), stand)).toBeLessThan(1e-6);
    expect(maxDiff(noBreath(joints(posed(b, 1))), stand)).toBeLessThan(1e-6);
  });

  rowsIt('every row: at the middle she is exactly today\'s full bow, quiver or not', BREEDS, (b) => {
    expect(maxDiff(joints(posed(b, 0.5)), bows(b))).toBe(0);
    expect(maxDiff(joints(posed(b, 0.5, true)), bows(b))).toBe(0);
  });

  rowsIt('every row: height and pitch change one way on the way in and the other on the way out, with no snap', BREEDS, (b) => {
    const at = (T) => { const { body, head } = posed(b, T, true).userData.parts; return [body.position.y, body.rotation.x, head.position.y]; };
    const steps = (from, to) => Array.from({ length: Math.round((to - from) / 0.01) + 1 }, (_, i) => at(from + i * 0.01));
    for (const [from, to] of [[0, 0.33], [0.68, 1]]) {
      const run = steps(from, to);
      for (let k = 0; k < 3; k++) {
        const d = run.slice(1).map((r, i) => r[k] - run[i][k]), sign = Math.sign(run[run.length - 1][k] - run[0][k]);
        expect(d.every((x) => x * sign >= -1e-9), `${b} ${from}-${to} value ${k} goes one way`).toBe(true);
        expect(Math.max(...d.map(Math.abs)), `${b} ${from}-${to} value ${k} snap`).toBeLessThan(k === 1 ? 0.06 : 0.02);
      }
    }
    // the bow builds over about a third of the second
    expect(Math.abs(at(0.33)[1])).toBeCloseTo(Math.abs(at(0.5)[1]), 9);
    expect(Math.abs(at(0.1)[1])).toBeLessThan(Math.abs(at(0.5)[1]) * 0.3);
  });

  it('the hold quivers a little; reducedMotion holds the bow still', () => {
    const still = joints(posed('tabby', 0.5, true));
    const frames = [0.4, 0.45, 0.55, 0.6].map((T) => maxDiff(joints(posed('tabby', T)), still));
    expect(Math.max(...frames)).toBeGreaterThan(1e-4);
    expect(Math.max(...frames)).toBeLessThan(0.05); // a tremble, not a move
    for (const T of [0.4, 0.45, 0.55, 0.6]) expect(maxDiff(joints(posed('tabby', T, true)), still)).toBe(0);
  });

  it('Hagrid keeps his front-down butt-up stretch, whatever the progress', () => {
    const was = joints(posed('hagrid', undefined));
    for (const T of [0, 0.2, 0.5, 1]) expect(maxDiff(joints(posed('hagrid', T)), was)).toBe(0);
  });

  it('a cat with no progress (a remote one) keeps the full bow', () => {
    expect(stretchShare(0.5)).toBe(1);
    setStretchEase(null);
    const off = joints(posed('tabby', undefined));
    setStretchEase(stretchEase);
    expect(maxDiff(joints(posed('tabby', undefined)), off)).toBe(0);
  });
});

// THE NAP IS SETTLED INTO AND GOT UP FROM (cat motion, look only; cat/napease.js). The pose is the loaf in one frame; the ease
// carries one number per cat (how far into the loaf, p) and blends every joint between the other pose and the loaf, front end
// first and head last on the way in over 0.9 s, and the same run back over 0.5 s. Both ends are exactly what the pose writes.
describe('the nap is settled into and got up from', () => {
  const DT = 1 / 60;
  const EASE_CASES = gridCover(BREEDS.map((b) => [b]), { seed: 'catnap-settle' });
  const frame = (cat, state, t, reduced = false) => { animateCat(cat, state, t, 0, reduced); cat.updateMatrixWorld(true); };
  const joints = (cat) => {
    const { body, head, tail, tailPivots, legs, underside } = cat.userData.parts;
    return [
      ...[body, head, tail, ...tailPivots, ...legs].flatMap((o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]),
      ...(underside ? [...underside.scale.toArray(), underside.userData.drop, underside.userData.aside, underside.userData.neckUp] : []),
      ...legs.flatMap((l) => [...(l.children[0]?.geometry?.attributes.position.array ?? [])]),
    ];
  };
  const maxDiff = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
  const watch = (cat) => { const { body, head } = cat.userData.parts; return [body.position.y, body.scale.x, body.scale.y, body.scale.z, head.position.x, head.position.y, head.position.z]; };
  const root = (cat, state) => napRoot(cat, state);
  // today's pose in one frame (no ease installed), for comparing against
  const plain = (b, state, t) => { const c = buildCat(b); setStretchEase(null); setBodyLook(null); frame(c, state, t); setStretchEase(napEase); setBodyLook(root); return joints(c); };
  // her standing pose, then the nap from 1.0 s on: the values at each frame
  const entry = (b, seconds, reduced = false) => {
    const cat = buildCat(b), rows = [];
    frame(cat, 'follow', 1, reduced);
    for (let k = 0; k <= Math.round(seconds / DT); k++) { frame(cat, 'nap', 1 + k * DT, reduced); rows.push({ t: k * DT, w: watch(cat), j: joints(cat) }); }
    return { cat, rows };
  };
  beforeAll(() => { setStretchEase(napEase); setBodyLook(root); });
  afterAll(() => { setStretchEase(null); setBodyLook(null); });

  rowsIt('every row: at 0 s she is the standing pose, after 0.9 s today\'s loaf exactly', EASE_CASES, (b) => {
    const stand = buildCat(b); frame(stand, 'follow', 1);
    const { cat, rows } = entry(b, 1.0);
    expect(maxDiff(rows[0].j, joints(stand))).toBeLessThan(1e-6);
    for (const r of rows.filter((x) => x.t >= 0.9)) expect(maxDiff(r.j, plain(b, 'nap', 1 + r.t))).toBeLessThan(1e-6);
    expect(cat.userData.napRec.p).toBe(1);
  }, 60_000);

  rowsIt('every row: on the way in the drop, squash and head go one way, in steps with no pop', EASE_CASES, (b) => {
    const { rows } = entry(b, 1.0);
    const first = rows[0].w, last = rows[rows.length - 1].w;
    for (let k = 0; k < 7; k++) {
      const sign = Math.sign(last[k] - first[k]);
      for (let i = 1; i < rows.length; i++) {
        const d = (rows[i].w[k] - rows[i - 1].w[k]) * sign;
        expect(d, `${b} value ${k} frame ${i} goes toward the loaf (the sleepy breath's 1.5% aside)`).toBeGreaterThan(-0.002);
        expect(Math.abs(d), `${b} value ${k} frame ${i} steps, not pops`).toBeLessThan(k < 4 ? 0.02 : 0.04); // a pop would be 0.12 (the body) to 0.3 (the head)
      }
    }
    // front end first, head last: at a third of a second the body has gone further than the head
    const share = (k, i) => (rows[i].w[k] - first[k]) / (last[k] - first[k]);
    const at = Math.round(0.3 / DT);
    expect(share(0, at), 'the body is down before the head').toBeGreaterThan(share(5, at) + 0.1);
  }, 60_000);

  rowsIt('every row: the way out lifts back to the standing pose over 0.5 s, head first', EASE_CASES, (b) => {
    const cat = buildCat(b), rows = [];
    frame(cat, 'nap', 1);
    for (let k = 0; k <= 40; k++) { frame(cat, 'follow', 1 + k * DT); rows.push({ t: k * DT, w: watch(cat), j: joints(cat) }); }
    const stand = buildCat(b); frame(stand, 'follow', 1 + 30 * DT);
    expect(maxDiff(rows[0].j, plain(b, 'nap', 1))).toBeLessThan(1e-6);
    expect(maxDiff(rows[Math.round(0.5 / DT)].j, joints(stand))).toBeLessThan(1e-6);
    const first = rows[0].w, last = rows[rows.length - 1].w;
    for (let k = 0; k < 7; k++) {
      const sign = Math.sign(last[k] - first[k]);
      for (let i = 1; i < rows.length; i++) {
        const d = (rows[i].w[k] - rows[i - 1].w[k]) * sign;
        expect(d, `${b} value ${k} frame ${i}`).toBeGreaterThan(-0.002);
        expect(Math.abs(d), `${b} value ${k} frame ${i} pop`).toBeLessThan(0.07);
      }
    }
    const share = (k, i) => (rows[i].w[k] - first[k]) / (last[k] - first[k]);
    expect(share(5, 6), 'the head is up before the body').toBeGreaterThan(share(0, 6) + 0.1);
  }, 60_000);

  it('the same inputs give the same pose', () => {
    const a = entry('tabby', 0.5), b = entry('tabby', 0.5);
    expect(maxDiff(a.rows[20].j, b.rows[20].j)).toBe(0);
  });

  it('a cat that flips idle, nap, idle within a second never pops', () => {
    const cat = buildCat('tabby');
    let prev = null, t = 1;
    const worst = [0, 0, 0];
    const run = (state, seconds) => {
      for (let k = 0; k < Math.round(seconds / DT); k++, t += DT) {
        frame(cat, state, t);
        const { body, head } = cat.userData.parts, now = [body.position.y, body.scale.y, head.position.y];
        if (prev) now.forEach((x, i) => { worst[i] = Math.max(worst[i], Math.abs(x - prev[i])); });
        prev = now;
      }
    };
    run('follow', 0.3); run('nap', 0.4); run('follow', 0.2); run('nap', 0.5); run('follow', 0.4); run('nap', 1.2);
    expect(worst[0], 'body y').toBeLessThan(0.025);
    expect(worst[1], 'body scale y').toBeLessThan(0.015);
    expect(worst[2], 'head y').toBeLessThan(0.05);
  });

  it('waking into the stretch goes on from the loaf, and the cat group never moves', () => {
    setStretchEase((cat, state, bt, rm) => { stretchEase(cat, state, bt, rm); napEase(cat, state, bt, rm); });
    const cat = buildCat('tabby');
    cat.position.set(3, 0.5, -2); cat.rotation.y = 1.1;
    frame(cat, 'nap', 1);
    let prev = watch(cat), worst = 0;
    for (let k = 0; k <= 60; k++) {
      cat.userData.stretchT = k / 60;
      frame(cat, 'stretch', 1 + k * DT);
      worst = Math.max(worst, Math.abs(cat.userData.parts.body.position.y - prev[0]), Math.abs(cat.userData.parts.head.position.y - prev[5]) / 2);
      prev = watch(cat);
    }
    setStretchEase(napEase);
    expect(worst).toBeLessThan(0.03);
    expect(cat.position.toArray()).toEqual([3, 0.5, -2]);
    expect(cat.rotation.y).toBe(1.1);
  });

  it('a nap that cuts into a sit-down keeps the legs the settle drew (cat/sitdown.js lets go after it)', () => {
    const legsAfter = (look) => {
      setBodyLook(look);
      const cat = buildCat('tabby');
      frame(cat, 'follow', 1);
      for (let k = 1; k <= 15; k++) frame(cat, 'perch', 1 + k * DT); // half way down
      expect(look !== bodyLook || cat.userData.sitMove.on).toBe(true);
      frame(cat, 'nap', 1 + 16 * DT);
      return cat.userData.parts.legs.flatMap((l) => [...l.children[0].geometry.attributes.position.array]);
    };
    const whole = legsAfter(bodyLook), alone = legsAfter(root);
    setBodyLook(root);
    expect(maxDiff(whole, alone)).toBeLessThan(1e-6);
  });

  it('reduced motion keeps the one-frame switch, in and out', () => {
    const cat = buildCat('tabby');
    frame(cat, 'follow', 1, true); frame(cat, 'nap', 1.01, true);
    expect(maxDiff(joints(cat), plain('tabby', 'nap', 1.01))).toBeLessThan(1e-6);
    frame(cat, 'follow', 1.02, true);
    expect(maxDiff(joints(cat), plain('tabby', 'follow', 1.02))).toBeLessThan(1e-6);
  });

  it('Hagrid (no folds) keeps the one-frame switch', () => {
    const cat = buildCat('hagrid');
    frame(cat, 'follow', 1); frame(cat, 'nap', 1.01);
    expect(cat.userData.napRec).toBeUndefined();
    expect(maxDiff(joints(cat), plain('hagrid', 'nap', 1.01))).toBe(0);
  });

  it('a cat whose first frame is a nap is the loaf at once', () => {
    const cat = buildCat('tabby');
    frame(cat, 'nap', 5);
    expect(maxDiff(joints(cat), plain('tabby', 'nap', 5))).toBe(0);
  });
});

// The purr you can see (cat motion, look only): a fine, fast flutter of the chest, belly and throat (the underside's scale)
// riding on the slow nap breath, fading in over 0.4 s and out over 0.8 s. Nothing else on the cat moves.
describe('the napping cat shows her purr (cat/purrflutter.js)', () => {
  beforeAll(() => setStretchEase((cat, _state, bt, reduced) => purrFlutter(cat, bt, reduced)));
  afterAll(() => setStretchEase(null));
  const snap = (cat) => {
    const { body, head, tail, legs, earL, earR, underside, tailPivots } = cat.userData.parts;
    const out = [];
    for (const o of [body, head, tail, earL, earR, ...legs, ...tailPivots]) out.push(...o.position.toArray(), ...o.rotation.toArray().slice(0, 3), ...o.scale.toArray());
    return { rest: out, under: underside ? underside.scale.toArray() : [] };
  };
  const nap = (breed, t, purr, reduced = false, seed = undefined) => {
    const cat = buildCat(breed);
    if (seed !== undefined) cat.userData.idleSeed = seed;
    if (purr !== undefined) cat.userData.purr = purr;
    animateCat(cat, 'nap', t, 0, reduced);
    return cat;
  };
  const maxD = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

  it('with the amount 0 (or none) every pose value equals the plain nap', () => {
    for (const t of [0.3, 1.1, 2.7]) {
      const plain = snap(nap('tabby', t, undefined));
      const zero = snap(nap('tabby', t, 0));
      expect(maxD(zero.rest, plain.rest)).toBeLessThan(1e-6);
      expect(maxD(zero.under, plain.under)).toBeLessThan(1e-6);
    }
  });

  it("with the amount 1 only the underside differs: a term of PURR.amp at the cat's own frequency", () => {
    const seed = 12345, f = purrFreq(seed);
    expect(f).toBeGreaterThanOrEqual(22);
    expect(f).toBeLessThanOrEqual(28);
    let peak = 0;
    for (let i = 0; i < 40; i++) {
      const t = 1 + i / 600;
      const plain = snap(nap('tabby', t, 0, false, seed)), on = snap(nap('tabby', t, 1, false, seed));
      expect(maxD(on.rest, plain.rest), `t ${t}: body, head, legs, tail and ears are the plain nap`).toBeLessThan(1e-6);
      const want = PURR.amp * Math.sin(2 * Math.PI * f * t);
      for (let k = 0; k < 3; k++) expect(on.under[k] / plain.under[k] - 1).toBeCloseTo(want, 6);
      peak = Math.max(peak, Math.abs(on.under[0] / plain.under[0] - 1));
    }
    expect(peak).toBeGreaterThan(PURR.amp * 0.5);
    expect(peak).toBeLessThanOrEqual(PURR.amp + 1e-9);
    expect(PURR.amp).toBeLessThan(0.003); // a shimmer: well under a millimetre of a chest 30 cm across
  });

  it('the amount ramps in over 0.4 s and out over 0.8 s with no pop', () => {
    let a = 0, steps = 0, worst = 0;
    while (a < 1) { const n = purrStep(a, true, 1 / 60); worst = Math.max(worst, n - a); a = n; steps++; }
    expect(steps / 60).toBeCloseTo(0.4, 1);
    while (a > 0) { const n = purrStep(a, false, 1 / 60); worst = Math.max(worst, a - n); a = n; }
    expect(worst).toBeLessThan(1 / 60 / 0.4 + 1e-9); // at most 4.2% of the full term per frame
    expect(purrStep(1, false, 0.8)).toBe(0);
    expect(purrStep(1, false, 0.4)).toBeCloseTo(0.5, 9);
    expect(purrStep(0, true, 0.2)).toBeCloseTo(0.5, 9);
  });

  it('two seeds give two frequencies, and the same inputs give the same frame', () => {
    expect(new Set([1, 2, 3, 99, 4242, 777777].map(purrFreq)).size).toBe(6);
    const a = snap(nap('tabby', 1.234, 0.7, false, 5)), b = snap(nap('tabby', 1.234, 0.7, false, 5));
    expect(maxD(a.under, b.under)).toBe(0);
    expect(maxD(a.rest, b.rest)).toBe(0);
  });

  it("reduced motion gets exactly today's pose, and so does Hagrid", () => {
    const plain = snap(nap('tabby', 1.234, 0, true)), calm = snap(nap('tabby', 1.234, 1, true));
    expect(maxD(calm.under, plain.under)).toBe(0);
    expect(maxD(calm.rest, plain.rest)).toBe(0);
    const h0 = snap(nap('hagrid', 1.234, 0)), h1 = snap(nap('hagrid', 1.234, 1));
    expect(maxD(h1.rest, h0.rest)).toBe(0);
  });
});
