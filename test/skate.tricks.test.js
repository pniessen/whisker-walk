// The skateboard's four tricks (src/skate/boardsim.js), stepped with fixed inputs over stand-in worlds.
import { describe, it, expect } from 'vitest';
import { BOARD, createBoard, stepBoard } from '../src/skate/boardsim.js';
import { createBoardWorld } from '../src/skate/boardworld.js';
import { LEAP_MIN, LEAP_MAX } from '../src/game/leap.js';
import { BASE_POUNCE_HOP } from '../src/player.js';

const OPEN = { rideable: () => true, blocked: () => null, slope: () => 0 };
const RUN = 3.5;
const TOP = RUN * BOARD.topSpeedOfRun;
const PUSH = { fwd: 1, side: 0 };
const BACK = { fwd: -1, side: 0 };
const fresh = (o = {}) => ({ ...createBoard({ x: 0, z: 0, heading: 0, run: RUN }), ...o });
const rolling = (v = TOP) => fresh({ v });
const go = (s, input, secs, world = OPEN, dt = 1 / 60) => {
  for (let i = 0; i < Math.round(secs / dt); i++) s = stepBoard(s, input, dt, world);
  return s;
};
/** Press `button` once, then ride on with `held` until she is out of the air; every state on the way. */
function trick(s, button, { world = OPEN, held = PUSH, dt = 1 / 60 } = {}) {
  const seen = [stepBoard(s, { ...held, [button]: true }, dt, world)];
  while (seen.at(-1).mode === 'air' && seen.length < 200) seen.push(stepBoard(seen.at(-1), held, dt, world));
  return seen;
}
const turnsOf = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

