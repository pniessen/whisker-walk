// The Bamboo Mist contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the landing, a stream that splits the place and is crossed only by the boardwalk bridge, and that the whole place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/bamboomistplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.bambooMistColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.BAMBOOMIST_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
function walkable(x, z) {
  if (!inside(x, z) || P.inWater(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.BAMBOOMIST_SPAWN.x / step), Math.round(P.BAMBOOMIST_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let b = -d; b <= d; b += step) if (reach(x + a, z + b)) return true; return false; };
  return { reach, near, size: seen.size };
}

describe('Bamboo Mist: the plan', () => {
  it('names the place (a placeholder name) and pins the numbers', () => {
    expect(P.BAMBOOMIST_NAME).toBe('Bamboo Mist');
    expect(B).toEqual({ minX: -42, maxX: 42, minZ: -33, maxZ: 33 });
    expect(P.BAMBOOMIST_SPAWN).toEqual({ x: -34, z: 26 });
    expect(P.FOG).toMatchObject({ near: 8, far: 38 });
    expect(P.CHIME_POSTS).toHaveLength(3);
    expect(P.bambooStalks()).toEqual(P.bambooStalks()); // seeded: the same every time
  });
  it('puts the arrival on the landing, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.BAMBOOMIST_SPAWN.x, P.BAMBOOMIST_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.BAMBOOMIST_SPAWN.x, P.BAMBOOMIST_SPAWN.z)).toBe(false);
  });
  it('lets the stream run edge to edge, dry only where the boardwalk bridges it', () => {
    expect(P.inWater(-30, 4.6)).toBe(true); // the stream, away from the bridge
    expect(P.inWater(30, 2.4)).toBe(true);
    expect(P.inWater(-14, 3)).toBe(false); // the bridge deck
    expect(P.inWater(P.POND.x, P.POND.z)).toBe(true);
  });
  it('keeps bamboo, reeds and pads inside the bounds, bamboo and reeds off the boardwalk and out of the pond', () => {
    for (const s of P.bambooStalks()) { expect(inside(s.x, s.z)).toBe(true); expect(P.onPath(s.x, s.z)).toBe(false); }
    for (const p of P.BAMBOOMIST_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both halves of the place over the bridge: lookout, fog bank, hut, chime posts, and the bank of the pond', () => {
    const { reach, near, size } = flood();
    expect(size).toBeGreaterThan(5000);
    expect(reach(-14, 3)).toBe(true);
    for (const p of P.BAMBOOMIST_POIS) expect(reach(p.x, p.z) || near(p.x, p.z, P.inWater(p.x, p.z) ? 7 : 0)).toBe(true); // the pond's centre is water: its bank must be reachable
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
  });
});

describe('Bamboo Mist: the story words (play-test 2026-12-22: name which post)', async () => {
  const { bambooCue } = await import('../src/placestory/bamboo/cue.js');
  const n = (/** @type {{ x: number, z: number }} */ cat) => ({ cat, holding: 'chime0', open: [false, true, true], out: [false, false, false], done: [true, false, false], hung: [false, false, false], guides: [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }] });
  it('the carried chime names the post it is aimed at, a different line for each post', () => {
    const seen = new Set();
    P.CHIME_POSTS.forEach((p, i) => {
      const c = bambooCue(n({ x: p.x, z: p.z }));
      expect(c?.goal).toMatchObject({ x: P.CHIME_POSTS[i].x });
      expect(c?.cueText).toMatch(/^Carry the chime to the empty post/);
      seen.add(c?.cueText);
    });
    expect(seen.size).toBe(3);
  });
});
