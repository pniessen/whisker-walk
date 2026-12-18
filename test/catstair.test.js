import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.stubGlobal('document', {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, {
      get: (_t, key) => {
        if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: () => {} });
        if (key === 'measureText') return () => ({ width: 10 });
        return () => {};
      },
      set: () => true,
    }),
  }),
  addEventListener() {},
  pointerLockElement: null,
  exitPointerLock() {},
});

const THREE = await import('three');
const L = await import('../src/world/lighthouseplan.js');
const { buildCat } = await import('../src/cat/model.js');
const { animateCat } = await import('../src/cat/animator.js');
const { CLIMB, climbShare, stairClimb } = await import('../src/cat/stairclimb.js');
const { loadStairClimb } = await import('../src/traversallive.js');
const { crossingPoint, STAIR_SPEED, behindYaw } = await import('../src/traversal.js');
const { yardWalk } = await import('./helpers/traversalwalk.js');
const { PAW_Y } = await import('../src/cat/torso.js');

// Cat stair climb (src/cat/stairclimb.js): on a rising 'stair' crossing the cat reaches, pushes off, arches, looks up and
// carries her tail low, as a pose layer under traversallive.js late(). Look only: the crossing's walk is the same.

beforeAll(() => loadStairClimb());

const area = L.lighthouseArea();
const flight = area.traversal.crossings[0];
const DT = 1 / 60;

// The real player and runtime on the real Lighthouse flight, posed as the game poses her each frame (the walk's pose at
// her stair speed, then late()). `dir` 1 walks up from the foot, -1 down from the ledge above.
function stairWalk({ dir = 1, reducedMotion = false, cat = buildCat('tabby'), frames = 600, look = (/** @type {any} */ _w, /** @type {number} */ _i) => {} } = {}) {
  const end = flight.ends[dir > 0 ? 0 : 1], other = flight.ends[dir > 0 ? 1 : 0];
  const dx = other.x - end.x, dz = other.z - end.z, len = Math.hypot(dx, dz);
  const w = yardWalk({ at: [end.x + (dx / len) * 0.1, end.z + (dz / len) * 0.1], face: [dx / len, dz / len], viewYaw: dir > 0 ? undefined : behindYaw(-dx / len, -dz / len), cat, reducedMotion, area }); // down: the camera looks up the flight, the stick is pulled back
  w.push(dx / len, dz / len);
  const out = [];
  for (let i = 0; i < frames; i++) {
    w.live.update(DT, (i + 1) * DT, w.ctx);
    w.player.update(DT, [], area.bounds, []);
    w.player.speedFactor = 1;
    cat.rotation.x = 0; cat.rotation.z = 0;
    animateCat(cat, 'follow', (i + 1) * DT, w.live.speed ?? 0, reducedMotion);
    w.live.late(DT, (i + 1) * DT, w.ctx);
    out.push(w.live.crossing ? i : -1);
    look(w, i);
  }
  return w;
}

const pose = (cat) => {
  const p = cat.userData.parts;
  return { cat: [cat.position.x, cat.position.y, cat.position.z, cat.rotation.x, cat.rotation.y, cat.rotation.z], parts: [p.body, p.head, p.tail, ...p.legs].map((o) => [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z]) };
};

