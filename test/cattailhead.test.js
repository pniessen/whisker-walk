import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setBodyLook, setIdleLife } from '../src/cat/animator.js';
import { bodyLook } from '../src/cat/catlife.js';
import { TAIL_LIFE, BLEND } from '../src/cat/taillife.js';
import { GLANCE, busy, headLife } from '../src/cat/headlife.js';
import { TILT, armTilt, tiltRoll } from '../src/cat/headtilt.js';
import { headBoxIn } from '../src/cat/headbox.js';
import { TAIL, SKULL } from '../src/cat/torso.js';
import { whiskerPose, WHISKER } from '../src/cat/whiskerlife.js';
import { installIdleLife } from '../src/cat/idlelife.js';
import { WATCH, watchStep, watchStop, watchTip } from '../src/cat/watchtip.js';
import { NOD, nodAt, sleepNod } from '../src/cat/sleepnod.js';
import { rnd } from '../src/cat/idlelife.js';
import { SALTS } from '../src/cat/salts.js';

// The tail's mood and the head's life (src/cat/taillife.js, headlife.js): look only, installed by the game at
// start-up (catlife.js). Here the layer alone is switched on, without the idle life.

beforeAll(() => { setIdleLife(null, (cat, t) => t); setBodyLook(bodyLook); });
afterAll(() => setBodyLook(null));

const DT = 1 / 60;
const BREEDS = ['tabby', 'persian', 'digit', 'd2'];
const make = (b = 'tabby') => buildCat(b);
/** run `seconds` of frames from t0; returns the next t */
function run(cat, state, speed, t0, seconds, rm = false, each = null) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) { animateCat(cat, state, t0 + i * DT, speed, rm); each?.(i); }
  return t0 + n * DT;
}
const points = (cat) => {
  cat.updateMatrixWorld(true);
  const ps = cat.userData.parts.tailPivots;
  const out = ps.map((p) => p.getWorldPosition(new THREE.Vector3()));
  out.push(new THREE.Vector3(0, 0, TAIL.LINK).applyMatrix4(ps[ps.length - 1].matrixWorld));
  return out;
};
const lifts = (cat) => { const L = points(cat); return L.slice(1).map((b, i) => Math.atan2(b.y - L[i].y, Math.hypot(b.x - L[i].x, b.z - L[i].z))); };
const tip = (cat) => points(cat).at(-1);
const lowest = (cat) => {
  cat.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let low = Infinity;
  cat.userData.parts.tail.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) low = Math.min(low, v.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld).y);
  });
  return low;
};

describe('the tail', () => {
  it('is high walking, and level and streaming behind at a trot', () => {
    for (const breed of BREEDS) {
      const cat = make(breed);
      let t = run(cat, 'follow', 1.4, 1, 1.5);
      const walk = lifts(cat);
      expect(Math.max(...walk), `${breed} walking`).toBeGreaterThan(0.8);
      t = run(cat, 'follow', 3.5, t, 1.5);
      lifts(cat).forEach((e, i) => {
        expect(Math.abs(e - TAIL_LIFE.stream[i]), `${breed} link ${i}`).toBeLessThan(0.1);
      });
      const L = points(cat);
      expect(L.at(-1).z - L[0].z, `${breed} it reaches back`).toBeGreaterThan(0.25);
    }
  }, 60_000);

  it('goes from one pose to the next without a jump', () => {
    // the most the tip moves in one frame, through walk, trot, stand, sit, stalk, nap and back
    const cat = make();
    const script = [['follow', 1.4], ['follow', 3.5], ['follow', 0], ['requestPet', 0], ['follow', 1.4], ['stalk', 1.2], ['follow', 3.5], ['follow', 0], ['nap', 0], ['follow', 0]];
    let t = 1, prev = null, most = 0, plain = 0, was = null;
    const plainCat = make();
    for (const [state, speed] of script) {
      t = run(cat, state, speed, t, 1.2, false, () => {
        // relative to the tail's own root, which rides the body (and the body changes pose at once)
        const L = points(cat), p = L.at(-1).clone().sub(L[0]);
        if (prev) most = Math.max(most, p.distanceTo(prev));
        prev = p;
      });
      setBodyLook(null);
      animateCat(plainCat, state, t, speed, false);
      const L = points(plainCat), p = L.at(-1).clone().sub(L[0]);
      if (was) plain = Math.max(plain, p.distanceTo(was));
      was = p;
      setBodyLook(bodyLook);
    }
    expect(plain, 'the plain poses jump').toBeGreaterThan(0.2);
    expect(most).toBeLessThan(0.13); // the biggest swing (up to lying curled round, and back) at its quickest
  }, 60_000);

  it('settles to the new pose once the blend is over', () => {
    const cat = make();
    const t = run(cat, 'follow', 1.4, 1, 1);
    const end = run(cat, 'stretch', 0, t, BLEND.done + 0.2);
    const twin = make();
    setBodyLook(null);
    animateCat(twin, 'stretch', end - DT, 0, false);
    setBodyLook(bodyLook);
    expect(tip(cat).distanceTo(tip(twin))).toBeLessThan(1e-9);
  });

  it('swishes slowly, sitting and lying, without leaving the height the pose laid it at', () => {
    for (const breed of BREEDS) for (const state of ['requestPet', 'perch', 'nap']) {
      const cat = make(breed), twin = make(breed);
      let t = run(cat, state, 0, 1, 1.5);
      let most = 0, dip = 0, frame = null, jerk = 0;
      run(cat, state, 0, t, 8, false, (i) => {
        if (i % 6) return;
        setBodyLook(null);
        animateCat(twin, state, t + i * DT, 0, false);
        setBodyLook(bodyLook);
        const a = tip(cat), b = tip(twin);
        most = Math.max(most, a.distanceTo(b));
        dip = Math.max(dip, lowest(twin) - lowest(cat));
        const off = a.sub(b);
        if (frame) jerk = Math.max(jerk, off.distanceTo(frame));
        frame = off;
      });
      expect(most, `${breed} ${state} moves`).toBeGreaterThan(0.012);
      expect(dip, `${breed} ${state} not into the ground`).toBeLessThan(0.002);
      expect(jerk, `${breed} ${state} slowly (per 0.1 s)`).toBeLessThan(0.012);
    }
  }, 120_000);

  it('counter-swings as the paws come down, and settles', () => {
    const cat = make(), twin = make();
    let t = run(cat, 'pounce', 0, 1, 0.4);
    let most = 0, late = 0;
    run(cat, 'land', 0, t, 1.2, false, (i) => {
      setBodyLook(null);
      animateCat(twin, 'land', t + i * DT, 0, false);
      setBodyLook(bodyLook);
      const d = Math.abs(tip(cat).x - tip(twin).x);
      if (i * DT < 0.4) most = Math.max(most, d);
      if (i * DT > TAIL_LIFE.land.last + 0.05) late = Math.max(late, tip(cat).distanceTo(tip(twin)));
    });
    expect(most).toBeGreaterThan(0.03);
    expect(late).toBeLessThan(0.005);
  });

  it('waves less with reduced motion', () => {
    const span = (rm) => {
      const cat = make();
      const t = run(cat, 'follow', 3.5, 1, 1.5, rm);
      let lo = Infinity, hi = -Infinity;
      run(cat, 'follow', 3.5, t, 2, rm, () => { const x = tip(cat).x; lo = Math.min(lo, x); hi = Math.max(hi, x); });
      return hi - lo;
    };
    expect(span(true)).toBeLessThan(span(false));
  });

  it('leaves Hagrid, a fresh cat and the fights as the pose drew them', () => {
    for (const [breed, state] of [['hagrid', 'follow'], ['tabby', 'cross'], ['tabby', 'swipe']]) {
      const cat = make(breed), twin = make(breed);
      for (let k = 0; k < 20; k++) {
        animateCat(cat, state, 1 + k * DT, 0, false);
        setBodyLook(null);
        animateCat(twin, state, 1 + k * DT, 0, false);
        setBodyLook(bodyLook);
        expect(tip(cat).distanceTo(tip(twin)), `${breed} ${state}`).toBeLessThan(1e-9);
      }
    }
    const fresh = make(), twin = make();
    animateCat(fresh, 'follow', 5, 3.5, false);
    setBodyLook(null);
    animateCat(twin, 'follow', 5, 3.5, false);
    setBodyLook(bodyLook);
    expect(tip(fresh).distanceTo(tip(twin))).toBe(0);
  });
});

