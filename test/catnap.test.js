import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { setStretchEase, setBodyLook, setIdleLife, BLINK } from '../src/cat/animator.js';
import { napEase, napRoot } from '../src/cat/napease.js';
import { bodyLook, installCatLife } from '../src/cat/catlife.js';
import { stretchEase, stretchShare } from '../src/cat/stretchease.js';
import { purrFlutter, purrFreq, PURR } from '../src/cat/purrflutter.js';
import { purrStep } from '../src/rests.js';
import { knead, kneadLook, kneadLength, KNEAD } from '../src/cat/knead.js';
import { loafTuck, tuckLook, tuckWait, TUCK } from '../src/cat/loaftuck.js';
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

// Making biscuits (cat motion, look only; cat/knead.js): the first seconds of a nap, the fore paws press in turn.
describe('a settled napping cat kneads before she goes still (cat/knead.js)', () => {
  const pawOf = (cat, i) => { const l = cat.userData.parts.legs[i]; return l.children[l.userData.rest.paw]; };
  const look = (cat) => {
    const { legs, body, head } = cat.userData.parts, out = [body.position.x, body.position.y, body.position.z, body.rotation.x, body.rotation.y, body.rotation.z, body.scale.x, body.scale.y, body.scale.z, head.rotation.x];
    for (const l of legs) for (const c of l.children) out.push(c.position.x, c.position.y, c.position.z, c.rotation.x, c.scale.x, c.scale.y, c.scale.z);
    return out;
  };
  const dist = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
  const mk = (breed, seed) => { const cat = buildCat(breed); cat.userData.idleSeed = seed; return cat; };
  const plainLook = (breed, t, seed, reduced = false) => { const cat = mk(breed, seed); animateCat(cat, 'nap', t, 0, reduced); return look(cat); };
  const step = (cat, t, reduced = false) => { animateCat(cat, 'nap', t, 0, reduced); kneadLook(cat, 'nap', t, reduced); };
  const frames = Array.from({ length: 90 }, (_, i) => i / 20); // 0 .. 4.45 s, a frame gap of 0.05 s

  it('is a pure function of the seconds into the nap and the seed, zero at 0 s and after the last cycle', () => {
    for (const seed of [1, 7, 11, 99, 4242, 123456]) {
      const T = kneadLength(seed);
      expect(T).toBeGreaterThan(2.5); expect(T).toBeLessThan(3.8); // 3 or 4 cycles of about 0.9 s
      for (const s of [0, T, T + 0.001, T + 5, -1]) for (const v of Object.values(knead(s, seed))) expect(Math.abs(v)).toBeLessThan(1e-6);
      expect({ ...knead(1.234, seed) }).toEqual({ ...knead(1.234, seed) });
    }
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(kneadLength)).size).toBeGreaterThan(3); // each cat her own
  });

  it('the left and right fore paws take turns, half a cycle apart', () => {
    const seed = 11, T = kneadLength(seed);
    let both = 0, peakL = 0, peakR = 0, presses = 0, last = 0;
    for (let s = 0.05; s < T; s += 0.01) {
      const { left, right } = knead(s, seed);
      peakL = Math.max(peakL, left); peakR = Math.max(peakR, right);
      both = Math.max(both, Math.min(left, right));
      if (left > 0.5 && last <= 0.5) presses++;
      last = left;
    }
    expect(peakL).toBeGreaterThan(0.9); expect(peakR).toBeGreaterThan(0.9);
    expect(both).toBeLessThan(0.55); // one is up while the other presses
    expect(Math.abs(presses - Math.round(T / KNEAD.cycle))).toBeLessThanOrEqual(1);
    const m = knead(T * 0.4, seed); expect(Math.abs(m.left - m.right)).toBeGreaterThan(0.05); // never in step
  });

  it("the nap's first frame and the settled loaf are exactly today's pose; in between the paws really move", () => {
    const seed = 11, T = kneadLength(seed), cat = mk('tabby', seed);
    let moved = 0;
    for (const t of frames) {
      step(cat, t);
      const d = dist(look(cat), plainLook('tabby', t, seed));
      if (t === 0) expect(d).toBe(0);
      if (t > 0.3 && t < T - 0.3) moved = Math.max(moved, d);
      if (t > T + 0.1) expect(d).toBeLessThan(1e-6);
    }
    expect(moved).toBeGreaterThan(0.01);
    expect(pawOf(cat, 0).scale.x).toBeCloseTo(cat.userData.parts.legs[0].userData.rest.pawScale.x, 9);
  });

  it('presses forward and down, one paw at a time, with the toes spread (a slide and a splay, not a leg swing)', () => {
    const seed = 11, cat = mk('tabby', seed), z = [[], []], y = [[], []], w = [[], []];
    for (let t = 0; t < kneadLength(seed) + 0.2; t += 0.05) {
      step(cat, t);
      [0, 1].forEach((i) => { const p = pawOf(cat, i); z[i].push(p.position.z); y[i].push(p.position.y); w[i].push(p.scale.x); });
    }
    [0, 1].forEach((i) => {
      const slide = Math.max(...z[i]) - z[i][0];
      expect(slide).toBeGreaterThan(0.01); expect(slide).toBeLessThan(0.04);
      expect(z[i][0] - Math.min(...z[i])).toBeLessThan(1e-9); // forward only
      expect(y[i][0] - Math.min(...y[i])).toBeGreaterThan(0.005); // and down
      expect(Math.max(...w[i]) / w[i][0]).toBeGreaterThan(1.05); // toes spread
    });
  });

  it("never changes the cat's place, turn or scale, nor the body's size or place; the head nods down once", () => {
    const seed = 11, cat = mk('tabby', seed), ctrl = mk('tabby', seed);
    cat.position.set(1, 0.2, -3); cat.rotation.y = 0.7; cat.scale.setScalar(0.9);
    let nod = 0, roll = 0;
    for (const t of frames) {
      step(cat, t); animateCat(ctrl, 'nap', t, 0, false);
      expect(cat.position.toArray()).toEqual([1, 0.2, -3]); expect(cat.rotation.y).toBe(0.7); expect(cat.scale.x).toBe(0.9);
      const b = cat.userData.parts.body, c = ctrl.userData.parts.body;
      expect(b.position.toArray()).toEqual(c.position.toArray()); expect(b.scale.toArray()).toEqual(c.scale.toArray());
      expect(b.rotation.x).toBe(c.rotation.x); expect(b.rotation.y).toBe(c.rotation.y);
      const n = cat.userData.parts.head.rotation.x - ctrl.userData.parts.head.rotation.x;
      expect(n).toBeGreaterThanOrEqual(-1e-12); nod = Math.max(nod, n); // down, never up
      roll = Math.max(roll, Math.abs(b.rotation.z - c.rotation.z));
    }
    expect(nod).toBeGreaterThan(0.03); expect(nod).toBeLessThanOrEqual(KNEAD.nod + 1e-9);
    expect(roll).toBeGreaterThan(0.005); expect(roll).toBeLessThanOrEqual(KNEAD.rock + 1e-9); // the shoulders rock a little
  });

  it('a nap that begins later kneads again from its own first frame', () => {
    const cat = mk('tabby', 3);
    for (let t = 100; t < 100.5; t += 0.05) step(cat, t);
    animateCat(cat, 'follow', 100.6, 1, false); kneadLook(cat, 'follow', 100.6, false);
    step(cat, 200);
    expect(dist(look(cat), plainLook('tabby', 200, 3))).toBe(0);
    expect(pawOf(cat, 0).scale.x).toBeCloseTo(cat.userData.parts.legs[0].userData.rest.pawScale.x, 9);
  });

  // The game's own order: pose, the nap's settle (napEase), then the tail root and the kneading (catlife.js).
  describe('with the settle eased in, as the game draws it', () => {
    let kneading = true;
    beforeAll(() => {
      setStretchEase(napEase);
      setBodyLook((cat, state, t, _speed, reduced) => { napRoot(cat, state); if (kneading) kneadLook(cat, state, t, reduced); });
    });
    afterAll(() => { setStretchEase(null); setBodyLook(null); });
    const frame = (cat, state, t, on = true) => { kneading = on; animateCat(cat, state, t, 0, false); };
    // How far a fore paw's centre is from its own limb's nearest point (leg-local): the paw sits on the end of the forearm.
    const gap = (cat, i) => {
      const P = cat.userData.parts.legs[i].children[0].geometry.attributes.position, at = pawOf(cat, i).position;
      let d = Infinity;
      for (let k = 0; k < P.count; k++) d = Math.min(d, v.fromBufferAttribute(P, k).distanceTo(at));
      return d;
    };

    it.each(['tabby', 'digit', 'mainecoon'])('%s: lying down from standing, the fore paws stay on the forearms every frame', (breed) => {
      const seed = 11, cat = mk(breed, seed), ctrl = mk(breed, seed);
      frame(cat, 'follow', 0); frame(ctrl, 'follow', 0, false);
      let kneaded = 0;
      for (let i = 1; i <= 120; i++) { // 6 s: the 0.9 s settle, then the whole spell
        const t = i / 20;
        frame(cat, 'nap', t); frame(ctrl, 'nap', t, false);
        for (const leg of [0, 1]) expect(gap(cat, leg), `leg ${leg} at ${t} s`).toBeLessThanOrEqual(gap(ctrl, leg) + KNEAD.slide);
        const d = dist(look(cat), look(ctrl));
        if (ctrl.userData.napRec.p < 1) expect(d, `still settling at ${t} s`).toBe(0); // no kneading until she is down
        kneaded = Math.max(kneaded, d);
      }
      expect(kneaded).toBeGreaterThan(0.01); // and then she does knead
    });

    it.each(['rainboots', 'socks'])('%s: the fore ones stay laid back along the forearm while she kneads, and after', (feet) => {
      const seed = 11, T = kneadLength(seed), dressed = () => { const c = buildCat('tabby', { feet }); c.userData.idleSeed = seed; return c; };
      const cat = dressed(), ctrl = dressed();
      let pressed = 0;
      for (let i = 0; i <= 90; i++) {
        const t = i / 20;
        frame(cat, 'nap', t); frame(ctrl, 'nap', t, false);
        for (const leg of [0, 1]) {
          const p = pawOf(cat, leg), c = pawOf(ctrl, leg), built = cat.userData.parts.legs[leg].userData.rest.pawScale;
          expect(c.scale.y).toBeLessThan(built.y); // the loaf's own: lying
          expect([p.scale.y, p.scale.z]).toEqual([c.scale.y, c.scale.z]);
          const k = (p.scale.x / c.scale.x - 1) / KNEAD.splay; // this paw's press
          expect(k).toBeGreaterThanOrEqual(-1e-9); expect(k).toBeLessThanOrEqual(1 + 1e-9);
          expect(p.position.y).toBeCloseTo(c.position.y - KNEAD.dip * k, 9);
          expect(p.position.z).toBeCloseTo(c.position.z + KNEAD.slide * k, 9);
          pressed = Math.max(pressed, k);
          if (t > T + 0.1) expect(k).toBeCloseTo(0, 9);
        }
      }
      expect(pressed).toBeGreaterThan(0.9);
    });

    it.each(['stretch', 'follow'])('woken mid-knead into the %s, her boots are as that pose lays them', (state) => {
      const seed = 11, dressed = () => { const c = buildCat('tabby', { feet: 'rainboots' }); c.userData.idleSeed = seed; return c; };
      const cat = dressed(), ctrl = dressed();
      for (let i = 0; i <= 24; i++) { frame(cat, 'nap', i / 20); frame(ctrl, 'nap', i / 20, false); }
      expect(dist(look(cat), look(ctrl))).toBeGreaterThan(0.005); // mid-knead
      for (let i = 25; i <= 60; i++) {
        frame(cat, state, i / 20); frame(ctrl, state, i / 20, false);
        for (const leg of [0, 1]) pawOf(cat, leg).scale.toArray().forEach((x, k) => expect(x, `at ${i / 20} s`).toBeCloseTo(pawOf(ctrl, leg).scale.getComponent(k), 6)); // (the blend rounds to float32)
      }
    });
  });

  // The game's own hook (catlife.js installCatLife), nothing hand-called: animator.js writes the lids after bodyLook.
  describe("with the cat's life installed, as the game runs it", () => {
    beforeAll(() => installCatLife());
    afterAll(() => { setStretchEase(null); setBodyLook(null); setIdleLife(null, (_cat, t) => t); });
    const draw = (cat, state, i, reduced = false) => animateCat(cat, state, i / 20, 0, reduced); // 20 frames a second
    // Eyes' and pupils' height over the built one.
    const lidsOf = (cat) => {
      const set = cat.userData.parts.head.userData.eyes;
      return [...set.eyes, ...set.pupils].map((m) => m.scale.y / m.userData.lidScale.y);
    };
    // A control that never kneads: its record is forgotten every frame, so every frame is the spell's 0 s.
    const never = (breed, seed) => {
      const cat = mk(breed, seed);
      Object.defineProperty(cat.userData, 'knead', { get: () => ({ s: 0, last: NaN, on: false, lid: 0 }) });
      return cat;
    };

    it.each(['tabby', 'digit', 'mainecoon'])('%s: the lids come part way up during the spell and are shut again after it', (breed) => {
      const seed = 11, T = kneadLength(seed), cat = mk(breed, seed), eyes = [];
      draw(cat, 'follow', 0);
      for (let i = 1; i <= 120; i++) { draw(cat, 'nap', i); eyes.push(lidsOf(cat)[0]); }
      expect(eyes[0]).toBeCloseTo(BLINK.shut, 9);
      expect(Math.max(...eyes)).toBeGreaterThan(KNEAD.lid - 0.02);
      expect(Math.max(...eyes)).toBeLessThanOrEqual(KNEAD.lid + 1e-9);
      expect(eyes.filter((e) => e > 0.2).length / 20).toBeGreaterThan(0.2 * T); // long enough to be seen
      for (const e of lidsOf(cat).slice(0, 2)) expect(e).toBeCloseTo(BLINK.shut, 9); // 6 s: the spell is over
    });

    it('reduced motion keeps her eyes shut and her paws in the loaf', () => {
      const cat = mk('tabby', 11), ctrl = never('tabby', 11);
      for (let i = 0; i <= 90; i++) {
        draw(cat, 'nap', i, true); draw(ctrl, 'nap', i, true);
        expect(dist(look(cat), look(ctrl))).toBe(0);
        for (const e of lidsOf(cat).slice(0, 2)) expect(e).toBeCloseTo(BLINK.shut, 9);
      }
    });

    it('Hagrid naps as before', () => {
      const cat = mk('hagrid', 11), ctrl = never('hagrid', 11);
      for (let i = 0; i <= 90; i++) {
        draw(cat, 'nap', i); draw(ctrl, 'nap', i);
        expect(dist(look(cat), look(ctrl))).toBe(0);
      }
    });

    it.each(['rearUp', 'roll', 'cross', 'flinch', 'pinned'])('woken mid-knead into %s, nothing of the kneading is left', (state) => {
      const seed = 11, cat = mk('tabby', seed), ctrl = never('tabby', seed);
      for (let i = 0; i <= 24; i++) { draw(cat, 'nap', i); draw(ctrl, 'nap', i); }
      expect(dist(look(cat), look(ctrl))).toBeGreaterThan(0.005); // mid-knead
      expect(lidsOf(cat)[0]).toBeGreaterThan(lidsOf(ctrl)[0] + 0.2);
      for (let i = 25; i <= 60; i++) {
        draw(cat, state, i); draw(ctrl, state, i);
        expect(dist(look(cat), look(ctrl)), `at ${i / 20} s`).toBe(0);
        expect(lidsOf(cat)).toEqual(lidsOf(ctrl));
      }
    });
  });
});

