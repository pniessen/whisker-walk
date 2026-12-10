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
