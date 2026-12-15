// The skateboard's physics (src/skate/boardsim.js), stepped with fixed inputs over stand-in worlds, and the world adapter's edges per surface kind.
import { describe, it, expect } from 'vitest';
import { BOARD, PATH_GRADE, createBoard, stepBoard } from '../src/skate/boardsim.js';
import { createBoardWorld, BOARD_RADIUS } from '../src/skate/boardworld.js';
import { MAX_PATH_GRADE } from '../src/ground.js';
import { CAT_RADIUS } from '../src/playermove.js';

const OPEN = { rideable: () => true, blocked: () => null, slope: () => 0 };
const RUN = 3.5;
const TOP = RUN * BOARD.topSpeedOfRun;
const fresh = (o = {}) => createBoard({ x: 0, z: 0, heading: 0, run: RUN, ...o });
const go = (s, input, secs, world = OPEN, dt = 1 / 60) => {
  for (let i = 0; i < Math.round(secs / dt); i++) s = stepBoard(s, input, dt, world);
  return s;
};
const PUSH = { fwd: 1, side: 0 };
const area = (o = {}) => ({ colliders: [], bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, ...o });
const STRIP = { x: 0, z: 0, ux: 0, uz: 1, halfW: 2, halfL: 40 };

describe('stepBoard', () => {
  it('its copied numbers are the game\'s own', () => {
    expect(PATH_GRADE).toBe(MAX_PATH_GRADE);
    expect(BOARD_RADIUS).toBe(CAT_RADIUS);
  });
  it('builds to 1.6 x run in about 1 s', () => {
    expect(go(fresh(), PUSH, 0.5).v).toBeLessThan(TOP * 0.7);
    expect(go(fresh(), PUSH, 1.1).v).toBeCloseTo(TOP, 5);
    expect(BOARD.topSpeedOfRun).toBeCloseTo(1.6);
  });
  it('coasts to a stop in about 2 s with the stick released', () => {
    let s = go(fresh(), PUSH, 1.5);
    s = go(s, {}, 1);
    expect(s.v).toBeGreaterThan(TOP * 0.3);
    expect(go(s, {}, 1.2).v).toBe(0);
  });
  it('does not change the state it was given, and the same inputs give the same ride', () => {
    const a = fresh();
    const b = stepBoard(a, PUSH, 0.1, OPEN);
    expect(b).not.toBe(a);
    expect(a).toEqual(fresh());
    expect(go(fresh(), { fwd: 0.5, side: 0.5 }, 2)).toEqual(go(fresh(), { fwd: 0.5, side: 0.5 }, 2));
  });
  it('a tighter turn at speed leans more and slows more', () => {
    const fast = go(fresh(), PUSH, 1.5);
    // the stick held a steady way off her nose: a gentle one turns slower than a hard one
    const turn = (side) => { let s = fast; for (let i = 0; i < 12; i++) s = stepBoard(s, { fwd: Math.cos(side), side: Math.sin(side) }, 1 / 60, OPEN); return s; };
    const gentle = turn(0.02);
    const hard = turn(1.4);
    expect(Math.abs(hard.lean)).toBeGreaterThan(Math.abs(gentle.lean));
    expect(hard.v).toBeLessThan(gentle.v);
  });
  it('at a standstill she turns almost on the spot, and pulling back at speed brakes', () => {
    const kick = go(fresh(), { fwd: -1, side: 0.1 }, 0.3);
    expect(Math.abs(kick.heading)).toBeGreaterThan(1.5);
    expect(Math.hypot(kick.x, kick.z)).toBeLessThan(0.5);
    const fast = go(fresh(), PUSH, 1.5);
    const braked = go(fast, { fwd: -1, side: 0 }, 0.4);
    expect(braked.v).toBeLessThan(1);
    expect(braked.heading).toBeCloseTo(0, 5);
  });
  it('uphill slows, downhill speeds up within the cap', () => {
    const up = go(fresh(), PUSH, 2, { ...OPEN, slope: () => 1 / 3 }).v;
    const down = go(fresh(), PUSH, 2, { ...OPEN, slope: () => -1 }).v;
    expect(up).toBeLessThan(TOP);
    expect(down).toBeGreaterThan(TOP);
    expect(down).toBeLessThanOrEqual(TOP * (1 + BOARD.downhillGain) + 1e-9);
  });
  it('rolling onto unrideable ground sets mode "off" on the hard side', () => {
    const world = { ...OPEN, rideable: (x, z) => z <= 5 };
    const s = go(fresh(), PUSH, 3, world);
    expect(s.mode).toBe('off');
    expect(s.why).toBe('edge');
    expect(s.z).toBeLessThanOrEqual(5);
    expect(s.z).toBeGreaterThan(4.95);
    expect(s.v).toBe(0);
  });
  it('a thin collider at top speed and dt 0.1 stops her', () => {
    for (let k = 0; k < 20; k++) {
      const post = { x: 0, z: 12 + k * 0.037, r: 0.05 };
      const world = createBoardWorld({ area: area({ colliders: [post] }), strips: [STRIP] });
      let s = { ...fresh(), v: TOP };
      for (let i = 0; i < 80 && s.mode === 'ride'; i++) s = stepBoard(s, PUSH, 0.1, world);
      expect(s.mode, String(post.z)).not.toBe('ride');
      expect(s.why).toBe('bump');
      expect(s.z).toBeLessThan(post.z - 0.35);
    }
  });
  it('a bump at speed gives "wobble" then "off", never anything else', () => {
    const world = createBoardWorld({ area: area({ colliders: [{ x: 0, z: 8, r: 0.5 }] }), strips: [STRIP] });
    let s = fresh();
    const seen = [];
    for (let i = 0; i < 300; i++) {
      s = stepBoard(s, PUSH, 1 / 60, world);
      if (seen.at(-1) !== s.mode) seen.push(s.mode);
    }
    expect(seen).toEqual(['ride', 'wobble', 'off']);
  });
  // review 2026-12-10, finding 1: the speed built up while a thing held her still, and one push more was a "bump"
  it.each([
    ['head on', 0, {}], ['a little off centre', 0.05, {}], ['after a hop', 0, { jump: true }],
  ])('stick held against a collider, %s: she stays on the board', (_name, x, first) => {
    const c = { x, z: 2, r: 0.5 };
    const world = createBoardWorld({ area: area({ colliders: [c] }), strips: [STRIP] });
    let s = stepBoard(fresh({ z: c.z - c.r - BOARD_RADIUS - 0.05 }), { ...PUSH, ...first }, 1 / 60, world);
    for (const dt of [1 / 60, 0.1]) {
      for (let i = 0; i < 5 / dt; i++) {
        s = stepBoard(s, PUSH, dt, world);
        expect(['ride', 'air']).toContain(s.mode);
      }
    }
    expect(s.mode).toBe('ride');
  });
  it('held against the map edge, even on the slant: she slides on and stays on the board', () => {
    const world = createBoardWorld({ area: area({ bounds: { minX: -5, maxX: 5, minZ: -50, maxZ: 2 } }), strips: [{ ...STRIP, halfW: 6 }] });
    for (const heading of [0, 0.1, 0.5]) {
      let s = fresh({ z: 1.95, heading });
      for (let i = 0; i < 120; i++) {
        s = stepBoard(s, PUSH, 1 / 60, world);
        expect(s.mode, String(heading)).toBe('ride');
      }
    }
  });
  it('a glancing slide keeps rolling, and she picks up speed again once past', () => {
    const c = { x: 0.6, z: 2, r: 0.5 };
    const world = createBoardWorld({ area: area({ colliders: [c] }), strips: [STRIP] });
    const gentle = { fwd: 0.4, side: 0 }; // under the bump speed all the way
    let s = go(fresh({ z: -1 }), gentle, 0.1);
    let touched = 0;
    for (let i = 0; i < 180; i++) {
      s = stepBoard(s, gentle, 1 / 60, world);
      if (Math.hypot(s.x - c.x, s.z - c.z) < c.r + BOARD_RADIUS + 0.01) { touched++; expect(s.v).toBeGreaterThan(1); }
    }
    expect(touched).toBeGreaterThan(0);
    expect(s.z).toBeGreaterThan(c.z + c.r);
    expect(s.mode).toBe('ride');
    expect(s.v).toBeCloseTo(TOP * 0.4, 5);
  });
  it('slowly, she slides along a collider and never goes into it', () => {
    const c = { x: 0.2, z: 2, r: 0.5 };
    const world = createBoardWorld({ area: area({ colliders: [c] }), strips: [STRIP] });
    let s = fresh();
    for (let i = 0; i < 300; i++) {
      s = stepBoard(s, { fwd: 0.4, side: 0 }, 1 / 60, world);
      expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(0.84);
    }
    expect(s.mode).toBe('ride');
    expect(s.z).toBeGreaterThan(2.5);
  });
  it('the map edge is a bump, not a way out; broken input does not break it', () => {
    const world = createBoardWorld({ area: area({ bounds: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 } }), strips: [STRIP] });
    const s = go({ ...fresh(), v: TOP }, PUSH, 3, world);
    expect(s.z).toBeLessThanOrEqual(5);
    expect(s.why).toBe('bump');
    const n = stepBoard(fresh(), { fwd: NaN, side: Infinity }, NaN, OPEN);
    expect([n.x, n.z, n.v, n.heading].every(Number.isFinite)).toBe(true);
  });
});

