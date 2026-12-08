import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setJumpPose } from '../src/cat/animator.js';
import { poseJump, landGive, fallOf, hopFall, arcFall, landDepth, landSpan, LANDING } from '../src/cat/jumppose.js';
import { GIVE, giveLift } from '../src/cat/landgive.js';
import { jumpProgress, loadJumpPoses } from '../src/game/jumpclock.js';
import { POUNCE_HOP_TIME, BASE_POUNCE_HOP, SPRING_PAWS_HOP } from '../src/player.js';
import { climbArc } from '../src/climbarc.js';
import { PRESETS, DRESSED, triangles, fingerprintCat } from './helpers/catfingerprint.js';

// Cat landing round 1 (docs/superpowers/specs/2026-12-07-cat-jump-design.md, "Landing round 1"): the landing from a
// drop or a jump scales with how far she fell, the legs bend to take it with the paws planted (cat/landgive.js), the
// head stays steady, and the give runs on for a moment after the landing beat, laid over the walk or the stand
// (cat/jumppose.js landStep, landGive). Look only: the session's timers and the pose the game picks are untouched.

beforeAll(async () => { await loadJumpPoses(); setJumpPose(poseJump, landGive); });
afterAll(() => setJumpPose(null));

const DT = 1 / 60;
const lowest = (obj) => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj).min.y; };
const pawLow = (cat, i) => { cat.updateMatrixWorld(true); return new THREE.Box3().setFromObject(cat.userData.parts.legs[i]).min.y; };
const _v = new THREE.Vector3();
const chestY = (cat) => {
  const { body, underside } = cat.userData.parts;
  body.updateMatrix(); underside.updateMatrix();
  return _v.fromArray(underside.userData.chestCentre).applyMatrix4(underside.matrix).applyMatrix4(body.matrix);
};
const neck = (cat) => chestY(cat).distanceTo(cat.userData.parts.head.position);

// Her own pounce of `hop` m, played frame by frame as the game plays it (game/avatar.js: the pounce's window, the
// 0.12 s beat, then 'follow' at `speed`), each frame calling `look(cat, pose, i)` once posed.
function play(cat, { hop = SPRING_PAWS_HOP, speed = 0, rm = false, frames = 50, look = (/** @type {any} */ _c, /** @type {string} */ _p, /** @type {number} */ _i) => {} } = {}) {
  const s = { pounceTime: POUNCE_HOP_TIME, landTime: 0, climbT: 0, reducedMotion: rm }, player = { hopY: 0 };
  let el = 0;
  for (let i = 0; i < frames; i++) {
    const pose = s.pounceTime > 0 ? 'pounce' : s.landTime > 0 ? 'land' : 'follow';
    const u = el / POUNCE_HOP_TIME;
    player.hopY = pose === 'pounce' && !rm ? hop * 4 * u * (1 - u) : 0;
    animateCat(cat, pose, 1 + i * DT, pose === 'follow' ? speed : 0, rm, 1, jumpProgress(cat, s, pose, DT, player));
    look(cat, pose, i);
    if (s.pounceTime > 0) { s.pounceTime -= DT; el += DT; if (!(s.pounceTime > 0)) s.landTime = 0.12; } else if (s.landTime > 0) s.landTime -= DT;
  }
  return cat;
}
// The frames from touchdown until the give is over: what the cat looked like then.
function landing(breed, opts = {}, acc = undefined) {
  const cat = buildCat(breed, acc), out = [];
  play(cat, { ...opts, look: (c, pose, i) => {
    const ck = c.userData.jumpClock, { body } = c.userData.parts;
    if (pose === 'pounce' || !(ck.tau >= 0)) return;
    out.push({ i, pose, k: ck.tau / ck.T, paws: [0, 1, 2, 3].map((j) => pawLow(c, j)), low: lowest(c), bodyY: body.position.y, sy: body.scale.y / c.userData.base.bodyScale[1] });
  } });
  return { cat, frames: out };
}

