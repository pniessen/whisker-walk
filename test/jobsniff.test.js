// Sniffing during a place job: quiet. (src/game/autosniff.js keySniff / tickAutoSniff, src/game/tips.js)
import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import { keySniff, tickAutoSniff, sniffRange, AUTO_SNIFF_STILL_S } from '../src/game/autosniff.js';
import { createTips } from '../src/game/tips.js';
import { createProgression } from '../src/progression.js';
import { bus } from '../src/events.js';
import { areas, makeWalk, makeFrameRunner, rngFor } from './helpers/crashhunt.js';
import { memoryStorage } from './helpers/storage.js';

const offs = [];
afterEach(() => { while (offs.length) offs.pop()(); });

function walk(job) {
  const sniffs = [];
  return {
    sniffs, sniffTime: 0, job, areaId: 'neighborhood',
    cat: { position: { x: 0, y: 0, z: 0 }, userData: { breed: 'tabby' } },
    idleTime: 5, prompt: null, perched: null, cameraMode: false, fight: null, rest: null, chasing: false, freezeTime: 0,
    scent: {
      sniff(p, range) { sniffs.push(range); return { x: 5, z: 0 }; },
      standSniff(p, range) { sniffs.push(range); return { x: 5, z: 0 }; },
    },
  };
}

describe('the E sniff', () => {
  it('during a job: nose down, ask() once, no toast, no trail', () => {
    const ask = vi.fn(); const toast = vi.fn();
    const s = walk({ active: true, ask });
    keySniff(s, toast);
    expect(s.sniffTime).toBe(1); expect(ask).toHaveBeenCalledTimes(1);
    expect(toast).not.toHaveBeenCalled(); expect(s.sniffs).toEqual([]);
  });
  it('outside a job: today\'s behaviour', () => {
    const toast = vi.fn();
    const s = walk(undefined);
    keySniff(s, toast);
    expect(s.sniffTime).toBe(1); expect(s.sniffs).toEqual([sniffRange('tabby')]);
    expect(toast).toHaveBeenCalledWith('You smell something… follow the paw prints! 👃');
    const s2 = walk({ active: false, ask: vi.fn() });
    keySniff(s2, toast); expect(s2.job.ask).not.toHaveBeenCalled(); expect(s2.sniffs).toEqual([sniffRange('tabby')]);
  });
});

describe('the stand-still sniff', () => {
  it('does nothing during a job: no trail, no tip', () => {
    const got = []; offs.push(bus.on('tip', (e) => got.push(e.id)));
    const s = walk({ active: true, ask() {} });
    s.idleTime = AUTO_SNIFF_STILL_S + 1;
    expect(tickAutoSniff(s, 0.1)).toBe(null);
    expect(s.sniffs).toEqual([]); expect(s.sniffTime).toBe(0); expect(got).toEqual([]);
  });
});

describe('the pad (handleTouchAction interact)', () => {
  beforeAll(async () => { await areas.ensureAll(['neighborhood']); }, 60000);
  it('with no prompt: quiet ask during a job, nothing outside one', () => {
    const walkRig = makeWalk({ areaId: 'neighborhood', who: { breed: 'tabby' }, seed: 1 });
    const runner = makeFrameRunner(walkRig, rngFor(1));
    walkRig.player.setTouchEngaged(true);
    const s = walkRig.session;
    const ask = vi.fn();
    s.prompt = null;
    runner.inter.handleTouchAction('interact');
    expect(ask).not.toHaveBeenCalled();
    s.job = { active: true, ask };
    s.prompt = null;
    runner.inter.handleTouchAction('interact');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(s.sniffTime).toBe(1);
    s.job.active = false;
    runner.inter.handleTouchAction('interact');
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe('hints', () => {
  function rig() {
    let clock = 0;
    const lines = [];
    const hud = { setHint: (text) => lines.push(text || null) };
    const player = { viewYaw: () => 0, forward: () => ({ x: 0, y: 0, z: -1 }), stalking: false, speed: 0, inWater: false, swimming: false, perchY: 0 };
    const progression = createProgression(memoryStorage());
    const t = createTips({ player, progression, settings: { get: () => true }, hud, getIsTouch: () => true, now: () => clock });
    return { t, lines, tick: (s) => { clock += 100; t.update(s, 0.1); } };
  }
  const base = () => ({
    areaId: 'neighborhood', cat: { position: { x: 0, y: 0, z: 0 } }, areaData: { perches: [], boxes: [] }, critters: { list: [] }, strayCats: { strays: [] },
    toy: { active: false }, batCount: 0, boxTime: 0, idleTime: 0, prompt: null, perched: null, cameraMode: false,
    carry: { mouth: { held: null } }, quest: null, questGiver: null, clanFight: { uiShowing: null },
  });
  it('are blocked while a job is active, and come back after', () => {
    const r = rig();
    const s = { ...base(), job: { active: true } };
    r.t.begin(s);
    r.tick(s);
    expect(s.hints.blocked).toBe(true);
    expect(s.hints.offer('sniff')).toBe(false);
    s.job.active = false;
    r.tick(s);
    expect(s.hints.blocked).toBe(false);
  });
  it('a block the job did not set (a lesson\'s) is not lifted when the job ends', () => {
    const r = rig();
    const s = { ...base(), job: { active: false } };
    r.t.begin(s);
    s.hints.setBlocked(true); // the guided walk's
    s.job.active = true; r.tick(s);
    s.job.active = false; r.tick(s);
    expect(s.hints.blocked).toBe(true);
  });
});
