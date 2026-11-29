// Lighthouse Point, beauty pass 15: small living details and rare surprises. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createLighthouseSound, HEARTH, BEDS } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { hearthAt, whaleWalk, capBeds, D15, SIZE } from '../src/world/lighthousedetail15.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
function liveAudio() {
  const n = { osc: 0, gains: [], set: [] };
  const ctx = { state: 'running', currentTime: 10,
    createOscillator: () => { n.osc++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (g) => g, start() {}, stop() {}, disconnect() {} }; },
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime: (v) => n.gains.push(v), exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) };
  return { audio: { isMuted: () => false, getContext: () => ctx, getMaster: () => ({}) }, n };
}

describe('the pure rules', () => {
  it('the hearth burns in the morning and from the afternoon into the night, and is out at noon', () => {
    expect(hearthAt(7)).toBeGreaterThan(0.95); expect(hearthAt(12)).toBeLessThan(0.05); expect(hearthAt(20)).toBeGreaterThan(0.95); expect(hearthAt(1)).toBeGreaterThan(0.95); expect(hearthAt(3.5)).toBeLessThan(0.05);
  });
  it('the whale is rare (about 1 in 6) and a missing room seed never has one', () => {
    let n = 0; for (let s = 1; s <= 600; s++) if (whaleWalk(s)) n++; expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(160); expect(whaleWalk(null)).toBe(false);
  });
  it('the bed ceiling scales a loud mix down and never up', () => {
    expect(capBeds([0.02, 0.02], 0.02).reduce((a, b) => a + b, 0)).toBeCloseTo(0.02, 6); expect(capBeds([0.004, 0.004], 0.02)).toEqual([0.004, 0.004]); expect(capBeds([0, 0], 0.02)).toEqual([0, 0]);
  });
});

describe('the keeper\'s rooms', () => {
  it('smoke rises from the chimney with the fire in the window when the hearth burns, and not at noon', () => {
    const e = make({ hour: 20 }); e.s.update(0.03, 5); const d = make({ hour: 12 }); d.s.update(0.03, 5);
    expect(kinds(e.s).filter((k) => k === KIND.wisp).length).toBeGreaterThan(kinds(d.s).filter((k) => k === KIND.wisp).length + 3);
    expect(live(e.s, 'glow')).toBeGreaterThan(live(d.s, 'glow')); expect(e.s.state.hearth).toBeGreaterThan(0.9); expect(d.s.state.hearth).toBeLessThan(0.05);
  });
  it('a storm lights the hearth even at noon', () => { const m = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); m.s.update(0.03, 5); expect(m.s.state.hearth).toBeGreaterThan(0.7); });
  it('tells the sound how bright the fire is', () => { const hearth = vi.fn(); const m = make({ hour: 20, sound: { hearth } }); m.s.update(0.03, 1); expect(hearth).toHaveBeenCalled(); expect(hearth.mock.calls.at(-1)[0]).toBeGreaterThan(0.9); });
});

describe('boats, creatures and weather', () => {
  it('the dinghy sails by day and carries a lantern at dusk', () => {
    const d = make({ hour: 12 }); d.s.update(0.03, 5); const n = make({ hour: 21 }); n.s.update(0.03, 5);
    expect(kinds(d.s)).toContain(KIND.sail); expect(live(n.s, 'glow')).toBeGreaterThan(live(d.s, 'glow'));
  });
  it('a silver shoal darts by day, and jellyfish drift at night', () => {
    const d = make({ hour: 12, clock: null }); d.s.update(0.03, 1); const a = snap(d.s); d.s.update(0.03, 3); expect(snap(d.s)).not.toBe(a);
    const n = make({ hour: 22 }); const nn = make({ hour: 22, lite: true }); n.s.update(0.03, 1); nn.s.update(0.03, 1); expect(live(n.s, 'glow')).toBeGreaterThan(live(nn.s, 'glow') + 3);
  });
  it('a whale shows on a rare walk: one back, a plume, one soft note; not in storm, lite, still, or a calm no-whale walk', () => {
    const run = (o, hour = 12) => { const whale = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps: createCaps(), whale }, ...o }); let seen = 0; for (let t = 0; t < 70; t += 0.25) { m.s.update(0.25, t); if (m.s.state.whale > 0.3) seen++; } return { whale, seen, m }; };
    const a = run({ whale: 'now' }); expect(a.whale).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(5); expect(a.m.s.state.counts.whale).toBe(1);
    expect(run({}).whale).not.toHaveBeenCalled(); expect(run({ whale: 'now', lite: true }).whale).not.toHaveBeenCalled(); expect(run({ whale: 'now', reducedMotion: true }).whale).not.toHaveBeenCalled();
    expect(run({ whale: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).whale).not.toHaveBeenCalled();
    let seed = 1; while (!whaleWalk(seed)) seed++; expect(run({ seed }).whale).toHaveBeenCalledTimes(1);
  });
  it('the whale raises the surprise level on the caps', () => {
    const caps = createCaps(); const m = make({ hour: 12, clock: null, whale: 'now', sound: { caps } }); caps.frame(0.1); m.s.update(0.1, 3); expect(caps.state.lvl.surprise).toBeGreaterThan(0.3);
  });
  it('rain ripples and porch drips appear in a storm and not in calm weather', () => {
    const s = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); s.s.update(0.03, 2); const c = make({ hour: 12 }); c.s.update(0.03, 2);
    expect(live(s.s, 'glow')).toBeGreaterThan(live(c.s, 'glow') + 3); expect(live(s.s)).toBeGreaterThan(live(c.s) - 1);
  });
});