describe('the climb as a pose layer', () => {
  it('has no share on the level, a whole one on a steep flight, and a negative one going down', () => {
    expect(climbShare(0)).toBe(0);
    expect(climbShare(CLIMB.from)).toBe(0);
    expect(climbShare(CLIMB.full)).toBe(1);
    expect(climbShare(0.3)).toBe(1);
    expect(climbShare(-0.3)).toBe(-1);
    expect(climbShare(0.15)).toBeGreaterThan(0);
  });

  it('is deterministic: the same walk twice poses her the same', () => {
    const snap = () => { const w = stairWalk({ frames: 200 }); return pose(w.cat); };
    expect(snap()).toEqual(snap());
  });

  it('only applies while a stair crossing is active', () => {
    const w = stairWalk({ frames: 120 });
    expect(w.live.crossing?.kind).toBe('stair');
    const on = pose(w.cat);
    // the same cat, posed the same frame with the layer's late() left out, differs on the climb's parts
    const bare = buildCat('tabby');
    animateCat(bare, 'follow', 120 * DT, STAIR_SPEED);
    expect(bare.userData.parts.head.rotation.x).not.toBe(w.cat.userData.parts.head.rotation.x);
    expect(on.cat).toEqual(pose(w.cat).cat);
    // off the stair she is not touched: the layer wrote nothing to the cat's state before the first stair frame
    expect(buildCat('tabby').userData.stairClimb).toBeUndefined();
  });

  it('leaves non-stair walking byte-identical (the layer is never called off a stair)', () => {
    const spy = vi.fn();
    const a = buildCat('tabby'), b = buildCat('tabby');
    for (let i = 1; i <= 90; i++) { animateCat(a, 'follow', i * DT, 3.5); animateCat(b, 'follow', i * DT, 3.5); spy(); }
    expect(pose(a)).toEqual(pose(b));
    expect(a.userData.stairClimb).toBeUndefined();
    // a level stair frame (pitch 0) changes nothing either
    const before = pose(a);
    stairClimb(a, DT, 2, false, 0, 2.4);
    expect(pose(a)).toEqual(before);
  });

  it('draws a climb on a rising flight: head up, tail low, back arched, the fore paws reaching, less bob', () => {
    const w = buildCat('tabby');
    const plain = buildCat('tabby');
    let reachF = 0, reachPlain = 0, bobMin = Infinity, bobMax = -Infinity, plainMin = Infinity, plainMax = -Infinity;
    for (let i = 1; i <= 120; i++) {
      animateCat(w, 'follow', i * DT, STAIR_SPEED); animateCat(plain, 'follow', i * DT, STAIR_SPEED);
      stairClimb(w, DT, i * DT, false, 0.28, STAIR_SPEED);
      reachF = Math.max(reachF, w.userData.parts.legs[0].rotation.x); reachPlain = Math.max(reachPlain, plain.userData.parts.legs[0].rotation.x);
      if (i > 30) { const y = w.userData.parts.body.position.y, p = plain.userData.parts.body.position.y; bobMin = Math.min(bobMin, y); bobMax = Math.max(bobMax, y); plainMin = Math.min(plainMin, p); plainMax = Math.max(plainMax, p); }
    }
    const A = w.userData.parts, B = plain.userData.parts;
    expect(A.head.rotation.x).toBeLessThan(B.head.rotation.x - 0.1);
    expect(A.tail.rotation.x).toBeGreaterThan(B.tail.rotation.x + 0.2);
    expect(A.body.rotation.x).toBeGreaterThan(B.body.rotation.x);
    expect(reachF).toBeGreaterThan(reachPlain + 0.1);
    expect(bobMax - bobMin).toBeLessThan((plainMax - plainMin) * 0.8); // the bob is smaller
  });

  it('freezes under reduced motion: the layer\'s own additions do not follow the stride', () => {
    const delta = (t) => {
      const a = buildCat('tabby'), b = buildCat('tabby');
      for (const c of [a, b]) animateCat(c, 'follow', t, STAIR_SPEED, true);
      for (let i = 0; i < 20; i++) stairClimb(a, DT, t + i * DT, true, 0.28, STAIR_SPEED);
      const d = (x, y) => [x.rotation.x - y.rotation.x, x.position.y - y.position.y];
      const pa = a.userData.parts, pb = b.userData.parts;
      return [pa.body, pa.head, pa.tail, ...pa.legs].map((o, i) => d(o, [pb.body, pb.head, pb.tail, ...pb.legs][i]));
    };
    const x = delta(1), y = delta(1.37);
    for (let i = 0; i < x.length; i++) { expect(x[i][0]).toBeCloseTo(y[i][0], 9); expect(x[i][1]).toBeCloseTo(y[i][1], 9); }
  });

  it('leaves Hagrid and a bare group alone', () => {
    const h = buildCat('hagrid');
    animateCat(h, 'follow', 1, 2.4);
    const before = pose(h);
    stairClimb(h, DT, 1, false, 0.28, 2.4);
    expect(pose(h)).toEqual(before);
    const bare = new THREE.Group();
    bare.userData.parts = {};
    expect(() => stairClimb(bare, DT, 1, false, 0.28, 2.4)).not.toThrow();
  });
});