// her head's box middle, in the world: what the soft bumps and the head scratch read
const headMid = (cat) => {
  cat.updateMatrixWorld(true);
  const parts = cat.userData.parts;
  const b = headBoxIn(parts, new THREE.Box3());
  const r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) / 2;
  return new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y - r, (b.min.z + b.max.z) / 2).applyMatrix4(parts.head.matrixWorld);
};
const session = (over = {}) => ({ started: true, critters: { list: [] }, remotes: { list: [] }, ...over });
// a cat of the walk's, with something to its front right
function watcher(over = {}, friend = true) {
  const cat = make();
  const other = new THREE.Group();
  other.position.set(1.2, 0, -1.2);
  const s = session(friend ? { remotes: { list: [{ group: other }] }, ...over } : over);
  cat.userData.walkOf = () => s;
  return { cat, s, other };
}
// the most her nose turns from ahead over `seconds`
function turned(cat, state, speed, seconds = 30, t0 = 1, rm = false) {
  let most = 0;
  run(cat, state, speed, t0, seconds, rm, () => { most = Math.min(most, cat.userData.parts.head.rotation.y); });
  return -most;
}

describe('the head', () => {
  it('stays still while the back bobs under it', () => {
    const cat = make();
    for (const speed of [1.4, 3.5]) {
      let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
      run(cat, 'follow', speed, 1 + speed, 2, false, () => {
        [cat.userData.parts.body.position.y, cat.userData.parts.head.position.y].forEach((y, i) => { lo[i] = Math.min(lo[i], y); hi[i] = Math.max(hi[i], y); });
      });
      expect(hi[0] - lo[0], 'the back bobs').toBeGreaterThan(0.005);
      expect(hi[1] - lo[1], 'the head does not').toBeLessThan(1e-9);
    }
  });

  it('turns to a cat nearby, now and then, and comes back', () => {
    for (const state of ['follow', 'requestPet', 'perch']) {
      const { cat } = watcher();
      let looked = 0, back = 0;
      run(cat, state, 0, 1, 40, false, () => {
        const y = cat.userData.parts.head.rotation.y;
        if (y < -0.3) looked++; // to her right is a negative turn
        if (Math.abs(y) < 0.02) back++;
      });
      expect(looked, state).toBeGreaterThan(30);
      expect(back, state).toBeGreaterThan(looked);
    }
  }, 60_000);

  it('turns about the middle of the head: where the head is on the ground does not move', () => {
    const { cat } = watcher();
    const twin = make();
    let most = 0, drift = 0;
    for (let i = 0; i < 40 / DT; i++) {
      const t = 1 + i * DT;
      animateCat(cat, 'follow', t, 0, false);
      if (i % 5) continue;
      animateCat(twin, 'follow', t, 0, false);
      const y = Math.abs(cat.userData.parts.head.rotation.y);
      if (y < 0.3) continue;
      most = Math.max(most, y);
      const a = headMid(cat), b = headMid(twin);
      drift = Math.max(drift, Math.hypot(a.x - b.x, a.z - b.z));
    }
    expect(most).toBeGreaterThan(0.3);
    expect(drift).toBeLessThan(1e-9);
    expect(cat.position.lengthSq() + Math.abs(cat.rotation.y)).toBe(0);
  }, 60_000);

  it('raises the tail in greeting as it looks at a friend, standing', () => {
    const { cat } = watcher();
    let high = -Infinity, calm = Infinity;
    run(cat, 'follow', 0, 1, 40, false, () => { const e = lifts(cat)[1]; high = Math.max(high, e); calm = Math.min(calm, e); });
    expect(high).toBeGreaterThan(1.15);
    expect(calm).toBeLessThan(0.45);
  }, 60_000);

  it('finds the cats the walk keeps: co-walkers, clan cats, strays and den cats', () => {
    for (const [key, field] of [['remotes', 'list'], ['clanCats', 'list'], ['strayCats', 'strays'], ['denCats', 'list']]) {
      const other = new THREE.Group();
      other.position.set(1.2, 0, -1.2);
      const { cat } = watcher({ [key]: { [field]: [{ group: other }] } }, false);
      expect(turned(cat, 'follow', 0, 30), key).toBeGreaterThan(0.3);
    }
  }, 60_000);

  it('looks at a critter only if it moves', () => {
    const still = { type: 'squirrel', group: new THREE.Group() };
    still.group.position.set(1.2, 0, -1.2);
    const a = watcher({ critters: { list: [still] } }, false);
    expect(turned(a.cat, 'follow', 0, 30)).toBeLessThan(0.01);
    const mover = { type: 'squirrel', group: new THREE.Group() };
    const b = watcher({ critters: { list: [mover] } }, false);
    let most = 0;
    run(b.cat, 'follow', 0, 1, 40, false, (i) => {
      mover.group.position.set(1.2 + 0.3 * Math.sin(i * DT * 3), 0, -1.2);
      most = Math.min(most, b.cat.userData.parts.head.rotation.y);
    });
    expect(-most).toBeGreaterThan(0.3);
  }, 60_000);

  it('never looks while she walks, acts, or is busy', () => {
    expect(turned(watcher().cat, 'follow', 1.4)).toBeLessThan(0.01);
    for (const state of ['sniff', 'stalk', 'pounce', 'cross']) expect(turned(watcher().cat, state, 0, 15), state).toBe(turned(make(), state, 0, 15));
    for (const over of [{ fight: {} }, { lookAt: {} }, { notice: {} }, { rest: { kind: 'eat' } }, { chasing: true }, { sniffTime: 1 },
      { job: { active: true } }, { findCard: {} }, { leaping: true }, { critters: { list: [{ scratch: {}, type: 'villager', group: new THREE.Group() }] } }]) {
      expect(turned(watcher(over).cat, 'follow', 0, 20), Object.keys(over)[0]).toBeLessThan(0.01);
    }
    expect(busy(session())).toBe(false);
    expect(busy(session({ started: false }))).toBe(true);
  }, 120_000);

  it('lets go quickly when something comes up', () => {
    const { cat, s } = watcher();
    let t = 1;
    while (t < 60 && !(cat.userData.parts.head.rotation.y < -0.4)) { animateCat(cat, 'follow', t, 0, false); t += DT; }
    expect(cat.userData.parts.head.rotation.y).toBeLessThan(-0.4);
    s.fight = {};
    run(cat, 'follow', 0, t, 0.5);
    expect(Math.abs(cat.userData.parts.head.rotation.y)).toBeLessThan(0.01);
  });

  it('only her own cat looks, ignores what is far or behind, and turns less with reduced motion', () => {
    const other = make();
    expect(turned(other, 'follow', 0, 20)).toBeCloseTo(0, 12);
    for (const [x, z] of [[GLANCE.range + 1, -1], [0.2, 2]]) {
      const w = watcher();
      w.other.position.set(x, 0, z);
      expect(turned(w.cat, 'follow', 0, 30), `${x},${z}`).toBeLessThan(0.01);
    }
    expect(turned(watcher().cat, 'follow', 0, 40, 1, true)).toBeLessThanOrEqual(GLANCE.maxYaw * GLANCE.soft + 1e-9);
  }, 60_000);
});

