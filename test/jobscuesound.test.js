import { describe, it, expect } from 'vitest';
import { panFor, gainFor, CUE_VOICES, createCueSounds } from '../src/jobs/cuesound.js';

function param(v = 0) {
  return { value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(x) { this.value = x; } };
}
function fakeCtx() {
  const ctx = { currentTime: 0, sampleRate: 8000, all: [] };
  const mk = (extra = {}) => {
    const n = { connected: new Set(), disconnected: false, connect(t) { n.connected.add(t); return t; }, disconnect() { n.connected.clear(); n.disconnected = true; }, start() {}, stop() {}, ...extra };
    ctx.all.push(n);
    return n;
  };
  ctx.createGain = () => mk({ gain: param(1) });
  ctx.createStereoPanner = () => mk({ pan: param(0) });
  ctx.createOscillator = () => mk({ frequency: param(440), type: 'sine' });
  ctx.createBiquadFilter = () => mk({ type: 'lowpass', frequency: param(), Q: param() });
  ctx.createBuffer = (c, len) => ({ getChannelData: () => new Float32Array(len) });
  ctx.createBufferSource = () => mk({ buffer: null });
  ctx.master = mk({});
  return ctx;
}
function fakeAudio(ctx, muted = false) {
  return { getContext: () => ctx, getMaster: () => ctx.master, isMuted: () => muted };
}
const origin = { x: 0, z: 0 };

describe('panFor (yaw 0 faces -z, right is +x)', () => {
  it('is -1 hard left, +1 hard right, 0 ahead and behind', () => {
    expect(panFor(origin, 0, { x: -10, z: 0 })).toBeCloseTo(-1);
    expect(panFor(origin, 0, { x: 10, z: 0 })).toBeCloseTo(1);
    expect(panFor(origin, 0, { x: 0, z: -10 })).toBeCloseTo(0);
    expect(panFor(origin, 0, { x: 0, z: 10 })).toBeCloseTo(0);
  });
  it('follows the camera yaw', () => {
    // yaw pi/2 faces -x; a thing at -z is then on the left... right is (0,-1) so -z is right
    expect(panFor(origin, Math.PI / 2, { x: -10, z: 0 })).toBeCloseTo(0);
    expect(panFor(origin, Math.PI / 2, { x: 0, z: -10 })).toBeCloseTo(1);
    expect(panFor(origin, Math.PI / 2, { x: 0, z: 10 })).toBeCloseTo(-1);
  });
});

describe('gainFor', () => {
  it('is 1 inside near, 0 beyond far, monotone between', () => {
    expect(gainFor(0)).toBe(1);
    expect(gainFor(3)).toBe(1);
    expect(gainFor(45)).toBe(0);
    expect(gainFor(100)).toBe(0);
    let prev = 1;
    for (let d = 3; d <= 45; d += 1) { const g = gainFor(d); expect(g).toBeLessThanOrEqual(prev); prev = g; }
  });
});