describe('the tricks', () => {
  it('its copied jump is the walk\'s, and its air times are the leap\'s range', () => {
    expect(BOARD.hopHeight).toBe(BASE_POUNCE_HOP);
    for (const t of Object.values(BOARD.air)) {
      expect(t).toBeGreaterThanOrEqual(LEAP_MIN);
      expect(t).toBeLessThanOrEqual(LEAP_MAX);
    }
  });
  it('jump gives an ollie that clears what the walk\'s jump clears and lands riding', () => {
    const seen = trick(rolling(), 'jump');
    const air = seen.filter((s) => s.mode === 'air');
    expect(air.every((s) => s.trick === 'ollie')).toBe(true);
    expect(Math.max(...air.map((s) => s.hop))).toBeCloseTo(BASE_POUNCE_HOP, 2); // as high as her jump
    expect(air.map((s) => s.trickT)).toEqual([...air.map((s) => s.trickT)].sort((a, b) => a - b));
    const end = seen.at(-1);
    expect([end.mode, end.trick, end.hop]).toEqual(['ride', null, 0]);
    expect(end.v).toBeCloseTo(TOP, 5);
    expect(end.z).toBeCloseTo(TOP * BOARD.air.ollie, 1);
    // over a puddle (nothing solid) and down on the far side
    const gap = { ...OPEN, rideable: (x, z) => z < 0.5 || z > 1.2 };
    expect(trick(rolling(), 'jump', { world: gap }).at(-1).mode).toBe('ride');
    // from a standstill she hops on the spot
    expect(trick(fresh(), 'jump', { held: {} }).at(-1)).toMatchObject({ mode: 'ride', x: 0, z: 0 });
  });
  it('swipe gives a kickflip: the board turns once, she lands riding', () => {
    const seen = trick(rolling(), 'flip');
    expect(seen.slice(0, -1).every((s) => s.mode === 'air' && s.trick === 'kickflip' && s.heading === 0)).toBe(true);
    const ts = seen.slice(0, -1).map((s) => s.trickT);
    expect(ts.at(-1)).toBeGreaterThan(0.9); // one whole turn: the drawn roll is 2 pi * trickT (boardlive.js)
    expect(seen.at(-1)).toMatchObject({ mode: 'ride', trick: null, heading: 0 });
  });
  it('pounce gives a 180: she lands riding the other way', () => {
    const seen = trick(rolling(), 'spin');
    const air = seen.slice(0, -1);
    expect(air.every((s) => s.trick === 'spin')).toBe(true);
    for (let i = 1; i < air.length; i++) expect(air[i].heading).toBeGreaterThan(air[i - 1].heading);
    const end = seen.at(-1);
    expect(end.mode).toBe('ride');
    expect(turnsOf(end.heading)).toBeCloseTo(Math.PI, 5);
    expect(end.v).toBeCloseTo(TOP, 5);
    expect(Math.hypot(end.x, end.z)).toBeLessThan(0.15);
    // the stick still held the old way carries her on, back where she came from, without a stop
    const on = go(end, BACK, 0.5);
    expect(on.trick).toBe(null);
    expect(on.v).toBeCloseTo(TOP, 5);
    expect(on.z).toBeLessThan(end.z - 2);
    // once it is let go, pulling back is a tail stop again
    const free = go(on, {}, 0.05);
    expect(go(free, PUSH, 0.05).trick).toBe(null);
    expect(go(free, BACK, 0.05).trick).toBe('tailstop');
  });
  it('brake pulled hard gives a tail stop to v = 0 without leaving the board', () => {
    let s = rolling();
    const ts = [];
    for (let i = 0; i < 90; i++) {
      s = stepBoard(s, BACK, 1 / 60, OPEN);
      expect([s.mode, s.trick]).toEqual(['ride', 'tailstop']);
      ts.push(s.trickT);
    }
    expect(s.v).toBe(0);
    expect(s.heading).toBe(0);
    expect(ts[0]).toBeLessThan(0.1);
    expect(ts.at(-1)).toBe(1);
    expect(ts).toEqual([...ts].sort((a, b) => a - b));
    expect(stepBoard(s, {}, 1 / 60, OPEN).trick).toBe(null);
  });
  it('a trick that would land on unrideable ground lands her standing beside the board', () => {
    for (const button of ['jump', 'flip']) {
      const world = { ...OPEN, rideable: (x, z) => z <= 1 };
      const seen = trick(rolling(), button, { world });
      const end = seen.at(-1);
      expect([end.mode, end.why, end.hop, end.trick]).toEqual(['off', 'edge', 0, null]);
      expect(end.z).toBeLessThanOrEqual(1);
      expect(end.z).toBeGreaterThan(0.7); // the board stops at the edge, it is not put back
      for (const s of seen) expect(s.z).toBeLessThanOrEqual(1);
    }
  });
  it('a post stops her in the air as on the ground: a wobble, then off, down by then', () => {
    const world = createBoardWorld({ area: { colliders: [{ x: 0, z: 1.5, r: 0.05 }], bounds: { minX: -9, maxX: 9, minZ: -9, maxZ: 9 } }, strips: [{ x: 0, z: 0, ux: 0, uz: 1, halfW: 2, halfL: 40 }] });
    const seen = trick(rolling(), 'jump', { world });
    expect(seen.at(-1).mode).toBe('wobble');
    expect(seen.at(-1).z).toBeLessThan(1.15);
    const end = go(seen.at(-1), PUSH, 0.6, world);
    expect([end.mode, end.hop]).toEqual(['off', 0]);
  });
  it('a second press in the air does nothing', () => {
    const up = go(rolling(), { ...PUSH, jump: true }, 0.1);
    const again = stepBoard(up, { ...PUSH, spin: true, flip: true }, 1 / 60, OPEN);
    expect(again.trick).toBe('ollie');
    expect(again.trickT).toBeGreaterThan(up.trickT);
  });
  it('there is no failed trick: every trick ends in "ride" or "off", never anything else', () => {
    const worlds = [OPEN, { ...OPEN, rideable: (x, z) => z <= 0.2 && z >= -0.2 }, createBoardWorld({ area: { colliders: [{ x: 0, z: 0.6, r: 0.1 }], bounds: { minX: -9, maxX: 9, minZ: -9, maxZ: 9 } }, strips: [{ x: 0, z: 0, ux: 0, uz: 1, halfW: 2, halfL: 9 }] })];
    for (const world of worlds) {
      for (const button of ['jump', 'flip', 'spin']) {
        for (const v of [0, 1, 3, TOP]) {
          for (const dt of [1 / 60, 0.1]) {
            let s = trick(rolling(v), button, { world, dt }).at(-1);
            s = go(s, {}, 0.6, world, dt); // a wobble runs out
            expect(['ride', 'off'], `${button} at ${v}`).toContain(s.mode);
            expect([s.hop, s.trick]).toEqual([0, null]);
            expect(world.rideable(s.x, s.z)).toBe(true);
          }
        }
      }
    }
  });
});