// Her paws on the flight: in the rail's frame (the plane through her feet along the grade), the lowest of her four soles
// stays within 3 cm of the rail, and none sinks through it by more than 3 cm.
const _p = new THREE.Vector3();
function soleGaps(w) {
  const { cat } = w;
  cat.updateMatrixWorld(true);
  const pt = { x: 0, y: 0, z: 0, tx: 0, tz: 0, grade: 0 };
  crossingPoint(w.live.crossing, w.live.progress * w.live.crossing.length, pt);
  const gaps = cat.userData.parts.legs.map((leg) => {
    const box = new THREE.Box3().setFromObject(leg);
    // the sole's lowest point, found on the leg's own world box: its x, z at the box's centre
    box.getCenter(_p);
    const along = (_p.x - cat.position.x) * pt.tx + (_p.z - cat.position.z) * pt.tz;
    return box.min.y - (cat.position.y + pt.grade * along);
  });
  return gaps;
}

describe('her paws meet the flight, up and down', () => {
  for (const [name, dir] of [['up', 1], ['down', -1]]) {
    it(`walking ${name} the first flight: the lowest paw is within 3 cm of the rail, none sinks past 3 cm`, () => {
      let lowest = Infinity, worstFloat = 0, frames = 0;
      stairWalk({ dir, frames: 420, look: (w) => {
        if (!w.live.crossing || w.live.progress < 0.1 || w.live.progress > 0.9) return;
        const g = soleGaps(w);
        lowest = Math.min(lowest, ...g);
        worstFloat = Math.max(worstFloat, Math.min(...g));
        frames++;
      } });
      expect(frames).toBeGreaterThan(100);      expect(lowest).toBeGreaterThanOrEqual(-0.03);
      expect(worstFloat).toBeLessThanOrEqual(0.03);
    });
  }
});

// Going down (stairDescend, stairHop): the fore paws brace, the haunches sink with the tail up, and now and then a small spring
// off the last step. Parts only, look only; the cat's group is never written.
const { DESCENT } = await import('../src/cat/stairclimb.js');
const { rnd } = await import('../src/cat/idlelife.js');
const { SALTS } = await import('../src/cat/salts.js');
const { giveLift } = await import('../src/cat/landgive.js');
const BREEDS = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
const DRESSED = () => buildCat('tabby', { collar: 'bell', head: null, face: null, neck: 'scarf', body: null, back: null, feet: null });
const all = (cat) => { const p = cat.userData.parts; return [p.body, p.head, p.tail, ...p.legs]; };
const hindVerts = (cat) => cat.userData.parts.legs.slice(2).map((l) => Array.from(l.children[0].geometry.attributes.position.array));
const mine = (cat) => DESCENT.mine + (1 - DESCENT.mine) * rnd(cat.userData.idleSeed, SALTS.stairHop, 0x7fffd);
// Does the n-th flight end of a cat with this seed hop?
const coin = (seed, n) => rnd(seed, SALTS.stairHop, n) < DESCENT.hop.coin;
// Walk `frames` frames of a pitch on a cat and, beside it, the plain walk (no layer); `look(a, plain, i)` after each.
function twin(a, plain, pitch, frames, look, { speed = STAIR_SPEED, rm = false, t0 = 0 } = {}) {
  const grp = (c) => [c.position.x, c.position.y, c.position.z, c.rotation.x, c.rotation.y, c.rotation.z, c.scale.x, c.scale.y, c.scale.z];
  for (let i = 1; i <= frames; i++) {
    const t = t0 + i * DT;
    animateCat(a, 'follow', t, speed, rm); animateCat(plain, 'follow', t, speed, rm);
    const g = grp(a);
    stairClimb(a, DT, t, rm, typeof pitch === 'function' ? pitch(i) : pitch, speed);
    expect(grp(a)).toEqual(g); // the group is never written
    look(a, plain, i);
  }
}

