// The Market story's high road (src/placestory/market/layout.js), walked by the game's own jump rule over the square's own
// perches: no skills, each gap shut until its board hangs, forward on every press, and nobody up there is noticed.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BOARDS, BALCONY } from '../src/placestory/market/layout.js';
import { MARKET_PERCHES, MARKET_HIDES, STALLS, stallById, stallClimb, MARKET_BOUNDS } from '../src/world/marketplan.js';
import { bestPerch, BASE_CLIMB_BUDGET, SURE_CLAWS_REACH_HIGH, climbBudget, stickTakesOff } from '../src/climbing.js';
import { MARKET, STALL_TIMES, stallPhase, stallSees } from '../src/marketrules.js';

const butcher = stallClimb('butcher');
const cheese = stallClimb('cheese');
const copy = () => MARKET_PERCHES.map((p) => ({ ...p }));
const road = (...hung) => [...copy(), ...hung.flatMap((b) => BOARDS[b].perches.map((p) => ({ ...p, road: b })))];
// (one press from the cheese awning, by way of its own crates, reaches the second board only once the first is up)

// press jump from the cobbles beside the butcher's crates until nothing new is reached
function climb(perches, from = butcher.crate, budget = BASE_CLIMB_BUDGET, opts = {}) {
  const at = new THREE.Vector3(from.x + 0.4, 0, from.z);
  let y = 0, on = null;
  const seen = [];
  for (let i = 0; i < 30; i++) {
    const next = bestPerch(perches, at, y, on, budget, opts);
    if (!next) break;
    on = next; y = next.y; at.set(next.x, next.y, next.z);
    seen.push(next);
  }
  return seen;
}
const onBalcony = (p) => p.x === BALCONY.x && p.y === BALCONY.y;
// every perch that can be reached at all, by any order of presses and drops
function reach(perches, budget = BASE_CLIMB_BUDGET) {
  const got = new Set(perches.filter((p) => p.y <= budget.climb));
  for (const p of got) {
    for (const q of perches) {
      if (got.has(q) || q === p) continue;
      if (bestPerch([q], new THREE.Vector3(p.x, p.y, p.z), p.y, p, budget)) got.add(q);
    }
  }
  return got;
}

describe('the perches', () => {
  it('start from the awning perches the square really has', () => {
    expect(BOARDS.butcher.from).toEqual({ x: butcher.roof.x, z: butcher.roof.z });
    expect(BOARDS.butcher.y).toBeGreaterThan(butcher.roof.y - 0.02);
    expect(BOARDS.cheese.from).toEqual({ x: BOARDS.butcher.perches.at(-1).x, z: BOARDS.butcher.perches.at(-1).z });
  });
  it('are all at or above the safe height and inside the square', () => {
    for (const p of [...BOARDS.butcher.perches, ...BOARDS.cheese.perches]) {
      expect(p.y).toBeGreaterThanOrEqual(MARKET.HIGH_Y);
      expect(p.z).toBeGreaterThanOrEqual(MARKET_BOUNDS.minZ);
      expect(p.x).toBeLessThanOrEqual(MARKET_BOUNDS.maxX);
    }
  });
  it('a cat with no skills walks crates, awning, board, awning, board, balcony, one press at a time', () => {
    const seen = climb(road('butcher', 'cheese'));
    expect(seen[0]).toMatchObject({ x: butcher.crate.x, z: butcher.crate.z });
    expect(seen[1]).toMatchObject({ x: butcher.roof.x, z: butcher.roof.z });
    const end = seen.findIndex(onBalcony);
    expect(end).toBeGreaterThan(5);
    expect(seen.slice(2, end + 1).filter((p) => p.road === 'butcher').length).toBeGreaterThanOrEqual(3);
    expect(seen.slice(2, end + 1).filter((p) => p.road === 'cheese').length).toBe(BOARDS.cheese.perches.length);
    // each press goes more than 5 cm up, so the paw button says "up" all the way (game/tips.js climbBadge)
    for (let i = 1; i <= end; i++) expect(seen[i].y - seen[i - 1].y, `press ${i}`).toBeGreaterThan(0.05);
  });
  it('before a board hangs its gap cannot be crossed, even with the climbing skills’ longer hop', () => {
    const claws = Object.freeze({ ...BASE_CLIMB_BUDGET, climb: 2.2, reachHigh: SURE_CLAWS_REACH_HIGH, reachLow: 1.7 });
    for (const budget of [BASE_CLIMB_BUDGET, claws, climbBudget({})]) {
      expect([...reach(road(), budget)].some(onBalcony)).toBe(false);
      expect([...reach(road('butcher'), budget)].some(onBalcony)).toBe(false);
      expect([...reach(road('cheese'), budget)].some(onBalcony)).toBe(false);
      expect([...reach(road('butcher', 'cheese'), budget)].some(onBalcony)).toBe(true);
    }
    expect([...reach(road('butcher'))].filter((p) => p.road === 'butcher').length).toBe(BOARDS.butcher.perches.length);
  });
  it('a wall-running cat’s long level dash cannot skip the butcher’s board either', () => {
    for (const from of [cheese.roof, cheese.crate]) {
      const on = from === cheese.roof ? cheese.roof : null;
      const next = BOARDS.cheese.perches.filter((p) => bestPerch([{ ...p }], new THREE.Vector3(from.x, from.y, from.z), from.y, on, BASE_CLIMB_BUDGET, { fenceRun: true }));
      expect(next).toEqual([]);
    }
  });
  it('a missed step: pushing the stick on a board puts her back on the cobbles, on open ground or beside a stall', () => {
    for (const p of [...BOARDS.butcher.perches, ...BOARDS.cheese.perches]) {
      const session = { perched: p, perchHold: null };
      expect(stickTakesOff(session, true)).toBe(true);
    }
  });
  it('nobody notices her anywhere along it, whatever the stallholder is doing', () => {
    const points = [];
    for (const b of Object.values(BOARDS)) {
      let a = b.from;
      for (const p of b.perches) {
        for (let k = 0; k <= 10; k++) points.push({ x: a.x + ((p.x - a.x) * k) / 10, z: a.z + ((p.z - a.z) * k) / 10, y: p.y });
        a = p;
      }
    }
    for (const s of STALLS.filter((q) => q.keeper && STALL_TIMES[q.id])) {
      for (const pt of points) {
        for (let t = 0; t < 30; t += 1.7) {
          const look = stallPhase(s.id, 0, t, {});
          expect(stallSees(stallById(s.id), look, { x: pt.x, z: pt.z, stalking: false, high: pt.y >= MARKET.HIGH_Y }, MARKET_HIDES)).toBe(false);
        }
      }
    }
    expect(cheese.roof.y).toBeGreaterThanOrEqual(MARKET.HIGH_Y);
  });
});