// The loaf's paw-tuck (cat motion, look only; cat/loaftuck.js): a while after she has lain down the fore paws go in under her chest.
describe('a settled napping cat draws her fore paws in under her chest (cat/loaftuck.js)', () => {
  const BACK = 0.13, UP = 0.012, FPS = 20;
  const NTH = 1;
  const SEED = Array.from({ length: 200 }, (_, i) => i + 1).find((s) => Number.isFinite(tuckWait(s, NTH)));
  const END = tuckWait(SEED, NTH) + TUCK.lag + TUCK.slide + 0.3; // s into the settled loaf: all of it in
  let tucking = true;
  beforeAll(() => {
    setStretchEase(napEase);
    setBodyLook((cat, state, t, _speed, reduced) => { napRoot(cat, state); kneadLook(cat, state, t, reduced); if (tucking) tuckLook(cat, state, t, reduced); });
  });
  afterAll(() => { setStretchEase(null); setBodyLook(null); });

  const mk = (breed, opts, seed = SEED) => { const cat = buildCat(breed, undefined, opts); cat.userData.idleSeed = seed; return cat; };
  const dressed = (breed, feet) => { const cat = buildCat(breed, { feet }); cat.userData.idleSeed = SEED; return cat; };
  const frame = (cat, state, t, on = true, reduced = false) => { tucking = on; animateCat(cat, state, t, 0, reduced); cat.updateMatrixWorld(true); };
  // a tucking cat and a control that never does, both lain down (first frame the loaf) until `to` seconds
  const lie = (make, to, reduced = false) => {
    const cat = make(), ctrl = make();
    for (let i = 0; i <= Math.ceil(to * FPS); i++) { frame(cat, 'nap', i / FPS, true, reduced); frame(ctrl, 'nap', i / FPS, false, reduced); }
    return { cat, ctrl, t: Math.ceil(to * FPS) / FPS };
  };
  // every channel but the lids: each part's place, turn and size, and every vertex of the four limbs
  const channels = (cat) => {
    const { body, head, tail, tailPivots, legs, underside } = cat.userData.parts;
    const all = [body, underside, head, tail, ...tailPivots, ...legs, ...legs.flatMap((l) => l.children)].filter(Boolean);
    return [
      ...all.flatMap((o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]),
      ...legs.flatMap((l) => [...(l.children[0]?.geometry?.attributes.position.array ?? []), ...(l.children[0]?.geometry?.attributes.normal.array ?? [])]),
    ];
  };
  const maxDiff = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
  const pawOf = (cat, i) => { const l = cat.userData.parts.legs[i]; return l.children[l.userData.rest.paw]; };

  it('is a pure function of the seed, which nap it is and the seconds: each nap its own wait of 4 to 9 s, 8 in 10 tuck', () => {
    let tucks = 0;
    const waits = new Set();
    for (let seed = 1; seed <= 400; seed++) {
      for (let nth = 1; nth <= 5; nth++) {
        const w = tuckWait(seed, nth);
        expect(tuckWait(seed, nth)).toBe(w);
        if (!Number.isFinite(w)) { expect({ ...loafTuck(60, seed, nth) }).toEqual({ u: 0, h: 0 }); continue; }
        tucks++;
        waits.add(w.toFixed(3));
        expect(w).toBeGreaterThanOrEqual(4);
        expect(w).toBeLessThanOrEqual(9);
      }
    }
    expect(tucks / 2000).toBeGreaterThan(0.76);
    expect(tucks / 2000).toBeLessThan(0.84);
    expect(waits.size).toBeGreaterThan(1000);
    const w = tuckWait(SEED, NTH);
    expect({ ...loafTuck(w, SEED, NTH) }).toEqual({ u: 0, h: 0 });
    expect(loafTuck(w + TUCK.lag, SEED, NTH).h).toBe(0); // the head starts behind the paws
    expect(loafTuck(w + TUCK.lag, SEED, NTH).u).toBeGreaterThan(0);
    expect(loafTuck(w + TUCK.slide, SEED, NTH).u).toBe(1);
    expect(loafTuck(w + TUCK.slide, SEED, NTH).h).toBeLessThan(1);
    expect({ ...loafTuck(w + TUCK.slide + TUCK.lag + 1e-9, SEED, NTH) }).toEqual({ u: 1, h: 1 });
  });

  rowsIt('every row: until the wait is over the loaf is exactly today\'s', BREEDS, (b) => {
    const { cat, ctrl, t } = lie(() => mk(b), tuckWait(SEED, NTH) - 0.2);
    expect(maxDiff(channels(cat), channels(ctrl))).toBe(0);
    expect(cat.userData.loafTuck.u).toBe(0);
    expect(t).toBeGreaterThan(3.7); // the kneading has had its turn
  }, 120_000);

  rowsIt('every row: tucked, the fore paws are 13 cm back and 1.2 cm up, the head 1.2 cm down and back, and nothing else differs', BREEDS, (b) => {
    const { cat, ctrl } = lie(() => mk(b), END);
    for (const i of [0, 1]) {
      const d = pawOf(cat, i).position.clone().sub(pawOf(ctrl, i).position);
      expect(Math.abs(d.x)).toBeLessThan(1e-6);
      expect(Math.abs(d.y - UP)).toBeLessThan(1e-6);
      expect(Math.abs(d.z - BACK)).toBeLessThan(1e-6);
      const leg = cat.userData.parts.legs[i];
      expect(maxDiff(Array.from(leg.children[0].geometry.attributes.position.array), Array.from(leg.userData.folds.loafTuck.pos))).toBeLessThan(1e-6);
    }
    const head = cat.userData.parts.head.position, was = ctrl.userData.parts.head.position;
    expect(head.x).toBe(was.x);
    expect(head.y).toBeCloseTo(was.y - 0.012, 6);
    expect(head.z).toBeCloseTo(was.z + 0.012, 6);
    // put the head and the two fore legs back: what is left is today's cat, to the last number
    head.copy(was);
    for (const i of [0, 1]) {
      const mine = cat.userData.parts.legs[i], theirs = ctrl.userData.parts.legs[i];
      mine.children.forEach((c, j) => c.position.copy(theirs.children[j].position));
      for (const name of ['position', 'normal']) mine.children[0].geometry.attributes[name].array.set(theirs.children[0].geometry.attributes[name].array);
    }
    expect(maxDiff(channels(cat), channels(ctrl))).toBe(0);
  }, 120_000);

  // Tucked, no part of a fore leg or paw is under the ground, and each lies under the chest: seen from below, wholly inside
  // its outline (the outer toes aside). Seen from the side or from behind, whatever shows past the outline is only down in the hollow under the
  // breast (the chest's underside curves up there), never out of its side, front or back, and less of the paws than today.
  rowsIt('every row: the tucked paws are above the ground and under the chest, from the side, behind and below', CASES, (b, simple) => {
    const { cat, ctrl } = lie(() => mk(b, { simple }), END);
    const s = cat.scale.x, rc = new THREE.Raycaster();
    const verts = (of, i) => {
      const out = [];
      of.userData.parts.legs[i].traverse((o) => {
        const p = o.isMesh && o.geometry.attributes.position;
        for (let k = 0; p && k < p.count; k++) out.push(new THREE.Vector3().fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld));
      });
      return out;
    };
    const past = (of, points, dir) => {
      const torso = [ready(of.userData.parts.body), ready(of.userData.parts.underside)], d = new THREE.Vector3(...dir);
      return points.filter((p) => { rc.set(p.clone().addScaledVector(d, -3), d); return !rc.intersectObjects(torso, false).length; });
    };
    for (const i of [0, 1]) {
      const mine = verts(cat, i), today = verts(ctrl, i);
      expect(Math.min(...mine.map((p) => p.y / s)), `leg ${i} above the ground`).toBeGreaterThanOrEqual(-0.005);
      // the chest lies a little aside to her left, so the right paw's outer toes may show at its rim; never the leg itself
      const rim = mine.map((p) => p.clone().setX(p.x - Math.sign(p.x) * 0.055 * s));
      const tube = cat.userData.parts.legs[i].children[0], limb = mine.slice(0, tube.geometry.attributes.position.count);
      expect(past(cat, limb, [0, 1, 0]).length, `leg ${i}: the leg past the chest seen from below`).toBe(0);
      expect(past(cat, rim, [0, 1, 0]).length, `leg ${i}: past the chest seen from below`).toBe(0);
      for (const [view, dir] of [['the left', [1, 0, 0]], ['the right', [-1, 0, 0]], ['behind', [0, 0, -1]]]) {
        const out = past(cat, mine, dir);
        expect(Math.max(0, ...out.map((p) => p.y / s)), `leg ${i}: only low down seen from ${view}`).toBeLessThanOrEqual(0.08);
        expect(out.length, `leg ${i}: less shows than today seen from ${view}`).toBeLessThan(past(ctrl, today, dir).length);
      }
    }
  }, 120_000);

  it('both fore paws always move together, on one smooth slide with no pop, and stay in until she wakes', () => {
    const cat = mk('tabby'), ctrl = mk('tabby'), seen = [];
    for (let i = 0; i <= (END + 6) * FPS; i++) {
      frame(cat, 'nap', i / FPS);
      frame(ctrl, 'nap', i / FPS, false);
      if (i / FPS < 4) continue; // the kneading's presses take turns
      const [l, r] = [0, 1].map((k) => pawOf(cat, k).position.z - pawOf(ctrl, k).position.z);
      expect(Math.abs(l - r)).toBeLessThan(1e-9);
      seen.push(l);
    }
    const steps = seen.slice(1).map((x, i) => x - seen[i]);
    expect(Math.min(...steps)).toBeGreaterThan(-1e-9);
    expect(Math.max(...steps)).toBeLessThan(0.007); // 13 cm over 1.6 s
    expect(seen.at(-1)).toBeCloseTo(BACK, 6);
  });

  rowsIt('every row: a boot goes with the leg', ['rainboots', 'socks', 'sneakers'], (feet) => {
    const { cat, ctrl } = lie(() => dressed('tabby', feet), END);
    for (const i of [0, 1]) {
      const mine = cat.userData.parts.legs[i], theirs = ctrl.userData.parts.legs[i], at = mine.userData.rest.paw;
      expect(mine.children.length).toBe(theirs.children.length);
      for (let j = at; j < mine.children.length; j++) {
        const d = mine.children[j].position.clone().sub(theirs.children[j].position);
        expect(Math.abs(d.y - UP), `child ${j}`).toBeLessThan(1e-6);
        expect(Math.abs(d.z - BACK), `child ${j}`).toBeLessThan(1e-6);
        expect(mine.children[j].scale.toArray()).toEqual(theirs.children[j].scale.toArray());
        expect(new THREE.Box3().setFromObject(mine.children[j], true).min.y).toBeGreaterThanOrEqual(-0.01);
      }
    }
  });

  it('on waking the paws come out within 0.2 s, while the fore legs still lie in the loaf, and the rest of the way is today\'s', () => {
    const { cat, ctrl, t } = lie(() => mk('tabby'), END);
    const DT = 1 / 60;
    let last = BACK;
    for (let k = 1; k <= 40; k++) {
      frame(cat, 'follow', t + k * DT);
      frame(ctrl, 'follow', t + k * DT, false);
      const d = pawOf(cat, 0).position.z - pawOf(ctrl, 0).position.z;
      expect(d).toBeLessThanOrEqual(last + 1e-9);
      expect(last - d, `frame ${k} steps, not pops`).toBeLessThan(0.025);
      last = d;
      if (k * DT >= TUCK.out + DT / 2) expect(maxDiff(channels(cat), channels(ctrl)), `frame ${k}`).toBeLessThan(1e-6);
    }
    expect(cat.userData.loafTuck.u).toBe(0);
  });

  it('the next nap is a new one: counted, and waited out again from its own start', () => {
    const { cat, t } = lie(() => mk('tabby'), END);
    for (let i = 1; i <= 20; i++) frame(cat, 'follow', t + i / FPS);
    for (let i = 21; i <= 60; i++) frame(cat, 'nap', t + i / FPS);
    expect(cat.userData.loafTuck.nth).toBe(2);
    expect(cat.userData.loafTuck.u).toBe(0);
  });

  it('reduced motion has no slide: the paws are in after one blend of 0.18 s, and out at once on waking', () => {
    const cat = mk('tabby'), ctrl = mk('tabby'), seen = [];
    const w = tuckWait(SEED, NTH), DT = 0.03;
    for (let i = 0; i * DT <= w + 1; i++) {
      frame(cat, 'nap', i * DT, true, true);
      frame(ctrl, 'nap', i * DT, false, true);
      seen.push((pawOf(cat, 0).position.z - pawOf(ctrl, 0).position.z) / BACK);
    }
    expect(seen.filter((u) => u > 1e-6 && u < 1 - 1e-6).length * DT).toBeLessThanOrEqual(TUCK.soft + 1e-9);
    expect(seen.at(-1)).toBeCloseTo(1, 6);
    const t = seen.length * DT;
    frame(cat, 'follow', t, true, true);
    frame(ctrl, 'follow', t, false, true);
    expect(maxDiff(channels(cat), channels(ctrl))).toBe(0);
  });

  it('Hagrid is left as he is', () => {
    const { cat, ctrl } = lie(() => mk('hagrid'), END);
    expect(cat.userData.loafTuck).toBeUndefined();
    expect(maxDiff(channels(cat), channels(ctrl))).toBe(0);
  });

  describe("with the cat's life installed, as the game runs it", () => {
    beforeAll(() => installCatLife());
    afterAll(() => { setStretchEase(null); setBodyLook(null); setIdleLife(null, (_cat, t) => t); });

    it('she lies down, kneads, and some seconds later her fore paws are under her', () => {
      const cat = mk('tabby');
      animateCat(cat, 'follow', 0, 0, false);
      for (let i = 1; i <= (END + 2) * FPS; i++) animateCat(cat, 'nap', i / FPS, 0, false);
      for (const i of [0, 1]) {
        const { folds, rest } = cat.userData.parts.legs[i].userData;
        expect(pawOf(cat, i).position.z - rest.pos[rest.paw].z).toBeCloseTo(folds.loaf.paw.z - folds.stand.paw.z + BACK, 6);
      }
    });
  });
});