// The whiskers that pay attention (src/cat/whiskerlife.js): forward and fanned to sniff and stalk, back when scared, as built otherwise.
describe('the whiskers pay attention (cat motion, look only)', () => {
  const rest = (b = 'tabby') => { const cat = make(b); const w = cat.userData.parts.whiskers[0]; return { cat, w, buf: Float32Array.from(w.geometry.attributes.position.array) }; };
  const meanZ = (p) => { let m = 0; for (let i = 0; i < p.count; i++) m += p.getZ(i); return m / p.count; };
  const fresh = () => ({ angle: 0, scale: 1 });

  it('is a pure function of (blend, t), no quiver in reduced motion, and exactly rest at 0', () => {
    expect(whiskerPose(0, 0.37, false, fresh())).toEqual({ angle: 0, scale: 1 });
    expect(whiskerPose(1, 0.2, false, fresh())).toEqual(whiskerPose(1, 0.2, false, fresh()));
    const s1 = whiskerPose(1, 0.01, true, fresh()), s2 = whiskerPose(1, 0.04, true, fresh());
    expect(s1.angle).toBe(WHISKER.sweep); expect(s2.angle).toBe(WHISKER.sweep); expect(s1.scale).toBe(WHISKER.fan);
    let lo = 9, hi = -9;
    for (let t = 0; t < 0.2; t += 0.005) { const q = whiskerPose(1, t, false, fresh()).angle; lo = Math.min(lo, q); hi = Math.max(hi, q); }
    expect(hi - lo).toBeGreaterThan(0.01);
    expect(hi).toBeLessThanOrEqual(WHISKER.sweep + WHISKER.quiver + 1e-12);
    expect(whiskerPose(-1, 0.1, false, fresh()).angle).toBeLessThan(0);
    expect(whiskerPose(-1, 0.1, false, fresh()).scale).toBe(1);
  });

  it.each(['nap', 'requestPet', 'idle', 'walk'])('%s keeps the whiskers exactly as built', (state) => {
    const { cat, w, buf } = rest();
    run(cat, state, 0, 0, 0.5);
    expect(Array.from(w.geometry.attributes.position.array)).toEqual(Array.from(buf));
    expect(w.scale.toArray()).toEqual([1, 1, 1]); expect(w.position.toArray()).toEqual([0, 0, 0]); expect(w.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  });

  it.each(['sniff', 'stalk'])('%s sweeps forward and fans, no further than the stated angle, then returns exactly', (state) => {
    const { cat, w, buf } = rest();
    const t = run(cat, state, 0, 0, 0.5);
    const p = w.geometry.attributes.position, pz = WHISKER.pivot[2];
    let was = 0; for (let i = 0; i < p.count; i++) was += buf[i * 3 + 2];
    expect(meanZ(p)).toBeLessThan(was / p.count);
    expect(w.scale.x).toBeCloseTo(WHISKER.fan, 6);
    // a turn about the pivot: each point stays at its radius and moved by at most sweep + quiver
    for (let i = 0; i < p.count; i++) {
      const x0 = Math.abs(buf[i * 3]), dz0 = buf[i * 3 + 2] - pz;
      expect(Math.hypot(p.getX(i), p.getZ(i) - pz)).toBeCloseTo(Math.hypot(x0, dz0), 5);
      if (x0 > 0.01) expect(Math.atan2(dz0, x0) - Math.atan2(p.getZ(i) - pz, Math.abs(p.getX(i)))).toBeLessThanOrEqual(WHISKER.sweep + WHISKER.quiver + 1e-5);
    }
    run(cat, 'idle', 0, t, 0.5);
    expect(Array.from(p.array)).toEqual(Array.from(buf));
    expect(w.scale.toArray()).toEqual([1, 1, 1]); expect(w.position.toArray()).toEqual([0, 0, 0]);
  });

  it('scared sweeps back without fanning; the blend takes about 0.15 s', () => {
    const { cat, w, buf } = rest();
    const p = w.geometry.attributes.position;
    const t = run(cat, 'scared', 0, 0, 0.5);
    let back = 0; for (let i = 0; i < p.count; i++) back += p.getZ(i) - buf[i * 3 + 2];
    expect(back).toBeGreaterThan(0); expect(w.scale.x).toBe(1);
    const c2 = make(); run(c2, 'sniff', 0, 0, 0.05);
    expect(c2.userData.whiskerW).toBeGreaterThan(0.2); expect(c2.userData.whiskerW).toBeLessThan(0.5);
    run(cat, 'idle', 0, t, 0.3); expect(cat.userData.whiskerW).toBe(0);
  });

  it('from behind the fan at its widest still hides behind the head, and the head is not touched', () => {
    const { cat, w } = rest();
    const head = cat.userData.parts.head, snap = () => [head.position.toArray(), head.rotation.toArray().slice(0, 3), head.scale.toArray()];
    const other = make(); other.userData.parts.whiskers = []; run(other, 'sniff', 0, 0, 0.5); // the same pose, the layer switched off
    run(cat, 'sniff', 0, 0, 0.5);
    const p = w.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), half = SKULL.R * SKULL.SCALE[0] * Math.sqrt(Math.max(0, 1 - (y / (SKULL.R * SKULL.SCALE[1])) ** 2));
      expect(Math.abs(p.getX(i)) * w.scale.x, 'whisker reach at its widest').toBeLessThanOrEqual(half + 0.04);
    }
    expect(snap()).toEqual((() => { const h = other.userData.parts.head; return [h.position.toArray(), h.rotation.toArray().slice(0, 3), h.scale.toArray()]; })());
  });

  it('reduced motion blends but does not quiver; a simple cat is untouched; nothing is allocated per frame', () => {
    const { cat, w } = rest();
    const p = w.geometry.attributes.position, zs = new Set();
    run(cat, 'sniff', 0, 0, 0.5, true, () => zs.add(p.getZ(5)));
    expect(zs.size).toBeGreaterThan(1); // it blended in
    const settled = p.getZ(5); run(cat, 'sniff', 0, 0.5, 0.3, true); expect(p.getZ(5)).toBe(settled); // no quiver
    const simple = buildCat('tabby', undefined, { simple: true });
    run(simple, 'sniff', 0, 0, 0.3); expect(simple.userData.whiskerW).toBeUndefined();
    const arr = p.array, copy = w.userData.rest;
    run(cat, 'sniff', 0, 1, 0.3); expect(w.userData.rest).toBe(copy); expect(p.array).toBe(arr);
  });
});

