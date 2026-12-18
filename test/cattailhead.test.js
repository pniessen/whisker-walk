import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setBodyLook, setIdleLife } from '../src/cat/animator.js';
import { LOOKUP, overhead } from '../src/cat/lookup.js';
import { turnHeadInPlace } from '../src/cat/turn.js';
import { bodyLook } from '../src/cat/catlife.js';
import { TAIL_LIFE, BLEND } from '../src/cat/taillife.js';
import { GLANCE, APPROACH, busy, headLife } from '../src/cat/headlife.js';
import { doubles } from '../src/cat/doubletake.js';
import { TILT, armTilt, tiltRoll } from '../src/cat/headtilt.js';
import { BUNT } from '../src/cat/headbunt.js';
import { headBoxIn } from '../src/cat/headbox.js';
import { TAIL, SKULL } from '../src/cat/torso.js';
import { whiskerPose, WHISKER } from '../src/cat/whiskerlife.js';
import { CHATTER } from '../src/cat/chatter.js';
import { tapLow } from '../src/cat/tailtap.js';
import { listenPaw, listenEnvelope, LISTEN } from '../src/cat/listenpaw.js';
import { installIdleLife, rnd, slotEvent } from '../src/cat/idlelife.js';
import { CATALOG } from '../src/progcatalogue.js';
import { HAT_IDS } from '../src/cat/hats.js';
import { PRESETS, fingerprintCat } from './helpers/catfingerprint.js';
import { readSource } from './helpers/readsrc.js';
import { RUB } from '../src/cat/flankrub.js';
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
// Her tail chase (src/cat/tailchase.js) turns the head too, on its own seeded slots. The two tests that hold it off below
// are about the glance and the paw, so it is kept from beginning there (looked: Infinity; test/idlelife.test.js covers the chase).
const holdChase = (/** @type {any} */ cat) => { cat.userData.tailChase = { t: 0, still: 0, since: 0, w: 0, last: -Infinity, slot: -1, looked: Infinity, turns: 1, side: 1, on: false, quit: false, from: 0, near: [] }; return cat; };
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
      holdChase(w.cat);
      w.other.position.set(x, 0, z);
      expect(turned(w.cat, 'follow', 0, 30), `${x},${z}`).toBeLessThan(0.01);
    }
    expect(turned(holdChase(watcher().cat), 'follow', 0, 40, 1, true)).toBeLessThanOrEqual(GLANCE.maxYaw * GLANCE.soft + 1e-9);
  }, 60_000);
});