describe('how far she fell, and how deep she lands', () => {
  it('reads the fall off the arc: a pounce its height, a drop its start, plus any rise above it', () => {
    expect(fallOf(0, 0.35)).toBeCloseTo(0.35, 9);
    expect(fallOf(0, 0.9)).toBeCloseTo(0.9, 9);
    expect(fallOf(1.2, 0)).toBeCloseTo(1.2, 9);
    expect(fallOf(0.2, 0.25)).toBeGreaterThan(0.2); // a hop down that arcs up first
    expect(fallOf(-1, 0.3)).toBeLessThan(0.02); // up onto a ledge, just clearing it: hardly a fall
    expect(fallOf(-1, 0.7)).toBeGreaterThan(0);
    const down = climbArc({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 0, z: -1 }, { height: 0.35, time: 0.3 });
    expect(arcFall(down)).toBeGreaterThanOrEqual(1.2);
    expect(arcFall(null)).toBe(0);
    expect(hopFall({ dy: -1.2, apex: 0.4 })).toBeGreaterThan(1.2);
    expect(hopFall({ dy: 0, apex: 0.69 })).toBeCloseTo(0.69, 9);
  });
  it('lands deeper the further she fell: a tiny step barely shows, a long drop most, never past the cap', () => {
    expect(landDepth(0, false)).toBe(LANDING.min);
    expect(landDepth(0.05, false)).toBeLessThan(0.15);
    expect(landDepth(0, true)).toBe(LANDING.min); // the flat reduced-motion pounce: the least landing, not none
    let last = 0;
    for (let f = 0.1; f <= 3; f += 0.1) { const d = landDepth(f, false); expect(d).toBeGreaterThan(last); last = d; }
    expect(last).toBeLessThan(LANDING.deep);
    expect(landDepth(SPRING_PAWS_HOP, false)).toBeGreaterThan(0.9); // round 1's landing was drawn for the Spring Paws pounce
    expect(landDepth(SPRING_PAWS_HOP, false)).toBeLessThan(1.1);
    expect(landDepth(BASE_POUNCE_HOP, false)).toBeLessThan(landDepth(SPRING_PAWS_HOP, false));
  });
  it('under reduced motion keeps a small give, never none', () => {
    const d = landDepth(1.2, true);
    expect(d).toBeCloseTo(landDepth(1.2, false) * LANDING.rm, 9);
    expect(d).toBeGreaterThan(0.2);
  });
  it('is short: the whole landing is over in under 0.4 s, a deep one takes longer than a light one', () => {
    expect(landSpan(landDepth(3, false))).toBeLessThan(0.4);
    expect(landSpan(landDepth(0.35, false))).toBeLessThan(landSpan(landDepth(1.2, false)));
    expect(landSpan(0)).toBeGreaterThan(0.12); // at least the beat
  });
});

describe('the landing clock (look only)', () => {
  it('runs from touchdown through the beat and on into the walk for the span, then lets go', () => {
    const cat = new THREE.Group(), s = { pounceTime: 0.3, landTime: 0, climbT: 0 }, player = { hopY: 0 };
    for (let i = 0; i < 18; i++) { player.hopY = 0.9 * Math.sin((Math.PI * i) / 17); jumpProgress(cat, s, 'pounce', DT, player); }
    const ck = cat.userData.jumpClock;
    expect(ck.fall).toBeCloseTo(0.9, 2);
    expect(jumpProgress(cat, s, 'land', DT, player)).toBe(0);
    expect(ck.depth).toBeCloseTo(landDepth(0.9, false), 2);
    expect(ck.T).toBeCloseTo(landSpan(ck.depth), 9);
    const beat = Math.round(0.12 / DT);
    for (let i = 1; i < beat; i++) expect(jumpProgress(cat, s, 'land', DT, player)).toBeCloseTo((i * DT) / ck.T, 9);
    // after the beat: the game's pose is 'follow' and the clock says nothing to the pose (undefined), but runs on
    let n = 0;
    while (ck.tau >= 0 && n < 100) { expect(jumpProgress(cat, s, 'follow', DT, player)).toBeUndefined(); n++; }
    expect(n).toBeGreaterThan(5);
    expect((beat + n) * DT).toBeCloseTo(ck.T, 1);
  });
  it('ends at once on a new jump or any pose but the walk or the stand', () => {
    for (const next of ['pounce', 'stalk', 'scared', 'perch', 'nap']) {
      const cat = new THREE.Group(), player = { hopY: 0.6 };
      jumpProgress(cat, { pounceTime: 0.2 }, 'pounce', DT, player);
      jumpProgress(cat, { landTime: 0.12 }, 'land', DT, player);
      jumpProgress(cat, {}, 'follow', DT, player);
      expect(cat.userData.jumpClock.tau).toBeGreaterThan(0);
      jumpProgress(cat, { pounceTime: 0.3 }, next, DT, player);
      expect(cat.userData.jumpClock.tau, next).toBe(-1);
    }
  });
  it('writes nothing to the session or the player (the controls, the timers and the physics are the game\'s)', () => {
    const cat = new THREE.Group(), s = { pounceTime: 0.3, landTime: 0.12, climbT: 0.2, reducedMotion: false, traversal: { pose: 'pounce', progress: 0.4, hop: { kind: 'drop', dy: -1, dist: 1, apex: 0.3 } } };
    const player = { hopY: 0.3, climbArc: { dx: 0, dy: 1, dz: 1, apex: 0.25 } };
    const before = JSON.stringify([s, player]);
    for (const pose of ['pounce', 'pounce', 'land', 'land', 'follow', 'follow', 'stalk']) jumpProgress(cat, s, pose, DT, player);
    expect(JSON.stringify([s, player])).toBe(before);
  });
  it('a traversal drop and a perch hop down land deeper than a pounce on the flat', () => {
    const depthOf = (s, player) => {
      const cat = new THREE.Group();
      jumpProgress(cat, s, 'pounce', DT, player);
      if (s.traversal) s.traversal.pose = 'land';
      jumpProgress(cat, s.traversal ? s : { landTime: 0.12 }, 'land', DT, player);
      return cat.userData.jumpClock.depth;
    };
    const drop = depthOf({ traversal: { pose: 'pounce', progress: 0.1, hop: { kind: 'drop', dy: -1.2, dist: 1, apex: 0.4 } } }, {});
    const hopDown = depthOf({ climbT: 0.4 }, { climbArc: climbArc({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 0, z: -1 }) });
    const pounce = depthOf({ pounceTime: 0.3 }, { hopY: BASE_POUNCE_HOP });
    expect(drop).toBeGreaterThan(pounce);
    expect(hopDown).toBeGreaterThan(pounce);
  });
});

