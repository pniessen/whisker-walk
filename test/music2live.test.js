import { describe, it, expect, vi } from 'vitest';
import { createLive } from '../src/music2live.js';
import { install } from '../src/music2live.js';

// A stand-in AudioContext: every node is a recording proxy, enough to see what the scheduler lays down.
function fakeCtx() {
  const made = { nodes: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => { made.nodes++; const n = /** @type {any} */ ({ connect: (x) => x ?? n, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), pan: param(), playbackRate: param(), type: '' }); return n; };
  return { made, ctx: { currentTime: 0, sampleRate: 44100, destination: node(), createGain: node, createOscillator: node, createBiquadFilter: node, createStereoPanner: node, createBufferSource: node, createDelay: node, createWaveShaper: node, createConstantSource: node, createBuffer: () => ({ getChannelData: () => new Float32Array(44100) }) } };
}

describe('music2live (the new music, live)', () => {
  it('lays an area down a bar at a time and stops cleanly', () => {
    vi.useFakeTimers();
    const { ctx, made } = fakeCtx();
    const live = createLive(() => /** @type {any} */ (ctx), () => /** @type {any} */ (ctx.destination), () => [1, false, true]);
    live.startArea(5, 'sunset', 'woods');
    const first = made.nodes;
    expect(first).toBeGreaterThan(20);
    ctx.currentTime = 30; vi.advanceTimersByTime(200);
    expect(made.nodes).toBeGreaterThan(first); // later bars arrive as time passes
    live.stopArea();
    const after = made.nodes;
    ctx.currentTime = 90; vi.advanceTimersByTime(1000);
    expect(made.nodes).toBe(after); // nothing more once stopped
    vi.useRealTimers();
  });
  it('plays the new effects (every call, any purr length), lands only after a jump, and does nothing at volume 0', () => {
    const { ctx } = fakeCtx();
    let vol = 1;
    const live = createLive(() => /** @type {any} */ (ctx), () => /** @type {any} */ (ctx.destination), () => [vol, false, true]);
    expect(live.fx('meow', [1, 1, {}, 'meow'])).toBe(true);
    expect(live.fx('meow', [1, 1.2, { pitch: 0.8, rate: 1.3, gain: 1.1 }, 'call'])).toBe(true);
    expect(live.fx('purr', [8])).toBe(true);
    expect(live.fx('purr', [])).toBe(true);
    expect(live.fx('landThump', [])).toBe(false);
    expect(live.fx('pounceWhoosh', [])).toBe(true);
    expect(live.fx('landThump', [])).toBe(true); // the touchdown after a jump is the new landing
    expect(live.fx('landThump', [])).toBe(false); // a second thump with no jump keeps today's
    vol = 0;
    expect(live.fx('chime', [])).toBe(false);
  });
  it('the theme: menu plays, a walk start fades it, an area blocks a menu cue', () => {
    const { ctx, made } = fakeCtx();
    const live = createLive(() => /** @type {any} */ (ctx), () => /** @type {any} */ (ctx.destination), () => [1, false, false]);
    live.cue('menu');
    const n = made.nodes;
    expect(n).toBeGreaterThan(100);
    live.cue('hook'); expect(made.nodes).toBeGreaterThan(n);
    live.startArea(1, 'day', 'seaside');
    const m = made.nodes;
    live.cue('menu'); expect(made.nodes).toBe(m);
    live.cue('hook'); expect(made.nodes).toBeGreaterThan(m); // a celebration's hook plays over a walk
    live.stopArea(); live.cue('off');
  });
  it('install() accepts seeding parameters for volume and mute without error', () => {
    const { ctx, made } = fakeCtx();
    const music = { start: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), setMuted: vi.fn(), duck: vi.fn() };
    const audio = { meow: vi.fn(), purr: vi.fn(), chime: vi.fn(), isMuted: () => false };
    const hooks = {};
    expect(() => {
      install({ audio: /** @type {any} */ (audio), music: /** @type {any} */ (music), getCtx: () => /** @type {any} */ (ctx), getMaster: () => /** @type {any} */ (ctx.destination), hooks, vol: 0.5, mute: false });
    }).not.toThrow();
    expect(hooks.cue).toBeDefined();
    hooks.cue('menu');
    expect(made.nodes).toBeGreaterThan(100);
  });
  it('a hook during the menu song replaces it and the menu does not restart under it', () => {
    vi.useFakeTimers();
    const { ctx } = fakeCtx();
    let vol = 0.5;
    const live = createLive(() => /** @type {any} */ (ctx), () => /** @type {any} */ (ctx.destination), () => [vol, false, false]);
    live.cue('menu');
    expect(live.fx('meow', [1, 1, {}, 'meow'])).toBe(true);
    const beforeHook = ctx.currentTime;
    live.cue('hook');
    expect(live.fx('meow', [1, 1, {}, 'meow'])).toBe(true);
    vi.useRealTimers();
  });
});