// The curious head tilt (src/cat/headtilt.js): the head's roll, now and then, with a glance.
describe('the curious head tilt (cat motion, look only)', () => {
  const record = (over = {}) => ({ tiltAt: -Infinity, tiltSide: 1, tiltFlip: false, firedSlot: NaN, firedAt: -Infinity, ...over });
  const samples = (r, rm = false) => Array.from({ length: 4001 }, (_, i) => tiltRoll(r, 10 + (i - 500) / 1000, rm));

  it('is level outside its time, peaks at 0.26 rad and never more, and swings over when it flips', () => {
    expect(TILT.roll).toBe(0.26);
    for (const flip of [false, true]) {
      const r = record({ tiltAt: 10, tiltFlip: flip }), end = flip ? 2.5 : 1.5;
      for (const a of [-1, 0, end + 0.001, 100]) expect(Math.abs(tiltRoll(r, 10 + a, false)), `flip ${flip} at ${a}`).toBeLessThan(1e-9);
      const s = samples(r);
      expect(Math.max(...s.map(Math.abs))).toBeLessThanOrEqual(TILT.roll);
      expect(tiltRoll(r, 10.9, false)).toBe(TILT.roll);
      expect(Math.min(...s)).toBeCloseTo(flip ? -TILT.roll : 0, 12);
      for (let i = 1; i < s.length; i++) expect(Math.abs(s[i] - s[i - 1])).toBeLessThan(0.003); // no jump (per ms)
    }
    expect(tiltRoll(record(), 5, false)).toBe(0);
  });

  it('with reduced motion is one held tilt, no swing to the other side', () => {
    const s = samples(record({ tiltAt: 10, tiltFlip: true }), true);
    expect(Math.min(...s)).toBe(0);
    expect(Math.max(...s)).toBe(TILT.roll); // the glance's weight then takes GLANCE.soft of it
  });

  it('is armed once a slot, 4 in 10 swing over, either side', () => {
    let fired = 0, flips = 0, left = 0;
    for (let seed = 0; seed < 300; seed++) {
      const r = record(), times = [];
      for (let t = 0; t < 900; t += 3) { // a glance every 3 s: several in each 12 s window
        const was = r.tiltAt;
        armTilt(r, seed, t);
        if (r.tiltAt !== was) { times.push(t); fired++; flips += r.tiltFlip; left += r.tiltSide < 0; }
      }
      expect(times.length).toBeLessThanOrEqual(7);
      for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(TILT.gap);
    }
    expect(fired / 300).toBeGreaterThan(3);
    expect(flips / fired).toBeGreaterThan(0.35);
    expect(flips / fired).toBeLessThan(0.45);
    expect(left / fired).toBeGreaterThan(0.4);
    expect(left / fired).toBeLessThan(0.6);
  });

  // her head over ten still minutes, glancing as the game has it
  const watch = (rm) => {
    const { cat } = watcher();
    cat.userData.idleSeed = 12345;
    animateCat(cat, 'follow', 0, 0, false);
    const head = cat.userData.parts.head, at = head.position.clone();
    const tilts = [], looks = [];
    let most = 0, on = false;
    for (let i = 1; i < 600 * 20; i++) {
      const t = i / 20;
      head.position.copy(at); head.rotation.set(0, 0, 0);
      headLife(cat, 'follow', t, 0, rm);
      const r = cat.userData.headLife;
      if (r.on && !on) looks.push(t);
      on = r.on;
      if (r.tiltAt > -Infinity && tilts.at(-1) !== r.tiltAt) tilts.push(r.tiltAt);
      most = Math.max(most, Math.abs(head.rotation.z));
    }
    return { tilts, looks, most };
  };

  it('tilts her head with a glance now and then: once for a window that holds two glances', () => {
    const { tilts, looks, most } = watch(false);
    expect(tilts.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < tilts.length; i++) expect(tilts[i] - tilts[i - 1]).toBeGreaterThanOrEqual(TILT.gap);
    expect(tilts.some((at) => looks.some((l) => l > at && l < at + TILT.window - 1)), 'a second glance in the same window').toBe(true);
    expect(most).toBeGreaterThan(0.2);
    expect(most).toBeLessThanOrEqual(TILT.roll + 0.05);
    const soft = watch(true).most;
    expect(soft).toBeGreaterThan(0.1);
    expect(soft).toBeLessThanOrEqual((TILT.roll + 0.05) * GLANCE.soft);
  }, 60_000);

  it('with the glance and the petting sit together the head never rolls past 0.35 rad', () => {
    for (const state of ['requestPet', 'perch', 'follow']) {
      const { cat } = watcher();
      cat.userData.idleSeed = 7;
      let most = 0;
      for (let i = 0; i < 60 * 30; i++) {
        const t = 1 + i / 30, r = cat.userData.headLife;
        if (r) Object.assign(r, { tiltAt: t - 0.6, tiltSide: i % 1200 < 600 ? 1 : -1 }); // a tilt held all along
        animateCat(cat, state, t, 0, false);
        most = Math.max(most, Math.abs(cat.userData.parts.head.rotation.z));
      }
      expect(most, state).toBeGreaterThan(0.2);
      expect(most, state).toBeLessThanOrEqual(0.35);
    }
  }, 60_000);

  it('keeps one record, and leaves a simple cat and a cat with no head alone', () => {
    const { cat } = watcher();
    run(cat, 'follow', 0, 1, 2);
    const r = cat.userData.headLife, keys = Object.keys(r).join();
    run(cat, 'follow', 0, 3, 20);
    expect(cat.userData.headLife).toBe(r);
    expect(Object.keys(r).join()).toBe(keys);
    const simple = buildCat('tabby', undefined, { simple: true });
    run(simple, 'follow', 0, 1, 2);
    expect(simple.userData.headLife).toBeUndefined();
    const none = { userData: { walkOf: () => session(), parts: {} } };
    headLife(none, 'follow', 1, 0, false);
    expect(none.userData.headLife).toBeUndefined();
  });
});