describe('the landing from a drop: poses', () => {
  it('touches down on the forelegs first, the hind paws still coming down', () => {
    const [first] = landing('tabby').frames, [f0, f1, h0, h1] = first.paws;
    expect(first.pose).toBe('land');
    expect(Math.min(f0, f1)).toBeLessThan(0.006);
    expect(Math.min(h0, h1)).toBeGreaterThan(Math.max(f0, f1) + 0.008);
  });
  it('bends the legs (elbows and hocks) to take it, the shoulders and hips coming down while the forepaws stay planted', () => {
    const cat = buildCat('tabby'), hip0 = [];
    animateCat(cat, 'follow', 1, 0, false);
    for (const leg of cat.userData.parts.legs) hip0.push(leg.position.y);
    let deepest = 0, hindDeepest = 0;
    play(cat, { look: (c, pose) => {
      const ck = c.userData.jumpClock;
      if (pose === 'pounce' || !(ck.tau >= 0)) return;
      const legs = c.userData.parts.legs;
      deepest = Math.max(deepest, hip0[0] - legs[0].position.y);
      hindDeepest = Math.max(hindDeepest, hip0[2] - legs[2].position.y);
      for (let i = 0; i < 4; i++) expect(hip0[i] - legs[i].position.y).toBeLessThanOrEqual(giveLift(legs[i], i >= 2) + 1e-9); // never past the give
      for (const i of [0, 1]) {
        expect(pawLow(c, i), `forepaw ${i} k ${(ck.tau / ck.T).toFixed(2)}`).toBeGreaterThanOrEqual(-0.008);
        expect(pawLow(c, i), `forepaw ${i} k ${(ck.tau / ck.T).toFixed(2)}`).toBeLessThanOrEqual(0.008);
      }
    } });
    expect(deepest).toBeGreaterThan(0.05); // the shoulders come down 5 cm and more on a Spring Paws landing
    expect(hindDeepest).toBeGreaterThan(0.02);
    expect(GIVE.lift).toBeLessThan(0.1);
  });
  it('compresses the body briefly, then recovers to standing exactly', () => {
    const { cat, frames } = landing('tabby'), base = cat.userData.base;
    let low = Infinity, shortest = Infinity;
    for (const f of frames) { low = Math.min(low, f.bodyY); shortest = Math.min(shortest, f.sy); }
    expect(low).toBeLessThan(base.bodyY - 0.04);
    expect(shortest).toBeLessThan(0.95);
    expect(frames.length * DT).toBeLessThan(0.4);
    expect(frames.some((f) => f.pose === 'follow')).toBe(true); // it runs on past the beat
  });
  it('keeps the head steady: it comes down less than the chest, barely nods, and the neck stays a neck', () => {
    const cat = buildCat('tabby');
    animateCat(cat, 'follow', 1, 0, false);
    const chest0 = chestY(cat).y, head0 = cat.userData.parts.head.position.y, neck0 = neck(cat);
    play(cat, { look: (c, pose) => {
      if (pose === 'pounce' || !(c.userData.jumpClock.tau >= 0)) return;
      const chestDrop = chest0 - chestY(c).y, headDrop = head0 - c.userData.parts.head.position.y;
      expect(headDrop).toBeLessThanOrEqual(Math.max(0.002, chestDrop * (LANDING.head + 0.05)));
      expect(Math.abs(c.userData.parts.head.rotation.x)).toBeLessThan(0.07);
      expect(neck(c)).toBeLessThan(neck0 + 0.02);
    } });
  });
  it('lands deeper from higher; a tiny hop barely gives; reduced motion gives a little', () => {
    const lowOf = (opts) => Math.min(...landing('tabby', opts).frames.map((f) => f.bodyY));
    const bodyY = buildCat('tabby').userData.base.bodyY;
    const spring = bodyY - lowOf({ hop: SPRING_PAWS_HOP }), plain = bodyY - lowOf({ hop: BASE_POUNCE_HOP }), tiny = bodyY - lowOf({ hop: 0.04 });
    const rm = bodyY - lowOf({ hop: SPRING_PAWS_HOP, rm: true });
    expect(spring).toBeGreaterThan(plain + 0.01);
    expect(plain).toBeGreaterThan(tiny + 0.01);
    expect(tiny).toBeLessThan(0.012);
    expect(rm).toBeGreaterThan(0); // the flat reduced-motion pounce: no fall, the beat's own small dip
    expect(rm).toBeLessThan(plain);
  });
});