describe('the edge, by surface kind', () => {
  // a street strip along z, a pavement beside it across the kerb's gap, a puddle on the street, a pond past its end; lawn is everything else
  const strips = [{ ...STRIP, halfW: 2.5, halfL: 20 }, { x: 3.2, z: 0, ux: 0, uz: 1, halfW: 0.6, halfL: 20 }];
  const waters = [{ kind: 'circle', x: 0, z: 15, r: 2 }];
  const world = createBoardWorld({ area: area({ waters, puddles: [{ x: 0, z: -8, r: 1 }] }), strips });
  it.each([
    ['the street', 0, 0, true], ['the kerb gap', 2.55, 0, true], ['the pavement', 3.5, 0, true], ['grass', 6, 0, false], ['grass past the end', 0, 25, false],
    ['water', 0, 15, false], ['a puddle', 0, -8, false],
  ])('%s', (_name, x, z, ok) => expect(world.rideable(x, z)).toBe(ok));
  it.each([['grass', Math.PI / 2, 0], ['a puddle', Math.PI, 0], ['water', 0, 0]])('rolling toward %s she stops on the hard side', (_name, heading, z) => {
    const s = go(createBoard({ x: 0, z, heading, run: RUN }), PUSH, 6, world);
    expect(s.mode).toBe('off');
    expect(s.why).toBe('edge');
    expect(world.rideable(s.x, s.z)).toBe(true);
  });
});