// Walking up to a friend, tail up (cat motion round 7). `cat` walks toward -z; the twin is the same cat with no
// friend in its walk, which is today's tail.
describe('the tail-up approach', () => {
  const SEED = 7; // a seed whose first approach is carried (the share is tested below)
  function pair({ breed = 'tabby', seed = SEED, x = 0, z = -4.5, over = {} } = {}) {
    const cat = make(breed), twin = make(breed), friend = new THREE.Group();
    friend.position.set(x, 0, z);
    const s = session({ remotes: { list: [{ group: friend }] }, ...over }), none = session();
    cat.userData.walkOf = () => s;
    twin.userData.walkOf = () => none;
    cat.userData.idleSeed = twin.userData.idleSeed = seed;
    return { cat, twin, friend, s };
  }
  let T = 1;
  const angles = (c) => { const q = c.userData.parts; return [q.tail.rotation.x, ...q.tailPivots.flatMap((v) => [v.rotation.x, v.rotation.y])]; };
  const gap = (p) => { const b = angles(p.twin); return Math.max(...angles(p.cat).map((v, i) => Math.abs(v - b[i]))); };
  // `seconds` of frames, both cats moving alike; each(gap between their tails' angles) after each frame
  function walk(p, seconds, speed = 1.4, { state = 'follow', rm = false, each = null, move = speed } = {}) {
    for (let i = 0, n = Math.round(seconds / DT); i < n; i++) {
      T += DT;
      for (const c of [p.cat, p.twin]) { c.position.z -= move * DT; animateCat(c, state, T, speed, rm); }
      each?.(gap(p));
    }
  }
  const up = (p) => lifts(p.cat)[2] > 1.2 && p.cat.userData.approach > 0;

  it('raises the tail on the way, from today\'s and back to it exactly, and moves nothing else', () => {
    for (const breed of BREEDS) {
      T = 1;
      const p = pair({ breed });
      walk(p, 0.2);
      expect(gap(p), `${breed} at the start`).toBeLessThan(1e-6);
      walk(p, 2); // to 1.4 m
      expect(up(p), `${breed} up`).toBe(true);
      const still = (c) => [c.position.toArray(), c.rotation.toArray().slice(0, 3), c.scale.toArray(), c.userData.drawnShift];
      expect(still(p.cat)).toEqual(still(p.twin));
      p.friend.visible = false;
      walk(p, 2.5);
      expect(gap(p), `${breed} at the end`).toBeLessThan(1e-6);
      expect(p.cat.userData.approach).toBe(0);
    }
  }, 60_000);

  it('rises at her own walking pace too, and comes without a jump', () => {
    for (const speed of [1.4, 3.8]) {
      T = 1;
      const p = pair();
      let most = 0, prev = null, high = 0;
      walk(p, 3.9 / speed, speed, { each: () => {
        const L = points(p.cat), at = L.at(-1).clone().sub(L[0]);
        if (prev) most = Math.max(most, at.distanceTo(prev));
        prev = at;
        high = Math.max(high, lifts(p.cat)[2]);
      } });
      expect(high, `${speed} m/s`).toBeGreaterThan(1.2);
      expect(most, `${speed} m/s`).toBeLessThan(0.08);
    }
  });

  it('quivers the tip near the friend: 0.06 rad on the last link, never with reduced motion', () => {
    // half the spread of each link's sideways turn, the cats marching on the spot 1.45 m from the friend
    const swing = (rm) => {
      T = 1;
      const p = pair();
      walk(p, 1, 1.4, { rm }); // noticed, at 3.1 m
      p.cat.position.z = p.twin.position.z = p.friend.position.z + 1.45;
      walk(p, 1, 1.4, { rm, move: 0 });
      const lo = Array(5).fill(Infinity), hi = Array(5).fill(-Infinity);
      walk(p, 0.4, 1.4, { rm, move: 0, each: () => p.cat.userData.parts.tailPivots.forEach((v, i) => { lo[i] = Math.min(lo[i], v.rotation.y); hi[i] = Math.max(hi[i], v.rotation.y); }) });
      return hi.map((h, i) => (h - lo[i]) / 2);
    };
    const a = swing(false), Q = TAIL_LIFE.quiver;
    Q.share.forEach((k, i) => expect(Math.abs(a[i] - Q.amp * k), `link ${i}`).toBeLessThan(0.004));
    expect(Math.max(...swing(true))).toBeLessThan(1e-3);
  });

  it('is a pure function of the seed, the time and the record', () => {
    const frames = () => { T = 1; const p = pair(), out = []; walk(p, 2.8, 1.4, { each: () => out.push(...angles(p.cat)) }); return out; };
    expect(frames()).toEqual(frames());
  });

  it('holds when she stops beside them until the standing greeting could begin, then lets go', () => {
    T = 1;
    const p = pair();
    walk(p, 2.7); // to 0.7 m
    walk(p, APPROACH.linger - 0.3, 0);
    expect(up(p)).toBe(true);
    walk(p, 0.6, 0);
    expect(p.cat.userData.approach).toBe(0);
  });

  it('lets go when the friend is behind, she turns away, they leave, she runs, or something comes up', () => {
    for (const [name, act, speed] of [
      ['behind', (p) => { p.friend.position.z = p.cat.position.z + 0.6; }, 1.4],
      ['turned away', (p) => { p.cat.rotation.y = p.twin.rotation.y = 0.8; }, 1.4],
      ['gone', (p) => { p.s.remotes.list.length = 0; }, 1.4],
      ['running', () => {}, APPROACH.maxSpeed + 0.5],
      ['busy', (p) => { p.s.fight = {}; }, 1.4],
    ]) {
      T = 1;
      const p = pair();
      walk(p, 1.8);
      expect(up(p), name).toBe(true);
      act(p);
      walk(p, 0.4, speed, { move: 0 });
      expect(p.cat.userData.approach, name).toBe(0);
    }
  }, 60_000);

  it('does not rise for a far friend, one behind or aside, one not getting nearer, or a critter', () => {
    const never = (p, move = 1.4) => { T = 1; let high = 0; walk(p, 1.5, 1.4, { move, each: (d) => { high = Math.max(high, d); } }); return high; };
    expect(never(pair({ z: -9 })), 'far').toBeLessThan(1e-9);
    expect(never(pair({ z: 2 })), 'behind').toBeLessThan(1e-9);
    expect(never(pair({ x: 3, z: -3 })), 'aside').toBeLessThan(1e-9);
    expect(never(pair(), 0), 'no nearer').toBeLessThan(1e-9);
    const critter = new THREE.Group();
    critter.position.set(0, 0, -4);
    expect(never(pair({ over: { remotes: { list: [] }, critters: { list: [{ type: 'squirrel', group: critter }] } } })), 'critter').toBeLessThan(1e-9);
  }, 60_000);

  it('is made for about 7 approaches in 10, the same ones for the same cat', () => {
    const p = pair();
    // one cat, a new seed and a fresh record each time: walk until the friend is noticed
    const carried = (seed) => {
      const c = p.cat;
      c.userData.idleSeed = seed;
      delete c.userData.tailUp;
      c.position.z = 0;
      for (let i = 0; i < 40; i++) { T += DT; c.position.z -= 1.4 * DT; animateCat(c, 'follow', T, 1.4, false); }
      expect(c.userData.tailUp.count).toBe(1);
      return c.userData.approach > 0;
    };
    let n = 0;
    for (let seed = 1; seed <= 400; seed++) n += carried(seed) ? 1 : 0;
    expect(n / 400).toBeGreaterThan(APPROACH.p - 0.07);
    expect(n / 400).toBeLessThan(APPROACH.p + 0.07);
    for (let seed = 1; seed <= 20; seed++) expect(carried(seed)).toBe(carried(seed));
  }, 120_000);

  it('writes nothing for Hagrid, a cat that is not hers, or in a fight, and keeps one record', () => {
    T = 1;
    const hen = pair({ breed: 'hagrid' });
    walk(hen, 2, 1.4, { each: (d) => expect(d).toBe(0) });
    expect(hen.cat.userData.tailUp).toBeUndefined();
    const p = pair();
    delete p.cat.userData.walkOf;
    walk(p, 2, 1.4, { each: (d) => expect(d).toBe(0) });
    expect(p.cat.userData.approach).toBeUndefined();
    for (const state of ['cross', 'swipe']) {
      const f = pair();
      walk(f, 1.5);
      const record = f.cat.userData.tailUp, life = f.cat.userData.tailLife;
      walk(f, 0.5, 0, { state, each: (d) => expect(d, state).toBe(0) });
      expect(f.cat.userData.tailUp).toBe(record);
      expect(f.cat.userData.tailLife).toBe(life);
    }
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

describe('the impatient tail tap (cat motion round 9, look only)', () => {
  const SALT = SALTS.tailTap;
  const STEP = 1 / 30;
  const LINK = 0.05; // the lowered carriage's bend of each link
  // a seed whose slot is open at 7 s and 10 s: she has waited 6 s, so the tap starts as soon as it may
  const earlySeed = (from = 1) => { for (let s = from; ; s++) if (slotEvent(s, SALT, 120, 0.75, [25, 25], 10) >= 0 && slotEvent(s, SALT, 120, 0.75, [25, 25], 7) >= 0) return s; };
  const waiter = (seed, breed = 'tabby', wear = undefined, opts = undefined, over = {}) => {
    const cat = buildCat(breed, wear, opts);
    const s = session(over);
    cat.userData.walkOf = () => s;
    cat.userData.idleSeed = seed;
    return cat;
  };
  /** one run from `from`: returns the times the tap began; `each(t, record)` follows every frame */
  const watch = (cat, from, seconds, { state = 'follow', speed = 0, rm = false, each = () => {} } = {}) => {
    const starts = [];
    let on = false;
    for (let t = from; t < from + seconds; t += STEP) {
      animateCat(cat, state, t, speed, rm);
      const r = cat.userData.tailTap;
      if (r?.w > 0 && !on) starts.push(t);
      on = !!(r?.w > 0);
      each(t, r);
    }
    return starts;
  };

  it('is deterministic per seed, and only about once in two minutes', () => {
    const a = watch(waiter(5), 1, 600), b = watch(waiter(5), 1, 600), c = watch(waiter(6), 1, 600);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(5);
    expect(a.every((t, i) => !i || t - a[i - 1] > 25)).toBe(true);
    expect(c).not.toEqual(a);
  });

  it('starts only after six seconds of standing, never sooner', () => {
    const starts = watch(waiter(earlySeed()), 1, 30);
    expect(starts.length).toBe(1);
    expect(starts[0] - 1).toBeGreaterThanOrEqual(6 - 0.2);
  });

  it('lasts 2 to 2.5 s with two or three taps on an even 0.5 s beat, easing in and out', () => {
    const counts = new Set();
    for (let seed = earlySeed(); counts.size < 2 && seed < 600; seed = earlySeed(seed + 1)) {
      const cat = waiter(seed);
      const peaks = [];
      let prev = 0, rising = false, first = -1, last = -1, wMax = 0;
      watch(cat, 1, 30, { each: (t, r) => {
        if (!(r.w > 0)) return;
        if (first < 0) first = t;
        last = t;
        wMax = Math.max(wMax, r.w);
        const up = -cat.userData.parts.tailPivots[3].rotation.x;
        if (rising && up < prev - 0.05) { peaks.push(t); rising = false; }
        if (up > prev + 0.05) rising = true;
        prev = up;
      } });
      expect(first).toBeGreaterThan(0);
      expect(wMax).toBeGreaterThan(0.99);
      expect(peaks.length).toBeGreaterThanOrEqual(2);
      expect(peaks.length).toBeLessThanOrEqual(3);
      peaks.slice(1).forEach((p, i) => expect(Math.abs(p - peaks[i] - 0.5)).toBeLessThan(STEP * 1.5));
      expect(last - first).toBeGreaterThan(1.9);
      expect(last - first).toBeLessThan(2.6);
      counts.add(peaks.length);
    }
    expect([...counts].sort()).toEqual([2, 3]);
    expect(tapLow(0, 3)).toBe(0);
    expect(tapLow(2.5, 3)).toBe(0);
    expect(tapLow(1.2, 3)).toBe(1);
  });

  it('puts the tip on the ground at every drop, on every breed and a kitten, and never under it', () => {
    const seed = earlySeed();
    const cases = [...['tabby', 'siamese', 'persian', 'mainecoon', 'robbie', 'd2', 'digit'].map((b) => [b]), ['digit', undefined, { kitten: true }]];
    for (const [breed, wear, opts] of cases) {
      const cat = waiter(seed, breed, wear, opts);
      let low = Infinity, high = -Infinity, drops = 0;
      watch(cat, 1, 20, { each: (t, r) => {
        const s = (t - r.t0 - 0.5) % 0.5;
        if (!(r.w > 0.99) || !(s >= 0.35 && s < 0.35 + STEP)) return;
        const y = lowest(cat); // the cat stands on y = 0
        low = Math.min(low, y); high = Math.max(high, y); drops++;
      } });
      expect(drops, breed).toBeGreaterThanOrEqual(2);
      expect(low, `${breed} never through the ground`).toBeGreaterThan(-0.002);
      expect(high, `${breed} reaches it`).toBeLessThan(0.005);
    }
  });

  it('lifts the last two links by 1.3 and 0.7 rad over the lowered carriage', () => {
    const cat = waiter(earlySeed());
    let most = [0, 0];
    watch(cat, 1, 20, { each: (t, r) => {
      if (!(r.w > 0.99)) return;
      const P = cat.userData.parts.tailPivots;
      most = [Math.max(most[0], LINK - P[3].rotation.x), Math.max(most[1], LINK - P[4].rotation.x)];
    } });
    expect(Math.abs(most[0] - 1.3)).toBeLessThan(0.06);
    expect(Math.abs(most[1] - 0.7)).toBeLessThan(0.06);
  });

  it('turns the idle life\'s tail off while it runs; the tip twitch is there otherwise', () => {
    installIdleLife();
    try {
      const cat = waiter(earlySeed());
      let during = 0, other = 0;
      watch(cat, 1, 60, { each: (t, r) => {
        const y = Math.abs(cat.userData.parts.tailPivots[4].rotation.y);
        if (r.w > 0.999) during = Math.max(during, y); else if (!(r.w > 0)) other = Math.max(other, y);
      } });
      expect(during).toBeLessThan(1e-9);
      expect(other).toBeGreaterThan(0.01);
    } finally { setIdleLife(null, (cat, t) => t); }
  });

  it('never starts while moving, in another pose, with reduced motion, or while anything is on', () => {
    const seed = earlySeed();
    const none = (cat, o) => expect(watch(cat, 1, 30, o)).toEqual([]);
    none(waiter(seed), { speed: 0.5 });
    none(waiter(seed), { speed: 1.5 });
    for (const state of ['perch', 'requestPet', 'nap', 'stalk', 'groom']) none(waiter(seed), { state });
    none(waiter(seed), { rm: true });
    none(waiter(seed, 'tabby', undefined, undefined, { fight: {} }));
    none(waiter(seed, 'tabby', undefined, undefined, { job: { active: true } }));
    none(waiter(seed, 'tabby', undefined, undefined, { storyCard: { isOpen: () => true } }));
    expect(watch(waiter(seed), 1, 30).length, 'the control starts').toBe(1);
    const other = buildCat('tabby'); other.userData.idleSeed = seed; // not her own cat
    none(other);
    none(waiter(seed, 'hagrid'));
  });

  it('never while she looks at a friend or greets one', () => {
    const friend = new THREE.Group(); friend.position.set(1.2, 0, -1.2);
    let overlap = 0, glanced = 0;
    for (const seed of [earlySeed(), earlySeed(earlySeed() + 1)]) {
      const cat = waiter(seed, 'tabby', undefined, undefined, { remotes: { list: [{ group: friend }] } });
      let was = 0;
      watch(cat, 1, 240, { each: (t, r) => {
        if (cat.userData.headLife.w > 0.01) glanced++;
        if (r?.w > 0 && !(was > 0) && (cat.userData.headLife.w > 0.01 || cat.userData.greeting)) overlap++; // at its start
        was = r?.w;
      } });
    }
    expect(glanced, 'she did look').toBeGreaterThan(0);
    expect(overlap).toBe(0);
  });

  it('gives way when she moves: the weight eases out, never snaps', () => {
    const cat = waiter(earlySeed());
    let t = 1;
    while (!(cat.userData.tailTap?.w > 0.99)) animateCat(cat, 'follow', t += STEP, 0, false);
    const ws = [];
    for (let i = 0; i < 12; i++) { animateCat(cat, 'follow', t += STEP, 1.5, false); ws.push(cat.userData.tailTap.w); }
    expect(ws[0]).toBeGreaterThan(0.5);
    expect(ws.at(-1)).toBe(0);
    expect(ws.every((w, i) => !i || w <= ws[i - 1] + 1e-9)).toBe(true);
  });

  it('is not made over a cape, a coat or a back item', () => {
    const seed = earlySeed();
    const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
    for (const wear of [{ ...BARE, body: 'cape' }, { ...BARE, body: 'hoodie' }, { ...BARE, back: 'wings' }]) {
      const cat = waiter(seed, 'tabby', wear);
      expect(watch(cat, 1, 30), JSON.stringify(wear)).toEqual([]);
    }
  });

  it('leaves the cat\'s place alone and allocates nothing per frame', () => {
    const cat = waiter(earlySeed());
    const g = cat.position.clone(), rot = cat.rotation.toArray(), sc = cat.scale.clone();
    const bodyAt = cat.userData.parts.body.position.toArray();
    watch(cat, 1, 3);
    const r = cat.userData.tailTap, meshes = r.meshes, keep = r.keep;
    watch(cat, 4, 20);
    expect(cat.userData.tailTap).toBe(r);
    expect(r.meshes).toBe(meshes);
    expect(r.keep).toBe(keep);
    expect(cat.position.equals(g)).toBe(true);
    expect(cat.rotation.toArray()).toEqual(rot);
    expect(cat.scale.equals(sc)).toBe(true);
    expect(cat.userData.parts.body.position.toArray()).toEqual(bodyAt);
    const src = readSource('src/cat/tailtap.js');
    expect(src.slice(src.indexOf('const dt = t - r.t')).match(/\bnew\b|=> |\[\.\.\./g) ?? []).toEqual([]);
  });
});

// The startled double-take (src/cat/doubletake.js, headlife.js): a bird flaps up near her, she looks, glances away, snaps back.
describe('the startled double-take (cat motion round 9, look only)', () => {
  const bird = (x = 1.2, z = -1.2) => { const group = new THREE.Group(); group.position.set(x, 0.3, z); return { type: 'bird', group, fleeing: false }; };
  const seedWhere = (want, n = 0) => { for (let sd = 1; sd < 500; sd++) if (doubles(sd, n) === want) return sd; throw new Error('no seed'); };
  // her head's turn and pitch over a plain twin's, every frame for `seconds` after `fire` at 4 s
  function startle(over = {}, { seed = seedWhere(true), seconds = 1.8, rm = false, fire = (b) => { b.fleeing = true; } } = {}) {
    const b = over.bird ?? bird();
    const { cat, s } = watcher({ critters: { list: [b] }, ...over.session }, false);
    cat.userData.idleSeed = seed;
    const twin = make();
    const ys = [], xs = [], ear = [];
    let t = run(cat, 'follow', 0, 1, 3, rm); run(twin, 'follow', 0, 1, 3, rm);
    fire(b);
    const n = Math.round(seconds / DT);
    for (let i = 0; i < n; i++, t += DT) {
      animateCat(cat, 'follow', t, 0, rm); animateCat(twin, 'follow', t, 0, rm);
      ys.push(cat.userData.parts.head.rotation.y - twin.userData.parts.head.rotation.y);
      xs.push(cat.userData.parts.head.rotation.x - twin.userData.parts.head.rotation.x);
      ear.push([cat.userData.parts.earL.rotation.x - twin.userData.parts.earL.rotation.x, cat.userData.parts.earL.rotation.z, twin.userData.parts.earL.rotation.z]);
    }
    return { cat, b, s, ys, xs, ear, t };
  }
  // the head's swings: the turns past 0.1 rad, by sign, in order
  const signs = (ys) => { const out = []; for (const y of ys) { const sg = y < -0.1 ? -1 : y > 0.1 ? 1 : 0; if (sg && out.at(-1) !== sg) out.push(sg); } return out; };
  const most = (ys) => Math.max(...ys.map(Math.abs));

  it('is a double-take: look, glance away past straight ahead, snap back sharper, held a beat, level again', () => {
    const { ys, xs } = startle();
    expect(signs(ys)).toEqual([-1, 1, -1]); // to her right (negative), away, back
    const first = Math.min(...ys.slice(0, Math.round(0.4 / DT)));
    const snap = Math.min(...ys.slice(Math.round(0.66 / DT), Math.round(1.0 / DT)));
    expect(first).toBeLessThan(-0.3);
    expect(snap / first).toBeGreaterThan(0.6); expect(snap / first).toBeLessThan(0.9); // 0.75 of the bearing
    const upAt = (a, b) => Math.max(...xs.slice(Math.round(a / DT), Math.round(b / DT)));
    expect(Math.abs(upAt(0.8, 1.0) - upAt(0.3, 0.4))).toBeGreaterThan(0.03); // the pitch of the snap differs from the first look's
    expect(Math.abs(ys[Math.round(0.9 / DT)] - ys[Math.round(1.0 / DT)])).toBeLessThan(0.05); // held
    expect(Math.abs(ys.at(-1))).toBeLessThan(0.05);
  }, 60_000);

  it('is one surprise for a bird that keeps fleeing, and none again inside the cooldown', () => {
    const { b, cat, t } = startle();
    let tt = t, low = 0;
    for (let i = 0; i < 4 / DT; i++, tt += DT) { animateCat(cat, 'follow', tt, 0, false); low = Math.min(low, cat.userData.parts.head.rotation.y); } // still fleeing
    expect(low).toBeGreaterThan(-0.1);
    b.fleeing = false;
    const b2 = bird(1.2, -1.5); b2.fleeing = true; cat.userData.walkOf().critters.list.push(b2);
    low = 0;
    for (let i = 0; i < 4 / DT; i++, tt += DT) { animateCat(cat, 'follow', tt, 0, false); low = Math.min(low, cat.userData.parts.head.rotation.y); }
    expect(low).toBeGreaterThan(-0.1); // a second bird inside 60 s
  }, 60_000);

  it('does not start behind her or out of range', () => {
    for (const [x, z] of [[0.2, 2], [GLANCE.range + 1, -1]]) {
      const { ys } = startle({ bird: bird(x, z) });
      expect(most(ys), `${x},${z}`).toBeLessThan(0.01);
    }
  }, 60_000);

  it('gives way to what is busy, and to a job, a stallholder or a notice', () => {
    for (const over of [{ fight: {} }, { job: { active: true } }, { lookAt: {} }, { notice: {} }, { findCard: {} }]) {
      const { ys } = startle({ session: over });
      expect(most(ys), Object.keys(over)[0]).toBeLessThan(0.01);
    }
  }, 120_000);

  it('pricks her ears, never flat, and puts them back', () => {
    const { ear, cat } = startle({}, { seconds: 3 });
    expect(Math.min(...ear.map((e) => e[0]))).toBeLessThan(-0.1); // forward
    for (const [, z, rest] of ear) expect(Math.abs(z)).toBeLessThanOrEqual(Math.abs(rest) + 1e-9); // never further out than rest
    expect(Math.abs(ear.at(-1)[0])).toBeLessThan(0.05);
    expect(cat.userData.headLife.prick).toBe(false);
  }, 60_000);

  it('is 8 in 10 by the seeded draw; the rest stay a plain glance', () => {
    let n = 0;
    for (let sd = 1; sd <= 1000; sd++) if (doubles(sd, 3)) n++;
    expect(n).toBeGreaterThan(740); expect(n).toBeLessThan(860);
    const { ys } = startle({}, { seed: seedWhere(false) });
    expect(most(ys)).toBeLessThan(0.01); // the bird itself does not move, so the plain glance has nothing to look at
  }, 60_000);

  it('is today\'s glance in reduced motion, and a stray stepping out within 3 m starts one', () => {
    expect(most(startle({}, { rm: true }).ys)).toBeLessThan(0.01);
    const stray = { group: new THREE.Group() };
    stray.group.position.set(6, 0, -1);
    const { ys } = startle({ session: { strayCats: { strays: [stray] } }, bird: bird(40, 40) }, { fire: () => { stray.group.position.set(1.2, 0, -1.2); } });
    expect(signs(ys)).toEqual([-1, 1, -1]);
  }, 60_000);

  it('is not "watching": no tail tip on a surprise, nor on the look that follows it', () => {
    const b = bird();
    const { cat } = watcher({ critters: { list: [b] } }, false);
    cat.userData.idleSeed = seedWhere(true);
    let t = run(cat, 'follow', 0, 1, 3, false), seen = 0, pricked = 0;
    b.fleeing = true;
    for (let i = 0; i < 1.8 / DT; i++, t += DT) {
      animateCat(cat, 'follow', t, 0, false);
      if (cat.userData.headLife.prick) { pricked++; if (cat.userData.watching) seen++; }
    }
    expect(pricked).toBeGreaterThan(30);
    expect(seen).toBe(0);
  }, 60_000);

  it('allocates nothing per frame in the scan', () => {
    const src = readSource('src/cat/doubletake.js');
    const body = src.slice(src.indexOf('export function surprise'), src.indexOf('/** Is the n-th'));
    expect(body).not.toMatch(/new |=> |\[\.\.\.|\{ \.\.\./);
  });
});

// The listening paw (src/cat/listenpaw.js): a job's cue holds her attention and one forepaw eases up. Look only.
describe('the listening paw (cat motion round 5, look only)', () => {
  const CUE = 1.5; // s, a job's perk (PERK_FOR and its like)
  const seedFor = (lifts) => { for (let s = 1; ; s++) if ((rnd(s, SALTS.listenPaw, 2) < LISTEN.p) === lifts) return s; };
  const FEET = Object.keys(CATALOG.accessories).filter((id) => CATALOG.accessories[id].slot === 'feet');
  const own = (breed = 'tabby', acc = undefined, seed = seedFor(true)) => {
    const cat = buildCat(breed, acc);
    cat.userData.idleSeed = seed;
    const s = session();
    cat.userData.walkOf = () => s;
    return cat;
  };
  const hear = (cat, w, yaw = 0.5) => { cat.userData.noticeAim = { w, yaw, up: 0 }; };
  const leg = (l) => [...l.position.toArray(), l.rotation.x, l.rotation.y, l.rotation.z,
    ...l.children.flatMap((c) => [...c.position.toArray(), c.rotation.x])];
  const group = (cat) => [...cat.position.toArray(), cat.rotation.x, cat.rotation.y, cat.rotation.z, ...cat.scale.toArray(), JSON.stringify(cat.userData.drawnShift ?? null)];
  const most = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  /** `seconds` of frames with a cue on for the first `cue`; the twin gets the pose without the layer */
  function listen(cat, twin, { state = 'follow', speed = 0, cue = CUE, seconds = 4, rm = false, yaw = 0.5, each = (i, t) => {} } = {}) {
    for (let i = 0; i * DT < seconds; i++) {
      const t = 10 + i * DT;
      hear(cat, i * DT < cue ? 1 : 0, yaw);
      animateCat(cat, state, t, speed, rm);
      animateCat(twin, state, t, speed, rm);
      listenPaw(cat, state, t, speed, rm);
      each(i, t);
    }
  }
  const legsOf = (cat) => cat.userData.parts.legs;
  const same = (cat, twin) => legsOf(cat).forEach((l, k) => expect(leg(l)).toEqual(leg(legsOf(twin)[k])));
  /** the left leg's height above the twin's, frame by frame */
  function lifted(opts = {}) {
    const cat = own(), twin = own(), out = [];
    listen(cat, twin, { ...opts, each: () => out.push(legsOf(cat)[0].position.y - legsOf(twin)[0].position.y) });
    return out;
  }

  it('is a pure function of the seed, the time and its own record', () => {
    expect(lifted()).toEqual(lifted());
    const r = { at: 1, up: 0.5, off: Infinity };
    expect(listenEnvelope(r, 1)).toBe(0);
    expect(listenEnvelope(r, 1.5)).toBe(1);
    expect(listenEnvelope({ ...r, off: 2 }, 2 + LISTEN.down)).toBe(0);
    const quiet = holdChase(own('tabby', undefined, seedFor(false))), twin = holdChase(own());
    listen(quiet, twin, { each: () => same(quiet, twin) });
  });

  it('eases up 4 cm on the paw nearest the sound, wrist bent, and comes back to today’s legs', () => {
    for (const [yaw, k] of [[0.5, 0], [-0.5, 1]]) {
      const cat = own(), twin = own(), rows = [];
      listen(cat, twin, {
        yaw, each: (i, t) => {
          const L = legsOf(cat), T = legsOf(twin);
          for (const n of [1 - k, 2, 3]) expect(leg(L[n])).toEqual(leg(T[n]));
          rows.push({ t: t - 10, y: L[k].position.y - T[k].position.y, wrist: L[k].userData.paw.rotation.x, off: most(leg(L[k]), leg(T[k])) });
        },
      });
      expect(Math.max(...rows.map((r) => r.y))).toBeCloseTo(LISTEN.full.lift, 6);
      expect(Math.min(...rows.map((r) => r.wrist)), 'the wrist bends').toBeCloseTo(-LISTEN.full.wrist, 6);
      for (const r of rows) if (r.t < LISTEN.wait || r.t > CUE + LISTEN.down + DT) expect(r.off, `t ${r.t}`).toBeLessThan(1e-6);
      for (let i = 1; i < rows.length; i++) expect(Math.abs(rows[i].y - rows[i - 1].y), 'no jump').toBeLessThan(0.0045);
    }
  });

  it('holds it 3 s at the most, once a cue, with a slight drift', () => {
    const cat = own(), twin = own(), swing = [], up = [];
    listen(cat, twin, {
      cue: 20, seconds: 10,
      each: (i) => {
        up.push(legsOf(cat)[0].position.y - legsOf(twin)[0].position.y > 1e-6);
        if (i * DT > 1 && i * DT < 3) swing.push(legsOf(cat)[0].rotation.x - legsOf(twin)[0].rotation.x);
      },
    });
    const long = up.filter(Boolean).length * DT;
    expect(long).toBeGreaterThan(3);
    expect(long).toBeLessThanOrEqual(LISTEN.full.up + LISTEN.full.hold + LISTEN.down + DT);
    expect(up.at(-1)).toBe(false);
    const wander = Math.max(...swing) - Math.min(...swing);
    expect(wander).toBeGreaterThan(0.01);
    expect(wander).toBeLessThanOrEqual(2 * LISTEN.full.drift + 1e-9);
  });

  it('is smaller and shorter with reduced motion', () => {
    const long = (a) => a.filter((y) => y > 1e-6).length;
    const full = lifted({ cue: 20, seconds: 8 }), calm = lifted({ cue: 20, seconds: 8, rm: true });
    expect(Math.max(...calm)).toBeCloseTo(LISTEN.calm.lift, 6);
    expect(Math.max(...calm)).toBeLessThan(Math.max(...full) / 2);
    expect(long(calm)).toBeLessThan(long(full) * 0.75);
  });

  it('never lifts without a job’s cue, nor while she walks or does anything else', () => {
    const still = (opts) => {
      const cat = own(), twin = own();
      listen(cat, twin, { seconds: 1.5, ...opts, each: () => same(cat, twin) });
    };
    still({ cue: 0 });
    still({ speed: 1.4 });
    for (const state of ['stalk', 'sniff', 'groom', 'nap', 'scared', 'pounce', 'swim']) still({ state });
  });

  it('leaves the fight poses byte-identical', () => {
    for (const state of ['cross', 'swipe', 'rearUp', 'flinch', 'pinned', 'pinning', 'roll']) {
      const cat = own(), twin = own();
      listen(cat, twin, { state, seconds: 1.5, each: (i) => { if (i % 10 === 0) expect(fingerprintCat(cat)).toEqual(fingerprintCat(twin)); } });
    }
  }, 60_000);

  it('stays down while she rubs a friend, and a paw already up eases down when a rub begins', () => {
    // frames from t0 with the cue on; the rub is marked on only for the paw's own call (the real rub runs inside animateCat)
    const rubbed = (cat, twin, t0, seconds, each = () => {}) => {
      for (let i = 0; i * DT < seconds; i++) {
        const t = t0 + i * DT;
        hear(cat, 1);
        animateCat(cat, 'follow', t, 0, false);
        animateCat(twin, 'follow', t, 0, false);
        const rub = cat.userData.flankRub;
        rub.on = true;
        listenPaw(cat, 'follow', t, 0, false);
        rub.on = false;
        each();
      }
    };
    const cat = own(), twin = own();
    rubbed(cat, twin, 10, 1.5, () => same(cat, twin));
    const up = own(), plain = own();
    listen(up, plain, { seconds: 1, cue: 5 });
    expect(up.userData.listen.bent).toBeTruthy();
    rubbed(up, plain, 11, LISTEN.down + 0.1);
    legsOf(up).forEach((l, k) => expect(most(leg(l), leg(legsOf(plain)[k]))).toBeLessThan(1e-6));
  });

  it('puts the paw down the frame she moves off', () => {
    const cat = own(), twin = own();
    listen(cat, twin, { seconds: 1.2, cue: 5 });
    expect(cat.userData.listen.bent).toBeTruthy();
    animateCat(cat, 'follow', 20, 1.4, false);
    animateCat(twin, 'follow', 20, 1.4, false);
    listenPaw(cat, 'follow', 20, 1.4, false);
    legsOf(cat).forEach((l, k) => expect(most(leg(l), leg(legsOf(twin)[k]))).toBeLessThan(1e-6));
  });

  it('sitting, takes over from the ask-to-be-petted reach: the two never add up, and never both paws', () => {
    const cat = own(), twin = own();
    let met = 0;
    listen(cat, twin, {
      state: 'requestPet', cue: 99, seconds: 40,
      each: (i) => {
        if (i % 180 === 0) cat.userData.listen = undefined; // a fresh lift every 3 s, to meet askpet's own reach
        const r = cat.userData.listen;
        if (!r || listenEnvelope(r, 10 + i * DT) < 1) return;
        const [a, b] = legsOf(cat);
        expect(Math.abs(a.position.y - b.position.y)).toBeCloseTo(LISTEN.full.lift, 6);
        if (Math.abs(legsOf(twin)[0].position.y - legsOf(twin)[1].position.y) > 0.005) met++;
      },
    });
    expect(met, 'the two met').toBeGreaterThan(0);
  }, 60_000);

  it('never moves the cat herself', () => {
    const cat = own();
    cat.position.set(3, 0.2, -4); cat.rotation.y = 1.1;
    const was = group(cat);
    listen(cat, own(), { each: () => expect(group(cat)).toEqual(was) });
  });

  it('writes nothing for Hagrid, nor for a cat that is not the walk’s own', () => {
    for (const make1 of [() => own('hagrid'), () => { const c = own(); delete c.userData.walkOf; return c; }]) {
      const cat = make1(), twin = make1();
      listen(cat, twin, { each: () => legsOf(cat).forEach((l, k) => expect([l.position.toArray(), l.rotation.x]).toEqual([legsOf(twin)[k].position.toArray(), legsOf(twin)[k].rotation.x])) });
      expect(cat.userData.listen).toBeUndefined();
    }
  });

  it('keeps the lifted paw off the ground and clear of every hat, on every breed', () => {
    const box = new THREE.Box3(), hat = new THREE.Box3();
    const lowestOf = (l) => { l.updateWorldMatrix(true, true); return box.setFromObject(l, true).min.y; };
    for (const breed of PRESETS) {
      for (const feet of [null, ...FEET]) for (const state of ['follow', 'requestPet']) {
        const acc = feet ? { feet } : undefined, cat = own(breed, acc), twin = own(breed, acc);
        listen(cat, twin, {
          state, seconds: 1.2, cue: 5,
          each: (i) => { if (i % 12 === 0) expect(lowestOf(legsOf(cat)[0]), `${breed} ${state} ${feet}`).toBeGreaterThan(Math.min(0, lowestOf(legsOf(twin)[0])) - 0.002); },
        });
      }
      for (const head of HAT_IDS) {
        const cat = own(breed, { head });
        listen(cat, own(breed), { state: 'requestPet', seconds: 1, cue: 5 });
        cat.updateMatrixWorld(true);
        hat.setFromObject(cat.userData.parts.head, true); // the head and the hat on it
        expect(box.setFromObject(legsOf(cat)[0].userData.paw, true).intersectsBox(hat), `${breed} ${head}`).toBe(false);
      }
    }
  }, 300_000);

  it('is called by the walk right after the ears, every frame, from the lazy cat-life chunk', () => {
    expect(readSource('src/game/avatar.js')).toMatch(/aimEars\(cat, cat\.userData\.noticeAim\?\.at, nw\);\s*\}\s*cat\.userData\.listenDo\?\.\(cat, drawn, t, speed, reducedMotion\);/);
    const cat = own();
    animateCat(cat, 'follow', 1, 0, false);
    expect(cat.userData.listenDo).toBe(listenPaw);
  });
});

// The flank rub (src/cat/flankrub.js): look only, beside a friend that stands still. The cat faces -z; her left is -x.
describe('the flank rub', () => {
  const friendAt = (x, z = 0, w = 0.3) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, w), new THREE.MeshBasicMaterial()));
    g.position.set(x, 0, z);
    return g;
  };
  // the first moment of the cat's armed window, for a seed
  const windowOf = (seed) => { for (let t = 0; t < 400; t += 0.25) if (slotEvent(seed, SALTS.flankRub, RUB.every, RUB.p, RUB.win, t) >= 0) return t; return NaN; };
  const SEED = 3;
  function scene({ x = -0.55, z = 0, w = 0.2, seed = SEED, dress, breed = 'tabby', move = null, rm = false } = {}) {
    const cat = dress ? buildCat(breed, dress) : buildCat(breed);
    const friend = friendAt(x, z, w);
    const s = session({ remotes: { list: [{ group: friend }] } });
    cat.userData.walkOf = () => s;
    cat.userData.idleSeed = seed;
    const twin = dress ? buildCat(breed, dress) : buildCat(breed);
    twin.userData.idleSeed = seed;
    return { cat, twin, friend, t: windowOf(seed) - 0.5, move, rm };
  }
  const boxOf = (o) => new THREE.Box3().setFromObject(o);
  const gapOf = (a, b) => Math.hypot(Math.max(a.min.x - b.max.x, b.min.x - a.max.x, 0), Math.max(a.min.z - b.max.z, b.min.z - a.max.z, 0));
  // step both until the rub has been on for `el` s (el = 0: its first frame); `each(cat, twin)` after every frame; false if it never got there
  function stepTo(sc, el, each = null, limit = 40) {
    const { cat, twin } = sc;
    for (let i = 0; i < limit / DT; i++) {
      sc.move?.(sc.friend, sc.t);
      animateCat(cat, 'follow', sc.t, 0, sc.rm);
      animateCat(twin, 'follow', sc.t, 0, sc.rm);
      sc.t += DT;
      each?.(cat, twin);
      const r = cat.userData.flankRub;
      if (r?.on && r.el >= el - 1e-9) return true;
    }
    return false;
  }
  const delta = (cat, twin) => {
    const a = cat.userData.parts, b = twin.userData.parts;
    return { hy: a.head.rotation.y - b.head.rotation.y, hz: a.head.rotation.z - b.head.rotation.z, bx: a.body.position.x - b.body.position.x, bz: a.body.rotation.z - b.body.rotation.z, by: a.body.rotation.y - b.body.rotation.y,
      tail: a.tail.rotation.x - b.tail.rotation.x, links: a.tailPivots.map((p, i) => p.rotation.y - b.tailPivots[i].rotation.y) };
  };

  it('rubs a friend on her left and a friend on her right as mirror images', () => {
    const L = scene({ x: -0.55 }), R = scene({ x: 0.55 });
    expect(stepTo(L, 2.6) && stepTo(R, 2.6)).toBe(true);
    const a = delta(L.cat, L.twin), b = delta(R.cat, R.twin);
    expect(Math.abs(a.hy)).toBeGreaterThan(0.2);
    const info = JSON.stringify([L.cat.userData.flankRub.size, R.cat.userData.flankRub.size, L.cat.userData.flankRub.fb, R.cat.userData.flankRub.fb, L.cat.userData.flankRub.el, R.cat.userData.flankRub.el, a.bx, b.bx, a.bz, b.bz]);
    for (const k of ['hy', 'hz', 'bx', 'bz', 'by']) expect(a[k] + b[k], k + info).toBeCloseTo(0, 9);
    expect(a.tail - b.tail).toBeCloseTo(0, 9);
    a.links.forEach((v, i) => expect(v + b.links[i]).toBeCloseTo(0, 9));
    expect(a.hy, 'to a friend on her left').toBeGreaterThan(0); expect(a.bx, 'the body leans toward them').toBeLessThan(0);
  }, 60_000);

  it('moves the tail, at 2.6 s, to the stated curl and lift, and back to today\'s at the end', () => {
    for (const x of [-0.55, 0.55]) {
      const sc = scene({ x, w: 0.1 }), side = x < 0 ? 1 : -1;
      expect(stepTo(sc, 2.6)).toBe(true);
      const d = delta(sc.cat, sc.twin);
      expect(sc.cat.userData.flankRub.fk, "room for the whole curl").toBe(1);
      expect(d.tail).toBeCloseTo(-RUB.tail.lift, 6);
      d.links.forEach((v, i) => expect(v, `link ${i}`).toBeCloseTo(-side * RUB.tail.curl[i], 6));
      let ended = false;
      for (let i = 0; i < 2.5 / DT; i++) { animateCat(sc.cat, 'follow', sc.t, 0, false); animateCat(sc.twin, 'follow', sc.t, 0, false); sc.t += DT; ended = ended || !sc.cat.userData.flankRub.on; }
      expect(ended).toBe(true);
      const e = delta(sc.cat, sc.twin);
      expect(Math.abs(e.tail) + e.links.reduce((m, v) => m + Math.abs(v), 0)).toBeLessThan(1e-9);
      expect(sc.cat.userData.drawnShift).toBeNull();
    }
  }, 60_000);

  it('does not rub a friend that is too near, too far, in front, behind or moving', () => {
    const cases = { 'under 0.25 m': { x: -0.2 }, 'over 0.6 m': { x: -0.7 }, 'in front': { x: 0, z: -0.4 }, 'behind': { x: 0, z: 0.4 }, 'in front, a little to the side': { x: -0.2, z: -0.4 }, 'moving': { x: -0.55, move: (f, t) => { f.position.z = 0.3 * t; } } };
    for (const [name, c] of Object.entries(cases)) {
      const sc = scene(c);
      let began = false;
      stepTo(sc, 1e9, (cat) => { began = began || cat.userData.flankRub?.on; }, 30);
      expect(began, name).toBeFalsy();
    }
    expect(stepTo(scene({ x: -0.55 }), 0.1)).toBe(true); // the same cat and window, with the friend standing still
  }, 120_000);

  it('does not start over a sneeze or its paw wipe (cat/pawwipe.js aims at the head where the pose has it)', () => {
    const sc = scene({ x: -0.55 });
    // userData.sneezed: when a standing sneeze, or its wipe, was last drawn
    expect(stepTo(sc, 0.1, (cat) => { cat.userData.sneezed = sc.t; }, 30)).toBe(false);
  });

  it('lets go, in half a second, if the friend moves off', () => {
    const sc = scene({ x: -0.55 });
    expect(stepTo(sc, 1.5)).toBe(true);
    sc.friend.position.x = -1.0;
    let n = 0;
    while (sc.cat.userData.flankRub.on && n < 60) { animateCat(sc.cat, 'follow', sc.t, 0, false); animateCat(sc.twin, 'follow', sc.t, 0, false); sc.t += DT; n++; }
    expect(n * DT).toBeLessThan(0.55);
    expect(sc.cat.userData.flankRub.on).toBe(false);
  });

  it('never leans nearer than 3 cm to the friend, and her feet and group never move (dressed too)', () => {
    for (const [x, w] of [[-0.3, 0.1], [-0.45, 0.2], [-0.6, 0.5], [0.5, 0.3], [0.58, 0.1]]) for (const breed of ['tabby', 'persian']) {
      const sc = scene({ x, w, breed, dress: { collar: 'bell', head: 'tophat', face: null, neck: null, body: 'cape', back: 'backpack', feet: null } });
      let least = Infinity, feet = 0, moved = 0, peak = 0, where = '';
      stepTo(sc, 1e9, (cat, twin) => {
        if (!cat.userData.flankRub?.on) return;
        cat.updateMatrixWorld(true); twin.updateMatrixWorld(true);
        const f = boxOf(sc.friend), p = cat.userData.parts, q = twin.userData.parts;
        const gb = gapOf(boxOf(p.body), f), gh = Math.min(gapOf(boxOf(p.head), f), gapOf(boxOf(p.tail), f)); // (head: the head or the tail)
        if (Math.min(gb, gh) < least) { least = Math.min(gb, gh); where = `${gb < gh ? 'body' : 'head or tail'} at ${cat.userData.flankRub.el.toFixed(2)} s, shares ${cat.userData.flankRub.fb.toFixed(2)} ${cat.userData.flankRub.fh.toFixed(2)}`; }
        for (let i = 0; i < 4; i++) { const a = boxOf(p.legs[i]), b = boxOf(q.legs[i]); feet = Math.max(feet, a.min.distanceTo(b.min), a.max.distanceTo(b.max)); }
        moved = Math.max(moved, cat.position.lengthSq() + Math.abs(cat.rotation.y), sc.friend.position.distanceTo(new THREE.Vector3(x, 0, 0)));
        peak = Math.max(peak, Math.abs(p.head.rotation.y - q.head.rotation.y));
      }, 12);
      sc.twin.updateMatrixWorld(true);
      const rest = Math.min(gapOf(boxOf(sc.twin.userData.parts.body), boxOf(sc.friend)), gapOf(boxOf(sc.twin.userData.parts.head), boxOf(sc.friend)));
      expect(least, `${breed} ${x} ${w} ${where}`).toBeGreaterThanOrEqual(Math.min(0.03, rest) - 1e-9);
      expect(feet, 'feet').toBeLessThan(1e-6);
      expect(moved, 'group and friend').toBe(0);
    }
  }, 120_000);

  it('writes the lean into drawnShift: taking it off gives the pose\'s own body and head', () => {
    const sc = scene({ x: -0.55 });
    expect(stepTo(sc, 2.0)).toBe(true);
    const { body, head } = sc.cat.userData.parts, twin = sc.twin.userData.parts;
    expect(Math.abs(body.position.x - twin.body.position.x)).toBeGreaterThan(0.005);
    sc.cat.userData.drawnShift(-1);
    for (const [a, b] of [[body.position, twin.body.position], [body.rotation, twin.body.rotation], [head.position, twin.head.position], [head.rotation, twin.head.rotation]]) {
      expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)).toBeLessThan(1e-9);
    }
    sc.cat.userData.drawnShift(1);
    expect(Math.abs(body.position.x - twin.body.position.x)).toBeGreaterThan(0.005);
  });

  it('is the same for the same seed, differs between seeds, and allocates nothing per frame', () => {
    const once = (seed) => { const sc = scene({ seed }); stepTo(sc, 2.0); return [sc.t, ...Object.values(delta(sc.cat, sc.twin)).flat()]; };
    expect(once(SEED)).toEqual(once(SEED));
    expect(once(SEED)[0]).not.toBe(once(SEED + 1)[0]);
    const sc = scene();
    stepTo(sc, 1.0);
    const r = sc.cat.userData.flankRub, keep = [r, r.b, r.d, r.shift], kids = sc.cat.children.length;
    stepTo(sc, 2.0);
    expect([r, r.b, r.d, r.shift]).toEqual(keep);
    expect(sc.cat.userData.flankRub).toBe(r); expect(sc.cat.children.length).toBe(kids);
  });

  it('keeps 0.6 of it with reduced motion', () => {
    const a = scene(), b = scene({ rm: true });
    expect(stepTo(a, 2.6) && stepTo(b, 2.6)).toBe(true);
    const full = delta(a.cat, a.twin), soft = delta(b.cat, b.twin);
    for (const k of ['hy', 'hz', 'bx', 'bz', 'by', 'tail']) expect(soft[k] / full[k], k).toBeCloseTo(0.6, 6);
  });

  it('does nothing for Hagrid, a cat without the walk, or a cat that is walking', () => {
    const lone = buildCat('tabby'); lone.userData.idleSeed = SEED;
    run(lone, 'follow', 0, windowOf(SEED), 20);
    expect(lone.userData.flankRub).toBeUndefined();
    const hag = scene({ breed: 'hagrid' });
    stepTo(hag, 1e9, null, 20);
    expect(hag.cat.userData.flankRub).toBeUndefined();
    const sc = scene();
    let began = false;
    for (let i = 0; i < 20 / DT; i++) { animateCat(sc.cat, 'follow', sc.t, 1.4, false); sc.t += DT; began = began || sc.cat.userData.flankRub?.on; }
    expect(began).toBeFalsy();
  }, 60_000);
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
    // `cape` holds the tail tap (cat/tailtap.js) off both: b, with nothing to look at, would tap while a watches
    for (const cat of [a, b]) Object.assign(cat.userData, { idleSeed: SEED, idleRate: 1, idleStart: 0, cape: true });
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

// The chatter (src/cat/chatter.js): after a long look at a bird, a fast small shake of the head and whiskers.
describe('the chatter at a bird (cat motion, look only)', () => {
  const SEED = 12346; // a seed whose first chatter window opens with a full glance in it (chatter's salt is 240 now)
  const open = (seed, t) => slotEvent(seed, SALTS.chatter, CHATTER.every, CHATTER.p, [CHATTER.window, CHATTER.window], t) >= 0;
  const inSlot = (seed, t) => slotEvent(seed, SALTS.headGlance, GLANCE.every, GLANCE.p, GLANCE.dur, t) >= 0;
  /** where this cat's first armed window starts */
  const windowAt = (seed) => { for (let t = 1; ; t += 0.5) if (open(seed, t + 0.5) && !open(seed, t)) return t; };

  // a cat with a critter walking to and fro in front of her. `quiet` never chatters, and `hold` keeps her look on past
  // its slot as a chatter does, so the two differ only by the shake
  function chatterer(type = 'bird', { quiet = false, seed = SEED, breed = 'tabby' } = {}) {
    const critter = { type, group: new THREE.Group() };
    const s = session({ critters: { list: [critter] } });
    const cat = make(breed);
    cat.userData.walkOf = () => s;
    Object.assign(cat.userData, { idleSeed: seed, idleRate: 1, idleStart: 0 });
    const move = (t) => critter.group.position.set(1.2 + 0.3 * Math.sin(t * 3), 0.6, -1.2);
    const mute = (hold) => {
      const r = cat.userData.headLife;
      if (quiet && r) Object.assign(r.chat, { at: r.t, e: hold ? 99 : -1, dur: 0, cut: true });
    };
    return { cat, s, move, mute };
  }
  /** her and the quiet one, frame by frame, from where her window opens until `after` s past her first chatter */
  function pair(each, { rm = false, after = 3 } = {}) {
    const a = chatterer(), b = chatterer('bird', { quiet: true });
    const t0 = windowAt(SEED);
    let began = null;
    for (let i = 0; i < 40 / DT; i++) {
      const t = t0 + i * DT;
      const hold = (a.cat.userData.headLife?.chat.e ?? -1) >= 0;
      for (const c of [a, b]) { c.move(t); c.mute(hold); animateCat(c.cat, 'follow', t, 0, rm); }
      if (began === null && a.cat.userData.headLife.chat.e >= 0) began = t;
      each?.(a, b, t, began);
      if (began !== null && t > began + after) break;
    }
    return began;
  }
  const head = (c) => c.cat.userData.parts.head;
  const whisker = (c) => c.cat.userData.parts.whiskers[0];
  const buffer = (c) => whisker(c).geometry.attributes.position.array;
  const apart = (x, y) => x.reduce((most, v, i) => Math.max(most, Math.abs(v - y[i])), 0);
  const placed = (o) => [...o.position.toArray(), ...o.rotation.toArray().slice(0, 3), ...o.scale.toArray()];

  it('shakes the head 0.03 to 0.04 rad of pitch, a little yaw, and nothing before it', () => {
    let before = 0, pitch = 0, yaw = 0, turns = 0, was = 0, most = -9;
    const began = pair((a, b, t, from) => {
      const dx = head(a).rotation.x - head(b).rotation.x, dy = head(a).rotation.y - head(b).rotation.y;
      if (from === null) {
        before = Math.max(before, apart(placed(head(a)), placed(head(b))), apart(placed(whisker(a)), placed(whisker(b))), apart(buffer(a), buffer(b)), a.cat.userData.chatterW);
        return;
      }
      pitch = Math.max(pitch, Math.abs(dx)); yaw = Math.max(yaw, Math.abs(dy));
      most = Math.max(most, head(a).rotation.x);
      if (dx * was < 0) turns++;
      if (dx !== 0) was = dx;
    });
    expect(began, 'she chatters').not.toBeNull();
    expect(before).toBeLessThan(1e-6);
    expect(pitch).toBeGreaterThan(0.03);
    expect(pitch).toBeLessThan(0.04);
    expect(yaw).toBeGreaterThan(0.01);
    expect(yaw).toBeLessThan(0.02);
    expect(turns, 'about 9 a second').toBeGreaterThan(14);
    expect(most).toBeLessThanOrEqual(GLANCE.maxUp + 1e-9);
  }, 60_000);

  it('shivers the whiskers 5 to 6 times as much, in step with the head, still behind the head', () => {
    const at = (wave) => whiskerPose(1, 0.3, false, { angle: 0, scale: 1 }, 1, wave).angle - WHISKER.sweep;
    expect((at(1) - at(-1)) / 2 / WHISKER.quiver).toBeGreaterThan(5);
    expect((at(1) - at(-1)) / 2 / WHISKER.quiver).toBeLessThan(6);
    expect(whiskerPose(0, 0.3, false, { angle: 0, scale: 1 }, 0, 1)).toEqual({ angle: 0, scale: 1 });
    let fan = 1, moved = 0, wide = -9, prev = null;
    pair((a, b, t, from) => {
      if (from === null) return;
      const w = whisker(a), p = w.geometry.attributes.position;
      fan = Math.max(fan, w.scale.x);
      if (prev !== null) moved = Math.max(moved, Math.abs(p.getZ(5) - prev));
      prev = p.getZ(5);
      for (let i = 0; i < p.count; i++) {
        const half = SKULL.R * SKULL.SCALE[0] * Math.sqrt(Math.max(0, 1 - (p.getY(i) / (SKULL.R * SKULL.SCALE[1])) ** 2));
        wide = Math.max(wide, Math.abs(p.getX(i)) * w.scale.x - half);
      }
    });
    expect(fan).toBeGreaterThan(1.05);
    expect(fan).toBeLessThanOrEqual(WHISKER.fan + 1e-9);
    expect(moved).toBeGreaterThan(0.003);
    expect(wide, 'from behind they hide behind the head').toBeLessThanOrEqual(0.04);
  }, 60_000);

  it('moves only the head and whiskers: eyes, face, body, legs, tail and heading as before', () => {
    let most = 0, frames = 0;
    pair((a, b, t, from) => {
      if (from === null) return;
      frames++;
      const parts = (c) => {
        const { body, tail, tailPivots, legs, earL, earR } = c.cat.userData.parts;
        const face = head(c).children.filter((o) => o !== whisker(c));
        return [c.cat, body, tail, ...tailPivots, ...legs, earL, earR, ...face, ...head(c).userData.eyes.pupils].flatMap(placed);
      };
      most = Math.max(most, apart(parts(a), parts(b)));
    });
    expect(frames).toBeGreaterThan(10);
    expect(most).toBeLessThan(1e-9);
  }, 60_000);

  it('with reduced motion nothing shakes: whiskers forward, one dip of the head, held', () => {
    const dips = [], reach = [];
    pair((a, b, t, from) => {
      if (from === null) return;
      dips.push(head(a).rotation.x - head(b).rotation.x);
      reach.push(buffer(a)[5 * 3 + 2]);
      expect(Math.abs(head(a).rotation.y - head(b).rotation.y)).toBeLessThan(1e-9);
    }, { rm: true });
    const turnsOf = (v) => {
      let turns = 0, way = 0;
      for (let i = 1; i < v.length; i++) {
        const d = v[i] - v[i - 1];
        if (Math.abs(d) < 1e-6) continue;
        if (way && Math.sign(d) !== way) turns++;
        way = Math.sign(d);
      }
      return turns;
    };
    expect(Math.min(...dips)).toBeCloseTo(-CHATTER.dip, 3);
    expect(Math.max(...dips)).toBeLessThan(1e-4);
    expect(turnsOf(dips), 'down once, and back up').toBe(1);
    expect(turnsOf(reach), 'forward once, and back').toBe(1);
  }, 60_000);

  it('gives way at once and does not come back when something is up', () => {
    let after = null, left = 0, back = 0, there = 0;
    pair((a, b, t, from) => {
      if (from === null) return;
      if (after === null) { if (t > from + 0.4) { there = a.cat.userData.chatterW; after = t; a.s.fight = {}; } return; }
      if (t > after + 0.5) { a.s.fight = null; back = Math.max(back, a.cat.userData.chatterW); }
      else if (t > after + 0.35) left = Math.max(left, a.cat.userData.chatterW);
    });
    expect(there).toBeGreaterThan(0.5);
    expect(left).toBeLessThan(0.01);
    expect(back).toBe(0);
  }, 60_000);

  // headLife alone, still, at 20 frames a second
  function minutes(type, seed, { seconds = 600, friend = false, from = 0 } = {}) {
    const c = chatterer(type, { seed });
    if (friend) {
      const other = new THREE.Group();
      other.position.set(0.6, 0, -0.8);
      c.s.remotes.list.push({ group: other });
    }
    animateCat(c.cat, 'follow', 0, 0, false);
    const part = head(c), at = part.position.clone(), starts = [];
    let was = -1, past = 0, longest = 0;
    for (let i = 1; i < seconds * 20; i++) {
      const t = from + i / 20;
      c.move(t);
      part.position.copy(at); part.rotation.set(0, 0, 0);
      headLife(c.cat, 'follow', t, 0, false);
      const e = c.cat.userData.headLife.chat.e;
      if (e >= 0 && was < 0) starts.push(t);
      was = e;
      past = e >= 0 && !inSlot(seed, t) ? past + 1 / 20 : 0;
      longest = Math.max(longest, past);
    }
    return { starts, longest };
  }

  it('comes now and then: never twice in 240 s, and most cats have one in 8 minutes', () => {
    let had = 0, longest = 0, closest = Infinity;
    for (let seed = 1; seed <= 24; seed++) {
      const m = minutes('bird', seed);
      if (m.starts.some((t) => t < 480)) had++;
      for (let i = 1; i < m.starts.length; i++) closest = Math.min(closest, m.starts[i] - m.starts[i - 1]);
      expect(m.starts.length).toBeLessThanOrEqual(3);
      longest = Math.max(longest, m.longest);
    }
    expect(had).toBeGreaterThan(18);
    expect(closest).toBeGreaterThanOrEqual(CHATTER.every);
    expect(longest, 'the glance runs on past its slot').toBeGreaterThan(0.1);
    expect(longest).toBeLessThanOrEqual(CHATTER.extend + 0.05);
  }, 120_000);

  it('never at a mouse, rat, frog, person or friend', () => {
    const from = windowAt(SEED) - 2;
    const half = (type, over) => minutes(type, SEED, { from, seconds: 30, ...over }).starts;
    expect(half('bird').length, 'the same half minute does for a bird').toBe(1);
    for (const type of ['mouse', 'rat', 'frog', 'villager']) expect(half(type), type).toEqual([]);
    expect(half('mouse', { friend: true }), 'a friend').toEqual([]);
  }, 60_000);

  it('is not for a cat without whiskers or for Hagrid', () => {
    const c = chatterer();
    c.cat.userData.parts.whiskers = [];
    const h = chatterer('bird', { breed: 'hagrid' });
    const t0 = windowAt(SEED);
    let most = 0;
    for (let i = 0; i < 30 / DT; i++) {
      const t = t0 + i * DT;
      for (const x of [c, h]) { x.move(t); animateCat(x.cat, 'follow', t, 0, false); }
      most = Math.max(most, c.cat.userData.chatterW);
    }
    expect(most).toBe(0);
    expect(h.cat.userData.chatterW).toBeUndefined();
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

// The head-bunt (src/cat/headbunt.js). The twin greets something at the same spot that is not a cat: the same glance, the
// same tail, no bunt, so every difference between the two is the bunt's.
describe('the head-bunt (cat motion, look only)', () => {
  const SEED = 12345;
  const AT = [0.5, -0.5]; // 0.71 m, to her front right
  const friendCat = buildCat('calico');

  function greeter(friend, breed = 'tabby') {
    const cat = make(breed);
    const g = friend ?? new THREE.Group();
    g.position.set(AT[0], 0, AT[1]);
    const s = session({ remotes: { list: [{ group: g }] } });
    cat.userData.walkOf = () => s;
    Object.assign(cat.userData, { idleSeed: SEED, idleRate: 1, idleStart: 0, blinkSeed: 0 });
    return { cat, s, g };
  }
  const headOf = (cat) => { const h = cat.userData.parts.head; return [...h.position.toArray(), h.rotation.x, h.rotation.y, h.rotation.z]; };
  const eyesOf = (cat) => cat.userData.parts.head.userData.eyes.eyes.map((e) => e.scale.y);
  const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  /** her and her twin side by side for `seconds`; each(t, a, b, moved, lids) */
  function twins(each, { seconds = 90, rm = false, state = () => 'follow', speed = () => 0, move = null } = {}) {
    const a = greeter(friendCat), b = greeter();
    for (let i = 0; i < seconds / DT; i++) {
      const t = 1 + i * DT;
      move?.(t, a, b);
      animateCat(a.cat, state(t), t, speed(t), rm);
      animateCat(b.cat, state(t), t, speed(t), rm);
      each(t, a.cat, b.cat, apart(headOf(a.cat), headOf(b.cat)), apart(eyesOf(a.cat), eyesOf(b.cat)));
    }
  }
  /** the stretches of frames in which the two heads differ */
  function bunts(opts) {
    const found = [];
    let cur = null;
    twins((t, a, b, moved) => {
      if (moved <= 1e-6) { cur = null; return; }
      if (!cur) found.push(cur = { from: t, to: t, slot: a.userData.headBunt.slot, first: moved, last: moved, ahead: 0, roll: 0 });
      cur.to = t;
      cur.last = moved;
      cur.ahead = Math.max(cur.ahead, headMid(b).z - headMid(a).z);
      const rz = a.userData.parts.head.rotation.z - b.userData.parts.head.rotation.z;
      if (Math.abs(rz) > Math.abs(cur.roll)) cur.roll = rz;
    }, opts);
    return found;
  }

  it('slides the head forward and back in about a second, once in a glance, from the pose to the pose', () => {
    const found = bunts();
    expect(found.length).toBeGreaterThan(1);
    expect(new Set(found.map((f) => f.slot)).size).toBe(found.length);
    for (const f of found) {
      expect(f.to - f.from).toBeGreaterThan(0.9);
      expect(f.to - f.from).toBeLessThan(1.1);
      expect(f.first, 'starts from the pose').toBeLessThan(0.005);
      expect(f.last, 'ends at the pose').toBeLessThan(0.005);
      expect(f.ahead).toBeGreaterThan(0.055);
      expect(f.ahead).toBeLessThan(0.067);
      expect(f.roll, 'the top of the head to the friend, on her right').toBeCloseTo(-BUNT.roll, 3);
    }
  }, 120_000);

  it('half shuts the eyes, keeps the tail, and leaves her place, heading and the bumps measure alone', () => {
    let lids = 0, outside = 0, tail = 0, shifted = 0, back = 0;
    twins((t, a, b, moved, eyes) => {
      if (moved > 1e-6) {
        lids = Math.max(lids, eyes);
        const shift = a.userData.drawnShift;
        shift(-1); back = Math.max(back, apart(headOf(a), headOf(b))); shift(1);
        shifted++;
      } else {
        outside = Math.max(outside, eyes);
        expect(a.userData.drawnShift ?? null).toBe(null);
      }
      tail = Math.max(tail, tip(a).distanceTo(tip(b)));
      expect(a.position.lengthSq() + Math.abs(a.rotation.x) + Math.abs(a.rotation.y) + Math.abs(a.rotation.z)).toBe(0);
      expect(a.scale.toArray()).toEqual(b.scale.toArray());
    }, { seconds: 45 });
    expect(shifted).toBeGreaterThan(30);
    expect(back, 'the bumps measure her as the pose has her').toBeLessThan(1e-9);
    expect(lids).toBeGreaterThan(0.2 * friendCat.userData.parts.head.userData.eyes.eyes[0].scale.y);
    expect(outside).toBeLessThan(1e-6);
    expect(tail).toBeLessThan(1e-9);
  }, 120_000);

  it('is a pure function of the seed, the time and her record', () => {
    const play = () => { const out = []; twins((t, a) => { out.push(...headOf(a)); }, { seconds: 30 }); return out; };
    expect(play()).toEqual(play());
  }, 120_000);

  it('is gentler with reduced motion: half the slide and roll, slower, no push', () => {
    const found = bunts({ rm: true });
    expect(found.length).toBeGreaterThan(0);
    for (const f of found) {
      expect(f.to - f.from).toBeGreaterThan(1.2);
      expect(f.to - f.from).toBeLessThan(1.45);
      expect(f.ahead).toBeLessThanOrEqual(BUNT.soft.slide + 1e-6);
      expect(Math.abs(f.roll)).toBeLessThanOrEqual(BUNT.soft.roll + 1e-9);
    }
  }, 120_000);

  it('not for a passer-by, a person, a friend too far off, a walking, sitting or busy cat', () => {
    const none = (opts, why) => expect(bunts({ seconds: 60, ...opts }).length, why).toBe(0);
    // near for 0.4 s at a time, otherwise 1.4 m off
    none({ move: (t, a, b) => { const k = (t % 0.9) < 0.4 ? 1 : 2; for (const c of [a, b]) c.g.position.set(AT[0] * k, 0, AT[1] * k); } }, 'passing');
    none({ move: (t, a, b) => { for (const c of [a, b]) c.g.position.set(0.7, 0, -0.7); } }, 'at 0.99 m');
    none({ speed: () => 1.4 }, 'walking');
    none({ state: () => 'requestPet' }, 'sitting');
    none({ move: (t, a, b) => { for (const c of [a, b]) c.s.fight = {}; } }, 'busy');
    none({ move: (t, a, b) => { for (const c of [a, b]) { const h = c.cat.userData.headLife; if (h) h.tiltAt = t - 0.6; } } }, 'in a curious tilt');
    const person = greeter();
    run(person.cat, 'follow', 0, 1, 60);
    expect(person.cat.userData.headBunt.slot, 'a person').toBeNaN();
    expect(person.cat.userData.drawnShift ?? null).toBe(null);
  }, 120_000);

  it('drops the frame she moves off', () => {
    let on = 0, after = 0;
    let go = Infinity;
    twins((t, a, b, moved) => {
      if (t > go) after = Math.max(after, moved);
      else if (moved > 0.03 && go === Infinity) { on = moved; go = t + DT / 2; }
    }, { seconds: 45, speed: (t) => (t > go ? 1.4 : 0) });
    expect(on).toBeGreaterThan(0.03);
    expect(after).toBeLessThan(1e-9);
  }, 120_000);

  it('writes nothing for Hagrid, a cat that is not hers, or in a fight pose', () => {
    const hagrid = greeter(friendCat, 'hagrid');
    run(hagrid.cat, 'follow', 0, 1, 20);
    const other = make();
    run(other, 'follow', 0, 1, 20);
    expect([hagrid.cat.userData.headBunt, other.userData.headBunt]).toEqual([undefined, undefined]);
    for (const state of ['cross', 'swipe']) {
      let most = 0;
      twins((t, a, b, moved, eyes) => { most = Math.max(most, moved, eyes); }, { seconds: 15, state: () => state });
      expect(most, state).toBe(0);
    }
  }, 120_000);
});

describe('the look up (cat motion, round 6, look only)', () => {
  beforeAll(() => installIdleLife()); // the ears have one writer, the idle life (the ear seam)
  afterAll(() => setIdleLife(null, (cat, t) => t));

  // her cat with things in the air in front of her: [height, metres ahead, type]; they stir, as a critter must be seen to
  function sky(spots, breed = 'tabby', wear = undefined) {
    const cat = buildCat(breed, wear);
    cat.userData.idleSeed = 7;
    const list = spots.map(([y, ahead, type = 'bird']) => ({ type, group: new THREE.Group(), at: [y, ahead] }));
    cat.userData.walkOf = () => session({ critters: { list } });
    return { cat, list };
  }
  function fly({ cat, list }, seconds, rm = false, each = null, t0 = 1) {
    return run(cat, 'follow', 0, t0, seconds, rm, (i) => {
      for (const { group, at } of list) group.position.set(0.1 * Math.sin((t0 + i * DT) * 5), at[0], -at[1]);
      each?.(i);
    });
  }
  const pitch = (cat) => cat.userData.parts.head.rotation.x; // standing, the pose's own is 0
  const most = (who, seconds = 20, rm = false) => { let m = 0; fly(who, seconds, rm, () => { m = Math.max(m, pitch(who.cat)); }); return m; };

  it('tips right back for a bird overhead, to 0.75 rad at the most, ears pitched forward to match', () => {
    const who = sky([[5, 3]]);
    let high = 0, apart = 0;
    fly(who, 20, false, () => {
      const x = pitch(who.cat), r = who.cat.userData.headLife;
      high = Math.max(high, x);
      if (r?.high) apart = Math.max(apart, Math.abs((who.cat.userData.earShare?.x ?? 0) + LOOKUP.earShare * x));
    });
    expect(high).toBeGreaterThan(0.73);
    expect(high).toBeLessThanOrEqual(LOOKUP.maxUp + 1e-9);
    expect(apart).toBeLessThan(1e-9);
  });

  it('a look up carries no curious tilt, and does not use up its window', () => {
    const who = sky([[5, 3]]);
    let ups = 0, tilted = 0;
    fly(who, 600, false, () => {
      const r = who.cat.userData.headLife;
      if (r?.high) ups++;
      if (r && r.firedAt > -Infinity) tilted++;
    });
    expect(ups).toBeGreaterThan(0);
    expect(tilted).toBe(0);
  }, 120_000);

  it('with nothing overhead the glance is held to 0.3 as before, and the ears are left alone', () => {
    for (const spots of [[[1.6, 2, 'mouse']], [[1.8, 4]], [[0, 2]], [[1.8, 4, 'butterfly']]]) {
      const who = sky(spots);
      expect(most(who), JSON.stringify(spots)).toBeLessThanOrEqual(GLANCE.maxUp + 1e-9);
      expect(who.cat.userData.headLife.high, JSON.stringify(spots)).toBe(false);
      expect(who.cat.userData.earShare, JSON.stringify(spots)).toBeUndefined();
    }
    expect(most(sky([[1.6, 2, 'mouse']]))).toBeGreaterThan(0.29); // and she does glance at it
    expect(most(sky([[5, 3, 'mouse']]))).toBe(0); // high up and not a flier: not looked at, as before
  }, 60_000);

  it('a nearer thing on the ground still wins', () => {
    const who = sky([[5, 3], [0, 1, 'mouse']]);
    expect(most(who)).toBeLessThanOrEqual(GLANCE.maxUp);
    expect(who.cat.userData.headLife.high).toBe(false);
  });

  it('holds 3.5 s at the most, and one look is all two birds get for 20 s', () => {
    const who = sky([[5, 3], [6, 3.5]]);
    const looks = [];
    let up = false;
    fly(who, 90, false, (i) => {
      const r = who.cat.userData.headLife, now = !!r?.high && !!r.target;
      if (now !== up) { if (now) looks.push([i * DT]); else looks.at(-1)[1] = i * DT; up = now; }
    });
    expect(looks.length).toBeGreaterThan(1);
    for (const [from, to = 90] of looks) expect(to - from).toBeLessThanOrEqual(LOOKUP.hold + DT);
    for (let i = 1; i < looks.length; i++) expect(looks[i][0] - looks[i - 1][1]).toBeGreaterThanOrEqual(LOOKUP.cooldown - 2 * DT);
  }, 60_000);

  it('overhead: 0.25 m over her head and 0.35 rad up, 0.5 m looser before it lets go', () => {
    const cat = buildCat('tabby');
    const head = cat.userData.parts.head.position.y;
    const at = (above, ahead) => ({ position: new THREE.Vector3(0, head + above, -ahead) });
    expect(overhead(cat, at(0.3, 0.5), 0, false)).toBe(true);
    expect(overhead(cat, at(0.2, 0.5), 0, false)).toBe(false);
    expect(overhead(cat, at(0.7, 2), 0, false)).toBe(false); // 0.34 rad
    expect(overhead(cat, at(0.3, 2), 0, true)).toBe(true);
    expect(overhead(cat, at(0.2, 2), 0, true)).toBe(false);
    expect(overhead(cat, at(5, 6.1), 0, false)).toBe(false);
    expect(overhead(cat, at(10, 3), 0, false)).toBe(false);
  });

  it('lets it down once the bird is behind her', () => {
    const who = sky([[5, 3]]);
    let t = 1;
    while (!who.cat.userData.headLife?.high && t < 30) t = fly(who, DT, false, null, t);
    t = fly(who, 1, false, null, t);
    expect(pitch(who.cat)).toBeGreaterThan(0.7);
    who.list[0].at[1] = -3;
    fly(who, 1.5, false, null, t);
    expect(pitch(who.cat)).toBeLessThan(0.02);
  });

  it('turns about the middle of the head: where it is on the ground does not move', () => {
    const who = sky([[5, 3]]), twin = buildCat('tabby');
    twin.userData.idleSeed = 7;
    let peak = 0, off = 0;
    fly(who, 20, false, (i) => {
      animateCat(twin, 'follow', 1 + i * DT, 0, false);
      if (pitch(who.cat) < 0.7) return;
      peak++;
      const a = headMid(who.cat), b = headMid(twin);
      off = Math.max(off, Math.hypot(a.x - b.x, a.z - b.z));
    });
    expect(peak).toBeGreaterThan(30);
    expect(off).toBeLessThan(1e-9);
  }, 60_000);

  it('is gentler with reduced motion, and leaves the ears exactly at rest', () => {
    const who = sky([[5, 3]]);
    let high = 0;
    const t = fly(who, 20, true, () => { high = Math.max(high, pitch(who.cat)); });
    expect(high).toBeGreaterThan(0.43);
    expect(high).toBeLessThanOrEqual(LOOKUP.maxUp * GLANCE.soft + 1e-9);
    who.list.length = 0;
    fly(who, 4, true, null, t);
    const b = who.cat.userData.earBase, { earL, earR } = who.cat.userData.parts;
    expect([earL.rotation.x, earL.rotation.y, earR.rotation.x, earR.rotation.y]).toEqual([b.x, b.y, b.xr, b.yr]);
  });

  it('is not for Hagrid', () => {
    const who = sky([[5, 3]], 'hagrid');
    expect(most(who)).toBe(0);
    expect(who.cat.userData.earShare).toBeUndefined();
  });

  it('a tall hat tips all the way back, a low-backed one 25 degrees at the most', () => {
    for (const [hat, cap] of [['tophat', LOOKUP.maxUp], ['wizard', LOOKUP.maxUp], ['beanie', LOOKUP.hatUp], ['strawhat', LOOKUP.hatUp], ['leafcrown', LOOKUP.hatUp]]) {
      const high = most(sky([[5, 3]], 'tabby', { head: hat }));
      expect(high, hat).toBeGreaterThan(cap - 0.02);
      expect(high, hat).toBeLessThanOrEqual(cap + 1e-9);
    }
  }, 60_000);

  it('tipped right back, a tall hat stays out of her body', () => {
    const ray = new THREE.Raycaster(), v = new THREE.Vector3();
    const ways = [[0.01, 1, 0.013], [1, 0.02, 0.011], [-0.013, 0.017, 1]].map((d) => new THREE.Vector3(...d).normalize());
    for (const hat of ['tophat', 'wizard', 'candlehat', 'birthdayhat', 'featherplume']) {
      const cat = buildCat('tabby', { head: hat });
      animateCat(cat, 'follow', 0, 0, false);
      const { head, underside } = cat.userData.parts;
      turnHeadInPlace(cat, head, LOOKUP.maxUp, 0, 0);
      cat.updateMatrixWorld(true);
      underside.material = underside.material.clone();
      underside.material.side = THREE.DoubleSide;
      const mesh = head.children.find((o) => o.userData.hat), p = mesh.geometry.attributes.position;
      let inside = 0;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
        // inside by most of three rays: an odd number of walls crossed
        if (ways.filter((d) => { ray.set(v, d); return ray.intersectObject(underside, false).length % 2 === 1; }).length >= 2) inside++;
      }
      expect(inside, hat).toBe(0);
    }
  }, 120_000);

  it('a collar and a scarf stay where they sit as the head tips', () => {
    for (const wear of [{ collar: 'bell' }, { neck: 'bluescarf' }]) {
      const who = sky([[5, 3]], 'tabby', wear), twin = buildCat('tabby', wear);
      twin.userData.idleSeed = 7;
      const piece = (cat) => { const h = cat.userData.parts.head.userData; cat.updateMatrixWorld(true); return new THREE.Box3().setFromObject(h.neckwear?.[0] ?? h.collar).getCenter(new THREE.Vector3()); };
      let moved = 0, peak = 0;
      fly(who, 20, false, (i) => {
        animateCat(twin, 'follow', 1 + i * DT, 0, false);
        if (pitch(who.cat) < 0.7 || i % 5) return;
        peak++;
        moved = Math.max(moved, piece(who.cat).distanceTo(piece(twin)));
      });
      expect(peak, JSON.stringify(wear)).toBeGreaterThan(5);
      expect(moved, JSON.stringify(wear)).toBeLessThan(0.04);
    }
  }, 60_000);
});
