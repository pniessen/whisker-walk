// The Ginger Show-off, the Fairground story (src/placestory/fair/): the numbers. Ribbons for both tricks, what the walked
// cat's Speed and Agility change, the help after three lost shows, and the rival's dice (seeded: never rigged to lose).
import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/rng.js';
import { RIDE } from '../src/fairsim.js';
import { GAME } from '../src/fairgames.js';
import { runNeeded, middleRadius, dingRibbons, hopWindows, hopRibbons, hopOffBy, rollTrick, rollShow, verdict, HELP_AFTER, HIT_R, MGR_TURN } from '../src/placestory/fair/rules.js';

describe('Ding!: one ribbon for a hit, one for a full run-up, one for the middle', () => {
  const rule = { need: 5.4, middle: 0.55 };
  it('a miss is no ribbon, however good the run', () => {
    expect(dingRibbons({ nearest: 1.4, landed: 1.4, run: 7 }, rule)).toBe(0);
  });
  it('counts the three apart', () => {
    expect(dingRibbons({ nearest: 0.8, landed: 0.9, run: 2 }, rule)).toBe(1);
    expect(dingRibbons({ nearest: 0.8, landed: 0.9, run: 5.5 }, rule)).toBe(2);
    expect(dingRibbons({ nearest: 0.2, landed: 0.3, run: 2 }, rule)).toBe(2);
    expect(dingRibbons({ nearest: 0.2, landed: 0.3, run: 5.5 }, rule)).toBe(3);
  });
  it('a hit is the stall game’s own pad', () => {
    expect(HIT_R).toBe(GAME.PAD_R);
  });
  it('the full run-up is about 5.5 m, shorter with Speed and never under 4.5', () => {
    expect(runNeeded(1)).toBeCloseTo(5.4);
    expect(runNeeded(2)).toBeCloseTo(5.4);
    expect(runNeeded(3)).toBeLessThan(runNeeded(2));
    expect(runNeeded(5)).toBeLessThan(runNeeded(3));
    expect(runNeeded(5)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('the horse hop: right at the star 3, close 2, nearby 1', () => {
  it('"right at the star" is about half a second at no stars to speak of', () => {
    const [best, close, near] = hopWindows(2, false);
    expect(2 * best).toBeCloseTo(0.5);
    expect(close).toBeGreaterThan(best);
    expect(near).toBeGreaterThan(close);
    expect(hopRibbons(0, [best, close, near])).toBe(3);
    expect(hopRibbons(best + 0.01, [best, close, near])).toBe(2);
    expect(hopRibbons(close + 0.01, [best, close, near])).toBe(1);
    expect(hopRibbons(near + 0.01, [best, close, near])).toBe(0);
  });
  it('Agility widens it, and nothing else is needed', () => {
    expect(hopWindows(4, false)[0]).toBeGreaterThan(hopWindows(2, false)[0]);
    expect(hopWindows(1, false)).toEqual(hopWindows(2, false)); // (nobody gets less)
  });
  it('after three lost shows the bull’s-eye and the star window grow', () => {
    expect(HELP_AFTER).toBe(3);
    expect(hopWindows(2, true)[0]).toBeGreaterThan(hopWindows(2, false)[0] * 1.4);
    expect(middleRadius(true)).toBeGreaterThan(middleRadius(false) * 1.3);
    expect(middleRadius(true)).toBeLessThan(HIT_R);
  });
  it('how far off, in seconds of the ride’s turn, either side', () => {
    expect(MGR_TURN).toBe(RIDE.MGR_TURN);
    expect(hopOffBy(0, 0)).toBe(0);
    expect(hopOffBy(Math.PI / 2, 0)).toBeCloseTo(RIDE.MGR_TURN / 4);
    expect(hopOffBy(-Math.PI / 2, 0)).toBeCloseTo(RIDE.MGR_TURN / 4);
    expect(hopOffBy(Math.PI * 2 + 0.1, 0)).toBeCloseTo((0.1 / (Math.PI * 2)) * RIDE.MGR_TURN);
  });
});

describe('his score is rolled first', () => {
  it('each trick is 2 half the time, else 1 or 3', () => {
    expect(rollTrick(() => 0.1)).toBe(2);
    expect(rollTrick(() => 0.6)).toBe(1);
    expect(rollTrick(() => 0.9)).toBe(3);
  });
  it('a good run of 5 wins about two shows in three and ties most of the rest (seeded)', () => {
    const rng = mulberry32(20261204);
    const seen = { win: 0, tie: 0, lose: 0 };
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const his = rollShow(rng);
      seen[verdict(his.ding + his.hop, 5)] += 1;
    }
    expect(seen.win / N).toBeGreaterThan(0.66);
    expect(seen.win / N).toBeLessThan(0.72);
    expect(seen.tie / N).toBeGreaterThan(0.22);
    expect(seen.tie / N).toBeLessThan(0.28);
    expect(seen.lose / N).toBeGreaterThan(0.03); // never rigged: he can still beat a good run
  });
  it('the verdict is hers against his', () => {
    expect(verdict(4, 5)).toBe('win');
    expect(verdict(4, 4)).toBe('tie');
    expect(verdict(4, 3)).toBe('lose');
  });
});
