import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createLadderLive, PERK_EVERY } from '../src/jobs/ladderlive.js';
import { JOB_SPARKLE_COLOR } from '../src/jobs/sparkle.js';

function rig(extra = {}) {
  const session = { cat: { position: { x: 0, y: 0, z: 0 } }, notice: null, autoTrot: null };
  const pulses = [];
  const sparkle = { pulse: (id, k) => pulses.push([id, k]) };
  const loud = [];
  const handle = { setLoud: (k) => loud.push(k) };
  const scent = { trailTo: vi.fn() };
  let t = 100;
  const live = createLadderLive({ session, sparkle, cues: {}, scent, seed: 7, clock: () => t, ...extra });
  const step = { notice: { x: 5, y: 1, z: 0 }, where: { x: 10, z: 0 } };
  const beacon = { sparkleId: 'b1', cueHandle: handle };
  return { session, pulses, loud, scent, live, step, beacon, setT: (v) => { t = v; } };
}

describe('help ladder live', () => {
  it('rung 1 perks toward the notice, pulses 1, cue louder', () => {
    const r = rig();
    r.live.apply(1, r.step, r.beacon);
    expect(r.session.notice).toMatchObject({ at: { x: 5, y: 1, z: 0 }, kind: 'perk' });
    expect(r.session.notice.until).toBeCloseTo(101.5);
    expect(r.pulses.at(-1)).toEqual(['b1', 1]);
    expect(r.loud.at(-1)).toBe(1.6);
    expect(r.session.autoTrot).toBeNull();
  });
  it('rung 1 repeats the perk every 6 s', () => {
    const r = rig();
    r.live.apply(1, r.step, r.beacon);
    r.session.notice = null;
    r.setT(103);
    r.live.update(PERK_EVERY - 0.5);
    expect(r.session.notice).toBeNull();
    r.setT(106);
    r.live.update(0.6);
    expect(r.session.notice.until).toBeCloseTo(107.5);
  });
  it('rung 2 sets autoTrot only when the player is not moving', () => {
    const still = rig({ player: { inputActive: false } });
    still.live.apply(2, still.step, still.beacon);
    expect(still.session.autoTrot).toEqual({ to: { x: 10, z: 0 }, left: 3.5 });
    const moving = rig({ player: { inputActive: true } });
    moving.live.apply(2, moving.step, moving.beacon);
    expect(moving.session.autoTrot).toBeNull();
  });
  it('rung 3 lays one trail in the job colour with its own rand', () => {
    const r = rig();
    r.live.apply(3, r.step, r.beacon, 1);
    r.live.apply(3, r.step, r.beacon, 1);
    expect(r.scent.trailTo).toHaveBeenCalledTimes(1);
    r.live.apply(3, r.step, r.beacon, 2);
    expect(r.scent.trailTo).toHaveBeenCalledTimes(2);
    const [from, to, opts] = r.scent.trailTo.mock.calls[0];
    expect(from).toEqual({ x: 0, z: 0 });
    expect(to).toEqual({ x: 10, z: 0 });
    expect(opts.color).toBe(JOB_SPARKLE_COLOR);
    expect(typeof opts.rand).toBe('function');
    const v = opts.rand();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
  it('clear restores pulse 0, loudness 1 and no autoTrot', () => {
    const r = rig();
    r.live.apply(1, r.step, r.beacon);
    r.live.apply(2, r.step, r.beacon);
    expect(r.session.autoTrot).not.toBeNull();
    r.live.clear();
    expect(r.pulses.at(-1)).toEqual(['b1', 0]);
    expect(r.loud.at(-1)).toBe(1);
    expect(r.session.autoTrot).toBeNull();
    r.session.notice = null;
    r.live.update(20);
    expect(r.session.notice).toBeNull(); // no more perks
  });
  it('apply is idempotent for the same rung and step', () => {
    const r = rig();
    r.live.apply(1, r.step, r.beacon);
    r.session.notice = null;
    r.live.apply(1, r.step, r.beacon);
    expect(r.session.notice).toBeNull();
    r.live.apply(2, r.step, r.beacon);
    r.session.autoTrot.left = 1;
    r.live.apply(2, r.step, r.beacon);
    expect(r.session.autoTrot.left).toBe(1);
  });
  it('a lower rung on the same step undoes rung 1 and 2 effects', () => {
    const r = rig();
    r.live.apply(1, r.step, r.beacon);
    r.live.apply(0, r.step, r.beacon);
    expect(r.pulses.at(-1)).toEqual(['b1', 0]);
    expect(r.loud.at(-1)).toBe(1);
    expect(r.session.autoTrot).toBeNull();
  });
  it('a lower rung (2 to 0) also drops the trot', () => {
    const r = rig();
    r.live.apply(2, r.step, r.beacon);
    expect(r.session.autoTrot).not.toBeNull();
    r.live.apply(0, r.step, r.beacon);
    expect(r.session.autoTrot).toBeNull();
  });
  it('needs the walk clock', () => {
    expect(() => createLadderLive({ session: {}, sparkle: {}, cues: {}, scent: {} })).toThrow(/clock/);
  });
  it('never touches the HUD', () => {
    const src = readFileSync(new URL('../src/jobs/ladderlive.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/\bhud\b|toast\(|objective/);
  });
});