describe('createCueSounds', () => {
  it('lists the ten voices', () => {
    expect(CUE_VOICES).toEqual(['mew', 'rattle', 'gull', 'bubble', 'squeak', 'call', 'chime', 'thump', 'snore', 'quack']);
  });

  it('pans and fades a cue as the cat moves', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    cs.play('mew', { x: -10, z: 0 }, { loop: true });
    cs.update({ x: 0, z: 0 }, 0);
    const pan = ctx.all.find((n) => n.pan);
    const gain = pan && [...ctx.all].find((n) => n.gain && n.connected.has(pan));
    expect(pan.pan.value).toBeCloseTo(-1);
    const near = gain.gain.value;
    cs.update({ x: 30, z: 0 }, 0);
    expect(gain.gain.value).toBeLessThan(near);
    cs.update({ x: 100, z: 0 }, 0);
    expect(gain.gain.value).toBe(0);
  });

  it('repeats a looped voice every `every` seconds of update time', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    cs.play('chime', { x: 5, z: 0 }, { loop: true, every: 2 });
    const oscs = () => ctx.all.filter((n) => n.frequency).length;
    cs.update(origin, 0);
    const first = oscs();
    expect(first).toBeGreaterThan(0);
    ctx.currentTime = 1; cs.update(origin, 0);
    expect(oscs()).toBe(first);
    ctx.currentTime = 2.1; cs.update(origin, 0);
    expect(oscs()).toBe(first * 2);
    ctx.currentTime = 3; cs.update(origin, 0);
    expect(oscs()).toBe(first * 2);
    ctx.currentTime = 4.2; cs.update(origin, 0);
    expect(oscs()).toBe(first * 3);
  });

  it('setLoud scales the cue gain and stop is idempotent', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    const h = cs.play('call', { x: 20, z: 0 }, { loop: true });
    cs.update(origin, 0);
    const pan = ctx.all.find((n) => n.pan);
    const gain = ctx.all.find((n) => n.gain && n.connected.has(pan));
    const before = gain.gain.value;
    h.setLoud(2);
    expect(gain.gain.value).toBeCloseTo(before * 2);
    h.stop(); h.stop();
    expect(gain.disconnected).toBe(true);
  });

  it('dispose leaves no connected nodes', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    for (const v of CUE_VOICES) cs.play(v, { x: 4, z: 4 }, { loop: true });
    cs.update(origin, 0);
    cs.dispose();
    const live = ctx.all.filter((n) => n !== ctx.master && n.connected.size > 0);
    expect(live).toEqual([]);
    expect(cs.play('mew', origin)).toBeTruthy();
    expect(ctx.all.filter((n) => n !== ctx.master && n.connected.size > 0)).toEqual([]);
  });

  it('muted: no nodes created and handles are no-ops', () => {
    const ctx = fakeCtx();
    const before = ctx.all.length;
    const cs = createCueSounds(fakeAudio(ctx, true));
    const h = cs.play('rattle', { x: 3, z: 3 }, { loop: true });
    cs.update(origin, 0);
    h.setLoud(3); h.stop();
    expect(ctx.all.length).toBe(before);
  });

  it('no context: no-op', () => {
    const cs = createCueSounds({ getContext: () => null, getMaster: () => null, isMuted: () => false });
    expect(() => { cs.play('mew', origin).stop(); cs.update(origin, 0); cs.dispose(); }).not.toThrow();
  });

  it('a play() before the first update() waits and starts correctly panned', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    cs.play('chime', { x: 10, z: 0 });
    expect(ctx.all.filter((n) => n.frequency).length).toBe(0);
    cs.update(origin, 0);
    const pan = ctx.all.find((n) => n.pan);
    const gain = ctx.all.find((n) => n.gain && n.connected.has(pan));
    expect(ctx.all.filter((n) => n.frequency).length).toBeGreaterThan(0);
    expect(pan.pan.value).toBeCloseTo(1);
    expect(gain.gain.value).toBeGreaterThan(0);
  });

  it('mute is instant: gain targets 0 on the next update', () => {
    const ctx = fakeCtx();
    const audio = fakeAudio(ctx);
    let muted = false;
    audio.isMuted = () => muted;
    const cs = createCueSounds(audio);
    cs.play('call', { x: 5, z: 0 }, { loop: true });
    cs.update(origin, 0);
    const pan = ctx.all.find((n) => n.pan);
    const gain = ctx.all.find((n) => n.gain && n.connected.has(pan));
    expect(gain.gain.value).toBeGreaterThan(0);
    muted = true;
    cs.update(origin, 0);
    expect(gain.gain.value).toBe(0);
  });

  it('live node count stays bounded across 20 loop repeats', () => {
    const ctx = fakeCtx();
    const cs = createCueSounds(fakeAudio(ctx));
    cs.play('rattle', { x: 5, z: 0 }, { loop: true, every: 1 });
    cs.update(origin, 0);
    const live = () => ctx.all.filter((n) => n !== ctx.master && !n.disconnected).length;
    let max = 0;
    for (let i = 1; i <= 20; i++) { ctx.currentTime = i * 1.05; cs.update(origin, 0); max = Math.max(max, live()); }
    expect(ctx.all.length).toBeGreaterThan(40);
    expect(max).toBeLessThan(40);
  });
});