describe('the landing from a drop: safe', () => {
  it('keeps every paw out of the ground, standing or walking on, dressed and bare, every preset', () => {
    for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) for (const speed of [0, 2.5]) {
      // the walk's own lowest, for the same frames with no landing
      let walkLow = 0;
      if (speed) for (let i = 0; i < 50; i++) { const w = buildCat(breed, acc); animateCat(w, 'follow', 1 + i * DT, speed, false); walkLow = Math.min(walkLow, lowest(w)); }
      for (const f of landing(breed, { speed }, acc).frames) expect(f.low, `${breed}${acc ? ' dressed' : ''} speed ${speed} k ${f.k.toFixed(2)}`).toBeGreaterThanOrEqual(Math.min(-0.01, walkLow - 0.012));
    }
  }, 120000);
  it('leaves nothing behind once the span is over, standing or walking on', () => {
    for (const breed of ['tabby', 'digit']) for (const speed of [0, 2.5]) {
      const cat = buildCat(breed, DRESSED);
      play(cat, { speed, frames: 60 });
      expect(cat.userData.jumpClock.tau).toBe(-1);
      const fresh = buildCat(breed, DRESSED);
      animateCat(fresh, 'follow', 1 + 59 * DT, speed, false);
      animateCat(cat, 'follow', 1 + 59 * DT, speed, false);
      expect(fingerprintCat(cat), `${breed} speed ${speed}`).toEqual(fingerprintCat(fresh));
    }
  });
  it('adds no triangles', () => {
    const cat = buildCat('tabby', DRESSED), n = triangles(cat);
    play(cat, { frames: 24, look: (c, pose) => { if (pose !== 'pounce') expect(triangles(c)).toBe(n); } });
  });
  it("leaves Hagrid as he was, and a partner's or a kit's landing (no span) as round 2 drew it", () => {
    const a = play(buildCat('hagrid'), { frames: 30 });
    setJumpPose(poseJump);
    const b = play(buildCat('hagrid'), { frames: 30 });
    expect(fingerprintCat(a)).toEqual(fingerprintCat(b));
    for (const v of [0, 0.3, 0.7]) {
      const kit = buildCat('tabby');
      kit.userData.jumpClock = { pose: 'land', len: 1, el: 0, kind: 'drop', drawn: 'land', lift: 0 };
      animateCat(kit, 'land', 1.3, 0, false, 1, v);
      const was = fingerprintCat(kit);
      setJumpPose(poseJump, landGive);
      const again = buildCat('tabby');
      again.userData.jumpClock = { pose: 'land', len: 1, el: 0, kind: 'drop', drawn: 'land', lift: 0 };
      animateCat(again, 'land', 1.3, 0, false, 1, v);
      expect(fingerprintCat(again)).toEqual(was);
      setJumpPose(poseJump);
    }
    setJumpPose(poseJump, landGive);
  });
});