// The watching tail tip (src/cat/watchtip.js). The idle life is on here too: its twitch moves the same two links.
describe('the watching tail tip (cat motion, look only)', () => {
  beforeAll(installIdleLife);
  afterAll(() => setIdleLife(null, (cat, t) => t));
  const SEED = 12345;

  // two cats alike, one with a critter walking to and fro in front of her
  function pair(type) {
    const critter = { type, group: new THREE.Group() };
    const a = watcher({ critters: { list: [critter] } }, false).cat, b = watcher({}, false).cat;
    for (const cat of [a, b]) Object.assign(cat.userData, { idleSeed: SEED, idleRate: 1, idleStart: 0 });
    const move = (t) => critter.group.position.set(1.2 + 0.3 * Math.sin(t * 3), 0, -1.2);
    return { a, b, move };
  }
  /** @param {(i: number, a: THREE.Object3D, b: THREE.Object3D) => void} each */
  function both(state, speed, seconds, each, rm = false, type = 'squirrel') {
    const { a, b, move } = pair(type);
    for (let i = 0; i < seconds / DT; i++) {
      const t = 1 + i * DT;
      move(t);
      animateCat(a, state, t, speed, rm);
      animateCat(b, state, t, speed, rm);
      each(i, a, b);
    }
  }
  const links = (cat) => cat.userData.parts.tailPivots.map((p) => p.rotation);
  const weight = (cat) => cat.userData.tailLife?.watch ?? 0;

  it.each(['follow', 'requestPet', 'perch'])('%s: swings the tip, never past the stated angle, with the idle twitch mute under it', (state) => {
    const plain = make(); // the pose alone, in step: neither layer on
    let playing = 0, most = 0, quiet = 0, rest = 0, low = 0;
    both(state, 0, 180, (i, a, b) => {
      const w = weight(a), la = links(a), lb = links(b);
      // before her first look the two cats are the same
      if (i * DT < GLANCE.still) for (let k = 0; k < 5; k++) quiet = Math.max(quiet, Math.abs(la[k].y - lb[k].y));
      if (w < 1) return;
      playing++;
      setBodyLook(null); setIdleLife(null, (cat, t) => t);
      animateCat(plain, state, 1 + i * DT, 0, false);
      setBodyLook(bodyLook); installIdleLife();
      // how far the tip link is turned from the pose's own (standing: about its own axis; sitting: about the upright)
      const tipLink = a.userData.parts.tailPivots[4], posed = plain.userData.parts.tailPivots[4];
      most = Math.max(most, state === 'follow' ? Math.abs(tipLink.rotation.y - posed.rotation.y) : tipLink.quaternion.angleTo(posed.quaternion));
      if (state === 'follow') for (let k = 0; k < 3; k++) rest = Math.max(rest, Math.abs(la[k].y - lb[k].y), Math.abs(la[k].x - lb[k].x));
      if (i % 20 === 0) low = Math.max(low, lowest(b) - lowest(a));
    });
    expect(playing, 'it plays').toBeGreaterThan(60);
    expect(quiet).toBe(0);
    expect(most).toBeGreaterThan(0.3);
    expect(most, 'twitch and swing together').toBeLessThanOrEqual(WATCH.amp + 1e-9);
    expect(rest, 'the rest of the tail').toBeLessThan(1e-6);
    expect(low, 'not into the ground').toBeLessThan(0.004);
  }, 120_000);

  it('adds only to the last two links, reaches its size, in about 7 glances of 10, and eases to nothing', () => {
    const v = new Float64Array(5);
    const r = { p: 0, watch: 0, slot: NaN, at: 0, play: false, side: 1, freq: 0 };
    let most = 0, near = 0, others = 0, played = 0;
    for (let slot = 0; slot < 400; slot++) {
      watchStop(r);
      for (let i = 0; i < 150; i++) {
        const t = slot * 6 + i * DT;
        watchStep(r, { kind: 'critter', held: 0, slot }, SEED, t, DT);
        v.fill(0);
        watchTip(r, v, 4, SEED, t);
        most = Math.max(most, Math.abs(v[4]));
        near = Math.max(near, Math.abs(v[3]));
        others = Math.max(others, Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
      }
      if (r.play) played++;
    }
    expect(most).toBeGreaterThan(0.4);
    expect(most).toBeLessThanOrEqual(WATCH.amp);
    expect(near).toBeLessThanOrEqual(WATCH.amp * WATCH.share);
    expect(others).toBe(0);
    expect(played / 400).toBeGreaterThan(0.55);
    expect(played / 400).toBeLessThan(0.85);
    watchStep(r, null, SEED, 0, WATCH.out);
    v.fill(0);
    watchTip(r, v, 4, SEED, 1);
    expect(Array.from(v)).toEqual([0, 0, 0, 0, 0]);
  });

  it('not for a walking, sleeping or stalking cat, nor for a friend', () => {
    for (const [state, speed] of [['follow', 1.4], ['nap', 0], ['stalk', 0]]) {
      let most = 0;
      both(state, speed, 40, (i, a) => { most = Math.max(most, weight(a)); });
      expect(most, state).toBe(0);
    }
    const { cat } = watcher();
    let most = 0;
    run(cat, 'follow', 0, 1, 40, false, () => { most = Math.max(most, weight(cat), cat.userData.watching ? 1 : 0); });
    expect(most, 'a friend').toBe(0);
  }, 120_000);

  it('says what she watches and for how long, in one record made once', () => {
    for (const [type, kind] of [['squirrel', 'bird'], ['mouse', 'critter']]) {
      const seen = new Set(), kinds = new Set(), tails = new Set();
      let held = 0;
      both('requestPet', 0, 40, (i, a) => {
        if (a.userData.tailLife) tails.add(a.userData.tailLife);
        const w = a.userData.watching;
        if (!w) return;
        seen.add(w); kinds.add(w.kind);
        held = Math.max(held, w.held);
      }, false, type);
      expect([seen.size, tails.size], type).toEqual([1, 1]);
      expect([...kinds]).toEqual([kind]);
      expect(held).toBeGreaterThan(0.5);
      expect(held).toBeLessThan(GLANCE.dur[1]);
    }
  }, 60_000);

  it('shows no twitch with reduced motion', () => {
    let most = 0, apart = 0, watched = 0;
    both('requestPet', 0, 60, (i, a, b) => {
      most = Math.max(most, weight(a));
      if (a.userData.watching) watched++;
      for (let k = 0; k < 5; k++) apart = Math.max(apart, Math.abs(links(a)[k].y - links(b)[k].y));
    }, true);
    expect(watched, 'she still looks').toBeGreaterThan(0);
    expect(most).toBe(0);
    expect(apart).toBe(0);
  }, 60_000);
});

// The sleepy nod (src/cat/sleepnod.js): in the idle sit's last seconds before the nap her head sinks, jerks up once and settles.
describe('the sleepy nod before the nap (cat motion, look only)', () => {
  beforeAll(installIdleLife);
  afterAll(() => setIdleLife(null, (cat, t) => t));
  // seeds whose first sit does and does not toss a nod
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
  const YES = seeds.find((s) => rnd(s, SALTS.sleepNod, 1) < NOD.p), NO = seeds.find((s) => rnd(s, SALTS.sleepNod, 1) >= NOD.p);

  const sitter = (seed = YES, wear = undefined, breed = 'tabby', over = {}) => {
    const cat = buildCat(breed, wear), s = session(over);
    Object.assign(cat.userData, { idleSeed: seed, idleRate: 1, idleStart: 0, walkOf: () => s });
    return { cat, s };
  };
  const pose = (cat, napIn, t = 5, rm = false, state = 'requestPet') => { cat.userData.napIn = napIn; animateCat(cat, state, t, 0, rm); cat.updateMatrixWorld(true); return cat; };
  // everything drawn: every node's place, turn and size, and the legs' own points
  const drawn = (cat) => {
    const out = [];
    cat.traverse((o) => out.push(...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()));
    for (const leg of cat.userData.parts.legs) out.push(...(leg.children[0]?.geometry.attributes.position.array ?? [])); // Hagrid's legs are plain
    return out;
  };
  const diff = (a, b) => { const B = drawn(b); return drawn(a).reduce((m, v, i) => Math.max(m, Math.abs(v - B[i])), 0); };
  const head = (cat) => cat.userData.parts.head;
  const lid = (cat) => { const e = head(cat).userData.eyes.eyes[0]; return e.scale.y / e.userData.lidScale.y; };
  const nose = (cat) => new THREE.Vector3(0, 0, -1).applyQuaternion(head(cat).quaternion).y;
  /** napIn from 3.5 down to 0, frame by frame, beside a twin that is never about to nap (today's sit) */
  const doze = (each, { rm = false, a = sitter().cat, b = sitter().cat } = {}) => {
    for (let i = 0; i <= Math.round(3.5 / DT); i++) {
      const napIn = Math.max(0, 3.5 - i * DT);
      pose(a, napIn, 5 + i * DT, rm); pose(b, -1, 5 + i * DT, rm);
      each(napIn, a, b);
    }
  };

  it('sinks, jerks up once and settles: one turn back, nose down no further than the stated tip', () => {
    const turns = [];
    let low = 0, high = 0, shut = 1, prev = null, way = 0, ears = 0;
    doze((napIn, a, b) => {
      const d = nose(a) - nose(b);
      low = Math.min(low, d); high = Math.max(high, d);
      shut = Math.min(shut, lid(a) / lid(b));
      ears = Math.max(ears, Math.abs(a.userData.parts.earL.rotation.x - b.userData.parts.earL.rotation.x));
      const x = nodAt(napIn, false).tip;
      if (prev !== null && Math.abs(x - prev) > 1e-9) { const w = Math.sign(x - prev); if (way && w !== way) turns.push(napIn); way = w; }
      prev = x;
    });
    expect(Math.asin(-low)).toBeGreaterThan(NOD.tip[0] - 0.05);
    expect(high, 'the jerk lifts the nose past level').toBeGreaterThan(0.04);
    expect(shut).toBeLessThan(0.3);
    expect(ears).toBeGreaterThan(0.08);
    expect(turns.length, 'down, up, back to rest').toBe(2);
    expect(turns[0]).toBeCloseTo(NOD.jerk, 1);
    expect(turns[1]).toBeCloseTo(NOD.settle, 1);
  }, 60_000);

  it('is today\'s sit as the nod starts and from its rest to the nap; the head never jumps', () => {
    let early = 0, late = 0, step = 0, prev = null;
    doze((napIn, a, b) => {
      if (napIn >= NOD.hush) early = Math.max(early, diff(a, b));
      const h = head(a);
      if (prev) step = Math.max(step, Math.abs(h.rotation.x - prev[0]), Math.abs(h.position.y - prev[1]));
      prev = [h.rotation.x, h.position.y];
    });
    expect(early).toBeLessThan(1e-6);
    // inside the hush the ask-pet is off, so the head is compared with the plain sit (no body look at all)
    const quiet = sitter().cat, plain = sitter().cat;
    const read = (c) => [...head(c).position.toArray(), ...head(c).rotation.toArray().slice(0, 3), c.userData.parts.earL.rotation.x, c.userData.parts.legs[0].position.y, c.userData.parts.legs[0].rotation.x];
    for (const napIn of [NOD.sink, NOD.rest, 0.3, NOD.lidsBack, 0.1, 0]) {
      pose(quiet, napIn, 9); setBodyLook(null); pose(plain, napIn, 9); setBodyLook(bodyLook);
      const want = read(plain);
      read(quiet).forEach((v, i) => { late = Math.max(late, Math.abs(v - want[i])); });
      if (napIn <= NOD.lidsBack) expect(lid(quiet), `lids at ${napIn}`).toBeCloseTo(lid(plain), 6);
    }
    expect(late).toBeLessThan(1e-6);
    expect(step, 'rad or m in one frame').toBeLessThan(0.06);
  }, 60_000);

  it('hands over to the nap exactly: the nap\'s frames are those of a cat that never nodded', () => {
    const a = sitter().cat, b = sitter().cat;
    doze(() => {}, { a, b });
    for (let i = 1; i <= 60; i++) {
      const t = 5 + 3.5 + i * DT;
      pose(a, -1, t, false, 'nap'); pose(b, -1, t, false, 'nap');
      expect(diff(a, b), `nap frame ${i}`).toBeLessThan(1e-6);
    }
  }, 60_000);

  it('moves only the head and ears: the body, tail and legs are the sit without its tilt and paw', () => {
    const still = (c) => { const p = c.userData.parts; return [p.body, ...p.legs].map((o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]); };
    const tails = (c) => c.userData.parts.tailPivots.map((o) => o.rotation.toArray().slice(0, 3));
    const plain = sitter().cat, a = sitter().cat, awake = sitter().cat;
    let most = 0;
    setIdleLife(null, (cat, t) => t); // the pose and the body look alone
    for (let i = 0; i <= Math.round(NOD.sink / DT); i++) {
      const napIn = NOD.sink - i * DT, t = 5 + i * DT;
      pose(a, napIn, t); setBodyLook(null); pose(plain, napIn, t); setBodyLook(bodyLook);
      expect(still(a)).toEqual(still(plain)); // no paw lift in these seconds, whatever its timer says
      pose(awake, -1, t);
      expect(tails(a)).toEqual(tails(awake)); // the tail swishes as ever
      most = Math.max(most, headMid(a).distanceTo(headMid(plain)));
    }
    installIdleLife();
    expect(most).toBeGreaterThan(0.025);
    expect(most).toBeLessThan(0.032);
  }, 60_000);

  it('is a function of the seed and napIn, not of the clock', () => {
    const a = sitter().cat, b = sitter().cat;
    setIdleLife(null, (cat, t) => t);
    setBodyLook((c, s, t, m, r) => sleepNod(c, s, r));
    for (const napIn of [2, 1.4, 1, 0.9, 0.6]) {
      pose(a, napIn, 5); pose(b, napIn, 77);
      expect(head(a).rotation.x).toBeCloseTo(head(b).rotation.x, 12);
      expect(head(a).position.y).toBeCloseTo(head(b).position.y, 12);
    }
    setBodyLook(bodyLook);
    installIdleLife();
    const nods = Array.from({ length: 300 }, (_, i) => rnd(i, SALTS.sleepNod, 1) < NOD.p).filter(Boolean).length;
    expect(nods / 300).toBeGreaterThan(0.7);
    expect(nods / 300).toBeLessThan(0.9);
    expect(YES).toBeDefined(); expect(NO).toBeDefined();
  });

  it('plays nothing for a lost coin, a job, a glance, Hagrid or a cat that is not hers', () => {
    const cases = {
      'a lost coin': () => sitter(NO).cat,
      'a job': () => sitter(YES, undefined, 'tabby', { job: { active: true } }).cat,
      'a head scratch': () => sitter(YES, undefined, 'tabby', { critters: { list: [{ scratch: {} }] } }).cat,
      'a glance': () => { const c = sitter().cat; c.userData.headLife = { w: 1 }; return c; },
      'a job\'s look': () => { const c = sitter().cat; c.userData.noticeAim = { w: 0.5 }; return c; },
      'not her own': () => { const c = sitter().cat; delete c.userData.walkOf; return c; },
      Hagrid: () => sitter(YES, undefined, 'hagrid').cat,
    };
    setIdleLife(null, (cat, t) => t);
    setBodyLook((c, s, t, m, r) => sleepNod(c, s, r)); // the nod alone: the glance record above is a stand-in
    for (const [name, make1] of Object.entries(cases)) {
      for (const napIn of [2, 0.9]) {
        const a = make1(), b = make1();
        pose(a, napIn); pose(b, -1);
        expect(diff(a, b), `${name} at ${napIn}`).toBe(0);
        expect(a.userData.lidLift, name).toBeUndefined();
      }
    }
    setBodyLook(bodyLook);
    installIdleLife();
  }, 60_000);

  it('writes nothing in the frame she leaves the sit, or in any other pose', () => {
    setBodyLook((c, s, t, m, r) => sleepNod(c, s, r)); // the nod alone: getting up draws its own move from the last frame (sitdown.js)
    for (const state of ['follow', 'scared', 'cross', 'stalk', 'pounce', 'perch']) {
      const a = sitter().cat, b = sitter().cat;
      pose(a, 1, 5); pose(b, -1, 5);
      expect(Math.abs(head(a).position.y - head(b).position.y)).toBeGreaterThan(0.02);
      const napIn = state === 'perch' ? -1 : 1;
      pose(a, napIn, 5 + DT, false, state); pose(b, -1, 5 + DT, false, state);
      expect(head(a).position.toArray(), state).toEqual(head(b).position.toArray());
      expect(head(a).rotation.toArray(), state).toEqual(head(b).rotation.toArray());
      expect(a.userData.parts.earL.rotation.x, state).toBe(b.userData.parts.earL.rotation.x);
      expect(lid(a), state).toBe(lid(b));
    }
    setBodyLook(bodyLook);
  }, 60_000);

  it('reduced motion: one smaller, slower sink that never turns back', () => {
    let prev = 0;
    doze((napIn) => {
      const n = nodAt(napIn, true);
      expect(n.tip).toBeGreaterThanOrEqual(prev);
      expect(n.ear).toBe(0);
      prev = n.tip;
    }, { rm: true });
    expect(prev).toBeCloseTo(NOD.soft.tip, 12);
    let seen = 0;
    doze((napIn, x, y) => { seen = Math.max(seen, nose(y) - nose(x)); }, { rm: true });
    expect(seen).toBeGreaterThan(0.08);
    expect(seen).toBeLessThan(0.14);
  }, 60_000);

  it('a hat rides the nod with the head', () => {
    for (const hat of ['tophat', 'wizard', 'crown']) {
      const a = sitter(YES, { head: hat }).cat;
      const { earL, earR } = a.userData.parts;
      const places = () => head(a).children.filter((o) => !o.userData.lidScale && o !== earL && o !== earR).map((o) => [...o.position.toArray(), ...o.rotation.toArray().slice(0, 3)]);
      pose(a, 3.5);
      const was = places();
      pose(a, 1); // the bottom of the sink
      expect(places(), hat).toEqual(was);
    }
  });
});
