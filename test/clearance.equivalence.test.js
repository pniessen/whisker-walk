// clearance() (src/farmsimcore.js) skips most colliders early to save Math.hypot
// calls. It steers the walkers and the tests judge them with it, so a wrong skip
// agrees with itself everywhere. Here it is held bit for bit to the plain loop.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { clearance } from '../src/farmsimcore.js';
import { mulberry32 } from '../src/rng.js';

stubCanvasDocument();
const { build } = await import('../src/world/farm.js');

/** @typedef {{x:number,z:number,r:number}} Disc */
/** @typedef {[number, number]} Spot */

const plain = (/** @type {Disc[]} */ colliders, /** @type {number} */ x, /** @type {number} */ z) =>
  Math.min(Infinity, ...colliders.map((c) => Math.hypot(x - c.x, z - c.z) - c.r));

// Every spot, with the list as given and reversed (the skip depends on what came first).
function expectSame(/** @type {Disc[]} */ colliders, /** @type {Spot[]} */ spots) {
  const wrong = [];
  for (const list of [colliders, [...colliders].reverse()]) {
    for (const [x, z] of spots) {
      const got = clearance(list, x, z);
      const want = plain(list, x, z);
      if (!Object.is(got, want)) wrong.push({ x, z, got, want });
    }
  }
  expect(wrong.slice(0, 3), `${wrong.length} spots differ`).toEqual([]);
}

const between = (/** @type {() => number} */ rand, /** @type {number} */ lo, /** @type {number} */ hi) => lo + rand() * (hi - lo);
/** @returns {Spot[]} */
const randomSpots = (/** @type {() => number} */ rand, /** @type {number} */ n, /** @type {number} */ half) =>
  Array.from({ length: n }, () => [between(rand, -half, half), between(rand, -half, half)]);
// Mostly small things, some building-sized ones.
const randomDiscs = (/** @type {() => number} */ rand, /** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => ({
    x: between(rand, -40, 40), z: between(rand, -40, 40),
    r: i % 7 === 3 ? between(rand, 5, 25) : between(rand, 0.05, 1.5),
  }));

describe('clearance() equals the plain loop', () => {
  it('on random spots over colliders of mixed radii', () => {
    const rand = mulberry32(1);
    for (let set = 0; set < 40; set++) {
      expectSame(randomDiscs(rand, 1 + Math.floor(rand() * 60)), randomSpots(rand, 250, 55));
    }
  });

  it('when the nearest is a large collider centred far away', () => {
    const rand = mulberry32(2);
    const big = { x: 500, z: 0, r: 495 }; // its edge crosses the x axis at 5
    const colliders = [{ x: -9, z: 0, r: 0.5 }, { x: 0, z: 12, r: 1 }, big, { x: 0, z: -12, r: 0.3 }];
    expect(clearance(colliders, 0, 0)).toBe(5);
    expect(plain(colliders, 0, 0)).toBe(plain([big], 0, 0));
    expectSame(colliders, [[0, 0], ...randomSpots(rand, 2000, 20)]);
  });

  it('at exact boundaries and ties', () => {
    // On an edge, on a centre, and two or more colliders the same distance off.
    const ring = [{ x: 3, z: 4, r: 1 }, { x: 4, z: 3, r: 1 }, { x: -5, z: 0, r: 1 }, { x: 0, z: -6, r: 2 }, { x: 10, z: 0, r: 6 }];
    expectSame(ring, [[0, 0], [4, 0], [-4, 0], [3, 3], [3, 4], [0, -4], [16, 0]]);
    expectSame([{ x: 2, z: 0, r: 1 }, { x: -3, z: 0, r: 2 }, { x: 2, z: 0, r: 1 }], [[0, 0], [1, 0], [-1, 0], [2, 0]]);
    // Swapped and mirrored offsets: equal on paper, an ulp or so apart in floating point,
    // where the cheap square root and Math.hypot can rank two colliders differently.
    const rand = mulberry32(3);
    for (let n = 0; n < 20000; n++) {
      const [x, z, dx, dz] = [between(rand, -30, 30), between(rand, -30, 30), between(rand, -8, 8), between(rand, -8, 8)];
      const r = between(rand, 0.05, 3);
      expectSame([{ x: x + dx, z: z + dz, r }, { x: x + dz, z: z + dx, r }, { x: x - dx, z: z - dz, r }], [[x, z]]);
    }
  });

  it('when the square root and Math.hypot disagree about which is nearer', () => {
    // A big disc far off reads an ulp of 40 higher by square root than by Math.hypot.
    // A small disc on the axis, between the two readings, must not hide it.
    const rand = mulberry32(6);
    let tried = 0;
    for (let n = 0; n < 5000; n++) {
      const [u, v, r] = [between(rand, 25, 30), between(rand, 25, 30), 34];
      const exact = Math.hypot(u, v) - r;
      const rough = Math.sqrt(u * u + v * v) - r;
      const mid = (exact + rough) / 2;
      if (!(exact < mid && mid < rough)) continue;
      tried++;
      expectSame([{ x: mid, z: 0, r: 0 }, { x: u, z: v, r }], [[0, 0]]);
    }
    expect(tried).toBeGreaterThan(100);
  });

  it('inside a collider, or several', () => {
    const rand = mulberry32(4);
    const colliders = [{ x: 0.2, z: 0, r: 0.5 }, { x: 8, z: 0, r: 12 }, { x: -1, z: 1, r: 3 }, { x: 30, z: 0, r: 1 }];
    expect(clearance(colliders, 0, 0)).toBeLessThan(0);
    expectSame(colliders, [[0, 0], [0.2, 0], [8, 0], ...randomSpots(rand, 2000, 6)]);
  });

  it('with no colliders', () => {
    expect(clearance([], 1, 2)).toBe(Infinity);
    expectSame([], [[0, 0], [1, 2]]);
  });

  it("on the Farm's own colliders", () => {
    const { colliders, bounds } = build(new THREE.Scene());
    expect(colliders.length).toBeGreaterThan(50);
    const rand = mulberry32(5);
    /** @type {Spot[]} */
    const spots = Array.from({ length: 4000 }, () => [between(rand, bounds.minX, bounds.maxX), between(rand, bounds.minZ, bounds.maxZ)]);
    for (const c of colliders) spots.push([c.x, c.z], [c.x + c.r, c.z], [c.x, c.z - c.r]);
    expectSame(colliders, spots);
  });
});
