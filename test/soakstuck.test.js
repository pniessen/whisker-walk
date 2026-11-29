import { describe, it, expect } from 'vitest';
import { createFrameWatch, createStuckRecovery, FROZEN_MAX_MS } from '../scripts/soak/stuck.mjs';
import { buildSchedule, MIN_LOSS_GAP_MS, parseFaults } from '../scripts/soak/faultplan.mjs';
import { createFaultRunner } from '../scripts/soak/faults.mjs';
import { plantCaught, isInfo, HARNESS_KINDS } from '../scripts/soak/classify.mjs';

describe('F3 minimum gap', () => {
  it('never schedules two context losses closer than the gap, with other faults around', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const a = buildSchedule({ seed, faults: parseFaults('F3,F10'), ratePerMin: 1, minutes: 180 });
      const losses = a.filter((f) => f.id === 'F3').map((f) => f.atMs);
      expect(losses.length).toBeGreaterThan(10);
      losses.forEach((t, i) => { if (i) expect(t - losses[i - 1]).toBeGreaterThanOrEqual(MIN_LOSS_GAP_MS); });
    }
  });
  it('pushes a lone F3 list out to the gap, and the gap can be overridden by a test', () => {
    const a = buildSchedule({ seed: 3, faults: ['F3'], ratePerMin: 4, minutes: 20 });
    a.forEach((f, i) => { if (i) expect(f.atMs - a[i - 1].atMs).toBeGreaterThanOrEqual(MIN_LOSS_GAP_MS); });
    const b = buildSchedule({ seed: 3, faults: ['F3'], ratePerMin: 4, minutes: 20, minLossGapMs: 0 });
    expect(b.length).toBeGreaterThan(a.length);
  });
  it('the runner refuses a second loss inside the gap unless it is deliberate', async () => {
    let t = 1e6; const calls = [];
    const ctl = { evalIn: async (e) => { calls.push(e); return JSON.stringify(e.includes('state()') ? { phase: 'walk', seated: true } : 'lost'); }, send: async () => ({}), expectReload() {}, expectCrash() {}, walkSeen: () => true, log() {}, metrics: {} };
    const r = createFaultRunner({ schedule: [], ctl, now: () => t, minLossGapMs: 90e3 });
    const first = await Promise.race([r.injectLoss({ restoreS: 0.01 }), new Promise((x) => setTimeout(() => x('slow'), 4000))]);
    expect(first).not.toMatch(/skipped/);
    t += 20e3;
    expect(await r.injectLoss({ deliberate: false, restoreS: 0.01 })).toMatch(/skipped.*minimum gap/);
    expect(calls.filter((c) => c.includes('"F3"')).length).toBe(1);
  }, 10000);
});

describe('stuck recovery', () => {
  it('clicks the button first, then calls the page alive when frames run again', () => {
    let t = 0; const r = createStuckRecovery({ now: () => t });
    r.begin(500);
    expect(r.poll({ frames: 500, phase: 'walk' })).toEqual({ act: 'click' });
    t += 5e3;
    expect(r.poll({ frames: 3, phase: 'boot' })).toBeNull();
    t += 5e3;
    expect(r.poll({ frames: 120, phase: 'walk' })).toEqual({ done: true });
    expect(r.active).toBe(false);
    expect(r.recovered).toBe(1);
  });
  it('opens a fresh tab when the button does nothing, and fails if that does nothing either', () => {
    let t = 0; const r = createStuckRecovery({ now: () => t, settleMs: 30e3 });
    r.begin(500);
    r.poll({ frames: 500, phase: 'walk' });
    t += 31e3;
    expect(r.poll({ frames: 500, phase: 'walk' })).toEqual({ act: 'reopen' });
    r.rebase(0);
    expect(r.poll({ frames: 0, phase: 'boot' })).toBeNull();
    t += 31e3;
    expect(r.poll({ frames: 0, phase: 'boot' })).toEqual({ failed: true });
  });
  it('knows the new kinds', () => {
    expect(isInfo('expected-stuck-recovered')).toBe(true);
    expect(HARNESS_KINDS).toContain('frames-frozen');
    expect(plantCaught('stuck', ['expected-stuck'])).toBe(true);
    expect(plantCaught('stuck', [])).toBe(false);
    expect(plantCaught('stuck', ['expected-stuck', 'walk-ended'])).toBe(false);
  });
});

describe('frozen frames', () => {
  it('ends only after the limit with no planned fault', () => {
    let t = 0; const w = createFrameWatch({ now: () => t });
    expect(w.update({ frames: 100 })).toBe(false);
    t += FROZEN_MAX_MS - 1e3; expect(w.update({ frames: 100 })).toBe(false);
    t += 2e3; expect(w.update({ frames: 100 })).toBe(true);
  });
  it('is not fooled by moving frames, a planned fault, or a run with no walk yet', () => {
    let t = 0; const w = createFrameWatch({ now: () => t });
    w.update({ frames: 1 });
    t += 100e3; expect(w.update({ frames: 2 })).toBe(false);
    t += 100e3; expect(w.update({ frames: 2, planned: true })).toBe(false);
    t += 100e3; expect(w.update({ frames: 2, walkSeen: false })).toBe(false);
    t += 119e3; expect(w.update({ frames: 2 })).toBe(false);
    t += 2e3; expect(w.update({ frames: 2 })).toBe(true);
  });
});