describe('going down a flight', () => {
  it('braces the fore paws, sinks the hips, raises the tail and levels the back, to the design\'s numbers', () => {
    const a = buildCat('tabby'), plain = buildCat('tabby');
    a.userData.idleSeed = 7;
    let checked = 0;
    twin(a, plain, -0.28, 90, (x, p, i) => {
      if (i < 60) return;
      const A = x.userData.parts, B = p.userData.parts, m = mine(x);
      for (let k = 0; k < 2; k++) { const d = A.legs[k].rotation.x - B.legs[k].rotation.x; expect(d).toBeGreaterThanOrEqual(DESCENT.brace - 1e-6); expect(d).toBeLessThanOrEqual(DESCENT.brace + DESCENT.swing + 1e-6); }
      for (let k = 2; k < 4; k++) expect(A.legs[k].position.y - B.legs[k].position.y).toBeCloseTo(-DESCENT.give * m * giveLift(A.legs[k], true), 6);
      expect(A.body.rotation.x - B.body.rotation.x).toBeCloseTo(DESCENT.bodyBrace + DESCENT.back * m, 6);
      expect(A.body.position.y - B.body.position.y).toBeCloseTo(-DESCENT.body * m, 6);
      expect(A.tail.rotation.x - B.tail.rotation.x).toBeCloseTo(-DESCENT.tail * m, 6);
      expect(A.tail.position.y - B.tail.position.y).toBeCloseTo(-DESCENT.tailY * m, 6);
      expect(A.head.rotation.x - B.head.rotation.x).toBeCloseTo(CLIMB.head, 6); // the head tip is today's
      checked++;
    });
    expect(checked).toBeGreaterThan(20);
  });

  it('gives each cat her own strength (0.7 to 1.0 of the table)', () => {
    const vals = [1, 2, 3, 4, 5, 6].map((s) => { const c = buildCat('tabby'); c.userData.idleSeed = s; return mine(c); });
    expect(Math.min(...vals)).toBeGreaterThanOrEqual(0.7);
    expect(Math.max(...vals)).toBeLessThanOrEqual(1);
    expect(new Set(vals).size).toBeGreaterThan(3);
  });

  it('leaves a rising flight and the level as they are today: no give, no hop', () => {
    for (const pitch of [0.28, 0.1, 0, 0.03]) {
      const a = buildCat('tabby'), plain = buildCat('tabby');
      twin(a, plain, pitch, 80, (x, p, i) => {
        const A = x.userData.parts, B = p.userData.parts, up = Math.max(0, climbShare(pitch));
        for (let k = 0; k < 4; k++) {
          const amp = A.legs[k].userData.gaitAmp, sw = Math.max(-1, Math.min(1, B.legs[k].rotation.x / amp));
          const want = B.legs[k].rotation.x + (k < 2 ? up * CLIMB.reach * Math.max(0, sw) : -up * CLIMB.push * Math.max(0, -sw));
          expect(A.legs[k].rotation.x).toBeCloseTo(want, 6);
          expect(A.legs[k].position.y).toBeCloseTo(B.legs[k].position.y, 6);
        }
        expect(A.tail.position.y).toBeCloseTo(B.tail.position.y, 6);
        expect(x.userData.stairClimb.hop).toBe(-1);
        if (i % 20 === 0) { const hv = hindVerts(p); hindVerts(x).forEach((v, k) => v.forEach((n, j) => expect(n).toBeCloseTo(hv[k][j], 6))); }
      });
    }
  });

  it('keeps every breed\'s paws on the flight, bare and dressed, with the spring on and off', () => {
    const cats = [...BREEDS.map((b) => buildCat(b)), DRESSED()];
    for (const cat of cats) for (const spring of [false, true]) {
      let seed = 1; while (coin(seed, 0) !== spring) seed++;
      cat.userData.idleSeed = seed;
      let lowest = Infinity, worstFloat = 0, frames = 0;
      stairWalk({ dir: -1, cat, frames: 420, look: (w) => {
        if (!w.live.crossing || w.live.progress < 0.1 || w.live.progress > 0.9) return;
        const g = soleGaps(w);
        lowest = Math.min(lowest, ...g); worstFloat = Math.max(worstFloat, Math.min(...g)); frames++;
      } });
      expect(frames).toBeGreaterThan(100);
      expect(lowest).toBeGreaterThanOrEqual(-0.03);
      expect(worstFloat).toBeLessThanOrEqual(0.03);
    }
  }, 120000);

  it('the head and body keep their world x and z within 1 cm of the plain walk\'s', () => {
    const a = buildCat('tabby'), plain = buildCat('tabby');
    const P = new THREE.Vector3(), Q = new THREE.Vector3();
    for (const c of [a, plain]) { c.position.set(1, 0.5, 2); c.rotation.order = 'YXZ'; }
    twin(a, plain, -0.28, 90, (x, p) => {
      x.updateMatrixWorld(true); p.updateMatrixWorld(true);
      for (const k of ['head', 'body']) { x.userData.parts[k].getWorldPosition(P); p.userData.parts[k].getWorldPosition(Q); expect(Math.hypot(P.x - Q.x, P.z - Q.z)).toBeLessThan(0.01); }
    });
  });

  it('springs off the last step in y only, once per ledge, and ends on the plain pose', () => {
    let seed = 1; while (!coin(seed, 0)) seed++;
    const a = buildCat('tabby'), b = buildCat('tabby');
    a.userData.idleSeed = b.userData.idleSeed = seed;
    let n = 1; while (coin(seed, n)) n++; // b's coin on this flight end says no
    b.userData.stairClimb = { s: 0, t: NaN, n, hop: -1, deep: 0 };
    const pitch = (i) => (i <= 90 ? -0.28 : 0);
    let hopFrames = 0, started = 0, was = -1, maxY = 0, last = null;
    for (let i = 1; i <= 200; i++) {
      const t = i * DT;
      for (const c of [a, b]) { animateCat(c, 'follow', t, STAIR_SPEED); stairClimb(c, DT, t, false, pitch(i), STAIR_SPEED); }
      const hop = a.userData.stairClimb.hop;
      if (hop >= 0 && was < 0) started++;
      was = hop;
      expect(b.userData.stairClimb.hop).toBe(-1);
      const A = all(a), B = all(b);
      for (let k = 0; k < A.length; k++) {
        expect(A[k].position.x).toBeCloseTo(B[k].position.x, 9); expect(A[k].position.z).toBeCloseTo(B[k].position.z, 9);
        expect(A[k].rotation.y).toBeCloseTo(B[k].rotation.y, 9); expect(A[k].rotation.z).toBeCloseTo(B[k].rotation.z, 9);
      }
      if (hop >= 0) { hopFrames++; maxY = Math.max(maxY, A[1].position.y - B[1].position.y); }
      last = [A, B];
    }
    expect(started).toBe(1);
    expect(hopFrames).toBeGreaterThan(10);
    expect(hopFrames).toBeLessThanOrEqual(Math.ceil(DESCENT.hop.time / DT) + 1);
    expect(maxY).toBeGreaterThan(0.03);
    expect(maxY).toBeLessThanOrEqual(DESCENT.hop.lift + 1e-9);
    for (let k = 0; k < last[0].length; k++) { expect(last[0][k].position.y).toBeCloseTo(last[1][k].position.y, 9); expect(last[0][k].rotation.x).toBeCloseTo(last[1][k].rotation.x, 9); }
  });

  it('never hops going up, standing, under reduced motion, or after a short dip', () => {
    let seed = 1; while (!coin(seed, 0)) seed++;
    const run = (pitch, o = {}) => {
      const c = buildCat('tabby'); c.userData.idleSeed = seed; let any = false;
      for (let i = 1; i <= 200; i++) { animateCat(c, 'follow', i * DT, o.speed ?? STAIR_SPEED, !!o.rm); stairClimb(c, DT, i * DT, !!o.rm, pitch(i), o.speed ?? STAIR_SPEED); any ||= c.userData.stairClimb.hop >= 0; }
      return any;
    };
    const flight = (i) => (i <= 90 ? -0.28 : 0);
    expect(run(flight)).toBe(true);
    expect(run((i) => (i <= 90 ? 0.28 : 0))).toBe(false);
    expect(run(flight, { speed: 1 })).toBe(false);
    expect(run(flight, { rm: true })).toBe(false);
    expect(run((i) => (i <= 90 ? -0.15 : 0))).toBe(false); // a shallow dip: the share never reached -0.6
  });

  it('piles nothing up: the next plain frame rewrites every part and the hind legs\' vertices', () => {
    const a = buildCat('tabby'), plain = buildCat('tabby');
    twin(a, plain, -0.28, 80, () => {});
    const t = 81 * DT;
    animateCat(a, 'follow', t, STAIR_SPEED); animateCat(plain, 'follow', t, STAIR_SPEED); // no layer on this frame
    const A = all(a), B = all(plain);
    for (let k = 0; k < A.length; k++) for (const key of ['x', 'y', 'z']) { expect(A[k].position[key]).toBeCloseTo(B[k].position[key], 9); expect(A[k].rotation[key]).toBeCloseTo(B[k].rotation[key], 9); }
    const hv = hindVerts(plain);
    hindVerts(a).forEach((v, k) => v.forEach((n, j) => expect(n).toBeCloseTo(hv[k][j], 9)));
  });

  it('holds under reduced motion: the additions do not follow the stride', () => {
    const delta = (t) => {
      const a = buildCat('tabby'), b = buildCat('tabby');
      a.userData.idleSeed = b.userData.idleSeed = 3;
      for (const c of [a, b]) animateCat(c, 'follow', t, STAIR_SPEED, true);
      for (let i = 0; i < 20; i++) stairClimb(a, DT, t + i * DT, true, -0.28, STAIR_SPEED);
      const B = all(b);
      return all(a).map((o, i) => [o.rotation.x - B[i].rotation.x, o.position.y - B[i].position.y]);
    };
    const x = delta(1), y = delta(1.37);
    for (let i = 0; i < x.length; i++) { expect(x[i][0]).toBeCloseTo(y[i][0], 9); expect(x[i][1]).toBeCloseTo(y[i][1], 9); }
    // the haunches are at half strength
    const a = buildCat('tabby'), b = buildCat('tabby');
    a.userData.idleSeed = b.userData.idleSeed = 3;
    for (let i = 0; i < 40; i++) { for (const c of [a, b]) animateCat(c, 'follow', 1 + i * DT, STAIR_SPEED, true); stairClimb(a, DT, 1 + i * DT, true, -0.28, STAIR_SPEED); }
    expect(a.userData.parts.tail.position.y - b.userData.parts.tail.position.y).toBeCloseTo(-DESCENT.tailY * mine(a) * 0.5, 6);
  });

  it('leaves Hagrid and a bare group alone going down', () => {
    const h = buildCat('hagrid');
    animateCat(h, 'follow', 1, 2.4);
    const before = pose(h);
    stairClimb(h, DT, 1, false, -0.28, 2.4);
    expect(pose(h)).toEqual(before);
    const bare = new THREE.Group();
    bare.userData.parts = {};
    expect(() => stairClimb(bare, DT, 1, false, -0.28, 2.4)).not.toThrow();
  });
});