describe('the sounds', () => {
  it('the whale\'s note is soft, takes one accent slot and is silent while muted', () => {
    const { audio, n } = liveAudio(); const s = createLighthouseSound(audio); expect(s.whale()).toBe(true); expect(n.osc).toBeGreaterThan(0); expect(Math.max(...n.gains)).toBeLessThanOrEqual(0.02);
    expect(createLighthouseSound({ isMuted: () => true, getContext: vi.fn(), getMaster: vi.fn() }).whale()).toBe(false);
    const a = liveAudio(); const t = createLighthouseSound(a.audio); expect([t.whale(), t.whale(), t.whale(), t.whale(), t.whale()]).toEqual([true, true, true, true, false]);
  });
  it('the hearth bed crackles only near the cottage, glides, and the calm mix stays under one ceiling', () => {
    const gains = [];
    const node = () => ({ gain: { value: 0, setTargetAtTime: (v) => gains.push(v) }, frequency: { value: 0, setTargetAtTime() {} }, Q: { value: 0 }, connect: (x) => x, start() {}, stop() {}, disconnect() {}, type: '' });
    const ctx = { state: 'running', currentTime: 1, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(200) }), createBufferSource: node, createBiquadFilter: node, createGain: node };
    const audio = { isMuted: () => false, getContext: () => ctx, getMaster: () => ({}), playBuffer() {}, setVolume() {} };
    const s = createLighthouseSound(audio); s.hearth(1); s.beds(1, { x: -33, y: 6, z: -4 }); const near = gains.slice(-4); gains.length = 0; s.beds(1, { x: 20, y: 0, z: 30 }); const far = gains.slice(-4);
    expect(near[3]).toBeGreaterThan(0); expect(far[3]).toBe(0); expect(near.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(HEARTH.ceil + 1e-9);
    s.hearth(0); gains.length = 0; s.beds(1, { x: -33, y: 6, z: -4 }); expect(gains.slice(-4)[3]).toBe(0); expect(BEDS.glide).toBeGreaterThan(0.5);
  });
});

describe('polish', () => {
  it('the small drawn things read bigger than before', () => {
    expect(SIZE.seal).toBeGreaterThan(1.25); expect(SIZE.starfish).toBeGreaterThan(1.7); expect(SIZE.crab).toBeGreaterThan(1.5); expect(SIZE.mugPorch).toBeGreaterThan(0.62); expect(SIZE.bottle).toBeGreaterThan(1.5);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour), and the same pass at every hour fits its slots', () => {
    for (const hour of [3, 7, 12, 20, 22]) { const ref = make({ hour, reducedMotion: true, wx: { storm: 0.5, fog: 0, stars: 0 } }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, reducedMotion: true, wx: { storm: 0.5, fog: 0, stars: 0 } }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 20, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, whale: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 12; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D15.solid).toBeGreaterThan(D15.solidLite);
  });
  it('registers its glow on the caps, never grows and frees its points', () => {
    const caps = createCaps(); const { scene, s } = make({ hour: 20, clock: null, sound: { caps } }); const pos = s.glow.geometry.attributes.position.array;
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.glow.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0.05); expect(scene.children.length).toBe(2);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
});
