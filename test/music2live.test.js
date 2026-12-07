import { describe, it, expect, vi } from 'vitest';
import { createLive } from '../src/music2live.js';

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
    const live = createLive({ getCtx: () => /** @type {any} */ (ctx), getMaster: () => /** @type {any} */ (ctx.destination), volume: () => 1, muted: () => false, inWalk: () => true });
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
  it('plays the new effects, skips non-meow voices and long purrs, and does nothing at volume 0', () => {
    const { ctx } = fakeCtx();
    let vol = 1;
    const live = createLive({ getCtx: () => /** @type {any} */ (ctx), getMaster: () => /** @type {any} */ (ctx.destination), volume: () => vol, muted: () => false, inWalk: () => true });
    expect(live.fx('meow', [1, 1, {}, 'meow'])).toBe(true);
    expect(live.fx('meow', [1, 1, {}, 'chirp'])).toBe(false);
    expect(live.fx('purr', [8])).toBe(false);
    expect(live.fx('purr', [])).toBe(true);
    expect(live.fx('landThump', [])).toBe(false);
    expect(live.fx('pounceWhoosh', [])).toBe(true);
    expect(live.fx('landThump', [])).toBe(true); // the new jump ends with its own landing
    vol = 0;
    expect(live.fx('chime', [])).toBe(false);
  });
  it('the theme: menu plays, a walk start fades it, an area blocks a menu cue', () => {
    const { ctx, made } = fakeCtx();
    const live = createLive({ getCtx: () => /** @type {any} */ (ctx), getMaster: () => /** @type {any} */ (ctx.destination), volume: () => 1, muted: () => false, inWalk: () => false });
    live.cue('menu');
    const n = made.nodes;
    expect(n).toBeGreaterThan(100);
    live.cue('hook'); expect(made.nodes).toBeGreaterThan(n);
    live.startArea(1, 'day', 'seaside');
    const m = made.nodes;
    live.cue('menu'); expect(made.nodes).toBe(m);
    live.stopArea(); live.cue('off');
  });
});
